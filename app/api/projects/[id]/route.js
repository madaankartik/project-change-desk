import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getProject, listVersions } from '@/lib/repo';

// GET /api/projects/:id — returns the project only if it belongs to the caller's organisation.
export async function GET(req, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });
  const { id } = await params;
  const project = await getProject(user.org_id, id);
  if (!project) return NextResponse.json({ error: 'Project not found in your organisation' }, { status: 404 });
  return NextResponse.json({ project, versions: await listVersions(user.org_id, project.id) });
}
