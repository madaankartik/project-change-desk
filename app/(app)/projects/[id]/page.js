import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FileText, Sparkles, ListChecks, Eye, GitCompareArrows, Layers } from 'lucide-react';
import { requirePageUser } from '@/lib/auth';
import { getProject, listVersions, listComparisons, listChanges, currentValues } from '@/lib/repo';
import { canUpload, canRunComparison } from '@/lib/policy';
import { PageHeader, Card, CardHeader, EmptyState, StatusBadge, DeptBadge, ValueDiff, Avatar, fmtDate, timeAgo, Badge } from '@/components/ui';
import UploadDropzone from '@/components/UploadDropzone';
import CompareForm from '@/components/CompareForm';
import ComparisonWatcher from '@/components/ComparisonWatcher';
import RetryButton from '@/components/RetryButton';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Layers },
  { id: 'versions', label: 'Versions', icon: FileText },
  { id: 'comparisons', label: 'AI comparisons', icon: Sparkles },
  { id: 'changes', label: 'All changes', icon: ListChecks },
];

export async function generateMetadata() { return { title: 'Project' }; }

export default async function ProjectPage({ params, searchParams }) {
  const user = await requirePageUser();
  const { id } = await params;
  const project = await getProject(user.org_id, id); // org-scoped: other orgs' projects return null → 404
  if (!project) notFound();
  const sp = await searchParams;
  const tab = TABS.some((t) => t.id === sp.tab) ? sp.tab : 'overview';

  const [versions, comparisons, changes, current] = await Promise.all([
    listVersions(user.org_id, project.id),
    listComparisons(user.org_id, project.id),
    listChanges(user.org_id, { projectId: project.id }),
    currentValues(user.org_id, project.id),
  ]);
  const active = comparisons.filter((c) => c.status === 'pending' || c.status === 'running').map((c) => c.id);
  const pendingCount = changes.filter((c) => c.status === 'pending').length;

  return (
    <>
      <div className="mb-2 text-sm text-zinc-500"><Link href="/projects" className="hover:text-zinc-800">Projects</Link> / <span className="text-zinc-800">{project.name}</span></div>
      <PageHeader title={project.name}
        description={`${versions.length} versions · ${pendingCount} changes pending review`}
        actions={pendingCount > 0 && <Link href={`/review?project=${project.id}`} className="btn-secondary">Review {pendingCount} pending</Link>} />

      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-zinc-200">
        {TABS.map((t) => (
          <Link key={t.id} href={`/projects/${project.id}?tab=${t.id}`} scroll={false}
            className={`-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition ${tab === t.id ? 'border-brand text-brand' : 'border-transparent text-zinc-500 hover:text-zinc-800'}`}>
            <t.icon className="size-4" />{t.label}
            {t.id === 'comparisons' && active.length > 0 && <span className="size-2 animate-pulse rounded-full bg-sky-500" />}
          </Link>
        ))}
      </div>

      <ComparisonWatcher ids={active} />

      {tab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader title="Current approved values" description="The latest approved value for each field — the single source of truth for Marketing & Sales." />
            {current.length === 0 ? (
              <EmptyState icon={Layers} title="Nothing approved yet" description="Approved changes become the current value of their field." />
            ) : (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-zinc-500"><th className="px-5 py-2.5 font-medium">Field</th><th className="px-5 py-2.5 font-medium">Current value</th><th className="px-5 py-2.5 font-medium">Previously</th><th className="px-5 py-2.5 font-medium">Approved</th></tr></thead>
                <tbody className="divide-y divide-zinc-100">
                  {current.map((c) => (
                    <tr key={c.id}><td className="px-5 py-3 font-medium">{c.field}</td><td className="px-5 py-3"><span className="rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800">{c.new_value}</span></td><td className="px-5 py-3 text-zinc-400 line-through">{c.old_value}</td><td className="px-5 py-3 text-xs text-zinc-500">{c.approved_by}<br />{c.approved_at && fmtDate(c.approved_at)}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
          <Card>
            <CardHeader title="Latest versions" actions={<Link href={`/projects/${project.id}?tab=versions`} className="text-xs font-medium text-brand hover:underline">All versions</Link>} />
            {versions.length === 0 ? <EmptyState icon={FileText} title="No uploads yet" /> : (
              <ul className="divide-y divide-zinc-100">
                {versions.slice(0, 4).map((v) => (
                  <li key={v.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="grid size-8 place-items-center rounded-md bg-zinc-100 text-xs font-semibold">v{v.version_no}</span>
                    <div className="min-w-0 flex-1"><Link href={`/versions/${v.id}`} className="block truncate text-sm font-medium hover:underline">{v.filename}</Link><span className="text-xs text-zinc-500">{v.uploader} · {timeAgo(v.created_at)}</span></div>
                  </li>
                ))}
              </ul>
            )}
            {canRunComparison(user) && versions.length >= 2 && (
              <div className="border-t border-zinc-100 p-4"><Link href={`/projects/${project.id}?tab=comparisons`} className="btn-primary w-full"><Sparkles className="size-4" />Run AI comparison</Link></div>
            )}
          </Card>
        </div>
      )}

      {tab === 'versions' && (
        <div className="space-y-6">
          {canUpload(user) && <Card className="p-5"><UploadDropzone projectId={project.id} /></Card>}
          <Card>
            <CardHeader title="Version history" description="Append-only: every upload is kept with its uploader and timestamp." />
            {versions.length === 0 ? <EmptyState icon={FileText} title="No versions yet" description={canUpload(user) ? 'Upload the first brief above.' : 'A designer has not uploaded a brief yet.'} /> : (
              <ul className="divide-y divide-zinc-100">
                {versions.map((v, i) => (
                  <li key={v.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                    <span className="grid size-10 place-items-center rounded-lg bg-zinc-100 text-sm font-semibold">v{v.version_no}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2"><span className="truncate font-medium">{v.filename}</span>{i === 0 && <Badge tone="blue">Latest</Badge>}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-500"><Avatar name={v.uploader} size="size-5" />{v.uploader} · {fmtDate(v.created_at)} IST · {v.chars.toLocaleString()} chars</div>
                    </div>
                    <Link href={`/versions/${v.id}`} className="btn-secondary h-8 text-xs"><Eye className="size-3.5" />View</Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === 'comparisons' && (
        <div className="space-y-6">
          {canRunComparison(user) && (
            <Card className="p-5">
              <h2 className="mb-1 text-sm font-semibold">Run an AI comparison</h2>
              <p className="mb-4 text-xs text-zinc-500">The AI lists every changed field with quoted evidence. Results go to the review queue — nothing is published until a reviewer approves it.</p>
              {versions.length >= 2 ? <CompareForm projectId={project.id} versions={versions} /> : <p className="text-sm text-zinc-500">Upload at least two versions first.</p>}
            </Card>
          )}
          <Card>
            <CardHeader title="Comparison runs" />
            {comparisons.length === 0 ? <EmptyState icon={GitCompareArrows} title="No comparisons yet" /> : (
              <ul className="divide-y divide-zinc-100">
                {comparisons.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                    <span className="grid size-10 place-items-center rounded-lg bg-zinc-100 text-xs font-semibold text-zinc-600">#{c.id}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-medium">v{c.from_no} → v{c.to_no} <StatusBadge status={c.status} />{c.status === 'done' && <span className="text-xs font-normal text-zinc-500">{c.change_count} change(s)</span>}</div>
                      <div className="mt-0.5 text-xs text-zinc-500">{fmtDate(c.created_at)} IST{c.model ? ` · ${c.model}` : ''} · {c.attempts} attempt(s)</div>
                      {c.error && <div className="mt-1 text-xs text-red-600">{c.error}</div>}
                    </div>
                    {c.status === 'failed' && canRunComparison(user) && <RetryButton id={c.id} />}
                    {c.status === 'done' && <Link href={`/comparisons/${c.id}`} className="btn-secondary h-8 text-xs"><GitCompareArrows className="size-3.5" />Side-by-side</Link>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === 'changes' && (
        <Card>
          <CardHeader title="All detected changes" />
          {changes.length === 0 ? <EmptyState icon={ListChecks} title="No changes detected yet" /> : (
            <ul className="divide-y divide-zinc-100">
              {changes.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <div className="min-w-40 flex-1"><div className="text-sm font-medium">{c.field}</div><div className="text-xs text-zinc-500">{timeAgo(c.created_at)}</div></div>
                  <ValueDiff oldValue={c.old_value} newValue={c.new_value} />
                  <div className="flex gap-1">{c.departments.map((d) => <DeptBadge key={d} dept={d} />)}</div>
                  <StatusBadge status={c.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </>
  );
}
