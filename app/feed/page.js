import Shell, { ChangeEvidence, Impact } from '@/components/Shell';
import { requirePageUser } from '@/lib/auth';
import { listChanges, listAlerts } from '@/lib/repo';
import { ROLE_DEPARTMENT } from '@/lib/policy';

export default async function FeedPage() {
  const user = await requirePageUser();
  const dept = ROLE_DEPARTMENT[user.role];
  const [approved, alerts] = await Promise.all([
    listChanges(user.org_id, { status: 'approved' }),
    listAlerts(user.org_id, dept || undefined),
  ]);
  return (
    <Shell user={user}>
      <h1>Approved changes &amp; alerts</h1>
      <div className="card">
        <h2>Alerts {dept ? `for ${dept}` : '(all departments)'}</h2>
        {alerts.length === 0 ? <p className="muted">No alerts yet.</p> : (
          <table><tbody>{alerts.map((a) => (
            <tr key={a.id}>
              <td style={{ width: 170 }} className="muted">{new Date(a.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
              <td><span className="badge">{a.department}</span></td>
              <td><b>{a.project_name}</b>: {a.message}</td>
            </tr>))}</tbody></table>
        )}
      </div>
      <div className="card">
        <h2>Approved change feed</h2>
        {approved.length === 0 ? <p className="muted">Nothing approved yet.</p> : (
          <table>
            <thead><tr><th>Project</th><th>Field</th><th>Old → New</th><th>Evidence</th><th>Impact</th></tr></thead>
            <tbody>{approved.map((c) => (
              <tr key={c.id}>
                <td>{c.project_name}</td>
                <td><b>{c.field}</b>{c.is_current && <div><span className="badge approved">current</span></div>}</td>
                <td>{c.old_value ?? '—'} → <b>{c.new_value ?? '—'}</b></td>
                <td><ChangeEvidence c={c} /></td>
                <td><Impact c={c} />{c.suggested_action && <div className="muted">{c.suggested_action}</div>}</td>
              </tr>))}</tbody>
          </table>
        )}
      </div>
    </Shell>
  );
}
