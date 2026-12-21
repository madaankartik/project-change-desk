import Link from 'next/link';
import { Bell } from 'lucide-react';
import { requirePageUser } from '@/lib/auth';
import { listAlerts } from '@/lib/repo';
import { ROLE_DEPARTMENT } from '@/lib/policy';
import { PageHeader, Card, EmptyState, DeptBadge, ValueDiff, timeAgo } from '@/components/ui';
import MarkAllRead from '@/components/MarkAllRead';

export const metadata = { title: 'Alerts' };

export default async function AlertsPage() {
  const user = await requirePageUser();
  const dept = ROLE_DEPARTMENT[user.role];
  const alerts = await listAlerts(user.org_id, user.id, dept);
  const unread = alerts.filter((a) => !a.is_read).length;
  return (
    <>
      <PageHeader title="Alerts" description={dept ? `Approved changes that affect ${dept}.` : 'Approved-change alerts for all departments.'}
        actions={unread > 0 && <MarkAllRead />} />
      {alerts.length === 0 ? <Card><EmptyState icon={Bell} title="No alerts yet" description="You’ll be alerted when a change affecting your department is approved." /></Card> : (
        <Card>
          <ul className="divide-y divide-zinc-100">
            {alerts.map((a) => (
              <li key={a.id} className={`flex gap-4 px-5 py-4 ${a.is_read ? '' : 'bg-brand-soft/60'}`}>
                <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: a.is_read ? 'transparent' : 'var(--brand)' }} />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-medium">{a.field} changed</span><DeptBadge dept={a.department} />
                    <span className="text-xs text-zinc-500"><Link href={`/projects/${a.project_id}`} className="hover:underline">{a.project_name}</Link> · {timeAgo(a.created_at)}</span>
                  </div>
                  <ValueDiff oldValue={a.old_value} newValue={a.new_value} />
                  <p className="text-sm text-zinc-600">{a.message.split('". ').slice(1).join('". ') || a.message}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
