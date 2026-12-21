import { notFound } from 'next/navigation';
import Shell, { ChangeEvidence, Impact } from '@/components/Shell';
import { requirePageUser } from '@/lib/auth';
import { getProject, listVersions, listComparisons, listChanges } from '@/lib/repo';
import { canUpload, canRunComparison } from '@/lib/policy';

const fmt = (d) => new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

export default async function ProjectPage({ params, searchParams }) {
  const user = await requirePageUser();
  const { id } = await params;
  const project = await getProject(user.org_id, id); // org-scoped: other orgs' projects return null
  if (!project) notFound();

  const [versions, comparisons, changes] = await Promise.all([
    listVersions(user.org_id, project.id),
    listComparisons(user.org_id, project.id),
    listChanges(user.org_id, { projectId: project.id }),
  ]);
  const [latest, previous] = versions;

  return (
    <Shell user={user} flash={await searchParams}>
      <h1>{project.name}</h1>

      {canUpload(user) && (
        <div className="card">
          <h2>Upload a new version</h2>
          <form action={`/api/projects/${project.id}/versions`} method="post" encType="multipart/form-data" className="row">
            <input type="file" name="file" accept=".txt,.pdf" required />
            <button>Upload</button>
            <span className="muted">.txt or text-based .pdf, max 1 MB. Earlier versions are kept.</span>
          </form>
        </div>
      )}

      <div className="card">
        <h2>Versions</h2>
        {versions.length === 0 ? <p className="muted">No versions uploaded yet.</p> : (
          <table>
            <thead><tr><th>Version</th><th>File</th><th>Uploaded by</th><th>When (IST)</th></tr></thead>
            <tbody>
              {versions.map((v) => (
                <tr key={v.id}>
                  <td><a href={`/versions/${v.id}`}>v{v.version_no}</a></td>
                  <td>{v.filename}</td><td>{v.uploader}</td><td>{fmt(v.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {canRunComparison(user) && versions.length >= 2 && (
        <div className="card">
          <h2>Run AI comparison</h2>
          <form action={`/api/projects/${project.id}/compare`} method="post" className="row">
            <label>Old <select name="from_version_id" defaultValue={previous.id}>
              {versions.map((v) => <option key={v.id} value={v.id}>v{v.version_no}</option>)}
            </select></label>
            <label>New <select name="to_version_id" defaultValue={latest.id}>
              {versions.map((v) => <option key={v.id} value={v.id}>v{v.version_no}</option>)}
            </select></label>
            <button>Compare with AI</button>
          </form>
        </div>
      )}

      <div className="card">
        <h2>AI comparison runs</h2>
        {comparisons.length === 0 ? <p className="muted">None yet.</p> : (
          <table>
            <thead><tr><th>#</th><th>Versions</th><th>Status</th><th>Changes</th><th>Model</th><th></th></tr></thead>
            <tbody>
              {comparisons.map((c) => (
                <tr key={c.id}>
                  <td>{c.id}</td><td>v{c.from_no} → v{c.to_no}</td>
                  <td><span className={`badge ${c.status}`}>{c.status}</span>{c.error && <div className="muted">{c.error}</div>}</td>
                  <td>{c.change_count}</td><td className="muted">{c.model || '—'}</td>
                  <td>{c.status === 'failed' && canRunComparison(user) && (
                    <form action={`/api/comparisons/${c.id}/retry`} method="post"><button>Retry</button></form>
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2>Changes for this project</h2>
        {changes.length === 0 ? <p className="muted">No changes detected yet.</p> : (
          <table>
            <thead><tr><th>Field</th><th>Old → New</th><th>Evidence</th><th>Impact</th><th>Status</th></tr></thead>
            <tbody>
              {changes.map((c) => (
                <tr key={c.id}>
                  <td><b>{c.field}</b>{c.is_current && <div><span className="badge approved">current</span></div>}</td>
                  <td>{c.old_value ?? '—'} → <b>{c.new_value ?? '—'}</b></td>
                  <td><ChangeEvidence c={c} /></td>
                  <td><Impact c={c} /></td>
                  <td><span className={`badge ${c.status}`}>{c.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Shell>
  );
}
