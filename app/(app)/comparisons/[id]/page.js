import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePageUser } from '@/lib/auth';
import { getComparison, listComparisonChanges } from '@/lib/repo';
import { PageHeader, Card, CardHeader, StatusBadge, DeptBadge, ValueDiff, UncertainNote, fmtDate } from '@/components/ui';
import Highlight from '@/components/Highlight';

export const metadata = { title: 'Comparison' };

export default async function ComparisonPage({ params }) {
  const user = await requirePageUser();
  const { id } = await params;
  const c = await getComparison(user.org_id, id);
  if (!c) notFound();
  const changes = await listComparisonChanges(user.org_id, c.id);

  return (
    <>
      <div className="mb-2 text-sm text-zinc-500">
        <Link href="/projects" className="hover:text-zinc-800">Projects</Link> / <Link href={`/projects/${c.project_id}?tab=comparisons`} className="hover:text-zinc-800">{c.project_name}</Link> / <span className="text-zinc-800">Comparison #{c.id}</span>
      </div>
      <PageHeader title={`v${c.from_no} → v${c.to_no}`} description={`${changes.length} change(s) detected · ${c.model || 'AI'} · ${fmtDate(c.updated_at)} IST`} actions={<StatusBadge status={c.status} />} />

      <div className="grid gap-4 lg:grid-cols-2">
        {[['old', `v${c.from_no} · ${c.from_filename}`, c.from_content, changes.map((x) => x.evidence_old)],
          ['new', `v${c.to_no} · ${c.to_filename}`, c.to_content, changes.map((x) => x.evidence_new)]].map(([tone, title, text, snippets]) => (
          <Card key={tone}>
            <CardHeader title={title} description={tone === 'old' ? 'Previous version — removed values in red' : 'New version — new values in green'} />
            <div className="max-h-[420px] overflow-auto whitespace-pre-wrap px-5 py-4 font-mono text-[13px] leading-6 text-zinc-700">
              <Highlight text={text} snippets={snippets} tone={tone} />
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader title="Detected changes" description="Each change goes to the review queue; only approved changes become current." />
        <ul className="divide-y divide-zinc-100">
          {changes.map((ch) => (
            <li key={ch.id} className="space-y-2 px-5 py-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-medium">{ch.field}</span><StatusBadge status={ch.status} />
                <div className="flex gap-1">{ch.departments.map((d) => <DeptBadge key={d} dept={d} />)}</div>
              </div>
              <ValueDiff oldValue={ch.old_value} newValue={ch.new_value} />
              {ch.suggested_action && <p className="text-sm text-zinc-600">→ {ch.suggested_action}</p>}
              <UncertainNote change={ch} />
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
