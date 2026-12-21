// Access-control rules: org isolation and reviewer-only approval.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canApprove, canUpload, checkDecision, sameOrg } from '../lib/policy.js';

const alpha = { id: 1, settings: { approval: { approverRoles: ['reviewer'], requireCommentOnReject: true } } };
const beta = { id: 2, settings: { approval: { approverRoles: ['reviewer'] } } };
const alphaReviewer = { id: 10, org_id: 1, role: 'reviewer', org: alpha };
const alphaDesigner = { id: 11, org_id: 1, role: 'designer', org: alpha };
const alphaMarketing = { id: 12, org_id: 1, role: 'marketing', org: alpha };
const betaReviewer = { id: 20, org_id: 2, role: 'reviewer', org: beta };
const alphaChange = { id: 100, org_id: 1, status: 'pending' };

test('users only match resources of their own organisation', () => {
  assert.equal(sameOrg(alphaDesigner, { org_id: 1 }), true);
  assert.equal(sameOrg(betaReviewer, { org_id: 1 }), false);
});

test('only designers can upload', () => {
  assert.equal(canUpload(alphaDesigner), true);
  assert.equal(canUpload(alphaReviewer), false);
  assert.equal(canUpload(alphaMarketing), false);
});

test('only reviewers of the same org can approve', () => {
  assert.equal(canApprove(alphaReviewer, alpha), true);
  assert.equal(canApprove(alphaMarketing, alpha), false);
  assert.equal(canApprove(betaReviewer, alpha), false);
});

test('Beta reviewer cannot decide an Alpha change (looks like not found)', () => {
  const r = checkDecision({ user: betaReviewer, org: beta, change: alphaChange, decision: 'approved' });
  assert.equal(r.status, 404);
});

test('non-reviewer gets 403 when approving', () => {
  const r = checkDecision({ user: alphaMarketing, org: alpha, change: alphaChange, decision: 'approved' });
  assert.equal(r.status, 403);
});

test('already decided change cannot be approved again', () => {
  const r = checkDecision({ user: alphaReviewer, org: alpha, change: { ...alphaChange, status: 'rejected' }, decision: 'approved' });
  assert.equal(r.status, 409);
});

test('org setting: rejection needs a comment in Alpha', () => {
  assert.equal(checkDecision({ user: alphaReviewer, org: alpha, change: alphaChange, decision: 'rejected', comment: '' }).status, 400);
  assert.equal(checkDecision({ user: alphaReviewer, org: alpha, change: alphaChange, decision: 'rejected', comment: 'no' }), null);
  assert.equal(checkDecision({ user: alphaReviewer, org: alpha, change: alphaChange, decision: 'approved' }), null);
});

test('not logged in gets 401', () => {
  assert.equal(checkDecision({ user: null, org: alpha, change: alphaChange, decision: 'approved' }).status, 401);
});
