/* eslint-disable @typescript-eslint/no-require-imports */
// Isolated Next runtime, synthetic data only; never uses the application DB/auth.
// 1. node tests/activity-log-title.browser.cjs --prepare
// 2. node node_modules/next/dist/bin/next dev test-results/activity-title-runtime --hostname 127.0.0.1 --port 3219
// 3. node tests/activity-log-title.browser.cjs [--filters-only]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transformSync } = require('esbuild');
const { chromium } = require('@playwright/test');
const output = path.resolve('test-results/activity-title-runtime');
const activityPath = '/dashboard/admin/activity-logs';

function prepare() {
    const app = path.join(output, 'app');
    const route = path.join(app, 'dashboard/admin/activity-logs');
    fs.mkdirSync(route, { recursive: true });
    fs.mkdirSync(path.join(app, 'other'), { recursive: true });
    fs.writeFileSync(path.join(output, 'package.json'), JSON.stringify({ name: 'activity-title-reproduction', private: true }));
    fs.writeFileSync(path.join(output, 'next.config.js'), 'module.exports={devIndicators:false,agentRules:false};');
    fs.writeFileSync(path.join(app, 'layout.jsx'), `export const metadata={title:'ThesiSHS AI'};
export default function Layout({children}){return <html lang="en"><body>{children}</body></html>}`);
    for (const [source, target] of [
        ['activity-category-filter', 'Category'], ['activity-log-title-guard', 'TitleGuard'],
        ['activity-search-input', 'Search'],
    ]) {
        fs.writeFileSync(path.join(app, target + '.jsx'), transformSync(
            fs.readFileSync('components/dashboard/' + source + '.tsx', 'utf8'),
            { loader: 'tsx', format: 'esm', jsx: 'preserve' },
        ).code);
    }
    fs.writeFileSync(path.join(app, 'Refresh.jsx'), '"use client";import {useRouter} from "next/navigation";export default function Refresh(){const router=useRouter();return <button onClick={()=>router.refresh()}>Refresh fixture</button>}');
    fs.writeFileSync(path.join(route, 'page.jsx'), `import Form from 'next/form';
import Link from 'next/link';import Category from '../../../Category';import Guard from '../../../TitleGuard';
import Search from '../../../Search';import Refresh from '../../../Refresh';
export default async function Page({searchParams}){
 const q=await searchParams;await new Promise(resolve=>setTimeout(resolve,120));
 return <main><Guard pathname="${activityPath}"/><h1>Activity Logs</h1>
 <Form action="${activityPath}" prefetch={false} scroll={false}>
 <input name="page" type="hidden" value="1"/>
 <label>Search activity<Search query={{q:q.q||'',category:q.category||'all',page:Number(q.page||1)}}/></label>
 <label>Event category<Category category={q.category||'all'}>
 <option value="all">All categories</option><option value="users">User Management</option>
 <option value="groups">Research Groups</option></Category></label></Form>
 <Refresh/><output data-render={Date.now()}/>
 <p>Selected: {q.category||'all'}</p><p>Search: {q.q||'empty'}</p><p>Page: {q.page||'1'}</p>
 <Link href={'?page=2&q='+encodeURIComponent(q.q||'')+'&category='+(q.category||'all')} prefetch={false}>Next</Link>
 <Link href="/other" prefetch={false}>Other</Link></main>;
}`);
    fs.writeFileSync(path.join(route, 'loading.jsx'), 'export default function Loading(){return <p>Loading activity history</p>}');
    fs.writeFileSync(path.join(app, 'other/page.jsx'), `export const metadata={title:'Other destination'};
export default function Page(){return <h1>Other destination</h1>}`);
    console.log('Prepared isolated fixture: ' + output);
}

async function verifyFilters(page) {
    const checks = [];
    const search = page.getByLabel('Search activity');
    async function restored(q, category, number, label) {
        await page.getByText('Search: ' + q, { exact: true }).waitFor();
        await page.getByText('Selected: ' + category, { exact: true }).waitFor();
        await page.getByText('Page: ' + number, { exact: true }).waitFor();
        await page.waitForFunction(({ q, category }) => document.querySelector('[name="q"]').value === q && document.querySelector('[name="category"]').value === category, { q, category });
        const parameters = new URL(page.url()).searchParams;
        assert.equal(parameters.get('q'), q);
        assert.equal(parameters.get('category'), category);
        assert.equal(Number(parameters.get('page')), number);
        checks.push(label);
    }
    await page.goto('http://127.0.0.1:3219' + activityPath + '?page=3&q=alpha&category=users', { waitUntil: 'networkidle' });
    await restored('alpha', 'users', 3, 'initial URL authority');
    await search.fill('draft search');
    const before = await page.locator('[data-render]').getAttribute('data-render');
    await page.getByRole('button', { name: 'Refresh fixture' }).click();
    await page.waitForFunction(value => document.querySelector('[data-render]').getAttribute('data-render') !== value, before);
    assert.equal(await search.inputValue(), 'draft search', 'Same-query server rerender preserves draft');
    checks.push('ordinary same-URL rerender preserves draft');
    await page.getByLabel('Event category').selectOption('groups');
    await restored('draft search', 'groups', 1, 'automatic category submits draft and resets pagination');
    await search.fill('beta');
    await search.press('Enter');
    await restored('beta', 'groups', 1, 'Enter search preserves selected category');
    await page.goBack();
    await restored('draft search', 'groups', 1, 'Back restores previous search');
    await page.goBack();
    await restored('alpha', 'users', 3, 'Back restores search/category/page');
    await page.goForward();
    await restored('draft search', 'groups', 1, 'Forward restores submitted draft/category');
    await page.goForward();
    await restored('beta', 'groups', 1, 'Forward restores search');
    await page.getByRole('link', { name: 'Next', exact: true }).click();
    await restored('beta', 'groups', 2, 'pagination preserves filters');
    await search.fill('unsubmitted page draft');
    await page.goBack();
    await restored('beta', 'groups', 1, 'same-q page-only Back discards stale draft');
    await search.fill('another unsubmitted draft');
    await page.goForward();
    await restored('beta', 'groups', 2, 'same-q page-only Forward discards stale draft');
    await page.getByLabel('Event category').selectOption('users');
    await restored('beta', 'users', 1, 'category change resets page with unchanged search');
    await page.getByLabel('Event category').selectOption('groups');
    await restored('beta', 'groups', 1, 'category-only history entry with same search/page');
    await search.fill('unsubmitted category draft');
    await page.goBack();
    await restored('beta', 'users', 1, 'same-q category-only Back restores both controls');
    await search.fill('another category draft');
    await page.goForward();
    await restored('beta', 'groups', 1, 'same-q category-only Forward restores both controls');
    fs.writeFileSync(path.join(output, 'filter-receipt.json'), JSON.stringify({ checks, count: checks.length, evidence: 'isolated Next/Chromium; synthetic data; no DB/auth' }, null, 2));
    console.log('PASS: ' + checks.length + ' focused filter/navigation checks; draft preservation, Enter/category submission, page reset and Back/Forward including same-q page/category transitions');
}

async function verify() {
    const browser = await chromium.launch({ headless: true, args: ['--disable-gpu'] });
    try {
        const page = await browser.newPage();
        if (process.argv.includes('--filters-only')) {
            await verifyFilters(page);
            return;
        }
        await page.addInitScript(() => {
            window.titleProbe = { armed: false, changes: [], paintGaps: [] };
            let previous;
            new MutationObserver(() => queueMicrotask(() => {
                if (!window.titleProbe.armed) return;
                const title = document.title;
                if (title !== previous) {
                    window.titleProbe.changes.push({ title, time: performance.now() });
                    previous = title;
                }
            })).observe(document, { subtree: true, childList: true, characterData: true });
            const tick = () => {
                if (window.titleProbe.armed && !document.title) window.titleProbe.paintGaps.push(performance.now());
                requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        });
        await page.goto('http://127.0.0.1:3219' + activityPath, { waitUntil: 'networkidle' });
        await page.waitForFunction(() => document.title === 'ThesiSHS AI');
        await page.evaluate(() => { window.titleProbe.armed = true; });
        for (const category of ['users', 'groups']) {
            await page.getByLabel('Event category').selectOption(category);
            await page.waitForURL('**category=' + category);
            await page.getByText('Selected: ' + category, { exact: true }).waitFor();
        }
        await page.getByLabel('Search activity').fill('synthetic query');
        await page.getByLabel('Search activity').press('Enter');
        await page.getByText('Search: synthetic query', { exact: true }).waitFor();
        assert.equal(new URL(page.url()).searchParams.get('page'), '1');
        assert.equal(new URL(page.url()).searchParams.get('category'), 'groups');
        await page.getByRole('link', { name: 'Next', exact: true }).click();
        await page.getByText('Page: 2', { exact: true }).waitFor();
        await page.goBack();
        await page.getByText('Page: 1', { exact: true }).waitFor();
        await page.goForward();
        await page.getByText('Page: 2', { exact: true }).waitFor();
        const receipt = await page.evaluate(() => ({
            title: document.title, titleCount: document.head.querySelectorAll('title').length,
            fallbackCount: document.head.querySelectorAll('[data-activity-log-title-fallback]').length, ...window.titleProbe,
        }));
        assert.equal(receipt.title, 'ThesiSHS AI');
        assert.equal(receipt.titleCount, 1, 'Exactly one title remains');
        assert.equal(receipt.fallbackCount, 0, 'Fallback removed after framework title returns');
        assert.equal(receipt.changes.filter(event => !event.title).length, 0, 'No empty title after mutation microtasks settle');
        assert.equal(receipt.paintGaps.length, 0, 'No frame painted with an empty title');
        await page.getByRole('link', { name: 'Other', exact: true }).click();
        await page.getByRole('heading', { name: 'Other destination' }).waitFor();
        await page.waitForFunction(() => document.title === 'Other destination');
        assert.equal(await page.locator('head title').count(), 1, 'Other-route metadata remains authoritative');
        fs.writeFileSync(path.join(output, 'fixed-receipt.json'), JSON.stringify(receipt, null, 2));
        console.log('PASS: stable title, single canonical title, category/search, page reset, pagination, Back/Forward and route-exit cleanup');
    } finally {
        await browser.close();
    }
}

if (process.argv.includes('--prepare')) prepare();
else verify().catch(error => { console.error(error); process.exitCode = 1; });
