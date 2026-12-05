/* eslint-disable @typescript-eslint/no-require-imports */
// Actual Admin server page and cards; synthetic services and navigation boundary.
// No accounts, database, providers, hosted access or external network requests.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const { build } = require('esbuild');
const { chromium, expect } = require('@playwright/test');

async function compile(baseline) {
    const result = await build({ write: false, outfile: 'admin-overview.cjs', bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', external: ['react', 'react-dom/server'],
        stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `
import React from'react';import{renderToStaticMarkup}from'react-dom/server';import Page from'./app/dashboard/admin/page';
import{DashboardIdentityProvider}from'./components/dashboard/dashboard-header';import Notifications from'./components/dashboard/notification-provider';
import{ThemeProvider}from'./components/theme-provider';import shell from'./components/dashboard/dashboard-shell.module.css';
async function resolve(node){if(Array.isArray(node))return Promise.all(React.Children.toArray(node).map(resolve));if(!React.isValidElement(node))return node;
if(typeof node.type==='function'&&node.type.constructor.name==='AsyncFunction'){const n=await resolve(await node.type(node.props));return React.isValidElement(n)?React.cloneElement(n,{key:node.key}):n;}
return React.cloneElement(node,{},await resolve(node.props.children));}
export async function render(){return renderToStaticMarkup(<ThemeProvider><DashboardIdentityProvider roleId={1} displayName="Synthetic Admin"><Notifications historyHref="/dashboard/admin/notifications">
<div className={shell.shell} data-shell-variant="admin-inset" data-desktop-navigation="navbar" data-sidebar-mode="expanded" data-navigation-profile="browser">
<header style={{height:64,marginBottom:16}}>Synthetic navigation boundary</header><div className={shell.content}>{await resolve(<Page/>)}</div></div>
</Notifications></DashboardIdentityProvider></ThemeProvider>);}` }, plugins: [{ name: 'admin-fixture', setup(b) {
            if (baseline) b.onLoad({ filter: /(?:app[\\/]dashboard[\\/]admin[\\/]page\.tsx|admin-overview\.(?:tsx|module\.css))$/ }, args => ({ contents: fs.readFileSync(path.join(baseline, path.basename(args.path)), 'utf8'), loader: args.path.endsWith('.css') ? 'local-css' : 'tsx', resolveDir: path.dirname(args.path) }));
            b.onResolve({ filter: /^next\/(link|navigation)$|^@\/lib\/services\/(dashboard|announcement)\.service$|^@\/lib\/auth\/authorization$|^@\/lib\/actions\/notification\.action$|dashboard-skeleton$/ }, args => ({ path: args.path, namespace: 'fixture' }));
            b.onLoad({ filter: /.*/, namespace: 'fixture' }, args => {
                let contents;
                if (args.path === 'next/link') contents = `export default function Link({prefetch,onNavigate,children,...props}){return <a {...props}>{children}</a>}`;
                else if (args.path === 'next/navigation') contents = `export const usePathname=()=>'/dashboard/admin';`;
                else if (args.path.endsWith('authorization')) contents = `export async function requireRole(){return {email:'synthetic@example.invalid'}}`;
                else if (args.path.endsWith('dashboard.service')) contents = `export async function getAdminDashboardStats(){return globalThis.__admin.stats}export async function getAdminRecentActivities(){return globalThis.__admin.activities}`;
                else if (args.path.endsWith('announcement.service')) contents = `export async function readAnnouncements(){return globalThis.__admin.announcements}`;
                else if (args.path.endsWith('notification.action')) contents = `export async function getNotificationPreviewAction(){}export async function markNotificationAsReadAction(){}export async function markAllNotificationsAsReadAction(){}`;
                else contents = `export default function Placeholder(){return <p>Loading dashboard</p>}`;
                return { contents, loader: 'tsx', resolveDir: process.cwd() };
            });
        } }] });
    const mod = { exports: {} };
    new Function('require', 'module', 'exports', result.outputFiles.find(f => f.path.endsWith('.cjs')).text)(require, mod, mod.exports);
    return { render: mod.exports.render, css: result.outputFiles.find(f => f.path.endsWith('.css')).text };
}
function fixture(empty = false) {
    const count = n => empty ? 0 : n;
    return { stats: { success: true, data: { totalUsers: count(12), totalGroups: count(14), totalResearchPapers: count(19), totalPublishedPapers: count(15), totalStudents: count(7), totalAdvisers: count(3),
        studentAffiliation: { strands: ['STEM', 'ABM', 'HUMSS', 'GAS', 'TVL', 'Unassigned'].map((label, i) => ({ label, value: count(i === 5 ? 5 : i === 0 ? 2 : 0) })) },
        usersByRole: ['Admin', 'Adviser', 'Student', 'Panel', 'Other'].map((role, i) => ({ role, count: count([1, 3, 7, 1, 0][i]) })),
        papersByStatus: ['Draft', 'In Review', 'Revision Required', 'Approved', 'Other'].map((status, i) => ({ status, count: count([1, 0, 3, 15, 0][i]) })) } },
        activities: { success: true, data: empty ? [] : Array.from({ length: 5 }, (_, i) => ({ id: i, action: ['Google Sign-In', 'Announcement Published', 'Research Group Member Removed'][i % 3], createdAt: new Date('2026-12-02T16:55:00Z') })) },
        announcements: { success: true, data: { records: empty ? [] : [{ id: 1, title: 'Research consultation schedule', message: 'Synthetic announcement with the existing preview and read action.', author: 'Synthetic Admin', publishedAt: '2026-12-02T00:00:00Z' }] } } };
}
async function main() {
    const current = await compile(), baseline = process.env.THESISHS_ADMIN_OVERVIEW_BASELINE ? await compile(process.env.THESISHS_ADMIN_OVERVIEW_BASELINE) : null;
    const evidence = fs.mkdtempSync(path.join(os.tmpdir(), 'thesishs-admin-overview-'));
    const baseCss = '@layer base {' + fs.readFileSync('node_modules/tailwindcss/preflight.css', 'utf8') + '}\n' + fs.readFileSync('app/globals.css', 'utf8').replace('@import "tailwindcss";', '');
    const browser = await chromium.launch({ headless: true }); const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors = [], measures = []; page.on('pageerror', e => errors.push(e.message)); await page.route('**/*', route => route.abort());
    const show = async (compiled, theme = 'dark') => page.setContent(`<html data-theme="${theme}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${baseCss}\n${compiled.css}</style></head><body>${await compiled.render()}</body></html>`);
    const measure = async label => measures.push({ label, ...await page.locator('main').evaluate(el => ({ width: el.clientWidth, height: el.clientHeight })) });
    try {
        globalThis.__admin = fixture(); if (baseline) { await show(baseline); await measure('before'); } await show(current); await measure('after');
        for (const width of [1920, 1440, 1280, 1024, 768, 390]) {
            await page.setViewportSize({ width, height: 1080 });
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `No overflow at ${width}`);
            const regions = ['Registered Students by Strand', 'Research Paper Status', 'Recent Activity'];
            const boxes = await Promise.all(regions.map(name => page.getByRole('region', { name, exact: true }).boundingBox()));
            if (width >= 1440) {
                assert.ok(Math.abs(boxes[0].y - boxes[1].y) < 1, 'Related charts share a row');
                assert.ok(boxes[2].x >= boxes[1].x + boxes[1].width, 'Activity has its own supporting column');
            }
            if (width < 1024) assert.ok(boxes[0].y < boxes[1].y && boxes[1].y < boxes[2].y, 'Narrow view follows the analytical reading order');
            await expect(page.getByRole('link', { name: /View All Activity/ })).toHaveAttribute('href', '/dashboard/admin/activity-logs');
            await expect(page.getByRole('heading', { name: 'Report assistance' })).toBeVisible();
            await expect(page.getByRole('link', { name: /Manage users/ })).toHaveAttribute('href', '/dashboard/admin/users');
            await expect(page.getByRole('link', { name: /View report guide/ })).toHaveAttribute('href', '/dashboard/admin/reports#admin-report-assistance');
            await expect(page.getByRole('link', { name: /Read announcement/ })).toHaveAttribute('href', '/dashboard/announcements?id=1');
            assert.equal(await page.locator('dl[aria-label="System statistics"] > div').count(), 4);
            assert.equal(await page.getByText('Total Students', { exact: true }).count(), 0);
            assert.equal(await page.getByText('Total Advisers', { exact: true }).count(), 0);
            const accountsByRole = page.getByRole('figure', { name: 'Accounts by role' });
            await expect(accountsByRole.locator('dl > div')).toHaveCount(5);
            await expect(accountsByRole.locator('dd')).toHaveText(['1', '3', '7', '1', '0']);
            await expect(accountsByRole.getByText('Panel', { exact: true })).toBeVisible();
            await expect(accountsByRole.getByText('Other', { exact: true })).toBeVisible();
            assert.equal(await page.getByText('Current status of research papers.', { exact: true }).count(), 0);
            assert.equal(await page.getByText('Reviewed guidance to help you understand report metrics.', { exact: true }).count(), 0);
            assert.equal(await page.locator('time[datetime="2026-12-02T16:55:00.000Z"]').count(), 5);
            const activityRegion = page.getByRole('region', { name: 'Recent Activity' });
            await expect(activityRegion.getByText('Google Sign-In', { exact: true })).toHaveCount(2);
            await expect(activityRegion.getByText('Announcement Published', { exact: true })).toHaveCount(2);
            if ([1920, 390].includes(width)) await page.screenshot({ path: path.join(evidence, `overview-${width}-dark.png`), fullPage: true });
        }
        await page.setViewportSize({ width: 1440, height: 1080 }); await show(current, 'light'); await page.screenshot({ path: path.join(evidence, 'overview-1440-light.png'), fullPage: true });
        await page.setViewportSize({ width: 390, height: 844 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Light mobile has no overflow');
        await page.screenshot({ path: path.join(evidence, 'overview-390-light.png'), fullPage: true });
        globalThis.__admin = fixture(true); await show(current);
        for (const text of ['No registered Students.', 'No research papers.', 'No registered accounts.', 'No system activity has been recorded yet.']) await expect(page.getByText(text, { exact: true })).toBeVisible();
        await expect(page.locator('[data-announcement-variant]')).toHaveCount(0);
        globalThis.__admin.stats = { success: false, message: 'Synthetic statistics unavailable' }; globalThis.__admin.activities = { success: false, message: 'Synthetic activity unavailable' };
        globalThis.__admin.announcements = { success: false, message: 'Synthetic announcements unavailable' }; await show(current);
        await expect(page.getByRole('alert').filter({ hasText: 'Synthetic statistics unavailable' })).toBeVisible();
        await expect(page.getByRole('alert').filter({ hasText: 'Synthetic activity unavailable' })).toBeVisible();
        await expect(page.getByRole('link', { name: /Open announcements/ })).toBeVisible();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        if (baseline) { assert.ok(measures[1].width > measures[0].width); assert.ok(measures[1].height < measures[0].height); } assert.deepEqual(errors, []);
        console.log(JSON.stringify({ status: 'PASS', evidence, measures, errors }, null, 2));
    } finally { delete globalThis.__admin; await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
