import { after } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getComparison, runComparison } from '@/lib/repo';
import { query } from '@/lib/db';
import { canRunComparison } from '@/lib/policy';
import { reply } from '@/lib/http';

export const maxDuration = 60;

export async function POST(req, { params }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return reply(req, { status: 401, error: 'Not logged in', redirectTo: '/login' });
  const comp = await getComparison(user.org_id, id);
  if (!comp) return reply(req, { status: 404, error: 'Comparison not found', redirectTo: '/projects' });
  const back = `/projects/${comp.project_id}?tab=comparisons`;
  if (!canRunComparison(user)) return reply(req, { status: 403, error: 'Only designers can retry comparisons', redirectTo: back });
  if (comp.status === 'done') return reply(req, { status: 409, error: 'Comparison already finished', redirectTo: back });
  // mark as queued right away so the UI shows progress, then run in the background
  await query(`UPDATE comparisons SET status = 'pending', error = NULL, updated_at = now() WHERE id = $1 AND org_id = $2 AND status = 'failed'`, [comp.id, user.org_id]);
  after(() => runComparison(user.org_id, comp.id));
  return reply(req, { status: 202, data: { comparison_id: comp.id, message: 'Retry started' }, redirectTo: back });
}
