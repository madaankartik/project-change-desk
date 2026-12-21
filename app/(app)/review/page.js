import Link from 'next/link';
import { Inbox, Lock, Sparkles } from 'lucide-react';
import { requirePageUser } from '@/lib/auth';
import { listChanges, listProjects } from '@/lib/repo';
import { canApprove } from '@/lib/policy';
import { PageHeader, Card, EmptyState, StatusBadge, DeptBadge, ValueDiff, Evidence, UncertainNote, Avatar, timeAgo, fmtDate } from '@/components/ui';
import DecisionActions from '@/components/DecisionActions';

export const metadata = { title: 'Review queue' };
const STATUSES = ['pending', 'approved', 'rejected'];

export default async function ReviewPage({ searchParams }) {
  const user = await requirePageUser();
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status) ? sp.status : 'pending';
  const projectId = Number(sp.project) || undefined;
  const [changes, projects] = await Promise.all([listChanges(user.org_id, { status, projectId }), listProjects(user.org_id)]);
  const reviewer = canApprove(user, user.org);
  const qs = (s) => `/review?status=${s}${projectId ? `&project=${projectId}` : ''}`;

  return (
    <>
      <PageHeader title="Review queue" description="AI-detected changes. Only approved changes become current and reach the change feed." />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-1">
          {STATUSES.map((s) => (
            <Link key={s} href={qs(s)} className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize transition ${status === s ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:text-zinc-900'}`}>{s}</Link>
          ))}
        </div>
        <form className="flex items-center gap-2">
          <input type="hidden" name="status" value={status} />
          <select name="project" defaultValue={projectId || ''} className="input h-9 w-56">
            <option value="">All projects</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button className="btn-secondary">Filter</button>
        </form>
      </div>

      {!reviewer && status === 'pending' && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-600"><Lock className="size-4" />You can view the queue, but only reviewers can approve or reject changes.</div>
      )}

      {changes.length === 0 ? (
        <Card><EmptyState icon={status === 'pending' ? Inbox : Sparkles} title={`No ${status} changes`} description={status === 'pending' ? 'Run an AI comparison on a project to detect changes.' : undefined} /></Card>
      ) : (
        <div className="space-y-4">
          {changes.map((c) => (
            <Card key={c.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{c.field}</h3><StatusBadge status={c.status} />
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500"><Link href={`/projects/${c.project_id}`} className="hover:underline">{c.project_name}</Link> · detected {timeAgo(c.created_at)} · <Link href={`/comparisons/${c.comparison_id}`} className="hover:underline">comparison #{c.comparison_id}</Link></p>
                </div>
                {reviewer && c.status === 'pending' && (
                  <DecisionActions changeId={c.id} field={c.field} requireCommentOnReject={!!user.org.settings?.approval?.requireCommentOnReject} />
                )}
              </div>
              <div className="mt-4 space-y-3">
                <ValueDiff oldValue={c.old_value} newValue={c.new_value} />
                <Evidence change={c} />
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-zinc-500">Impact:</span>{c.departments.map((d) => <DeptBadge key={d} dept={d} />)}
                  {c.suggested_action && <span className="text-zinc-600">· {c.suggested_action}</span>}
                </div>
                <UncertainNote change={c} />
                {c.decision && (
                  <div className="flex items-center gap-2 rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-600">
                    <Avatar name={c.reviewer_name} size="size-6" />
                    <span><b className="font-medium text-zinc-800">{c.reviewer_name}</b> {c.decision} this · {fmtDate(c.decided_at)} IST{c.decision_comment && <> — “{c.decision_comment}”</>}</span>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
