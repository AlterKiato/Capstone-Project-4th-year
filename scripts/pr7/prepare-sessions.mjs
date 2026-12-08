// PR7.2 only: one browser, one context at a time, legitimate password login.
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import { ORIGIN, SHA, ROUTES, validateEvidence, validateAccounts, actionKind, pdfUrl, flightValues, studentReadWithinScope } from './contracts.mjs';
const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
let stage = 'configuration';
let captureDiagnostic = null;
const heartbeat = setInterval(() => console.log(JSON.stringify({ preparationStage: stage })), 15000);
heartbeat.unref();
function bounded(promise, ms = 20000) {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Read capture timed out.')), ms); })]).finally(() => clearTimeout(timer));
}
async function waitForReads(ready) {
  const deadline = Date.now() + 20000;
  while (!ready()) {
    if (Date.now() >= deadline) throw new Error('Mandatory read capture incomplete.');
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}
async function main() {
  if (process.env.PR7_ALLOW_AUTH !== 'owner-authorized-pr72') throw new Error('Authentication preparation requires PR7.2 authorization.');
  const evidence = read(process.env.PR7_EVIDENCE_FILE);
  validateEvidence(evidence);
  // Routing manifest contains references, never copies existing passwords.
  const routing = read(process.env.PR7_ACCOUNTS_FILE);
  const privateDirectory = 'C:/ThesiSHS-Private/PR7';
  const supplied = read(`${privateDirectory}/privileged-credentials.json`);
  const fixtures = read(`${privateDirectory}/fixture-credentials.json`).users;
  const accounts = routing.map(a => {
    const credential = a.credentialRole ? supplied[a.credentialRole] : fixtures.find(u => u.id === a.id);
    if (!credential) throw new Error('Private credential reference missing.');
    return { ...a, email: credential.email, password: credential.password };
  });
  const genuine = new Map();
  for (const file of ['privileged-sessions.json', 'student-leader-sessions.json']) {
    const saved = read(`${privateDirectory}/${file}`);
    if (saved.origin !== ORIGIN || saved.sha !== SHA) throw new Error('Saved session pin refused.');
    for (const a of saved.accounts) genuine.set(a.id, a);
  }
  validateAccounts(accounts);
  const output = process.env.PR7_SESSIONS_FILE;
  if (!output || !process.env.PR7_BYPASS_SECRET) throw new Error('Missing private configuration.');
  const browser = await chromium.launch({ headless: true });
  const previous = fs.existsSync(output) ? read(output) : null;
  if (previous && (previous.origin !== ORIGIN || previous.sha !== SHA)) throw new Error('Existing preparation pin refused.');
  const prepared = previous?.accounts || [];
  for (const a of prepared) genuine.set(a.id, a);
  const saveProgress = () => fs.writeFileSync(output, JSON.stringify({ origin: ORIGIN, sha: SHA,
    createdAt: new Date().toISOString(), complete: false, accounts: prepared }), { mode: 0o600 });
  try {
    for (const a of accounts) {
      if (prepared.some(p => p.id === a.id && p.prepared)) continue;
      stage = `${a.role}/${a.id}: context`;
      captureDiagnostic = { kinds: [], shapes: [] };
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
      // Header never leaves the pinned Preview origin, including PDF requests.
      await context.route('**/*', async route => {
        const u = new URL(route.request().url());
        if (u.origin === ORIGIN) return route.continue({ headers: { ...route.request().headers(), 'x-vercel-protection-bypass': process.env.PR7_BYPASS_SECRET } });
        if (u.origin === evidence.storageOrigin && u.pathname.startsWith('/storage/v1/object/sign/') && route.request().method() === 'GET') return route.continue();
        return route.abort();
      });
      try {
        const page = await context.newPage();
        page.setDefaultTimeout(20000);
        page.setDefaultNavigationTimeout(20000);
        const saved = genuine.get(a.id);
        if (saved) {
          if (saved.role !== a.role) throw new Error('Saved session role refused.');
          await context.addCookies([{ name: 'thesishs_session', value: saved.cookie, url: ORIGIN, secure: true, httpOnly: true, sameSite: 'Lax' }]);
        } else {
          stage = `${a.role}/${a.id}: first login`;
          await page.goto(ORIGIN + '/login');
          await page.getByLabel('Email', { exact: true }).fill(a.email);
          await page.locator('#password').fill(a.password);
          await page.getByRole('button', { name: 'Login', exact: true }).click();
          await page.waitForURL(url => url.origin === ORIGIN && url.pathname.startsWith(ROUTES[a.role][0]));
        }
        const loginCookie = (await context.cookies(ORIGIN)).find(c => c.name === 'thesishs_session');
        if (!loginCookie) throw new Error('Genuine session absent.');
        if (!prepared.some(p => p.id === a.id)) {
          prepared.push({ id: a.id, role: a.role, marker: a.marker, routes: a.routes, allowedPaperIds: a.allowedPaperIds,
            cookie: loginCookie.value, actions: {}, prepared: false }); saveProgress();
        }
        if (a.role === 'student') {
          // The deployment-global read functions were observed in the normal UI.
          // Validate each under this genuine session; avoid browser response-event
          // races. Only Progress's documented own-paper parameter varies.
          const source = prepared.find(p => p.id === 7 && p.prepared);
          if (!source || a.allowedPaperIds.length !== 1) throw new Error('Observed Student read templates absent.');
          await page.goto('about:blank');
          const headers = { 'x-vercel-protection-bypass': process.env.PR7_BYPASS_SECRET };
          for (const path of a.routes) {
            stage = `${a.role}/${a.id}: HTTP ${path}`;
            const response = await context.request.get(ORIGIN + path, { headers, timeout: 20000, maxRedirects: 0 });
            const body = await response.text();
            if (response.status() !== 200 || !body.includes(a.marker) || /\d+:E\{|"digest":/.test(body)) throw new Error('Route verification failed.');
          }
          const actions = {};
          for (const kind of ['notification','unread','tracker','progress']) {
            stage = `${a.role}/${a.id}: validated ${kind} read`;
            const template = source.actions[kind];
            const args = JSON.parse(template.body);
            if (kind === 'notification' && args.length !== 0 || kind === 'unread' && (args.length !== 1 || Object.keys(args[0]).length) ||
                kind === 'tracker' && (args.length !== 1 || args[0].page !== 1 || args[0].view !== 'overview' || Object.keys(args[0]).length !== 2) ||
                kind === 'progress' && (args.length !== 1 || Object.keys(args[0]).length !== 1 || !('paperId' in args[0]))) throw new Error('Observed read arguments refused.');
            const t = { ...template, ...(kind === 'progress' ? { body: JSON.stringify([{paperId:a.allowedPaperIds[0]}]) } : {}) };
            const response = await context.request.post(ORIGIN+t.path, { timeout:20000,maxRedirects:0,data:t.body,
              headers:{...headers,'Next-Action':t.id,Origin:ORIGIN,Accept:'text/x-component','Content-Type':t.contentType,
                ...(t.router?{'Next-Router-State-Tree':t.router}:{})} });
            const body = await response.text();
            if (response.status() !== 200 || actionKind(body) !== kind || !studentReadWithinScope(a,kind,body)) throw new Error('Actual Tracker reads not captured.');
            actions[kind] = t;
          }
          const expiry = JSON.parse(Buffer.from(loginCookie.value.split('.')[1], 'base64url').toString('utf8')).exp*1000;
          if (!Number.isFinite(expiry) || expiry < Date.now()+1800000) throw new Error('Session unavailable or expires too soon.');
          prepared[prepared.findIndex(p=>p.id===a.id)] = {id:a.id,role:a.role,marker:a.marker,routes:a.routes,allowedPaperIds:a.allowedPaperIds,
            cookie:loginCookie.value,actions,prepared:true,readPreparation:'Observed global templates; own-session HTTP and project-scope validation'};
          saveProgress();console.log(JSON.stringify({prepared:prepared.filter(p=>p.prepared).length,id:a.id,role:a.role,reusedGenuineSession:Boolean(saved),ownSessionReadsValidated:true}));
          await new Promise(resolve=>setTimeout(resolve,5000));continue;
        }
        const actions = {};
        async function verifyObservedStudentTracker() {
          const template = prepared.find(p => p.id === 7 && p.prepared)?.actions?.tracker;
          if (!template || template.path !== '/dashboard/student/tracker') throw new Error('Observed Student Tracker template absent.');
          const args = JSON.parse(template.body);
          if (args.length !== 1 || args[0].page !== 1 || args[0].view !== 'overview' || Object.keys(args[0]).some(k => !['page','view'].includes(k))) throw new Error('Student Tracker argument scope refused.');
          const response = await page.request.post(ORIGIN + template.path, { timeout: 20000, maxRedirects: 0, data: template.body,
            headers: { 'x-vercel-protection-bypass': process.env.PR7_BYPASS_SECRET, 'Next-Action': template.id,
              Origin: ORIGIN, Accept: 'text/x-component', 'Content-Type': template.contentType,
              ...(template.router ? { 'Next-Router-State-Tree': template.router } : {}) } });
          const body = await response.text();
          if (response.status() !== 200 || actionKind(body) !== 'tracker') throw new Error('Actual Tracker reads not captured.');
          const { studentReadWithinScope } = await import('./contracts.mjs');
          if (!studentReadWithinScope(a, 'tracker', body)) throw new Error('Actual Tracker reads not captured.');
          actions.tracker = { ...template };
        }
        const pending = new Set();
        let interruptedReadCaptures = 0;
        const listener = response => {
          const task = (async () => {
            const request = response.request(), headers = request.headers();
            if (request.method() !== 'POST' || !headers['next-action'] || new URL(request.url()).origin !== ORIGIN) return;
            const body = await bounded(response.text());
            let kind = actionKind(body);
            if (!kind && pdfUrl(body, evidence.storageOrigin)) kind = 'pdf';
            if (captureDiagnostic.shapes.length < 10) captureDiagnostic.shapes.push({ status: response.status(),
              records: flightValues(body).map(v => ({ type: typeof v, keys: v && typeof v === 'object' ? Object.keys(v) : [],
                dataKeys: v?.data && typeof v.data === 'object' ? Object.keys(v.data) : [], success: typeof v?.success === 'boolean' ? v.success : undefined,
                failureKind: ['denied','unavailable','limited','invalid'].includes(v?.kind) ? v.kind : undefined })) });
            if (!kind || response.status() !== 200) return;
            if (!captureDiagnostic.kinds.includes(kind)) captureDiagnostic.kinds.push(kind);
            actions[kind] = { path: new URL(request.url()).pathname, id: headers['next-action'],
              body: request.postData(), contentType: headers['content-type'], router: headers['next-router-state-tree'] };
          // Full navigations may interrupt duplicate background reads. Require
          // complete mandatory templates below instead of failing on duplicates.
          })().catch(() => { interruptedReadCaptures++; });
          pending.add(task); void task.finally(() => pending.delete(task));
        };
        page.on('response', listener);
        // Dashboard mounting invokes only notification and unread reads. Do not
        // open messaging conversations: that would acknowledge messages.
        stage = `${a.role}/${a.id}: dashboard reads`;
        await page.goto(ORIGIN + ROUTES[a.role][0]);
        await page.waitForFunction(marker => document.body.textContent.includes(marker), a.marker);
        // Reuse the already observed global no-argument read template. Explicit
        // notification-button opening invokes the same read without acknowledging
        // any notification and avoids depending on mount-response timing.
        await page.getByRole('button', { name: 'Notifications', exact: true }).click();
        await waitForReads(() => actions.notification && (a.role === 'admin' || actions.unread));
        for (const path of a.routes.slice(1)) {
          stage = `${a.role}/${a.id}: ${path}`;
          const response = await page.goto(ORIGIN + path);
          if (response?.status() !== 200 || new URL(page.url()).pathname !== path) throw new Error('Route verification failed.');
          await page.waitForFunction(marker => document.body.textContent.includes(marker), a.marker);
          if (path.endsWith('/tracker')) {
            if (a.role === 'student') await verifyObservedStudentTracker();
            await waitForReads(() => actions.tracker && (a.role !== 'student' || actions.progress));
          }
          if (a.role === 'ra' && /\/submissions\/[0-9]+$/.test(path)) {
            await page.getByRole('button', { name: 'Preview PDF', exact: true }).click();
            await page.getByText('Temporary PDF access is ready.', { exact: true }).waitFor();
          }
        }
        page.off('response', listener);
        await bounded(Promise.all([...pending]));
        const cookie = (await context.cookies(ORIGIN)).find(c => c.name === 'thesishs_session');
        // JWT claims are used only as an expiry hint for an already genuine
        // cookie; current route/service authorization remains the authority.
        const expiry = cookie && JSON.parse(Buffer.from(cookie.value.split('.')[1], 'base64url').toString('utf8')).exp * 1000;
        if (!cookie?.secure || !cookie.httpOnly || !Number.isFinite(expiry) || expiry < Date.now() + 1800000) throw new Error('Session unavailable or expires too soon.');
        if (!actions.notification || a.role !== 'admin' && !actions.unread || a.role === 'ra' && !actions.pdf) throw new Error('Mandatory read capture incomplete.');
        if (['student', 'mra'].includes(a.role) && !actions.tracker || a.role === 'student' && !actions.progress) throw new Error('Actual Tracker reads not captured.');
        const index = prepared.findIndex(p => p.id === a.id);
        prepared[index] = { id: a.id, role: a.role, marker: a.marker, routes: a.routes, allowedPaperIds: a.allowedPaperIds,
          cookie: cookie.value, actions, prepared: true }; saveProgress();
        console.log(JSON.stringify({ prepared: prepared.filter(p => p.prepared).length, id: a.id, role: a.role, reusedGenuineSession: Boolean(saved), interruptedDuplicateReads: interruptedReadCaptures }));
      } finally { await bounded(context.close()); }
      // No login retries or parallel login burst. Fixed 5s pacing after each account.
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
    validateAccounts(prepared, true);
    fs.writeFileSync(output, JSON.stringify({ origin: ORIGIN, sha: SHA, createdAt: new Date().toISOString(), complete: true, accounts: prepared }), { mode: 0o600 });
    console.log('36 legitimate sessions prepared. Private file written; no credentials logged.');
  } finally { await bounded(browser.close()); }
}
main().catch(error => { console.error(JSON.stringify({ stage, stopped: true, errorType: error?.name,
  captureDiagnostic,
  reason: ['Route verification failed.', 'Session unavailable or expires too soon.', 'Mandatory read capture incomplete.', 'Actual Tracker reads not captured.'].includes(error?.message) ? error.message : 'Diagnostic withheld',
  note: 'Reconcile partial genuine sessions; no automatic password retry, raw error or secret output.' })); process.exitCode = 1; });
