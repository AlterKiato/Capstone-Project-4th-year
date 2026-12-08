import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { ORIGIN, SHA, actionKind } from './contracts.mjs';
const directory = 'C:/ThesiSHS-Private/PR7';
let stage = 'configuration';
let currentRole = null;
let loginDiagnostic = null;
async function main() {
  if (process.env.PR7_ALLOW_AUTH !== 'owner-authorized-pr72') throw new Error('Authorization required.');
  const credentials = JSON.parse(fs.readFileSync(path.join(directory, 'privileged-credentials.json'), 'utf8'));
  const resolved = JSON.parse(fs.readFileSync(path.join(directory, 'resolved-privileged-accounts.json'), 'utf8')).accounts;
  const output = path.join(directory, 'privileged-sessions.json');
  const selectedRole = process.env.PR7_AUTH_ROLE;
  if (selectedRole && !['admin', 'mra', 'ra'].includes(selectedRole)) throw new Error('Role refused.');
  const previous = fs.existsSync(output) ? JSON.parse(fs.readFileSync(output, 'utf8')) : null;
  if (previous && (previous.origin !== ORIGIN || previous.sha !== SHA)) throw new Error('Existing session receipt refused.');
  const cli = path.join(process.env.APPDATA, 'npm/node_modules/vercel/dist/vc.js');
  const project = JSON.parse(execFileSync(process.execPath, [cli, 'api', '/v9/projects/prj_A9LqhzMcaPIHWsKO3tcai83ptfr0', '--scope', 'thesi-shs-ai'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000, windowsHide: true }));
  const bypass = Object.keys(project.protectionBypass || {})[0];
  if (!project.ssoProtection || !bypass) throw new Error('Protected automation access required.');
  stage = 'browser launch';
  const browser = await chromium.launch({ headless: true });
  const accounts = previous?.accounts || [];
  try {
    for (const a of resolved) {
      if (accounts.some(account => account.role === a.role) || selectedRole && selectedRole !== a.role) continue;
      currentRole = a.role;
      loginDiagnostic = null;
      stage = `${a.role}: login`;
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
      try {
        await context.route('**/*', route => new URL(route.request().url()).origin === ORIGIN
          ? route.continue({ headers: { ...route.request().headers(), 'x-vercel-protection-bypass': bypass } }) : route.abort());
        const page = await context.newPage();
        page.setDefaultTimeout(20000);
        const actions = {}, pending = new Set();
        page.on('response', response => {
          const task = (async () => {
            const request = response.request(), headers = request.headers();
            if (request.method() !== 'POST' || !headers['next-action']) return;
            if (new URL(request.url()).pathname === '/login') {
              const text = await response.text();
              loginDiagnostic = { httpStatus: response.status(),
                outcome: /Invalid email or password/.test(text) ? 'invalid_credentials_or_inactive' :
                  /temporarily unavailable|wait up to 15 minutes/.test(text) ? 'rate_limited_or_limiter_unavailable' :
                    /Verify your email|\/verify-email/.test(text) ? 'verification_required' :
                      /Unable to process login/.test(text) ? 'credentials_service_unavailable' :
                        response.headers()['x-action-redirect'] ? 'redirect_response' : 'no_known_error_marker' };
              return;
            }
            if (!new URL(request.url()).pathname.startsWith('/dashboard/')) return;
            const body = await response.text(), kind = actionKind(body);
            if (kind && response.status() === 200) actions[kind] = { path: new URL(request.url()).pathname, id: headers['next-action'], body: request.postData(), contentType: headers['content-type'], router: headers['next-router-state-tree'] };
          })().catch(() => {});
          pending.add(task); void task.finally(() => pending.delete(task));
        });
        const login = await page.goto(ORIGIN + '/login');
        if (login?.status() !== 200) throw new Error('Protected login unavailable.');
        await page.getByLabel('Email', { exact: true }).fill(credentials[a.role].email);
        await page.locator('#password').fill(credentials[a.role].password);
        const started = Date.now();
        await page.getByRole('button', { name: 'Login', exact: true }).click();
        const expected = `/dashboard/${a.role === 'admin' ? 'admin' : 'adviser'}`;
        stage = `${a.role}: awaiting authenticated redirect`;
        await page.waitForURL(url => url.origin === ORIGIN && url.pathname === expected);
        const loginMs = Date.now() - started;
        stage = `${a.role}: dashboard read-action capture`;
        await page.waitForTimeout(17000);
        await Promise.all([...pending]);
        const cookie = (await context.cookies(ORIGIN)).find(c => c.name === 'thesishs_session');
        if (!cookie?.secure || !cookie.httpOnly) throw new Error('Genuine secure session absent.');
        stage = `${a.role}: HTML marker and read-action validation`;
        const html = await (await context.request.get(ORIGIN + expected, { headers: { 'x-vercel-protection-bypass': bypass } })).text();
        const marker = [a.firstName, a.lastName].find(v => /^[a-zA-Z0-9 _-]{4,80}$/.test(v) && html.includes(v));
        if (!marker || !actions.notification || a.role !== 'admin' && !actions.unread) throw new Error('Authenticated route/read capture incomplete.');
        accounts.push({ id: a.id, role: a.role, marker, cookie: cookie.value, actions, loginMs });
        fs.writeFileSync(output, JSON.stringify({ origin: ORIGIN, sha: SHA, createdAt: new Date().toISOString(), accounts }, null, 2), { mode: 0o600 });
        console.log(JSON.stringify({ role: a.role, id: a.id, authenticated: true, loginMs, notificationCaptured: Boolean(actions.notification), unreadCaptured: Boolean(actions.unread) }));
      } finally { await context.close(); }
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  } finally { await browser.close(); }
}
main().catch(error => {
  const diagnostic = { checkedAt: new Date().toISOString(), role: currentRole, stage, stopped: true,
    timeout: error?.name === 'TimeoutError',
    loginDiagnostic,
    note: 'No password retry. Credentials and raw browser errors withheld; preserve successful sessions.' };
  fs.writeFileSync('test-results/pr7/authentication-stop.json', JSON.stringify(diagnostic, null, 2));
  console.error(JSON.stringify(diagnostic)); process.exitCode = 1;
});
