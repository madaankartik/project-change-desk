// Creates or updates an organisation (settings, projects, users) from a JSON config.
// This is how a new client is onboarded: same codebase, new config row.
import bcrypt from 'bcryptjs';

const ROLES = ['designer', 'reviewer', 'marketing', 'sales'];

export async function onboardOrg(pool, cfg, password) {
  if (!cfg.slug || !cfg.name) throw new Error('config needs slug and name');
  const settings = { branding: cfg.branding || {}, approval: cfg.approval || {}, limits: cfg.limits || {} };
  const { rows: [org] } = await pool.query(
    `INSERT INTO organizations (slug, name, settings) VALUES ($1,$2,$3)
     ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, settings = EXCLUDED.settings RETURNING id`,
    [cfg.slug, cfg.name, settings]);

  for (const p of cfg.projects || []) {
    await pool.query('INSERT INTO projects (org_id, name) VALUES ($1,$2) ON CONFLICT (org_id, name) DO NOTHING', [org.id, p]);
  }
  const hash = password ? await bcrypt.hash(password, 10) : null;
  for (const u of cfg.users || []) {
    if (!ROLES.includes(u.role)) throw new Error(`bad role ${u.role}`);
    if (!hash) throw new Error('SEED_PASSWORD (or --password) is required to create users');
    await pool.query(
      `INSERT INTO users (org_id, email, name, role, password_hash) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role, password_hash = EXCLUDED.password_hash
       WHERE users.org_id = EXCLUDED.org_id`,
      [org.id, u.email.toLowerCase(), u.name, u.role, hash]);
  }
  return org.id;
}
