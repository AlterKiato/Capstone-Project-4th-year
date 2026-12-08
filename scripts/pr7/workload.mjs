/* global __ENV, open */
import http from 'k6/http';
import exec from 'k6/execution';
import { sleep } from 'k6';
import { Rate, Counter, Trend, Gauge } from 'k6/metrics';
import { ORIGIN, SHA, STAGES, validateEvidence, validateAccounts, actionKind, pdfUrl, studentReadWithinScope, allowedPath } from './contracts.mjs';
if (__ENV.PR7_ALLOW_LOAD !== 'owner-authorized-pr72') throw new Error('PR7.2 execution authorization required.');
const evidence = JSON.parse(open(__ENV.PR7_EVIDENCE_FILE));
validateEvidence(evidence);
const sessions = JSON.parse(open(__ENV.PR7_SESSIONS_FILE));
if (sessions.origin !== ORIGIN || sessions.sha !== SHA || !__ENV.PR7_BYPASS_SECRET || Date.now() - Date.parse(sessions.createdAt) > 3600000 || Date.now() < Date.parse(sessions.createdAt) || !Number.isFinite(Date.parse(sessions.createdAt))) throw new Error('Fresh pinned sessions required.');
validateAccounts(sessions.accounts, true);
// Interleave roles so baseline/target stages include privileged users too.
const accounts = ['admin', 'mra', 'ra', 'student'].flatMap(role => sessions.accounts.filter(a => a.role === role));
const valid = new Rate('ordinary_success');
const authFailures = new Counter('authentication_failures');
const denied = new Counter('unexpected_denials');
const limited = new Counter('rate_limits');
const dashboard = new Trend('dashboard_ms', true);
const heavy = new Trend('heavy_ms', true);
const exhaustion = new Counter('connection_exhaustion_responses');
const authorizationViolations = new Counter('authorization_violations');
const elapsedSeconds = new Gauge('stage_elapsed_s');
export const options = {
  scenarios: { steady: { executor: 'ramping-vus', startVUs: 0, stages: STAGES, gracefulRampDown: '0s', gracefulStop: '0s' } },
  maxRedirects: 0, insecureSkipTLSVerify: false, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) PR7-k6',
  // Exclude URLs, errors and bodies: signed Storage capabilities must not enter metrics.
  systemTags: ['status', 'method', 'name', 'scenario', 'expected_response'],
  thresholds: {
    ordinary_success: [{ threshold: 'rate>=0.99', abortOnFail: true, delayAbortEval: '30s' }],
    authentication_failures: [{ threshold: 'count==0', abortOnFail: true }],
    unexpected_denials: [{ threshold: 'count==0', abortOnFail: true }],
    rate_limits: [{ threshold: 'count==0', abortOnFail: true }],
    connection_exhaustion_responses: [{ threshold: 'count==0', abortOnFail: true }],
    authorization_violations: [{ threshold: 'count==0', abortOnFail: true }],
    dashboard_ms: ['p(95)<=2000'], heavy_ms: ['p(95)<=5000'],
  },
};
let lastPoll = 0, lastPDF = 0;
function phase() {
  const seconds = (Date.now() - exec.scenario.startTime) / 1000;
  const boundaries = [30, 90, 120, 240, 285, 465, 495, 615, 645, 705];
  const names = ['ramp-5', 'baseline', 'ramp-15', 'moderate', 'ramp-30', 'target', 'ramp-36', 'headroom', 'ramp-down', 'cooldown'];
  return names[boundaries.findIndex(t => seconds < t)] || 'finished';
}
function params(a, name, headers = {}) {
  return { redirects: 0, timeout: '15s', tags: { name, role: a.role, stage: phase(), slot: String(exec.vu.idInTest) }, headers: {
    Cookie: `thesishs_session=${a.cookie}`, 'x-vercel-protection-bypass': __ENV.PR7_BYPASS_SECRET, ...headers,
  } };
}
function result(r, semantic) {
  const location = r.headers.Location || '';
  const auth = [301, 302, 303, 307, 308, 401].includes(r.status) || /NEXT_REDIRECT|\/login|\/verify-email/.test(location);
  const forbidden = r.status === 403 || /"kind":"denied"/.test(r.body || ''), limit = r.status === 429 || /"kind":"limited"/.test(r.body || '');
  const exhausted = /too many (clients|connections)|remaining connection slots|connection pool.*exhaust/i.test(r.body || '');
  exhaustion.add(exhausted ? 1 : 0);
  authFailures.add(auth ? 1 : 0); denied.add(forbidden ? 1 : 0); limited.add(limit ? 1 : 0);
  const ok = r.status === 200 && semantic && !/\d+:E\{|"digest":/.test(r.body || '');
  valid.add(ok, { stage: phase() });
  if (auth || forbidden || limit || exhausted) exec.test.abort('Authentication, authorization, connection exhaustion or rate-limit stop; reconcile without retry.');
  return ok;
}
function action(a, kind) {
  const t = a.actions[kind];
  if (!t) return null;
  const headers = { 'Next-Action': t.id, Origin: ORIGIN, Accept: 'text/x-component', 'Content-Type': t.contentType };
  if (t.router) headers['Next-Router-State-Tree'] = t.router;
  return http.post(ORIGIN + t.path, t.body, params(a, kind, headers));
}
export default function steady() {
  const a = accounts[exec.vu.idInTest - 1];
  if (!a) exec.test.abort('User cap exceeded.');
  elapsedSeconds.add((Date.now()-exec.scenario.startTime)/1000,{stage:phase(),role:a.role,slot:String(exec.vu.idInTest)});
  const path = a.routes[exec.vu.iterationInScenario % a.routes.length];
  if (!allowedPath(a.role, path)) exec.test.abort('Unapproved request path refused before network access.');
  const r = http.get(ORIGIN + path, params(a, /tracker|reports|activity-logs/.test(path) ? 'heavy-page' : 'page'));
  result(r, (r.body || '').includes(a.marker) && !/id="login-message"/.test(r.body || ''));
  if (path === a.routes[0]) dashboard.add(r.timings.duration, { stage: phase() });
  authorizationViolations.add(0);
  if (path.endsWith('/tracker')) {
    let journey = r.timings.duration;
    for (const kind of ['tracker', 'progress']) {
      const response = action(a, kind);
      if (!response) continue;
      const semantic = actionKind(response.body) === kind;
      if (semantic && !studentReadWithinScope(a, kind, response.body)) {
        authorizationViolations.add(1); exec.test.abort('Student Tracker response crossed its confirmed project scope.');
      }
      result(response, semantic); journey += response.timings.duration;
    }
    heavy.add(journey, { stage: phase() });
  } else if (/reports|activity-logs/.test(path)) heavy.add(r.timings.duration, { stage: phase() });
  if (Date.now() - lastPoll >= 15000) {
    // Current client polls unread at 15s while idle; notifications refresh on
    // mount/open, approximated here once per 15s page visit cycle.
    for (const kind of ['notification', 'unread']) {
      const response = action(a, kind);
      if (response) result(response, actionKind(response.body) === kind);
    }
    lastPoll = Date.now();
  }
  if (a.role === 'ra' && Date.now() - lastPDF >= 60000) {
    const signed = action(a, 'pdf');
    const url = signed && pdfUrl(signed.body, evidence.storageOrigin);
    if (!result(signed, Boolean(url))) exec.test.abort('PDF signing failed.');
    // No application cookies/bypass headers sent to Storage. Redirects disabled.
    const pdf = http.get(url, { redirects: 0, timeout: '15s', responseType: 'none', tags: { name: 'private-pdf', role: a.role, stage: phase() } });
    result(pdf, /application\/pdf/i.test(pdf.headers['Content-Type'] || ''));
    lastPDF = Date.now();
  }
  sleep(4 + Math.random() * 5);
}
export function handleSummary(data) {
  return { [__ENV.PR7_SUMMARY_FILE || 'test-results/pr7/summary.json']: JSON.stringify({ origin: ORIGIN, sha: SHA,
    users: 36, metrics: data.metrics, databaseExhaustion: 'REQUIRES PROVIDER EVIDENCE',
    authorizationIntegrity: 'REQUIRES OWNER/PROVIDER EVIDENCE', academicIntegrity: 'REQUIRES BEFORE/AFTER EVIDENCE' }, null, 2) };
}
