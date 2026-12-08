/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test');
const assert = require('node:assert/strict');
test('PR7 rejects wrong targets, stale evidence, resource overlap and missing authorization', async () => {
  const { validateEvidence, ORIGIN, SHA } = await import('../scripts/pr7/contracts.mjs');
  const e = { origin: ORIGIN, sha: SHA, target: 'preview', checkedAt: new Date().toISOString(), ready: true,
    anonymousDenied: true, authorizedAccess: true, dataApiDisabled: true, syntheticOnly: true, ownerAuthorizedPR72: true,
    previewDatabaseRef: 'abcdefghijklmnopqrst', previewStorageRef: 'abcdefghijklmnopqrst', productionRefs: ['reserved:unprovisioned'], storageOrigin: 'https://abcdefghijklmnopqrst.supabase.co' };
  assert.doesNotThrow(() => validateEvidence(e));
  for (const change of [{ origin: 'https://production.example' }, { sha: 'other' }, { target: 'production' },
    { checkedAt: 'invalid' }, { checkedAt: new Date(Date.now() - 3600001).toISOString() }, { ownerAuthorizedPR72: false },
    { authorizedAccess: false }, { productionRefs: ['abcdefghijklmnopqrst'] }, { productionRefs: [] }, { productionRefs: [null] }, { storageOrigin: 'http://exampleproject.supabase.co' }])
    assert.throws(() => validateEvidence({ ...e, ...change }));
});
test('36 unique users preserve two-RA distribution and route boundaries', async () => {
  const { validateAccounts, ROUTES, COUNTS, allowedPath, STAGES } = await import('../scripts/pr7/contracts.mjs');
  const accounts = Object.entries(COUNTS).flatMap(([role, n]) => Array.from({ length: n }, (_, i) => ({ id: 1, role,
    marker: `PR7_${role}_${i}`, email: 'fixture@example.invalid', password: 'private-test-only',
    routes: [...ROUTES[role], ...(role === 'ra' ? ['/dashboard/adviser/submissions/1'] : [])] }))).map((a, i) => ({ ...a, id: i + 1 }));
  assert.doesNotThrow(() => validateAccounts(accounts));
  assert.throws(() => validateAccounts([...accounts, accounts[0]]));
  assert.throws(() => validateAccounts(accounts.map((a, i) => i === 0 ? { ...a, id: accounts[1].id } : a)));
  assert.throws(() => validateAccounts(accounts.map(a => a.role === 'ra' ? { ...a, routes: ROUTES.ra } : a)));
  assert.equal(allowedPath('ra', '/dashboard/admin'), false);
  assert.equal(allowedPath('student', '//production.example'), false);
  assert.equal(Math.max(...STAGES.map(s => s.target)), 36);
  assert.equal(STAGES.at(-1).target, 0);
});
test('Flight semantic checks reject HTTP-200 failures and foreign PDF capabilities', async () => {
  const { actionKind, pdfUrl } = await import('../scripts/pr7/contracts.mjs');
  assert.equal(actionKind('1:{"success":true,"data":{"recent":[],"unreadCount":0}}\n'), 'notification');
  assert.equal(actionKind('1:{"success":true,"data":{"groups":[],"totalUnread":0}}\n'), 'unread');
  assert.equal(actionKind('1:{"success":false,"kind":"denied"}'), null);
  assert.equal(actionKind('<html>Login</html>'), null);
  const origin = 'https://preview.supabase.co';
  assert.equal(pdfUrl('1:"https://production.supabase.co/storage/v1/object/sign/a?token=secret"', origin), null);
  assert.equal(pdfUrl('1:"https://preview.supabase.co/storage/v1/object/sign/a?token=secret"', origin), origin + '/storage/v1/object/sign/a?token=secret');
});
test('Actual Tracker reads retain Student project boundaries', async () => {
  const { actionKind, studentReadWithinScope } = await import('../scripts/pr7/contracts.mjs');
  const account = { role: 'student', allowedPaperIds: [3] };
  const tracker = '1:{"success":true,"data":{"papers":[{"id":3}],"hasMore":false}}';
  const wrong = '1:{"success":true,"data":{"papers":[{"id":4}],"hasMore":false}}';
  const progress = '1:{"success":true,"data":{"paper":{"id":3},"milestones":[{"paperId":3}],"submissions":[{"paperId":3}],"today":"2026-12-08"}}';
  assert.equal(actionKind(tracker), 'tracker'); assert.equal(actionKind(progress), 'progress');
  assert.equal(studentReadWithinScope(account, 'tracker', tracker), true);
  assert.equal(studentReadWithinScope(account, 'tracker', wrong), false);
  assert.equal(studentReadWithinScope(account, 'progress', progress), true);
  assert.equal(studentReadWithinScope(account, 'tracker', '1:{"success":false}'), false);
});
