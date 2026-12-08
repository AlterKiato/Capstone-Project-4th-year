/* eslint-disable @typescript-eslint/no-require-imports */
// Real login form/selector and auth layout; mocked login action and fictional
// credential response. No database, real authentication or provider requests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { build } = require('esbuild');
const { chromium, expect } = require('@playwright/test');

async function main() {
    const bundle = await build({ write: false, outfile: 'demo-login.js', bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
        stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `import React from 'react';import {createRoot} from 'react-dom/client';import Form from './components/auth/login-form';import Layout from './app/(auth)/layout';
createRoot(document.getElementById('root')).render(<Layout><main className="auth-page"><h1>Welcome back</h1><p className="dashboard-welcome">Sign in to your research workspace.</p><Form demoStudentsEnabled={window.enabled}/><p className="auth-switch">Need a Student account? <a href="/register">Create an account</a></p></main></Layout>);` },
        plugins: [{ name: 'isolated-auth', setup(b) {
            b.onResolve({ filter: /^\/images\// }, args => ({ path: args.path, external: true }));
            b.onResolve({ filter: /^@\/lib\/actions\/auth.action$|^next\/link$|theme-selector$|brand-identity$/ }, args => ({ path: args.path, namespace: 'fixture' }));
            b.onLoad({ filter: /.*/, namespace: 'fixture' }, args => ({ loader: 'tsx', resolveDir: process.cwd(), contents:
                args.path.endsWith('auth.action') ? `export async function loginAction(){window.submissions++;return {success:false,message:'Synthetic action only'}}`
                    : args.path === 'next/link' ? `export default function Link({children,...props}){return <a {...props}>{children}</a>}`
                        : `export default function Decoration(){return null}` }));
        } }] });
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    const errors = []; page.on('pageerror', () => errors.push('page error'));
    const names = ['Joshua Ramos','Nathan Torres','Adrian Castillo','Paolo Mercado','Christian Tolentino','Francis Domingo','Carlo Rivera','Daniel Garcia','Rafael Dela Cruz'];
    const accounts = names.map((name, i) => ({ name, email: `fixture-${i}@example.invalid`, password: `Fictional-test-${i}` }));
    let requests = 0, status = 200, remainingMs = 60000;
    await page.route('**/*', route => {
        if (route.request().url().endsWith('/api/demo-student-accounts')) {
            requests++;
            return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ accounts, remainingMs }) });
        }
        if (route.request().url() === 'http://localhost/demo-test') return route.fulfill({ contentType: 'text/html', body: '<html data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div></body></html>' });
        return route.abort();
    });
    const boot = async (enabled = true) => {
        await page.goto('http://localhost/demo-test');
        await page.evaluate(enabled => {
            window.enabled = enabled; window.submissions = 0; window.copied = []; window.nativeClipboard = navigator.clipboard;
            Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => window.copied.push(value) } });
        }, enabled);
        await page.addStyleTag({ content: '@layer base {' + fs.readFileSync('node_modules/tailwindcss/preflight.css', 'utf8') + '}\n' + fs.readFileSync('app/globals.css', 'utf8').replace('@import "tailwindcss";', '') + '\n' + bundle.outputFiles.find(f => f.path.endsWith('.css')).text });
        await page.addScriptTag({ content: bundle.outputFiles.find(f => f.path.endsWith('.js')).text });
    };
    try {
        await boot();
        const toggle = page.getByRole('button', { name: 'Demo Student Accounts', exact: true });
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        assert.equal(requests, 0);
        await expect(page.locator('#demo-student')).toHaveCount(0);
        await toggle.click(); await expect(page.locator('#demo-student option')).toHaveCount(9);
        assert.deepEqual(await page.locator('#demo-student option').allTextContents(), names);
        await page.getByRole('button', { name: 'Reveal password', exact: true }).click();
        await expect(page.locator('#demo-password')).toHaveAttribute('type', 'text');
        await page.locator('#demo-student').selectOption('8');
        await expect(page.locator('#demo-password')).toHaveAttribute('type', 'password');
        await page.getByRole('button', { name: 'Copy email', exact: true }).click();
        await page.getByRole('button', { name: 'Copy password', exact: true }).click();
        assert.deepEqual(await page.evaluate(() => window.copied), [accounts[8].email, accounts[8].password]);
        await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://localhost' });
        await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: window.nativeClipboard }));
        await page.getByRole('button', { name: 'Copy email', exact: true }).click();
        assert.ok(await page.evaluate(expected => navigator.clipboard.readText().then(value => value === expected), accounts[8].email));
        await page.getByRole('button', { name: 'Copy password', exact: true }).click();
        assert.ok(await page.evaluate(expected => navigator.clipboard.readText().then(value => value === expected), accounts[8].password));
        await page.getByRole('button', { name: 'Use account', exact: true }).click();
        await expect(page.locator('#email')).toHaveValue(accounts[8].email);
        await expect(page.locator('#password')).toHaveValue(accounts[8].password);
        assert.equal(await page.evaluate(() => window.submissions), 0);
        await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('Denied'); } } }));
        await page.getByRole('button', { name: 'Copy email', exact: true }).click();
        await expect(page.getByRole('status')).toContainText('Select and copy');
        const evidence = fs.mkdtempSync(path.join(os.tmpdir(), 'thesishs-demo-login-'));
        for (const [width, height, theme] of [[1440, 1000, 'dark'], [390, 844, 'dark'], [360, 800, 'light']]) {
            await page.setViewportSize({ width, height });
            await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
            const use = page.getByRole('button', { name: 'Use account', exact: true });
            await use.scrollIntoViewIfNeeded();
            assert.ok((await use.boundingBox()).height >= 44);
            await page.screenshot({ path: path.join(evidence, `${width}-${theme}.png`), fullPage: true });
        }
        await toggle.click(); await expect(page.locator('#demo-password')).toHaveCount(0);
        await boot(false); await expect(toggle).toHaveCount(0);
        status = 404; await boot(); await toggle.click();
        await expect(page.getByRole('status')).toContainText('unavailable');
        status = 200; remainingMs = 1000; await boot(); await toggle.click();
        await expect(page.locator('#demo-student')).toBeVisible();
        await expect(page.getByRole('status')).toContainText('access has ended');
        await expect(page.locator('#demo-password')).toHaveCount(0);
        assert.equal(errors.length, 0);
        console.log('PASS: collapsed/expanded, nine options, reveal/reset, copy/failure, autofill without submission, disabled/unavailable/expiry, desktop and mobile Light/Dark.');
        console.log(`Synthetic visual evidence: ${evidence}`);
    } finally { await browser.close(); }
}
main().catch(() => { console.error('Demo selector browser verification failed (credential-safe output).'); process.exitCode = 1; });
