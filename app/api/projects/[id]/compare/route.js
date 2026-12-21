import { getCurrentUser } from '@/lib/auth';
import { getProject, createComparison, runComparison, aiRunsToday } from '@/lib/repo';
import { canRunComparison } from '@/lib/policy';
import { isFormRequest, reply } from '@/lib/http';

export const maxDuration = 60;

// POST /api/projects/:id/compare  { from_version_id, to_version_id } — designers only.
export async function POST(req, { params }) {
  const { id } = await params;
  const back = `/projects/${id}`;
  const user = await getCurrentUser();
  if (!user) return reply(req, { status: 401, error: 'Not logged in', redirectTo: '/login' });
  const project = await getProject(user.org_id, id);
  if (!project) return reply(req, { status: 404, error: 'Project not found', redirectTo: '/projects' });
  if (!canRunComparison(user)) return reply(req, { status: 403, error: 'Only designers can run comparisons', redirectTo: back });

  const body = isFormRequest(req) ? Object.fromEntries(await req.formData()) : await req.json().catch(() => ({}));
  const fromId = Number(body.from_version_id), toId = Number(body.to_version_id);
  if (!fromId || !toId || fromId === toId) return reply(req, { status: 400, error: 'Pick two different versions', redirectTo: back });

  const limit = user.org.settings?.limits?.maxAiRunsPerDay ?? 50;
  if ((await aiRunsToday(user.org_id)) >= limit) {
    return reply(req, { status: 429, error: `Daily AI limit (${limit}) reached for your organisation`, redirectTo: back });
  }

  const comp = await createComparison({ orgId: user.org_id, projectId: project.id, userId: user.id, fromId, toId });
  if (!comp) return reply(req, { status: 400, error: 'Versions not found in this project', redirectTo: back });

  const result = await runComparison(user.org_id, comp.id);
  if (!result.ok) {
    return reply(req, { status: 502, error: `AI comparison failed: ${result.error}. It is saved — press Retry.`, redirectTo: back });
  }
  return reply(req, { status: 201, data: { comparison_id: comp.id, changes: result.count, message: `AI found ${result.count} change(s); they are pending review` }, redirectTo: back });
}
