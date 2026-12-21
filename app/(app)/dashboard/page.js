import Link from 'next/link';
import { ClipboardCheck, CheckCircle2, Bell, FolderKanban, Upload, Sparkles, Gavel, ArrowRight, Inbox } from 'lucide-react';
import { requirePageUser } from '@/lib/auth';
import { dashboardStats, recentActivity, listChanges } from '@/lib/repo';
import { ROLE_DEPARTMENT } from '@/lib/policy';
import { PageHeader, Stat, Card, CardHeader, EmptyState, ValueDiff, DeptBadge, timeAgo } from '@/components/ui';

export const metadata = { title: 'Dashboard' };
const KIND_ICON = { upload: Upload, compare: Sparkles, decision: Gavel };

export default async function Dashboard() {
  const user = await requirePageUser();
  const [stats, activity, pending] = await Promise.all([
    dashboardStats(user.org_id, user.id, ROLE_DEPARTMENT[user.role]),
    recentActivity(user.org_id, 8),
    listChanges(user.org_id, { status: 'pending', limit: 4 }),
  ]);
  const first = user.name;

  return (
    <>
      <PageHeader eyebrow={user.org.name} title={`Welcome back, ${first}`} description="Here’s what’s happening across your projects." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Pending review" value={stats.pending} icon={ClipboardCheck} tone="amber" hint="Changes awaiting a reviewer" />
        <Stat label="Approved changes" value={stats.approved} icon={CheckCircle2} tone="green" hint={`${stats.rejected} rejected`} />
        <Stat label="Unread alerts" value={stats.unread_alerts} icon={Bell} tone="violet" hint={ROLE_DEPARTMENT[user.role] ? `For ${ROLE_DEPARTMENT[user.role]}` : 'All departments'} />
        <Stat label="Projects" value={stats.projects} icon={FolderKanban} tone="brand" hint={`${stats.versions} document versions`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Waiting for review" description="Most recent AI-detected changes" actions={<Link href="/review" className="btn-ghost h-8 text-xs">View all <ArrowRight className="size-3.5" /></Link>} />
          {pending.length === 0 ? (
            <EmptyState icon={Inbox} title="All caught up" description="No changes are waiting for review." />
          ) : (
            <ul className="divide-y divide-zinc-100">
              {pending.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{c.field}</div>
                    <div className="text-xs text-zinc-500">{c.project_name} · {timeAgo(c.created_at)}</div>
                  </div>
                  <ValueDiff oldValue={c.old_value} newValue={c.new_value} />
                  <div className="flex gap-1">{c.departments.map((d) => <DeptBadge key={d} dept={d} />)}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Recent activity" />
          {activity.length === 0 ? (
            <EmptyState icon={Sparkles} title="No activity yet" description="Uploads, AI runs and decisions will show up here." />
          ) : (
            <ol className="px-5 py-4">
              {activity.map((a, i) => {
                const Icon = KIND_ICON[a.kind];
                return (
                  <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
                    {i < activity.length - 1 && <span className="absolute left-[13px] top-7 h-[calc(100%-20px)] w-px bg-zinc-200" />}
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-zinc-100"><Icon className="size-3.5 text-zinc-600" /></span>
                    <div className="min-w-0 text-sm">
                      <p><span className="font-medium">{a.actor}</span> <span className="text-zinc-600">{a.text}</span></p>
                      <p className="text-xs text-zinc-500"><Link href={`/projects/${a.project_id}`} className="hover:underline">{a.project}</Link> · {timeAgo(a.at)}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}
