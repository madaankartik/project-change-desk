import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { query } from './db.js';
import { COOKIE_NAME, verifyToken } from './session.js';

// Loads the logged-in user together with their organisation, or null.
export async function getCurrentUser() {
  const store = await cookies();
  const data = verifyToken(store.get(COOKIE_NAME)?.value);
  if (!data) return null;
  const { rows } = await query(
    `SELECT u.id, u.org_id, u.email, u.name, u.role,
            o.id AS o_id, o.slug AS o_slug, o.name AS o_name, o.settings AS o_settings
       FROM users u JOIN organizations o ON o.id = u.org_id
      WHERE u.id = $1`,
    [data.uid],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    id: r.id, org_id: r.org_id, email: r.email, name: r.name, role: r.role,
    org: { id: r.o_id, slug: r.o_slug, name: r.o_name, settings: r.o_settings || {} },
  };
}

// For pages: redirect to /login when not signed in.
export async function requirePageUser() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}
