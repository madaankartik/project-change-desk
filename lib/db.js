import pg from 'pg';

// One pool per server instance (reused across hot reloads in dev).
const globalForPg = globalThis;

export function getPool() {
  if (!globalForPg.__pcdPool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    const isLocal = /localhost|127\.0\.0\.1/.test(url);
    globalForPg.__pcdPool = new pg.Pool({
      connectionString: url,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return globalForPg.__pcdPool;
}

export async function query(text, params) {
  return getPool().query(text, params);
}

// Run fn(client) inside a transaction.
export async function tx(fn) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
