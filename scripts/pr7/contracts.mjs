export const ORIGIN = 'https://thesishs-j0dffwspk-thesi-shs-ai.vercel.app';
export const SHA = '1d1d55faae4703a287bbbe710ace81fa2b07b652';
export const COUNTS = { student: 32, mra: 1, ra: 2, admin: 1 };
export const STAGES = [
  { duration: '30s', target: 5 }, { duration: '1m', target: 5 },
  { duration: '30s', target: 15 }, { duration: '2m', target: 15 },
  { duration: '45s', target: 30 }, { duration: '3m', target: 30 },
  { duration: '30s', target: 36 }, { duration: '2m', target: 36 },
  { duration: '30s', target: 0 }, { duration: '1m', target: 0 },
];
export const ROUTES = {
  student: ['/dashboard/student', '/dashboard/student/workspace', '/dashboard/student/submissions', '/dashboard/student/tracker', '/dashboard/student/notifications'],
  mra: ['/dashboard/adviser', '/dashboard/adviser/groups', '/dashboard/adviser/submissions', '/dashboard/adviser/tracker', '/dashboard/adviser/reports'],
  ra: ['/dashboard/adviser', '/dashboard/adviser/groups', '/dashboard/adviser/submissions'],
  admin: ['/dashboard/admin', '/dashboard/admin/users', '/dashboard/admin/groups', '/dashboard/admin/reports', '/dashboard/admin/activity-logs'],
};
function requireValue(ok) { if (!ok) throw new Error('PR7 configuration refused; check the private manifest and handoff.'); }
export function validateEvidence(data, now = Date.now()) {
  requireValue(data.origin === ORIGIN && data.sha === SHA && data.target === 'preview');
  requireValue(now - Date.parse(data.checkedAt) >= 0 && now - Date.parse(data.checkedAt) < 3600000);
  for (const key of ['ready', 'anonymousDenied', 'authorizedAccess', 'dataApiDisabled', 'syntheticOnly', 'ownerAuthorizedPR72']) requireValue(data[key] === true);
  requireValue(/^[a-z0-9]{20}$/.test(data.previewDatabaseRef));
  requireValue(/^[a-z0-9]{20}$/.test(data.previewStorageRef));
  requireValue(Array.isArray(data.productionRefs) && data.productionRefs.length > 0);
  requireValue(data.productionRefs.every(ref => typeof ref === 'string' && (/^[a-z0-9]{20}$/.test(ref) || ref === 'reserved:unprovisioned')));
  requireValue(!data.productionRefs.includes(data.previewDatabaseRef) && !data.productionRefs.includes(data.previewStorageRef));
  requireValue(data.storageOrigin === `https://${data.previewStorageRef}.supabase.co`);
}
export function allowedPath(role, path) {
  return (ROUTES[role] || []).includes(path) || role === 'ra' && /^\/dashboard\/adviser\/submissions\/[1-9][0-9]*$/.test(path);
}
export function validateAccounts(accounts, sessions = false) {
  requireValue(Array.isArray(accounts) && accounts.length === 36);
  requireValue(new Set(accounts.map(a => a.id)).size === 36);
  for (const [role, count] of Object.entries(COUNTS)) requireValue(accounts.filter(a => a.role === role).length === count);
  for (const a of accounts) {
    requireValue(Number.isSafeInteger(a.id) && a.id > 0 && /^[a-zA-Z0-9 _-]{4,80}$/.test(a.marker));
    requireValue(Array.isArray(a.routes) && ROUTES[a.role].every(p => a.routes.includes(p)) && a.routes.every(p => allowedPath(a.role, p)));
    if (a.role === 'ra') requireValue(a.routes.some(p => /\/submissions\/[1-9][0-9]*$/.test(p)));
    if (sessions) {
      requireValue(typeof a.cookie === 'string' && a.cookie.length > 20 && !/[\r\n;]/.test(a.cookie));
      requireValue(a.actions?.notification && (a.role === 'admin' || a.actions?.unread));
      if (a.role === 'ra') requireValue(a.actions?.pdf);
      if (['student', 'mra'].includes(a.role)) requireValue(a.actions?.tracker);
      if (a.role === 'student') requireValue(a.actions?.progress && Array.isArray(a.allowedPaperIds) && a.allowedPaperIds.length > 0 && a.allowedPaperIds.every(Number.isSafeInteger));
      for (const [kind, action] of Object.entries(a.actions)) {
        requireValue(['notification', 'unread', 'pdf', 'tracker', 'progress'].includes(kind) && allowedPath(a.role, action.path));
        requireValue(/^[a-f0-9]{40,128}$/.test(action.id) && typeof action.body === 'string' && action.body.length < 16384);
        requireValue(typeof action.contentType === 'string' && action.contentType.startsWith('text/plain'));
      }
    } else requireValue(typeof a.email === 'string' && typeof a.password === 'string' && a.password.length >= 8);
  }
}
// Flight action responses contain newline-delimited records. Only accept actual
// JSON records; never evaluate a stream or infer success from HTTP 200 alone.
export function flightValues(body) {
  const values = [];
  for (const line of String(body).split('\n')) {
    const match = line.match(/^[a-f0-9]+:(.*)$/);
    if (match) { try { values.push(JSON.parse(match[1])); } catch { /* Non-JSON Flight record. */ } }
  }
  return values;
}
export function actionKind(body) {
  for (const v of flightValues(body)) {
    if (v?.success === true && Array.isArray(v.data?.recent) && Number.isInteger(v.data?.unreadCount)) return 'notification';
    if (v?.success === true && Array.isArray(v.data?.groups) && Number.isInteger(v.data?.totalUnread)) return 'unread';
    if (v?.success === true && Array.isArray(v.data?.papers) && typeof v.data?.hasMore === 'boolean') return 'tracker';
    if (v?.success === true && Array.isArray(v.data?.milestones) && Array.isArray(v.data?.submissions) && typeof v.data?.today === 'string') return 'progress';
  }
  return null;
}
export function pdfUrl(body, storageOrigin) {
  return flightValues(body).find(v => typeof v === 'string' && v.startsWith(storageOrigin + '/storage/v1/object/sign/') && !/[\r\n]/.test(v)) || null;
}
export function studentReadWithinScope(account, kind, body) {
  if (account.role !== 'student') return true;
  const value = flightValues(body).find(v => v?.success === true && v.data);
  if (!value || !Array.isArray(account.allowedPaperIds)) return false;
  const allowed = id => account.allowedPaperIds.includes(id);
  if (kind === 'tracker') return Array.isArray(value.data.papers) && value.data.papers.every(p => allowed(p.id));
  if (kind === 'progress') return (!value.data.paper || allowed(value.data.paper.id)) &&
    value.data.milestones.every(m => allowed(m.paperId)) && value.data.submissions.every(s => allowed(s.paperId));
  return true;
}
