import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { listAlerts } from '@/lib/repo';
import { ROLE_DEPARTMENT } from '@/lib/policy';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });
  return NextResponse.json({ alerts: await listAlerts(user.org_id, ROLE_DEPARTMENT[user.role] || undefined) });
}
