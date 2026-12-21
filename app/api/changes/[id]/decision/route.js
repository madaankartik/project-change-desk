import { getCurrentUser } from '@/lib/auth';
import { decideChange } from '@/lib/repo';
import { isFormRequest, reply } from '@/lib/http';

// POST /api/changes/:id/decision  { decision: "approved"|"rejected", comment }
// All checks (org, reviewer role, still pending, comment rule) happen server-side in decideChange.
export async function POST(req, { params }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return reply(req, { status: 401, error: 'Not logged in', redirectTo: '/login' });
  const body = isFormRequest(req) ? Object.fromEntries(await req.formData()) : await req.json().catch(() => ({}));
  const denied = await decideChange({ user, changeId: id, decision: body.decision, comment: body.comment });
  if (denied) return reply(req, { status: denied.status, error: denied.error, redirectTo: '/review' });
  return reply(req, { data: { message: `Change ${body.decision}` }, redirectTo: '/review' });
}
