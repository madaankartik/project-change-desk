import Shell, { ChangeEvidence, Impact } from '@/components/Shell';
import { requirePageUser } from '@/lib/auth';
import { listChanges, listDecisions } from '@/lib/repo';
import { canApprove } from '@/lib/policy';

export default async function ReviewPage({ searchParams }) {
  const user = await requirePageUser();
  const sp = await searchParams;
  const status = ['pending', 'approved', 'rejected'].includes(sp.status) ? sp.status : 'pending';
  const [changes, decisions] = await Promise.all([listChanges(user.org_id, { status }), listDecisions(user.org_id)]);
  const reviewer = canApprove(user, user.org);

  return (
    <Shell user={user} flash={sp}>
      <h1>Review changes</h1>
      <form className="row" style={{ marginBottom: 12 }}>
        <label>Status <select name="status" defaultValue={status}>
          <option value="pending">pending</option><option value="approved">approved</option><option value="rejected">rejected</option>
        </select></label>
        <button className="secondary">Filter</button>
      </form>
      {!reviewer && <p className="muted">You can view changes, but only reviewers can approve or reject them.</p>}
      {changes.length === 0 && <div className="card muted">No {status} changes.</div>}
      {changes.map((c) => (
        <div className="card" key={c.id}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2>{c.project_name}: {c.field}</h2><span className={`badge ${c.status}`}>{c.status}</span>
          </div>
          <p>{c.old_value ?? '—'} → <b>{c.new_value ?? '—'}</b></p>
          <ChangeEvidence c={c} />
          <p><Impact c={c} /></p>
          {c.suggested_action && <p><b>Suggested action:</b> {c.suggested_action}</p>}
          {c.decision && <p className="muted">{c.decision} by {c.reviewer_name}{c.decision_comment ? ` — “${c.decision_comment}”` : ''}</p>}
          {reviewer && c.status === 'pending' && (
            <form action={`/api/changes/${c.id}/decision`} method="post">
              <textarea name="comment" rows={2} placeholder="Comment (required when rejecting)" />
              <div className="row" style={{ marginTop: 8 }}>
                <button className="ok" name="decision" value="approved">Approve</button>
                <button className="danger" name="decision" value="rejected">Reject</button>
              </div>
            </form>
          )}
        </div>
      ))}
      <div className="card">
        <h2>Decision history</h2>
        {decisions.length === 0 ? <p className="muted">No decisions yet.</p> : (
          <table>
            <thead><tr><th>When (IST)</th><th>Change</th><th>Decision</th><th>By</th><th>Comment</th></tr></thead>
            <tbody>{decisions.map((d) => (
              <tr key={d.id}>
                <td>{new Date(d.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
                <td>{d.project_name}: {d.field} ({d.old_value} → {d.new_value})</td>
                <td><span className={`badge ${d.decision}`}>{d.decision}</span></td><td>{d.reviewer_name}</td><td>{d.comment}</td>
              </tr>))}
            </tbody>
          </table>
        )}
      </div>
    </Shell>
  );
}
