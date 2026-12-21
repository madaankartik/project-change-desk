import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { COOKIE_NAME, cookieOptions, createToken } from '@/lib/session';
import { isFormRequest } from '@/lib/http';

export async function POST(req) {
  const body = isFormRequest(req) ? Object.fromEntries(await req.formData()) : await req.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  const { rows } = await query('SELECT id, password_hash FROM users WHERE email = $1', [email]);
  const user = rows[0];
  const ok = user && (await bcrypt.compare(password, user.password_hash));

  if (!ok) {
    if (isFormRequest(req)) return NextResponse.redirect(new URL('/login?error=Invalid email or password', req.url), 303);
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }
  const res = isFormRequest(req)
    ? NextResponse.redirect(new URL('/projects', req.url), 303)
    : NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, createToken(user.id), cookieOptions);
  return res;
}
