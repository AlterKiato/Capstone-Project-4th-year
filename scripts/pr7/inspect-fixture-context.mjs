import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { ORIGIN, SHA } from './contracts.mjs';
async function main() {
  const sessions = JSON.parse(fs.readFileSync('C:/ThesiSHS-Private/PR7/privileged-sessions.json', 'utf8'));
  if (sessions.origin !== ORIGIN || sessions.sha !== SHA) throw new Error('Pinned genuine sessions required.');
  const cli = path.join(process.env.APPDATA, 'npm/node_modules/vercel/dist/vc.js');
  const project = JSON.parse(execFileSync(process.execPath, [cli, 'api', '/v9/projects/prj_A9LqhzMcaPIHWsKO3tcai83ptfr0', '--scope', 'thesi-shs-ai'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000, windowsHide: true }));
  const bypass = Object.keys(project.protectionBypass || {})[0];
  if (!project.ssoProtection || !bypass) throw new Error('Protected automation required.');
  const browser = await chromium.launch({ headless: true });
  const observations = [];
  try {
    for (const account of sessions.accounts.filter(a => ['admin', 'ra'].includes(a.role))) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
      try {
        await context.addCookies([{ name: 'thesishs_session', value: account.cookie, url: ORIGIN, secure: true, httpOnly: true, sameSite: 'Lax' }]);
        await context.route('**/*', route => new URL(route.request().url()).origin === ORIGIN
          ? route.continue({ headers: { ...route.request().headers(), 'x-vercel-protection-bypass': bypass } }) : route.abort());
        const page = await context.newPage(); page.setDefaultTimeout(20000);
        if (account.role === 'admin') {
          const response = await page.goto(ORIGIN + '/dashboard/admin/users');
          if (response?.status() !== 200 || new URL(page.url()).pathname !== '/dashboard/admin/users') throw new Error('Admin route refused.');
          await page.getByRole('button', { name: 'New Account', exact: true }).click();
          const dialog = page.getByRole('dialog');
          const options = await dialog.locator('select[name=roleId] option').evaluateAll(nodes => nodes.map(n => n.value));
          observations.push({ role: 'admin', id: account.id, usersStatus: response.status(),
            managedCreationRoleIds: options.map(Number), directStudentCreationAvailable: options.includes('3'),
            secondRAPositionVacant: await page.getByRole('button', { name: 'Designate Research Adviser 2', exact: true }).count() === 1 });
          await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
        } else {
          const groups = await page.goto(ORIGIN + '/dashboard/adviser/groups');
          const groupsAuthorized = groups?.status() === 200 && new URL(page.url()).pathname === '/dashboard/adviser/groups';
          const submissions = await page.goto(ORIGIN + '/dashboard/adviser/submissions');
          const submissionsAuthorized = submissions?.status() === 200 && new URL(page.url()).pathname === '/dashboard/adviser/submissions';
          const ids = await page.locator('a[href^="/dashboard/adviser/submissions/"]').evaluateAll(nodes => [...new Set(nodes.map(n => n.getAttribute('href')).filter(h => /^\/dashboard\/adviser\/submissions\/[1-9][0-9]*$/.test(h)))].slice(0, 10));
          observations.push({ role: 'ra', id: account.id, groupsAuthorized, submissionsAuthorized, accessibleDetailPaths: ids });
        }
      } finally { await context.close(); }
    }
    const receipt = { checkedAt: new Date().toISOString(), observations, businessMutations: 0, passwordAttempts: 0,
      note: 'Existing legitimate sessions reused; New Account opened and cancelled without submission. Only authorized directories read.' };
    fs.writeFileSync('test-results/pr7/fixture-context.json', JSON.stringify(receipt, null, 2), { flag: 'wx' });
    console.log(JSON.stringify(receipt, null, 2));
  } finally { await browser.close(); }
}
main().catch(() => { console.error('Fixture-context inspection stopped; no automatic retry or business mutation.'); process.exitCode = 1; });
