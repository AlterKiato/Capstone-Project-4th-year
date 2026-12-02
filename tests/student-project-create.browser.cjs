/* eslint-disable @typescript-eslint/no-require-imports */
// Real StudentResearch + native ResearchDialog + styles; fictional workspace/actions.
// One Chromium page, no server/database/provider requests, default browser zoom.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { build } = require('esbuild');
const { chromium, expect } = require('@playwright/test');
async function main() {
    const bundle = await build({ write: false, outfile: 'create-project.js', bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
        stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `import React from'react';import{createRoot}from'react-dom/client';import Research from'./components/dashboard/student-research';
createRoot(document.getElementById('root')).render(<main className="dashboard-page"><Research workspace={{email:'synthetic@example.invalid',groups:[{id:1,groupName:'Synthetic Research Group'}],projects:[],submissions:[]}} target={{}}/></main>);` },
        plugins: [{ name: 'synthetic-create', setup(b) {
            b.onResolve({ filter: /^next\/(navigation|link)$|^@\/lib\/actions\/student-research.action$|submission-upload-dialog$|DownloadSubmissionButton$|student-feedback-dialog$|research-progress$|revision-checklist$|student-evaluation-dialog$/ }, args => ({ path: args.path, namespace: 'fixture' }));
            b.onLoad({ filter: /.*/, namespace: 'fixture' }, args => ({ loader: 'tsx', resolveDir: process.cwd(), contents: args.path === 'next/navigation' ? `export function useRouter(){return {replace(href){window.model.route=href},refresh(){window.model.refreshes++}}}`
                : args.path === 'next/link' ? `export default function Link({prefetch,children,...props}){return <a {...props}>{children}</a>}`
                    : args.path.endsWith('student-research.action') ? `window.model={calls:[],refreshes:0,route:'',result:{success:false,message:'Synthetic validation response'},delay:100};export async function createStudentResearchAction(form){window.model.calls.push(Object.fromEntries(form));await new Promise(r=>setTimeout(r,window.model.delay));return window.model.result;}`
                        : `export default function Unused(){return null}` }));
        } }] });
    const evidence = fs.mkdtempSync(path.join(os.tmpdir(), 'thesishs-student-project-create-'));
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.route('**/*', route => route.abort());
    try {
        await page.setContent('<html data-theme="light"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div></body></html>');
        await page.addStyleTag({ content: '@layer base {' + fs.readFileSync('node_modules/tailwindcss/preflight.css', 'utf8') + '}\n' + fs.readFileSync('app/globals.css', 'utf8').replace('@import "tailwindcss";', '') + '\n' + bundle.outputFiles.find(f => f.path.endsWith('.css')).text });
        await page.addScriptTag({ content: bundle.outputFiles.find(f => f.path.endsWith('.js')).text });
        const open = page.getByRole('button', { name: /Create Project/ }), dialog = page.getByRole('dialog', { name: 'Create Research Project', exact: true });
        await open.click(); await expect(dialog).toBeVisible();
        for (const [width, height, theme] of [[1280, 720, 'light'], [1920, 900, 'dark'], [390, 640, 'light'], [768, 540, 'dark']]) {
            await page.setViewportSize({ width, height }); await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
            const box = await dialog.boundingBox(); assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1);
            for (const name of ['Close Create Research Project', 'Cancel', 'Create project']) {
                const button = dialog.getByRole('button', { name, exact: true }), bounds = await button.boundingBox(); assert.ok(bounds.height >= 44); assert.ok(bounds.y + bounds.height <= height);
            }
            assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth), 'No horizontal dialog overflow');
            await page.screenshot({ path: path.join(evidence, `create-${width}-${height}-${theme}.png`) });
        }
        const footer = dialog.getByRole('button', { name: 'Create project', exact: true });
        const before = await footer.boundingBox();
        await dialog.locator('textarea').evaluate(el => { el.style.height = '700px'; el.parentElement.parentElement.scrollTop = 1000; });
        assert.equal(Math.round((await footer.boundingBox()).y), Math.round(before.y), 'Actions stay fixed while the form body scrolls');
        await page.setViewportSize({ width: 1280, height: 720 });
        await dialog.getByLabel('Research Title', { exact: true }).fill('Synthetic accepted title'); await dialog.getByLabel('Abstract', { exact: true }).fill('Synthetic abstract.');
        page.once('dialog', d => d.dismiss()); await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
        await expect(dialog.getByLabel('Research Title', { exact: true })).toHaveValue('Synthetic accepted title');
        await dialog.locator('form').evaluate(form => { form.requestSubmit(); form.requestSubmit(); });
        await expect(dialog.getByRole('status')).toContainText('Synthetic validation response');
        const statusBounds = await dialog.getByRole('status').boundingBox(); assert.ok(statusBounds.y + statusBounds.height <= 720, 'Validation response remains in the viewport');
        assert.equal(await page.evaluate(() => window.model.calls.length), 1);
        assert.deepEqual(await page.evaluate(() => window.model.calls[0]), { groupId: '1', title: 'Synthetic accepted title', abstract: 'Synthetic abstract.', category: '', keywords: '' });
        page.once('dialog', d => d.accept()); await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); await expect(dialog).toHaveCount(0); await expect(open).toBeFocused();
        await open.click(); await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0); await expect(open).toBeFocused();
        assert.deepEqual(errors, []); console.log(JSON.stringify({ status: 'PASS', evidence, errors }, null, 2));
    } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
