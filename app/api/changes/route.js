import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { listChanges } from '@/lib/repo';

// GET /api/changes?status=pending|approved|rejected — only the caller's organisation.
export async function GET(req) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });
  const status = new URL(req.url).searchParams.get('status');
  if (status && !['pending', 'approved', 'rejected'].includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }
  return NextResponse.json({ changes: await listChanges(user.org_id, { status: status || undefined }) });
}
