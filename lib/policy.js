// Pure permission rules. No DB access here, so they are easy to unit test.
// Every API route and page calls these on the server; the UI only hides buttons for convenience.

export const DEPARTMENTS = ['design', 'marketing', 'sales', 'construction', 'legal', 'finance'];

// Which alert department a user's role reads.
export const ROLE_DEPARTMENT = { designer: 'design', marketing: 'marketing', sales: 'sales', reviewer: null };

export function sameOrg(user, resource) {
  return !!user && !!resource && Number(user.org_id) === Number(resource.org_id);
}

export function canUpload(user) {
  return user?.role === 'designer';
}

export function canRunComparison(user) {
  return user?.role === 'designer';
}

export function approverRoles(org) {
  const roles = org?.settings?.approval?.approverRoles;
  return Array.isArray(roles) && roles.length ? roles : ['reviewer'];
}

export function canApprove(user, org) {
  return !!user && !!org && sameOrg(user, { org_id: org.id }) && approverRoles(org).includes(user.role);
}

// Full check for a decision on a specific change. Returns null if allowed, or { status, error }.
export function checkDecision({ user, org, change, decision, comment }) {
  if (!user) return { status: 401, error: 'Not logged in' };
  if (!change || !sameOrg(user, change)) return { status: 404, error: 'Change not found' };
  if (!canApprove(user, org)) return { status: 403, error: 'Only reviewers can approve or reject changes' };
  if (!['approved', 'rejected'].includes(decision)) return { status: 400, error: 'Decision must be approved or rejected' };
  if (change.status !== 'pending') return { status: 409, error: `Change is already ${change.status}` };
  if (decision === 'rejected' && org?.settings?.approval?.requireCommentOnReject && !String(comment || '').trim()) {
    return { status: 400, error: 'A comment is required when rejecting' };
  }
  return null;
}
