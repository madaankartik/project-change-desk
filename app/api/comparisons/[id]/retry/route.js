import { getCurrentUser } from '@/lib/auth';
import { getComparison, runComparison } from '@/lib/repo';
import { canRunComparison } from '@/lib/policy';
import { reply } from '@/lib/http';

export const maxDuration = 60;

export async function POST(req, { params }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return reply(req, { status: 401, error: 'Not logged in', redirectTo: '/login' });
  const comp = await getComparison(user.org_id, id);
  if (!comp) return reply(req, { status: 404, error: 'Comparison not found', redirectTo: '/projects' });
  const back = `/projects/${comp.project_id}`;
  if (!canRunComparison(user)) return reply(req, { status: 403, error: 'Only designers can retry comparisons', redirectTo: back });
  const result = await runComparison(user.org_id, comp.id);
  if (!result.ok) return reply(req, { status: 502, error: `Retry failed: ${result.error}`, redirectTo: back });
  return reply(req, { data: { changes: result.count, message: `AI found ${result.count} change(s)` }, redirectTo: back });
}
