import Link from 'next/link';
import { Rss } from 'lucide-react';
import { requirePageUser } from '@/lib/auth';
import { listChanges } from '@/lib/repo';
import { PageHeader, Card, EmptyState, DeptBadge, ValueDiff, Badge, fmtDate } from '@/components/ui';

export const metadata = { title: 'Change feed' };

export default async function FeedPage() {
  const user = await requirePageUser();
  const approved = await listChanges(user.org_id, { status: 'approved' });
  return (
    <>
      <PageHeader title="Change feed" description="Approved changes only — safe to use in sales and marketing material." />
      {approved.length === 0 ? <Card><EmptyState icon={Rss} title="Nothing approved yet" description="Approved changes will appear here." /></Card> : (
        <Card>
          <ul className="divide-y divide-zinc-100">
            {approved.map((c) => (
              <li key={c.id} className="grid gap-3 px-5 py-4 md:grid-cols-[1fr_auto] md:items-center">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{c.field}</span>
                    {c.is_current ? <Badge tone="green">Current</Badge> : <Badge>Superseded</Badge>}
                    <span className="text-xs text-zinc-500"><Link href={`/projects/${c.project_id}`} className="hover:underline">{c.project_name}</Link> · approved by {c.reviewer_name} · {fmtDate(c.decided_at)} IST</span>
                  </div>
                  <ValueDiff oldValue={c.old_value} newValue={c.new_value} />
                  {c.suggested_action && <p className="text-sm text-zinc-600">→ {c.suggested_action}</p>}
                </div>
                <div className="flex gap-1">{c.departments.map((d) => <DeptBadge key={d} dept={d} />)}</div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
