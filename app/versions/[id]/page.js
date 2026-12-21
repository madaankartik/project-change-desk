import { notFound } from 'next/navigation';
import Shell from '@/components/Shell';
import { requirePageUser } from '@/lib/auth';
import { getVersion } from '@/lib/repo';

export default async function VersionPage({ params }) {
  const user = await requirePageUser();
  const { id } = await params;
  const v = await getVersion(user.org_id, id);
  if (!v) notFound();
  return (
    <Shell user={user}>
      <p><a href={`/projects/${v.project_id}`}>← Back to project</a></p>
      <h1>Version {v.version_no} · {v.filename}</h1>
      <p className="muted">Uploaded by {v.uploader} at {new Date(v.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</p>
      <pre>{v.content}</pre>
    </Shell>
  );
}
