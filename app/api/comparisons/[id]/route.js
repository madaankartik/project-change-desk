import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getComparison } from '@/lib/repo';

// GET /api/comparisons/:id — status for polling (org-scoped).
export async function GET(req, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });
  const { id } = await params;
  const c = await getComparison(user.org_id, id);
  if (!c) return NextResponse.json({ error: 'Comparison not found' }, { status: 404 });
  return NextResponse.json({
    id: c.id, status: c.status, error: c.error, attempts: c.attempts, model: c.model,
    change_count: c.change_count, updated_at: c.updated_at,
  });
}
