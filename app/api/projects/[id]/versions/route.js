import { getCurrentUser } from '@/lib/auth';
import { getProject, addVersion } from '@/lib/repo';
import { canUpload } from '@/lib/policy';
import { extractText } from '@/lib/files';
import { reply } from '@/lib/http';

// POST /api/projects/:id/versions (multipart, field "file") — designers only.
export async function POST(req, { params }) {
  const { id } = await params;
  const back = `/projects/${id}?tab=versions`;
  const user = await getCurrentUser();
  if (!user) return reply(req, { status: 401, error: 'Not logged in', redirectTo: '/login' });
  const project = await getProject(user.org_id, id);
  if (!project) return reply(req, { status: 404, error: 'Project not found', redirectTo: '/projects' });
  if (!canUpload(user)) return reply(req, { status: 403, error: 'Only designers can upload versions', redirectTo: back });

  let content, file;
  try {
    const form = await req.formData();
    file = form.get('file');
    content = await extractText(file);
  } catch (err) {
    return reply(req, { status: 400, error: err.message, redirectTo: back });
  }
  const v = await addVersion({ orgId: user.org_id, projectId: project.id, userId: user.id, filename: file.name, content });
  return reply(req, { status: 201, data: { ...v, message: `Uploaded as version ${v.version_no}` }, redirectTo: back });
}
