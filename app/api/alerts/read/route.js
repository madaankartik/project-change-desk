import { getCurrentUser } from '@/lib/auth';
import { markAlertsRead } from '@/lib/repo';
import { ROLE_DEPARTMENT } from '@/lib/policy';
import { reply } from '@/lib/http';

export async function POST(req) {
  const user = await getCurrentUser();
  if (!user) return reply(req, { status: 401, error: 'Not logged in', redirectTo: '/login' });
  await markAlertsRead(user.org_id, user.id, ROLE_DEPARTMENT[user.role]);
  return reply(req, { data: { message: 'All alerts marked as read' }, redirectTo: '/alerts' });
}
