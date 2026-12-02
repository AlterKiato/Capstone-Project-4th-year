/* eslint-disable @typescript-eslint/no-require-imports */
// Real shell, navbar, controls, CSS and draft boundary; synthetic identity,
// Next routing, action results and platform hints. No server, DB or hosted access.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { build } = require('esbuild');
const { chromium, expect } = require('@playwright/test');

async function bundle(baseline) {
    const result = await build({ write: false, outfile: 'desktop-navigation.js', bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic',
        define: { 'process.env.NODE_ENV': '"production"' }, stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `
import React,{useState,useEffect}from'react';import{createRoot}from'react-dom/client';
import Shell from './components/dashboard/dashboard-shell';import Header,{DashboardIdentityProvider}from'./components/dashboard/dashboard-header';
import Notifications from './components/dashboard/notification-provider';import{ThemeProvider}from'./components/theme-provider';
import{UnreadContext}from'./components/dashboard/messaging/unread-indicators';import Preferences from'./components/dashboard/sidebar-preferences';
import{dashboardLinks}from'./lib/constants/dashboard-navigation';import Boundary,{useReviewDraft}from'./app/dashboard/adviser/submissions/ReviewDraftBoundary';
import ReviewWorkspace from'./app/dashboard/adviser/submissions/ReviewWorkspace';import review from'./app/dashboard/adviser/submissions/review-workspace.module.css';
import messaging from'./components/dashboard/messaging/messaging.module.css';
window.fixture={role:2,main:true,mode:'browser',platform:'desktop',route:'/dashboard/adviser/groups',mounts:0,logout:0};
function Content(){const draft=useReviewDraft();useEffect(()=>{window.fixture.mounts++},[]);const messages=window.fixture.route.endsWith('/messages');
return <main className={messages?messaging.page:'dashboard-page'}><Header title="Research Groups" description="Synthetic operational workspace"/>
{messages?<div className={messaging.workspace} data-adviser="true"><div className={messaging.list}>Conversations</div><div className={messaging.chat}>
<div className={messaging.history}>{Array.from({length:60},(_,i)=><p key={i}>Synthetic message {i}</p>)}</div><textarea aria-label="Message composer"/></div></div>
:<><div data-width-probe="" style={{border:'1px solid var(--border)',padding:16}}>Synthetic directory uses available width</div>
<label>Feedback<textarea aria-label="Feedback draft" onChange={()=>draft.setDirty(true)}/></label><Preferences/>
<div className="guide-topic-nav">Guide navigation</div><div className={review.container}><ReviewWorkspace version="v1" document={<iframe className={review.frame} title="Synthetic PDF" src="about:blank"/>}><textarea aria-label="Review state" defaultValue="Preserved draft"/></ReviewWorkspace></div>
{Array.from({length:25},(_,i)=><p key={i}>Synthetic page content {i}</p>)}</>}
</main>}
function App(){const[s,setS]=useState({...window.fixture});useEffect(()=>{window.configure=patch=>{Object.assign(window.fixture,patch);setS({...window.fixture})};
window.navigate=route=>{history.pushState({},'',route);window.configure({route})};window.ready=true},[]);
return <ThemeProvider><DashboardIdentityProvider roleId={s.role} displayName="Synthetic Researcher"><Notifications historyHref="/dashboard/adviser/notifications">
<UnreadContext.Provider value={{totalUnread:3}}><Shell links={dashboardLinks(s.role)} canViewAdviserReports={s.main}><Boundary><Content/></Boundary></Shell></UnreadContext.Provider>
</Notifications></DashboardIdentityProvider></ThemeProvider>}
createRoot(document.getElementById('root')).render(<App/>);` }, plugins: [{ name: 'desktop-fixture', setup(b) {
            if (baseline) b.onLoad({ filter: /dashboard-shell\.(tsx|module\.css)$/ }, args => {
                const original = path.join(baseline, path.relative(process.cwd(), args.path));
                return { contents: fs.readFileSync(original, 'utf8'), loader: args.path.endsWith('.css') ? 'local-css' : 'tsx', resolveDir: path.dirname(args.path) };
            });
            b.onResolve({ filter: /^next\/(navigation|link|image)$|^@\/lib\/pwa\/(use-display-mode|research-push-client)$|^@\/lib\/actions\/(notification|auth)\.action$/ }, args => ({ path: args.path, namespace: 'fixture' }));
            b.onLoad({ filter: /.*/, namespace: 'fixture' }, args => {
                let contents;
                if (args.path === 'next/navigation') contents = `export const usePathname=()=>window.fixture.route;export const useRouter=()=>({push:window.navigate,refresh(){}});`;
                else if (args.path === 'next/link') contents = `export default function Link({onNavigate,prefetch,children,...props}){return <a {...props} onClick={e=>{if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();onNavigate?.();window.navigate(props.href)}}>{children}</a>}`;
                else if (args.path === 'next/image') contents = `export default function Image({unoptimized,...props}){return <img {...props}/>}`;
                else if (args.path.endsWith('use-display-mode')) contents = `export const useDisplayMode=()=>window.fixture.mode;export const usePwaPlatform=()=>window.fixture.platform;`;
                else if (args.path.endsWith('research-push-client')) contents = `export async function logoutWithResearchPushCleanup(action){return action()}`;
                else if (args.path.endsWith('auth.action')) contents = `export async function logoutAction(){window.fixture.logout++}`;
                else contents = `export async function getNotificationPreviewAction(){return {success:true,data:{unreadCount:2,recent:[]}}}export async function markNotificationAsReadAction(){}export async function markAllNotificationsAsReadAction(){}`;
                return { loader: 'tsx', contents, resolveDir: process.cwd() };
            });
        } }] });
    const css = '@layer base {' + fs.readFileSync('node_modules/tailwindcss/preflight.css', 'utf8') + '}\n' + fs.readFileSync('app/globals.css', 'utf8').replace('@import "tailwindcss";', '') + '\n' + result.outputFiles.find(f => f.path.endsWith('.css')).text;
    return '<!doctype html><html data-theme="light"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + css + '</style></head><body><div id="root"></div><script>' + result.outputFiles.find(f => f.path.endsWith('.js')).text + '</script></body></html>';
}

async function main() {
    const baseline = process.env.THESISHS_NAV_BASELINE;
    const before = baseline ? await bundle(baseline) : null, after = await bundle();
    const evidence = fs.mkdtempSync(path.join(os.tmpdir(), 'thesishs-desktop-navbar-'));
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1920, height: 900 }, reducedMotion: 'reduce' });
    const page = await context.newPage(), errors = [], widths = [];
    let html = before || after;
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.pathname.startsWith('/branding/')) return route.fulfill({ contentType: 'image/svg+xml', body: fs.readFileSync(path.join('public', url.pathname)) });
        return route.fulfill({ contentType: 'text/html', body: html });
    });
    const ready = async () => { await page.goto('http://navigation.test/dashboard/adviser/groups'); await page.waitForFunction(() => window.ready); };
    const configure = async patch => { await page.evaluate(patch => window.configure(patch), patch); await page.waitForTimeout(30); };
    const measure = async label => widths.push({ label, viewport: page.viewportSize().width, main: await page.locator('main').evaluate(el => el.getBoundingClientRect().width), inner: await page.locator('[data-width-probe]').evaluate(el => el.getBoundingClientRect().width) });
    try {
        if (before) { await ready(); await measure('before'); await page.setViewportSize({ width: 1280, height: 900 }); await measure('before'); }
        html = after; await page.setViewportSize({ width: 1920, height: 900 }); await ready(); await measure('after');
        const bar = page.locator('[data-desktop-navbar]'), more = bar.getByRole('button', { name: /^More/, includeHidden: true });
        await expect(bar).toBeVisible(); await expect(page.getByLabel('Workspace sidebar')).toBeHidden();
        for (const width of [1024, 1280, 1366, 1440, 1600, 1920]) {
            await page.setViewportSize({ width, height: 900 });
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `No horizontal overflow at ${width}`);
            const visible = await bar.locator('nav[aria-label="Desktop dashboard pages"] > a:visible').count();
            assert.equal(visible, width < 1200 ? 3 : width < 1400 ? 5 : 7);
            assert.equal(await bar.evaluate(el => getComputedStyle(el).borderRadius), '16px');
            const bounds = await bar.locator('nav > a:visible, nav > div > button:visible, [aria-label="Change theme"]').evaluateAll(nodes => nodes.map(el => el.getBoundingClientRect().toJSON()));
            for (let i = 1; i < bounds.length; i++) assert.ok(bounds[i - 1].right <= bounds[i].left, 'Navigation and controls do not overlap');
            if (width < 1400) await more.click(); else await expect(more).toBeHidden();
            const destinations = await bar.locator('nav a:visible').evaluateAll(nodes => nodes.map(el => el.getAttribute('href')));
            assert.equal(destinations.length, new Set(destinations).size, 'Every destination appears once');
            assert.equal(destinations.length, 9, 'Settings and System Guide are in the account dropdown; other destinations remain');
            if (width < 1400) { await page.keyboard.press('Escape'); await expect(more).toBeFocused(); }
            for (const name of ['Messages', 'Announcements']) {
                const icon = bar.getByRole('navigation', { name: 'Communication' }).getByRole('link', { name: new RegExp(`^${name}`) });
                await expect(icon).toBeVisible(); await expect(icon).toHaveAttribute('title', name);
                assert.equal(await icon.locator('span').count(), 0, `${name} uses an icon without visible words`);
                const target = await icon.boundingBox(); assert.ok(target.width >= 44 && target.height >= 44);
            }
            if (width === 1280) await measure('after');
        }
        await page.evaluate(() => scrollTo(0, 600)); assert.equal(Math.round((await bar.boundingBox()).y), 0);
        await page.evaluate(() => scrollTo(0, 0));
        await configure({ route: '/dashboard/adviser/messages' });
        await expect(more).not.toHaveAttribute('data-active-priority');
        await expect(bar.getByRole('link', { name: /^Messages/ }).first()).toBeVisible();
        await expect(bar.getByRole('navigation', { name: 'Communication' }).locator('[data-unread-badge]')).toBeVisible();
        await expect(bar.getByRole('link', { name: /^Messages/ }).first()).toHaveAttribute('aria-current', 'page');
        await configure({ route: '/dashboard/announcements' });
        await expect(bar.getByRole('navigation', { name: 'Communication' }).getByRole('link', { name: 'Announcements' })).toHaveAttribute('aria-current', 'page');
        await configure({ route: '/dashboard/adviser/messages' });
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.getByLabel('Message composer').click();
        await page.mouse.move(0, 0);
        const quietBorder = await more.evaluate(el => getComputedStyle(el).borderColor);
        await more.hover(); assert.notEqual(await more.evaluate(el => getComputedStyle(el).borderColor), quietBorder, 'More has a distinct hover treatment');
        await expect(more).toHaveAttribute('aria-expanded', 'true');
        await bar.getByRole('link', { name: 'Browse Repository', exact: true }).hover();
        await page.waitForTimeout(250); await expect(more).toHaveAttribute('aria-expanded', 'true');
        await page.mouse.move(0, 0); await expect(more).toHaveAttribute('aria-expanded', 'false');
        const composer = await page.getByLabel('Message composer').boundingBox(); assert.ok(composer.y + composer.height <= 900, 'Composer remains in viewport');
        await configure({ role: 2, main: false, route: '/dashboard/adviser/submissions/8' });
        await expect(bar.getByRole('link', { name: 'Review Submissions', exact: true })).toHaveAttribute('aria-current', 'page');
        await expect(bar.getByRole('link', { name: /^Messages/ }).first()).toBeVisible();
        await expect(bar.getByRole('link', { name: 'Reports', exact: true })).toHaveCount(0);
        await page.setViewportSize({ width: 1024, height: 900 });
        await configure({ route: '/dashboard/adviser/evaluation-criteria' });
        assert.ok((await more.evaluate(el => getComputedStyle(el).boxShadow)) !== 'none', 'Overflow current route marks More');
        await more.click(); await page.keyboard.press('Tab'); await expect(bar.getByRole('link', { name: 'Evaluation Criteria', exact: true }).last()).toBeFocused();
        await page.keyboard.press('Escape');
        await more.click(); await configure({ route: '/dashboard/guide' }); await configure({ route: '/dashboard/adviser/submissions/8' });
        await expect(more).toHaveAttribute('aria-expanded', 'false');
        await page.getByLabel('Feedback draft').fill('Keep this draft');
        page.once('dialog', dialog => dialog.dismiss()); await bar.getByRole('button', { name: /^Account:/ }).click(); await bar.getByRole('link', { name: 'Settings', exact: true }).click();
        await expect(page.getByLabel('Feedback draft')).toHaveValue('Keep this draft');
        await expect(bar.getByRole('button', { name: /^Account:/ })).toHaveAttribute('aria-expanded', 'true');
        await page.keyboard.press('Escape');
        await bar.getByRole('button', { name: /^Account:/ }).click();
        page.once('dialog', dialog => dialog.dismiss()); await bar.getByRole('button', { name: 'Logout', exact: true }).click();
        assert.equal(await page.evaluate(() => window.fixture.logout), 0, 'Cancelled dirty logout never dispatches');
        await page.keyboard.press('Escape'); await bar.getByRole('button', { name: /^Account:/ }).click();
        page.once('dialog', dialog => dialog.accept()); await bar.getByRole('link', { name: 'Settings', exact: true }).click();
        await expect(more).toHaveAttribute('aria-expanded', 'false'); assert.equal(await page.evaluate(() => window.fixture.route), '/dashboard/settings');
        await expect(page.getByText('Sidebar mode', { exact: true })).toHaveCount(0);
        assert.ok(await page.locator('main').evaluate(el => el.getBoundingClientRect().width <= 1360), 'Settings keeps its content cap');
        const account = bar.getByRole('button', { name: /^Account:/ }); await account.click(); await expect(bar.getByText('Synthetic Researcher', { exact: true })).toBeVisible();
        await expect(bar.getByRole('link', { name: 'System Guide', exact: true })).toBeVisible();
        assert.deepEqual(await bar.locator('[id$="-account"] a, [id$="-account"] button').allTextContents(), ['Settings', 'System Guide', 'Logout']);
        await expect(account).toHaveAttribute('data-active-priority', '0');
        await expect(more).not.toHaveAttribute('data-active-priority');
        await page.keyboard.press('Escape'); await expect(account).toBeFocused();
        await bar.getByRole('button', { name: 'Change theme', exact: true }).click(); await bar.getByRole('menuitemradio', { name: 'Dark' }).click();
        assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
        await bar.getByRole('button', { name: 'Notifications', exact: true }).click(); await expect(bar.getByRole('dialog', { name: 'Notifications' })).toBeVisible(); await page.keyboard.press('Escape');
        await configure({ role: 1, main: false, route: '/dashboard/admin/users' });
        await page.setViewportSize({ width: 1440, height: 900 }); await expect(bar.getByRole('link', { name: 'Manage Users', exact: true })).toBeVisible();
        for (const width of [1024, 1280, 1440, 1920]) {
            await page.setViewportSize({ width, height: 900 });
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Admin fits at ${width}`);
            assert.equal(await bar.locator('nav[aria-label="Desktop dashboard pages"] > a:visible').count(), width < 1200 ? 3 : width < 1400 ? 5 : 7);
            if (width < 1400) await more.click(); else await expect(more).toBeHidden();
            const destinations = await bar.locator('nav a:visible').evaluateAll(nodes => nodes.map(el => el.getAttribute('href')));
            assert.equal(destinations.length, 8, 'All existing Admin page destinations remain reachable');
            assert.equal(new Set(destinations).size, 8, 'No duplicated Admin destination');
            if (width < 1400) { await page.keyboard.press('Escape'); await expect(more).toBeFocused(); }
        }
        const adminCommunication = bar.getByRole('navigation', { name: 'Communication' });
        const announcements = adminCommunication.getByRole('link', { name: 'Announcements', exact: true });
        await expect(announcements).toHaveAttribute('title', 'Announcements');
        assert.equal(await announcements.locator('span').count(), 0);
        await expect(adminCommunication.getByRole('link', { name: /^Messages/ })).toHaveCount(0);
        await configure({ route: '/dashboard/announcements' }); await expect(announcements).toHaveAttribute('aria-current', 'page');
        await configure({ route: '/dashboard/admin/repository' });
        await expect(bar.getByRole('link', { name: 'Repository Management', exact: true })).toHaveAttribute('aria-current', 'page');
        await expect(bar.getByRole('link', { name: 'Repository Management', exact: true })).toHaveText('Publications');
        await page.setViewportSize({ width: 1024, height: 900 });
        await more.hover(); await expect(more).toHaveAttribute('aria-expanded', 'true');
        await expect(bar.getByRole('link', { name: 'Repository Management', exact: true }).last()).toBeVisible();
        await more.focus();
        await page.keyboard.press('Escape'); await expect(more).toBeFocused();
        const adminAccount = bar.getByRole('button', { name: /^Account:/ }); await adminAccount.click();
        assert.deepEqual(await bar.locator('[id$="-account"] a, [id$="-account"] button').allTextContents(), ['Settings', 'System Guide', 'Logout']);
        await page.keyboard.press('Escape');
        await page.setViewportSize({ width: 1920, height: 900 });
        assert.equal(await bar.locator('nav[aria-label="Desktop dashboard pages"] > a:visible').count(), 7, 'Admin uses available desktop width');
        await page.screenshot({ path: path.join(evidence, 'admin-dark.png') });
        for (const mode of ['expanded', 'compact', 'hidden']) {
            await page.evaluate(mode => { localStorage.setItem('thesishs-navigation-v1-desktop', mode); dispatchEvent(new StorageEvent('storage', { key: 'thesishs-navigation-v1-desktop', newValue: mode, storageArea: localStorage })); }, mode);
            await configure({ mode: 'standalone', platform: 'desktop' }); await expect(bar).toBeVisible(); await expect(page.getByLabel('Workspace sidebar')).toBeHidden();
            assert.equal(await page.evaluate(() => localStorage.getItem('thesishs-navigation-v1-desktop')), mode);
        }
        for (const role of [3, 4]) { await configure({ role, mode: 'browser', route: role === 3 ? '/dashboard/student' : '/dashboard' }); await expect(bar).toHaveCount(0); await expect(page.getByLabel('Workspace sidebar')).toBeVisible(); await expect(page.getByLabel('Sidebar mode')).toBeVisible(); }
        await configure({ role: 2, main: true, route: '/dashboard/adviser/groups', mode: 'standalone', platform: 'ios' });
        await expect(bar).toHaveCount(0); await expect(page.getByRole('navigation', { name: 'Primary dashboard pages' })).toBeVisible();
        await configure({ platform: 'android' }); await expect(page.getByRole('navigation', { name: 'Primary dashboard pages' })).toBeVisible();
        await configure({ mode: 'browser', platform: 'desktop' }); await page.setViewportSize({ width: 800, height: 900 });
        await expect(bar).toBeHidden(); await page.getByRole('button', { name: 'Open navigation menu', exact: true }).click();
        await expect(page.getByRole('dialog', { name: 'Navigation', exact: true })).toBeVisible(); await page.keyboard.press('Escape');
        await page.setViewportSize({ width: 1440, height: 900 }); await configure({ mode: 'standalone' });
        const draft = page.getByLabel('Review state'); await draft.fill('Persistent review');
        assert.equal(await page.locator('iframe').evaluate(el => getComputedStyle(el.parentElement.parentElement).gridTemplateColumns.split(' ').length), 2, 'PWA wide review splits');
        await configure({ mode: 'browser' }); await expect(draft).toHaveValue('Persistent review');
        assert.equal(await page.locator('iframe').evaluate(el => getComputedStyle(el.parentElement.parentElement).gridTemplateColumns.split(' ').length), 1, 'Browser review remains stacked');
        await page.evaluate(() => document.documentElement.dataset.theme = 'light'); await page.screenshot({ path: path.join(evidence, 'adviser-light.png') });
        await configure({ role: 2, main: true, route: '/dashboard/adviser/messages' });
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.evaluate(() => document.documentElement.dataset.theme = 'dark'); await page.screenshot({ path: path.join(evidence, 'adviser-icons-dark.png') });
        assert.equal(await bar.getByRole('navigation', { name: 'Communication' }).locator('[data-unread-badge]').evaluate(el => getComputedStyle(el).fontSize), '11px', 'Saved compact rail mode does not hide navbar unread counts');
        assert.deepEqual(errors, []);
        if (before) for (const width of [1280, 1920]) assert.ok(widths.find(x => x.label === 'after' && x.viewport === width).inner > widths.find(x => x.label === 'before' && x.viewport === width).inner, 'Measured inner width increases');
        console.log(JSON.stringify({ status: 'PASS', evidence, widths, errors }, null, 2));
    } finally { await context.close(); await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
