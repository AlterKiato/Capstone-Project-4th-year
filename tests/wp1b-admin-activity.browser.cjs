/* eslint-disable @typescript-eslint/no-require-imports */
// Existing esbuild/Chromium pattern, synthetic GET navigation only. Run after the WP1-B unit test.
// This bypasses Next.js compilation/HMR and authentication. It cannot close the signed-in Next runtime acceptance gate.
// --runtime instead uses the existing local Next server and existing synthetic accounts, with read-only DB discovery.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { build } = require('esbuild');
const { chromium, expect } = require('@playwright/test');
const { adminActivityQuerySchema, ACTIVITY_HISTORY_PATH } = require('../lib/validations/admin-activity.ts');

async function main() {
    const out = 'test-results/wp1b-admin-activity';
    const fixtures = JSON.parse(fs.readFileSync(`${out}/fixtures.json`, 'utf8'));
    const bundle = await build({ write: false, outfile: 'activity.js', bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic',
        define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' }, stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `
import React from 'react';import{createRoot}from'react-dom/client';
import View from './components/dashboard/admin-activity-logs';
import{AdminActivity}from'./components/dashboard/admin-overview';
import Loading from './app/dashboard/admin/activity-logs/loading';
import styles from './components/dashboard/admin-management.module.css';
const root=createRoot(document.getElementById('root'));
window.showLoading=()=>root.render(<Loading/>);
root.render(<main className={'dashboard-page admin-surface '+styles.page}><h1>Activity Logs (synthetic)</h1>{window.recent
?<AdminActivity title="Recent Activity" result={{success:true,data:Array.from({length:5},(_,i)=>({id:i+1,action:'Recorded event '+i,createdAt:new Date('2026-11-20T12:00:00Z')}))}}/>
:<View result={window.fixture}/>}</main>);` } });
    const css = '@layer base {' + fs.readFileSync('node_modules/tailwindcss/preflight.css', 'utf8') + '}\n'
        + fs.readFileSync('app/globals.css', 'utf8').replace(/^@import.*$/m, '') + '\n'
        + bundle.outputFiles.find(file => file.path.endsWith('.css')).text;
    const script = bundle.outputFiles.find(file => file.path.endsWith('.js')).text.replace(/<\/script/gi, '<\\/script');
    const browser = await chromium.launch({ headless: true, args: ['--disable-gpu'] });
    const checks = [];
    try {
        const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'America/New_York' });
        const page = await context.newPage(), errors = [], requests = [];
        page.setDefaultTimeout(10000);
        page.on('pageerror', error => { errors.push(error.message); console.error('Synthetic component error:', error.message); });
        await page.route('**/*', async route => {
            const request = route.request(), url = new URL(request.url()); requests.push(url.href);
            assert.equal(url.origin, 'https://audit.example.invalid'); assert.equal(request.method(), 'GET');
            assert.ok([ACTIVITY_HISTORY_PATH, '/recent', '/unavailable'].includes(url.pathname));
            const parsed = adminActivityQuerySchema.safeParse(Object.fromEntries(url.searchParams));
            const fixture = url.pathname === '/unavailable' ? fixtures.unavailable : !parsed.success ? fixtures.invalid : fixtures[JSON.stringify(parsed.data)];
            assert.ok(fixture, 'Only bounded synthetic receipts are used');
            return route.fulfill({ contentType: 'text/html', body: '<html data-theme="light"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + css
                + '</style></head><body><div id="root"></div><script>window.recent=' + (url.pathname === '/recent') + ';window.fixture='
                + JSON.stringify(fixture).replace(/</g, '\\u003c') + ';</script><script>' + script + '</script></body></html>' });
        });
        const go = suffix => page.goto('https://audit.example.invalid' + suffix);
        const rows = page.locator('tbody tr');
        const next = page.getByRole('link', { name: 'Next', exact: true });
        await go('/recent'); await expect(page.locator('li')).toHaveCount(5);
        await page.getByRole('link', { name: 'View All Activity' }).click(); await expect(rows).toHaveCount(20);
        await expect(rows.first()).toContainText('Historical Event 45');
        await next.click(); await expect(rows.first()).toContainText('Historical Event 25');
        await expect(page.getByText('Account name unavailable', { exact: false }).first()).toBeVisible();
        assert.equal(await page.locator('img,iframe').count(), 0);
        await next.click(); await expect(rows).toHaveCount(6); await expect(rows.last()).toContainText('Historical Event 46');
        await expect(page.getByRole('link', { name: 'Next', exact: true })).toHaveCount(0);
        await page.getByRole('link', { name: 'Previous', exact: true }).click(); await expect(rows).toHaveCount(20);
        checks.push('Recent Activity retains five rows; View All Activity and 20/20/6 pagination navigate correctly');

        await page.getByLabel('Search activity').fill('Historical'); await page.getByLabel('Event category').selectOption('other');
        await page.getByRole('button', { name: 'Apply filters' }).click();
        assert.equal(new URL(page.url()).searchParams.get('page'), '1'); await expect(rows).toHaveCount(20);
        await next.click(); await expect(page.getByLabel('Search activity')).toHaveValue('Historical');
        await expect(page.getByLabel('Event category')).toHaveValue('other');
        assert.equal(new URL(page.url()).searchParams.get('page'), '2');
        await page.getByRole('link', { name: 'First page' }).click();
        assert.equal(new URL(page.url()).searchParams.get('q'), 'Historical');
        await page.getByLabel('Search activity').fill('no matching event'); await page.getByLabel('Event category').selectOption('all');
        await page.getByRole('button', { name: 'Apply filters' }).click();
        await expect(rows).toHaveCount(0); await expect(page.getByText(/No activity records match/)).toBeVisible();
        await go(ACTIVITY_HISTORY_PATH + '?page=0'); await expect(page.getByRole('alert')).toContainText('Choose a valid page');
        await go('/unavailable'); await expect(page.getByRole('alert')).toContainText('unavailable');
        await page.evaluate(() => window.showLoading()); await expect(page.getByRole('status')).toContainText('Loading');
        checks.push('Combined search/category reset page 1; pagination preserves filters; empty, invalid, error and loading states render');

        await go(ACTIVITY_HISTORY_PATH);
        for (const width of [360, 768, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            for (const theme of ['light', 'dark']) {
                await page.evaluate(theme => document.documentElement.setAttribute('data-theme', theme), theme);
                await expect(page.getByRole('button', { name: 'Apply filters' })).toBeVisible();
                const layout = await page.evaluate(() => ({ pageWidth: document.documentElement.scrollWidth,
                    viewport: innerWidth, controls: [...document.querySelectorAll('input[type="search"],select,button')].map(el => el.getBoundingClientRect().height),
                    tableWidth: document.querySelector('table').getBoundingClientRect().width,
                    scrollWidth: document.querySelector('[role="region"]').getBoundingClientRect().width }));
                assert.ok(layout.pageWidth <= layout.viewport + 1, `${width}/${theme}: no page-wide overflow`);
                assert.ok(layout.controls.every(height => height >= 44));
                if (width === 360) assert.ok(layout.tableWidth > layout.scrollWidth, 'Wide table scrolls inside its own region');
                await page.screenshot({ path: `${out}/${width}-${theme}.png`, fullPage: true });
            }
        }
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.getByLabel('Search activity').focus(); await page.keyboard.press('Tab');
        await expect(page.getByLabel('Event category')).toBeFocused(); await page.keyboard.press('Tab');
        await expect(page.getByRole('button', { name: 'Apply filters' })).toBeFocused(); await page.keyboard.press('Tab');
        await expect(page.getByRole('region', { name: 'Scrollable activity table' })).toBeFocused();
        await page.keyboard.press('Tab'); await expect(next).toBeFocused();
        await expect(page.getByText(/historical timezone interpretation is unverified/)).toBeVisible();
        await expect(rows.first()).toContainText('2026-11-20 12:00:00.123456');
        assert.equal(await page.locator('time').count(), 0);
        assert.deepEqual(errors, []); assert.ok(requests.length < 20);
        checks.push('360/768/1280 light/dark layouts: no page overflow, local table scrolling, 44px controls, keyboard order, unchanged naive timestamps');
        console.log(JSON.stringify({ result: 'PASS (isolated components only)', nextRuntimeAcceptance: 'NOT TESTED: separately verify signed-in Admin navigation and non-Admin denial in the running Next.js app', checks, syntheticGetRequests: requests.length, pageErrors: errors.length, screenshots: out }, null, 2));
    } finally { await browser.close(); }
}
async function runtime() {
    const Module = require('node:module');
    require('@next/env').loadEnvConfig(process.cwd(), true, { info() {}, error() {} });
    process.env.NODE_ENV ??= 'development';
    const target = new URL(process.env.DATABASE_URL);
    assert.ok(['localhost', '127.0.0.1'].includes(target.hostname), 'Local database only');
    assert.equal(target.port || '5432', '5432'); assert.equal(target.pathname, '/thesishs_ai');
    const original = Module._load;
    Module._load = function(id, ...args) { return id === 'server-only' ? {} : original.call(this, id, ...args); };
    const { db } = require('../lib/db.ts');
    const { sql } = require('drizzle-orm');
    const { createToken } = require('../lib/auth/jwt.ts');
    const origin = 'http://localhost:3000', checks = [];
    let browser;
    try {
        const actors = await db.transaction(async tx => {
            const [identity] = await tx.execute(sql`select current_database() as database, host(inet_server_addr()) as address`);
            assert.equal(identity.database, 'thesishs_ai'); assert.ok(['127.0.0.1', '::1'].includes(identity.address));
            return tx.execute(sql`select id, role_id from users where is_active and role_id in (1, 2, 3)
                and (email ilike '%test%' or email ilike '%phase%') order by id limit 30`);
        }, { accessMode: 'read only' });
        const admin = actors.find(a => a.role_id === 1), denied = actors.find(a => a.role_id !== 1);
        assert.ok(admin && denied, 'Existing synthetic Admin and non-Admin accounts required; never create fixtures');
        browser = await chromium.launch({ headless: true, args: ['--disable-gpu'] });
        for (const standalone of [false, true]) {
            const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
            if (standalone) await context.addInitScript(() => {
                const native = window.matchMedia.bind(window);
                window.matchMedia = query => query === '(display-mode: standalone)'
                    ? { ...native(query), matches: true, media: query, addEventListener() {}, removeEventListener() {} }
                    : native(query);
            });
            await context.addCookies([{ name: 'thesishs_session', value: await createToken({ userId: admin.id, roleId: 1, email: 'runtime-test@example.invalid' }), url: origin, httpOnly: true, sameSite: 'Lax' }]);
            const page = await context.newPage(), errors = [], documents = [];
            page.setDefaultTimeout(20000); page.on('pageerror', error => errors.push(error.message));
            let hold = false, release;
            await page.route('**/*', async route => {
                const request = route.request(), url = new URL(request.url());
                if (url.origin !== origin) return route.abort();
                if (request.resourceType() === 'document') documents.push(url.pathname);
                if (hold && url.pathname === ACTIVITY_HISTORY_PATH && request.headers().rsc === '1') {
                    hold = false; await new Promise(resolve => { release = resolve; });
                }
                return route.continue();
            });
            await page.goto(origin + ACTIVITY_HISTORY_PATH);
            await expect(page.getByRole('heading', { name: 'Activity Logs', exact: true })).toBeVisible();
            const profile = standalone ? 'desktop' : 'browser';
            const shell = page.locator('[data-navigation-profile]');
            await expect(shell).toHaveAttribute('data-navigation-profile', profile);
            await expect(shell).toHaveAttribute('data-display-mode', standalone ? 'standalone' : 'browser');
            const sidebar = page.getByRole('complementary', { name: 'Workspace sidebar' });
            await expect(sidebar).toBeVisible();
            const documentCount = documents.length;
            await page.evaluate(() => { window.savedShell = document.querySelector('[data-navigation-profile]'); });
            hold = true; await page.getByLabel('Event category').selectOption('users');
            await page.getByRole('button', { name: 'Apply filters', exact: true }).click();
            await expect.poll(() => typeof release, { timeout: 20000 }).toBe('function');
            try {
                await expect(sidebar).toBeVisible(); await expect(shell).toHaveAttribute('data-navigation-profile', profile);
                await expect(page.getByRole('button', { name: 'Updating activity...' })).toBeVisible();
            } finally { release(); }
            await expect(page).toHaveURL(/category=users/);
            await expect(page.getByRole('button', { name: 'Apply filters', exact: true })).toBeEnabled();
            for (const [category, q] of [['groups', ''], ['reviews', 'Research'], ['all', 'e']]) {
                await page.getByLabel('Event category').selectOption(category); await page.getByLabel('Search activity').fill(q);
                await page.getByRole('button', { name: 'Apply filters', exact: true }).click();
                await expect.poll(() => new URL(page.url()).searchParams.get('category')).toBe(category);
                await expect.poll(() => new URL(page.url()).searchParams.get('q')).toBe(q);
                assert.equal(new URL(page.url()).searchParams.get('page'), '1');
                await expect(page.getByRole('button', { name: 'Apply filters', exact: true })).toBeEnabled();
            }
            const next = page.getByRole('link', { name: 'Next', exact: true });
            if (await next.count()) { await next.click(); await expect(page).toHaveURL(/page=2/); assert.equal(new URL(page.url()).searchParams.get('q'), 'e'); }
            else checks.push(profile + ': filtered pagination has no next page in existing local data; synthetic 20/20/6 coverage retained');
            assert.equal(documents.length, documentCount, 'Filters/pagination must not reload the document');
            assert.ok(await page.evaluate(() => window.savedShell === document.querySelector('[data-navigation-profile]')), 'Dashboard shell must persist');
            await expect(shell).toHaveAttribute('data-navigation-profile', profile);
            const toggle = sidebar.getByRole('button', { name: /sidebar/ }); await toggle.click();
            await expect(sidebar.getByRole('button', { name: /sidebar/ })).toBeVisible();
            assert.deepEqual(errors, []);
            checks.push(profile + ': real Next initial load, delayed category transition, category changes, search/combined filters, persistent shell and sidebar toggle PASS');
            await context.close();
        }
        const context = await browser.newContext();
        await context.addCookies([{ name: 'thesishs_session', value: await createToken({ userId: denied.id, roleId: denied.role_id, email: 'runtime-test@example.invalid' }), url: origin, httpOnly: true, sameSite: 'Lax' }]);
        const page = await context.newPage(); await page.goto(origin + ACTIVITY_HISTORY_PATH);
        await expect(page).not.toHaveURL(origin + ACTIVITY_HISTORY_PATH);
        await expect(page.getByLabel('Search activity')).toHaveCount(0); await context.close();
        console.log(JSON.stringify({ result: 'PASS', scope: 'Actual local Next runtime; standalone signal simulated, not an installed PWA', localReadOnlyIdentity: 'PASS', nonAdminDenial: 'PASS', checks, installedPwaAcceptance: 'OWNER ONLY' }, null, 2));
    } finally { await browser?.close(); await db.$client.end({ timeout: 1 }); }
}
(process.argv.includes('--runtime') ? runtime() : main()).catch(error => { console.error(error); process.exitCode = 1; });
