import { History } from 'lucide-react';
import { requirePageUser } from '@/lib/auth';
import { listDecisions } from '@/lib/repo';
import { PageHeader, Card, EmptyState, StatusBadge, Avatar, fmtDate } from '@/components/ui';

export const metadata = { title: 'Audit log' };

export default async function AuditPage() {
  const user = await requirePageUser();
  const decisions = await listDecisions(user.org_id);
  return (
    <>
      <PageHeader title="Audit log" description="Every approval and rejection, permanently recorded." />
      <Card>
        {decisions.length === 0 ? <EmptyState icon={History} title="No decisions yet" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-zinc-100 text-left text-xs text-zinc-500">
                <th className="px-5 py-3 font-medium">When (IST)</th><th className="px-5 py-3 font-medium">Reviewer</th><th className="px-5 py-3 font-medium">Decision</th><th className="px-5 py-3 font-medium">Change</th><th className="px-5 py-3 font-medium">Comment</th>
              </tr></thead>
              <tbody className="divide-y divide-zinc-100">
                {decisions.map((d) => (
                  <tr key={d.id}>
                    <td className="whitespace-nowrap px-5 py-3 text-zinc-500">{fmtDate(d.created_at)}</td>
                    <td className="px-5 py-3"><span className="flex items-center gap-2"><Avatar name={d.reviewer_name} size="size-6" />{d.reviewer_name}</span></td>
                    <td className="px-5 py-3"><StatusBadge status={d.decision} /></td>
                    <td className="px-5 py-3"><div className="font-medium">{d.field}</div><div className="text-xs text-zinc-500">{d.project_name}: {d.old_value} → {d.new_value}</div></td>
                    <td className="px-5 py-3 text-zinc-600">{d.comment || <span className="text-zinc-300">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
