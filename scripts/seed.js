// Seeds every org config in config/orgs (Alpha and Beta).
import './env.js';
import fs from 'node:fs';
import path from 'node:path';
import { getPool } from '../lib/db.js';
import { onboardOrg } from './onboard-lib.js';

const pw = process.env.SEED_PASSWORD;
if (!pw) { console.error('Set SEED_PASSWORD in .env first'); process.exit(1); }
const pool = getPool();
const dir = path.resolve('config/orgs');
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  const cfg = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const id = await onboardOrg(pool, cfg, pw);
  console.log(`seeded ${cfg.slug} (org ${id})`);
}
await pool.end();
