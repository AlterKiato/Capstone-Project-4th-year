/* eslint-disable @typescript-eslint/no-require-imports */
// Real directory, grouping/filter helpers and CSS; synthetic submissions/Next links.
// No server, database, manuscript retrieval or external requests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { build } = require('esbuild');
const { chromium, expect } = require('@playwright/test');

async function main() {
    const bundle = await build({ write: false, outfile: 'history.js', bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic',
        define: { 'process.env.NODE_ENV': '"production"' }, stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `
import React,{useState}from'react';import{createRoot}from'react-dom/client';import Directory from'./components/dashboard/adviser-submissions';import styles from'./components/dashboard/adviser-submissions.module.css';
const make=(id,paperId,version,status)=>({id,paperId,version,status,researchTitle:paperId===11?'A long synthetic research title with enough detail to wrap naturally in a narrow window':'Synthetic project '+paperId,groupName:'Synthetic Group '+paperId,studentFirstName:'Synthetic',studentLastName:'Student',submittedAt:'2026-11-'+String(id+10).padStart(2,'0')+'T08:00:00Z'});
function App(){const[items,setItems]=useState([make(1,11,'v1','Approved'),make(2,11,'v2','Revision Required'),make(3,11,'v3','Under Review'),make(4,12,'v1','Submitted'),make(5,12,'v2','Under Review'),make(6,13,'v1','Approved')]);window.empty=()=>setItems([]);return <div data-shell-variant="main-inset"><main className={styles.page}><Directory submissions={items}/></main></div>}
createRoot(document.getElementById('root')).render(<App/>);` }, plugins: [{ name: 'links-only', setup(b) {
            b.onResolve({ filter: /^next\/link$/ }, () => ({ path: 'link', namespace: 'fixture' }));
            b.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ loader: 'tsx', resolveDir: process.cwd(), contents: `export default function Link({children,...props}){return <a {...props}>{children}</a>}` }));
        } }] });
    const css = '@layer base {' + fs.readFileSync('node_modules/tailwindcss/preflight.css', 'utf8') + '}\n' + fs.readFileSync('app/globals.css', 'utf8').replace('@import "tailwindcss";', '') + '\n' + bundle.outputFiles.find(f => f.path.endsWith('.css')).text;
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1366, height: 1000 } }), errors = [];
    const evidence = fs.mkdtempSync(path.join(os.tmpdir(), 'thesishs-adviser-history-'));
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => route.abort());
    try {
        await page.setContent('<html data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div></body></html>');
        await page.addStyleTag({ content: css }); await page.addScriptTag({ content: bundle.outputFiles.find(f => f.path.endsWith('.js')).text });
        const first = page.locator('#history-toggle-11'), second = page.locator('#history-toggle-12'), panel = page.locator('#submission-history-11');
        await expect(first).toHaveAttribute('aria-expanded', 'false'); await expect(panel).toBeHidden();
        assert.equal(await first.evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)', 'Collapsed history stays quiet');
        const project = first.locator('xpath=ancestor::li[1]');
        assert.equal(await project.evaluate(el => getComputedStyle(el).borderLeftWidth), '0px', 'Project has no enclosing outline');
        assert.equal(await project.locator(':scope > div').nth(1).evaluate(el => getComputedStyle(el).borderTopWidth), '0px', 'Latest submission has no internal divider');
        assert.equal(await page.getByRole('button', { name: /^Version history/ }).count(), 2, 'Single-version project has no empty disclosure');
        await first.focus(); await page.keyboard.press('Enter'); await expect(panel).toBeVisible();
        await expect(panel.locator('li')).toHaveCount(2);
        assert.equal(await panel.evaluate(el => getComputedStyle(el).borderTopWidth), '0px', 'Expanded history uses a surface instead of another divider');
        assert.notEqual(await panel.evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
        assert.deepEqual(await panel.locator('a').evaluateAll(nodes => nodes.map(node => node.getAttribute('href'))), ['/dashboard/adviser/submissions/2', '/dashboard/adviser/submissions/1']);
        await page.keyboard.press('Space'); await expect(panel).toBeHidden();
        await first.click(); await second.click(); await expect(panel).toBeHidden();
        await page.getByLabel('Status filter').selectOption('reviewed');
        await expect(page.getByRole('heading', { name: 'Earlier reviewed versions' })).toBeVisible();
        await first.click(); await expect(panel.getByText('Matches Reviewed', { exact: true })).toHaveCount(2);
        for (const [width, theme] of [[1366, 'dark'], [390, 'light']]) {
            await page.setViewportSize({ width, height: 1000 }); await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `No overflow at ${width}`);
            const widthCheck = await first.evaluate(el => ({ trigger: el.getBoundingClientRect().width, container: el.parentElement.parentElement.clientWidth }));
            assert.ok(Math.abs(widthCheck.trigger - widthCheck.container) < 2, 'Disclosure fills its container');
            assert.ok(await first.evaluate(el => el.getBoundingClientRect().height >= 44), 'Disclosure retains its touch target');
            await page.screenshot({ path: path.join(evidence, `history-${width}-${theme}.png`), fullPage: true });
        }
        await page.getByLabel('Search submissions').fill('no-such-research'); await expect(page.getByText('No projects match your search and filters.')).toBeVisible();
        await page.getByRole('button', { name: 'Clear filters' }).click();
        assert.deepEqual(await page.locator('dl[aria-label="Submission versions"] dd').allTextContents(), ['1', '2', '3']);
        await page.evaluate(() => window.empty()); await expect(page.getByText(/No research submissions from your groups yet/)).toBeVisible();
        assert.doesNotMatch(fs.readFileSync('app/dashboard/adviser/submissions/page.tsx', 'utf8'), /LocalAIAssistance/);
        assert.doesNotMatch(fs.readFileSync('components/dashboard/local-ai-assistance.tsx', 'utf8'), /Adviser workflow assistance|adviserQuestions|getLocalAdviserAssistanceAction/);
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ status: 'PASS', evidence, errors }, null, 2));
    } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
