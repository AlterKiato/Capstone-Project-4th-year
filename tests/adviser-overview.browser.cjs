/* eslint-disable @typescript-eslint/no-require-imports */
// Actual server page/cards/styles rendered with synthetic service results.
// No Next server, database, accounts, provider calls or external network access.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const { build } = require('esbuild');
const { chromium, expect } = require('@playwright/test');

async function compile(baseline) {
    const result = await build({ write: false, outfile: 'overview.cjs', bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic',
        external: ['react', 'react-dom/server'], stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `
import React from 'react';import{renderToStaticMarkup}from'react-dom/server';import Page from'./app/dashboard/adviser/page';
import{DashboardIdentityProvider}from'./components/dashboard/dashboard-header';import Notifications from'./components/dashboard/notification-provider';
import{ThemeProvider}from'./components/theme-provider';import shell from'./components/dashboard/dashboard-shell.module.css';
async function resolve(node){if(Array.isArray(node))return Promise.all(React.Children.toArray(node).map(resolve));if(!React.isValidElement(node))return node;
if(typeof node.type==='function'&&node.type.constructor.name==='AsyncFunction'){const resolved=await resolve(await node.type(node.props));return React.isValidElement(resolved)?React.cloneElement(resolved,{key:node.key}):resolved;}
return React.cloneElement(node,{},await resolve(node.props.children));}
export async function render(){return renderToStaticMarkup(<ThemeProvider><DashboardIdentityProvider roleId={2} displayName="Synthetic Adviser"><Notifications historyHref="/dashboard/adviser/notifications">
<div className={shell.shell} data-shell-variant="main-inset" data-desktop-navigation="navbar" data-sidebar-mode="expanded" data-navigation-profile="browser">
<header style={{height:64,marginBottom:16}}>Synthetic navigation boundary</header><div className={shell.content}>{await resolve(<Page/>)}</div></div>
</Notifications></DashboardIdentityProvider></ThemeProvider>);}` }, plugins: [{ name: 'synthetic-overview', setup(b) {
            if (baseline) b.onLoad({ filter: /(?:app[\\/]dashboard[\\/]adviser[\\/]page\.tsx|adviser-overview\.module\.css)$/ }, args => ({ contents: fs.readFileSync(path.join(baseline, path.basename(args.path)), 'utf8'), loader: args.path.endsWith('.css') ? 'local-css' : 'tsx', resolveDir: path.dirname(args.path) }));
            b.onResolve({ filter: /^next\/(link|navigation)$|^@\/lib\/services\/(dashboard-account|adviser-dashboard|co-adviser|research-tracker|announcement)\.service$|^@\/lib\/actions\/notification\.action$|co-adviser-overview$|dashboard-skeleton$/ }, args => ({ path: args.path, namespace: 'fixture' }));
            b.onLoad({ filter: /.*/, namespace: 'fixture' }, args => {
                let contents;
                if (args.path === 'next/link') contents = `export default function Link({prefetch,onNavigate,children,...props}){return <a {...props}>{children}</a>}`;
                else if (args.path === 'next/navigation') contents = `export const usePathname=()=>'/dashboard/adviser';export function redirect(){throw Error('Unexpected redirect')}`;
                else if (args.path.endsWith('dashboard-account.service')) contents = `export async function getDashboardAccount(){return {roleId:2}}`;
                else if (args.path.endsWith('adviser-dashboard.service')) contents = `export async function getAdviserDashboard(){return globalThis.__overview.data}`;
                else if (args.path.endsWith('research-tracker.service')) contents = `export async function readResearchTracker(){return globalThis.__overview.tracker}`;
                else if (args.path.endsWith('announcement.service')) contents = `export async function readAnnouncements(){return globalThis.__overview.announcements}`;
                else if (args.path.endsWith('co-adviser.service')) contents = `export async function getCoAdviserWorkspace(){return {success:false,message:'No delegated assignments'}}`;
                else if (args.path.endsWith('notification.action')) contents = `export async function getNotificationPreviewAction(){}export async function markNotificationAsReadAction(){}export async function markAllNotificationsAsReadAction(){}`;
                else contents = `export default function Placeholder(){return <p>Other-role placeholder</p>}`;
                return { contents, loader: 'tsx', resolveDir: process.cwd() };
            });
        } }] });
    const syntheticModule = { exports: {} };
    new Function('require', 'module', 'exports', result.outputFiles.find(f => f.path.endsWith('.cjs')).text)(require, syntheticModule, syntheticModule.exports);
    return { render: syntheticModule.exports.render, css: result.outputFiles.find(f => f.path.endsWith('.css')).text };
}

function fixture(populated = true) {
    return {
        data: { totalGroups: 14, pending: populated ? 1 : 0,
            attention: populated ? [{ id: 9, researchTitle: 'Synthetic manuscript title', groupName: 'Research Group One', version: 'v9', status: 'Under Review', submittedAt: new Date('2026-11-26T00:00:00Z') }] : [],
            groups: populated ? [1, 2, 3].map(id => ({ id, groupName: `Synthetic Research Group ${id}`, strand: 'STEM', section: 'A', memberCount: id, projectCount: 1 })) : [] },
        tracker: { success: true, data: { summary: { papers: 19, configured: populated ? 40 : 0, verified: populated ? 18 : 0, awaiting: 0, overdue: 2, unconfigured: 0 }, queue: [] } },
        announcements: { success: true, data: { records: populated ? [{ id: 1, title: 'Research consultation schedule', message: 'Synthetic announcement to exercise the existing preview and action in its narrower card.', author: 'Synthetic Admin', publishedAt: '2026-12-02T00:00:00Z' }] : [] } },
    };
}

async function main() {
    const current = await compile();
    const baseline = process.env.THESISHS_OVERVIEW_BASELINE ? await compile(process.env.THESISHS_OVERVIEW_BASELINE) : null;
    const evidence = fs.mkdtempSync(path.join(os.tmpdir(), 'thesishs-adviser-overview-'));
    const baseCss = '@layer base {' + fs.readFileSync('node_modules/tailwindcss/preflight.css', 'utf8') + '}\n' + fs.readFileSync('app/globals.css', 'utf8').replace('@import "tailwindcss";', '');
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors = [], measures = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => route.abort());
    async function show(compiled, theme = 'dark') {
        const html = await compiled.render();
        await page.setContent(`<html data-theme="${theme}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${baseCss}\n${compiled.css}</style></head><body>${html}</body></html>`);
    }
    try {
        globalThis.__overview = fixture();
        if (baseline) { await show(baseline); measures.push({ label: 'before', ...await page.locator('main').evaluate(el => ({ width: el.clientWidth, height: el.clientHeight })) }); }
        await show(current);
        measures.push({ label: 'after', ...await page.locator('main').evaluate(el => ({ width: el.clientWidth, height: el.clientHeight })) });
        const reviews = page.getByRole('region', { name: 'Pending Manuscript Reviews' }), verification = page.getByRole('region', { name: 'Milestone Verification' }), groups = page.getByRole('region', { name: 'Research Groups', exact: true });
        for (const width of [1920, 1440, 1280, 1024, 390]) {
            await page.setViewportSize({ width, height: 1080 });
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `No overflow at ${width}`);
            await expect(reviews).toBeVisible(); await expect(groups).toBeVisible();
            assert.equal(await page.getByRole('link', { name: 'View Details: Synthetic manuscript title, v9' }).getAttribute('href'), '/dashboard/adviser/submissions/9');
            const boxes = await Promise.all([reviews, verification, groups].map(el => el.boundingBox()));
            if (width >= 1440) assert.ok(boxes.every(box => Math.abs(box.y - boxes[0].y) < 1), 'Three operational cards share a row');
            if (width < 1000) assert.ok(boxes[0].y < boxes[1].y && boxes[1].y < boxes[2].y, 'Mobile cards stack in reading order');
            if ([1920, 390].includes(width)) await page.screenshot({ path: path.join(evidence, `overview-${width}-dark.png`), fullPage: true });
        }
        await page.setViewportSize({ width: 1440, height: 1080 }); await show(current, 'light');
        await page.screenshot({ path: path.join(evidence, 'overview-1440-light.png'), fullPage: true });
        globalThis.__overview = fixture(false); await show(current);
        await expect(page.getByText('Not configured', { exact: true })).toBeVisible();
        await expect(page.getByText('No milestones currently await verification.', { exact: true })).toBeVisible();
        await expect(page.locator('[data-announcement-variant]')).toHaveCount(0);
        assert.equal(await page.locator('[aria-labelledby="institutional-progress-heading"]').evaluate(el => Math.round(el.getBoundingClientRect().width)), await page.locator('main').evaluate(el => Math.round(el.clientWidth - parseFloat(getComputedStyle(el).paddingLeft) - parseFloat(getComputedStyle(el).paddingRight))), 'No empty announcement column');
        globalThis.__overview.tracker = { success: false, message: 'Synthetic Tracker unavailable' }; await show(current);
        await expect(page.getByRole('alert').filter({ hasText: 'Synthetic Tracker unavailable' })).toHaveCount(2);
        assert.deepEqual(errors, []);
        if (baseline) { assert.ok(measures[1].width > measures[0].width); assert.ok(measures[1].height < measures[0].height); }
        console.log(JSON.stringify({ status: 'PASS', evidence, measures, errors }, null, 2));
    } finally { delete globalThis.__overview; await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
