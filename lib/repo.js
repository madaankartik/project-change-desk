// Data access. EVERY read takes the caller's orgId and filters on it, so a user can never
// load another organisation's rows even with a guessed id.
import { query, tx } from './db.js';
import { compareWithAI } from './ai.js';
import { parseChanges } from './changes.js';
import { checkDecision } from './policy.js';

export async function listProjects(orgId) {
  const { rows } = await query(
    `SELECT p.*, (SELECT count(*) FROM document_versions v WHERE v.project_id = p.id)::int AS version_count
       FROM projects p WHERE p.org_id = $1 ORDER BY p.id`, [orgId]);
  return rows;
}

export async function getProject(orgId, projectId) {
  const { rows } = await query('SELECT * FROM projects WHERE id = $1 AND org_id = $2', [Number(projectId) || 0, orgId]);
  return rows[0] || null;
}

export async function listVersions(orgId, projectId) {
  const { rows } = await query(
    `SELECT v.id, v.version_no, v.filename, v.created_at, u.name AS uploader, length(v.content) AS chars
       FROM document_versions v JOIN users u ON u.id = v.uploaded_by
      WHERE v.project_id = $1 AND v.org_id = $2 ORDER BY v.version_no DESC`, [projectId, orgId]);
  return rows;
}

export async function getVersion(orgId, versionId) {
  const { rows } = await query(
    `SELECT v.*, u.name AS uploader FROM document_versions v JOIN users u ON u.id = v.uploaded_by
      WHERE v.id = $1 AND v.org_id = $2`, [Number(versionId) || 0, orgId]);
  return rows[0] || null;
}

export async function addVersion({ orgId, projectId, userId, filename, content }) {
  return tx(async (c) => {
    // lock the project row so two uploads can't get the same version number
    await c.query('SELECT id FROM projects WHERE id = $1 AND org_id = $2 FOR UPDATE', [projectId, orgId]);
    const { rows: [{ next }] } = await c.query(
      'SELECT COALESCE(MAX(version_no), 0) + 1 AS next FROM document_versions WHERE project_id = $1', [projectId]);
    const { rows } = await c.query(
      `INSERT INTO document_versions (org_id, project_id, version_no, filename, content, uploaded_by)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, version_no`,
      [orgId, projectId, next, filename, content, userId]);
    return rows[0];
  });
}

export async function listComparisons(orgId, projectId) {
  const { rows } = await query(
    `SELECT c.*, fv.version_no AS from_no, tv.version_no AS to_no,
            (SELECT count(*) FROM changes ch WHERE ch.comparison_id = c.id)::int AS change_count
       FROM comparisons c
       JOIN document_versions fv ON fv.id = c.from_version_id
       JOIN document_versions tv ON tv.id = c.to_version_id
      WHERE c.project_id = $1 AND c.org_id = $2 ORDER BY c.id DESC`, [projectId, orgId]);
  return rows;
}

export async function aiRunsToday(orgId) {
  const { rows } = await query(
    `SELECT COALESCE(SUM(attempts),0)::int AS n FROM comparisons WHERE org_id = $1 AND updated_at > now() - interval '1 day'`, [orgId]);
  return rows[0].n;
}

export async function createComparison({ orgId, projectId, userId, fromId, toId }) {
  const { rows } = await query(
    `INSERT INTO comparisons (org_id, project_id, from_version_id, to_version_id, created_by)
     SELECT $1, $2, f.id, t.id, $5
       FROM document_versions f, document_versions t
      WHERE f.id = $3 AND t.id = $4 AND f.project_id = $2 AND t.project_id = $2 AND f.org_id = $1 AND t.org_id = $1
     RETURNING id`, [orgId, projectId, fromId, toId, userId]);
  return rows[0] || null;
}

// Runs (or re-runs) the AI for a comparison. On any failure the comparison is marked
// 'failed' with the error and can be retried; nothing else is touched.
export async function runComparison(orgId, comparisonId) {
  const { rows } = await query(
    `UPDATE comparisons SET status = 'running', attempts = attempts + 1, error = NULL, updated_at = now()
      WHERE id = $1 AND org_id = $2 AND status IN ('pending','failed') RETURNING *`, [comparisonId, orgId]);
  const comp = rows[0];
  if (!comp) return { ok: false, error: 'Comparison not found or already processed' };

  try {
    const [{ rows: [oldV] }, { rows: [newV] }] = await Promise.all([
      query('SELECT content FROM document_versions WHERE id = $1 AND org_id = $2', [comp.from_version_id, orgId]),
      query('SELECT content FROM document_versions WHERE id = $1 AND org_id = $2', [comp.to_version_id, orgId]),
    ]);
    const { raw, model } = await compareWithAI(oldV.content, newV.content);
    const changes = parseChanges(raw, oldV.content, newV.content);

    await tx(async (c) => {
      for (const ch of changes) {
        await c.query(
          `INSERT INTO changes (org_id, project_id, comparison_id, field, old_value, new_value, evidence_old,
                                evidence_new, departments, suggested_action, uncertain, uncertainty_note)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
          [orgId, comp.project_id, comp.id, ch.field, ch.old_value, ch.new_value, ch.evidence_old,
           ch.evidence_new, ch.departments, ch.suggested_action, ch.uncertain, ch.uncertainty_note]);
      }
      await c.query(
        `UPDATE comparisons SET status = 'done', raw_response = $2, model = $3, updated_at = now() WHERE id = $1`,
        [comp.id, raw.slice(0, 20000), model]);
    });
    return { ok: true, count: changes.length };
  } catch (err) {
    console.error(`[comparison ${comparisonId}] failed:`, err.message);
    await query(`UPDATE comparisons SET status = 'failed', error = $2, updated_at = now() WHERE id = $1`,
      [comparisonId, String(err.message).slice(0, 500)]);
    return { ok: false, error: err.message };
  }
}

export async function getComparison(orgId, id) {
  const { rows } = await query('SELECT * FROM comparisons WHERE id = $1 AND org_id = $2', [Number(id) || 0, orgId]);
  return rows[0] || null;
}

export async function listChanges(orgId, { status, projectId } = {}) {
  const params = [orgId];
  let where = 'ch.org_id = $1';
  if (status) { params.push(status); where += ` AND ch.status = $${params.length}`; }
  if (projectId) { params.push(projectId); where += ` AND ch.project_id = $${params.length}`; }
  const { rows } = await query(
    `SELECT ch.*, p.name AS project_name,
            d.decision, d.comment AS decision_comment, d.created_at AS decided_at, ru.name AS reviewer_name
       FROM changes ch
       JOIN projects p ON p.id = ch.project_id
       LEFT JOIN LATERAL (SELECT * FROM change_decisions x WHERE x.change_id = ch.id ORDER BY x.id DESC LIMIT 1) d ON true
       LEFT JOIN users ru ON ru.id = d.reviewer_id
      WHERE ${where} ORDER BY ch.id DESC`, params);
  return rows;
}

export async function listDecisions(orgId) {
  const { rows } = await query(
    `SELECT d.*, ch.field, ch.old_value, ch.new_value, u.name AS reviewer_name, p.name AS project_name
       FROM change_decisions d
       JOIN changes ch ON ch.id = d.change_id
       JOIN users u ON u.id = d.reviewer_id
       JOIN projects p ON p.id = ch.project_id
      WHERE d.org_id = $1 ORDER BY d.id DESC LIMIT 100`, [orgId]);
  return rows;
}

// Approve / reject. Permission + state are re-checked inside the transaction with a row lock,
// so a change can't be decided twice or by the wrong user, whatever the client sends.
export async function decideChange({ user, changeId, decision, comment }) {
  return tx(async (c) => {
    const { rows } = await c.query('SELECT * FROM changes WHERE id = $1 AND org_id = $2 FOR UPDATE',
      [Number(changeId) || 0, user.org_id]);
    const change = rows[0];
    const denied = checkDecision({ user, org: user.org, change, decision, comment });
    if (denied) return denied;

    await c.query(
      `INSERT INTO change_decisions (org_id, change_id, reviewer_id, decision, comment) VALUES ($1,$2,$3,$4,$5)`,
      [user.org_id, change.id, user.id, decision, String(comment || '').slice(0, 1000) || null]);

    if (decision === 'approved') {
      // the newest approved value for this field becomes the current one
      await c.query(
        `UPDATE changes SET is_current = false WHERE org_id = $1 AND project_id = $2 AND lower(field) = lower($3)`,
        [user.org_id, change.project_id, change.field]);
      await c.query(`UPDATE changes SET status = 'approved', is_current = true WHERE id = $1`, [change.id]);
      for (const dept of change.departments) {
        await c.query(
          `INSERT INTO alerts (org_id, change_id, department, message) VALUES ($1,$2,$3,$4)`,
          [user.org_id, change.id, dept,
           `${change.field} changed from "${change.old_value ?? '—'}" to "${change.new_value ?? '—'}". ${change.suggested_action ?? ''}`.trim()]);
      }
    } else {
      await c.query(`UPDATE changes SET status = 'rejected' WHERE id = $1`, [change.id]);
    }
    return null;
  });
}

export async function listAlerts(orgId, department) {
  const params = [orgId];
  let where = 'a.org_id = $1';
  if (department) { params.push(department); where += ' AND a.department = $2'; }
  const { rows } = await query(
    `SELECT a.*, p.name AS project_name FROM alerts a
       JOIN changes ch ON ch.id = a.change_id JOIN projects p ON p.id = ch.project_id
      WHERE ${where} ORDER BY a.id DESC LIMIT 100`, params);
  return rows;
}
