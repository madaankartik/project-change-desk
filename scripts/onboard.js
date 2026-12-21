// Usage: npm run onboard -- config/orgs/beta.json
import './env.js';
import fs from 'node:fs';
import { getPool } from '../lib/db.js';
import { onboardOrg } from './onboard-lib.js';

const file = process.argv[2];
if (!file) { console.error('usage: npm run onboard -- <config.json>'); process.exit(1); }
const cfg = JSON.parse(fs.readFileSync(file, 'utf8'));
const pool = getPool();
const id = await onboardOrg(pool, cfg, process.env.SEED_PASSWORD);
console.log(`onboarded "${cfg.name}" (org id ${id}) with ${cfg.users?.length || 0} users`);
await pool.end();
