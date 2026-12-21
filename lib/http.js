import { NextResponse } from 'next/server';

// HTML forms get a redirect back with a message; API clients (curl, fetch) get JSON + status code.
export function isFormRequest(req) {
  const ct = req.headers.get('content-type') || '';
  return ct.includes('application/x-www-form-urlencoded') || ct.includes('multipart/form-data');
}

export function wantsJson(req) {
  return (req.headers.get('accept') || '').includes('application/json');
}

export function reply(req, { status = 200, data, error, redirectTo }) {
  if (isFormRequest(req) && redirectTo && !wantsJson(req)) {
    const url = new URL(redirectTo, req.url);
    if (error) url.searchParams.set('error', error);
    else if (data?.message) url.searchParams.set('msg', data.message);
    return NextResponse.redirect(url, 303);
  }
  if (error) return NextResponse.json({ error }, { status });
  return NextResponse.json(data ?? { ok: true }, { status });
}
