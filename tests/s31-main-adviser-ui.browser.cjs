/* eslint-disable @typescript-eslint/no-require-imports */
// One synthetic Chromium component run; no Next server, database or hosted requests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { build } = require('esbuild');
const { chromium, expect } = require('@playwright/test');

async function main() {
    const bundle = await build({ write: false, outfile: 'ui.js', bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic',
        define: { 'process.env.NODE_ENV': '"production"' },
        stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `import React from 'react';import{createRoot}from'react-dom/client';import Panel from './components/dashboard/admin-main-adviser';import Management from './components/dashboard/admin-user-management';const root=createRoot(document.getElementById('root'));window.renderPanel=(configuration,key=0)=>root.render(<div data-shell-variant="admin-inset"><main className="dashboard-page admin-surface"><Management accounts={<Panel key={key} configuration={configuration}/>} sections={<p>Academic sections content boundary</p>}/></main></div>);` },
        plugins: [{ name: 'synthetic-boundaries', setup(builder) {
            builder.onResolve({ filter: /^@\/lib\/actions\// }, () => ({ path: 'actions', namespace: 'mock' }));
            builder.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: 'navigation', namespace: 'mock' }));
            builder.onLoad({ filter: /.*/, namespace: 'mock' }, args => ({ loader: 'js', contents: args.path === 'actions'
                ? `window.__state={calls:[],raCalls:[],refreshes:0,delay:0,result:{success:true,kind:'success',message:'Main Research Adviser designation saved.'}};export async function designateMainAdviserAction(input){window.__state.calls.push(input);await new Promise(r=>setTimeout(r,window.__state.delay));return window.__state.result;}export async function designateResearchAdviserAction(input){window.__state.raCalls.push(input);await new Promise(r=>setTimeout(r,window.__state.delay));return window.__state.result;}export async function assignResearchAdviserAction(){throw Error('Not in scope');}export async function getGroupResearchAdviserAction(){return null;}export async function renameAdviserGroupAction(){throw Error('Not in scope');}`
                : `export function useRouter(){return {refresh(){window.__state.refreshes++;}}}` }));
        } }],
    });
    const browser = await chromium.launch({ headless: true });
    const evidence = fs.mkdtempSync(path.join(os.tmpdir(), 'thesishs-admin-designation-'));
    try {
        const page = await browser.newPage({ viewport: { width: 360, height: 720 } });
        const errors = [], requests = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => { requests.push(route.request().url()); return route.abort(); });
        await page.setContent('<html data-theme="light"><body><div id="root"></div></body></html>');
        await page.addStyleTag({ content: '@layer base {' + fs.readFileSync('node_modules/tailwindcss/preflight.css', 'utf8') + '}\n' + fs.readFileSync('app/globals.css', 'utf8') + '\n' + bundle.outputFiles.find(file => file.path.endsWith('.css')).text });
        await page.addScriptTag({ content: bundle.outputFiles.find(file => file.path.endsWith('.js')).text });
        const first = { id: 20, firstName: 'Synthetic', lastName: 'First', email: 'first@example.invalid' };
        const second = { id: 30, firstName: 'Synthetic', lastName: 'Second', email: 'second@example.invalid' };
        const empty = { revision: 0, current: null, eligibleAdvisers: [], researchAdvisers: [] };
        await page.evaluate(configuration => window.renderPanel(configuration), empty);
        const accounts = page.getByRole('tab', { name: 'Advisers & accounts', exact: true }), sections = page.getByRole('tab', { name: 'Academic Sections', exact: true });
        await expect(accounts).toHaveAttribute('aria-selected', 'true');
        await sections.click(); await expect(page.getByText('Academic sections content boundary')).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Adviser designations', exact: true })).toBeHidden();
        await page.keyboard.press('ArrowLeft'); await expect(accounts).toBeFocused();
        await page.keyboard.press('End'); await expect(sections).toBeFocused();
        await page.keyboard.press('Home'); await expect(accounts).toBeFocused();
        await expect(page.getByText('Select an active Adviser to fill this position.')).toBeVisible();
        await expect(page.getByText('Vacant', { exact: true })).toHaveCount(3);
        await expect(page.getByLabel('Eligible Adviser')).toBeDisabled();
        const available = { ...empty, eligibleAdvisers: [first, second] };
        await page.evaluate(configuration => window.renderPanel(configuration, 1), available);
        await page.getByRole('button', { name: 'Designate Research Adviser 1' }).click();
        let raDialog = page.getByRole('dialog', { name: 'Research Adviser 1', exact: true });
        await raDialog.getByLabel('New designation').selectOption('30');
        await expect(raDialog).toContainText('Current designation: Vacant');
        await expect(raDialog).toContainText('New designation: Synthetic Second (second@example.invalid)');
        await raDialog.getByRole('button', { name: 'Confirm designation', exact: true }).click();
        assert.deepEqual(await page.evaluate(() => window.__state.raCalls), [{ position: 1, adviserId: 30, expectedRevision: 0, confirmed: true }]);
        const assignedRA = { ...available, revision: 1, researchAdvisers: [{ ...second, position: 1, eligible: true }] };
        await page.evaluate(configuration => window.renderPanel(configuration, 2), assignedRA);
        await page.getByRole('button', { name: 'Change Research Adviser 1' }).click();
        raDialog = page.getByRole('dialog', { name: 'Research Adviser 1', exact: true });
        await raDialog.getByLabel('New designation').selectOption('');
        await expect(raDialog.getByRole('button', { name: 'Confirm removal', exact: true })).toBeVisible();
        await expect(raDialog).toContainText('Historical work remains attributed to its original author.');
        await raDialog.getByRole('button', { name: 'Confirm removal', exact: true }).click();
        assert.deepEqual(await page.evaluate(() => window.__state.raCalls.at(-1)), { position: 1, adviserId: null, expectedRevision: 1, confirmed: true });
        await page.evaluate(configuration => window.renderPanel(configuration, 3), available);
        await page.getByLabel('Eligible Adviser').selectOption('20');
        await page.getByRole('button', { name: 'Review designation' }).click();
        let dialog = page.getByRole('dialog', { name: 'Designate Main Research Adviser', exact: true });
        await expect(dialog).toBeVisible(); assert.equal(await page.evaluate(() => window.__state.calls.length), 0);
        await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
        await expect(page.getByRole('button', { name: 'Review designation' })).toBeFocused();
        await page.getByRole('button', { name: 'Review designation' }).click();
        await dialog.getByRole('button', { name: 'Confirm designation', exact: true }).click();
        await expect(dialog).toHaveCount(0);
        assert.deepEqual(await page.evaluate(() => window.__state.calls), [{ mainAdviserId: 20, expectedRevision: 0, confirmed: true }]);
        const configured = { revision: 1, current: { ...first, eligible: true }, eligibleAdvisers: [first, second], researchAdvisers: [] };
        await page.evaluate(configuration => window.renderPanel(configuration, 2), configured);
        await page.getByLabel('Eligible Adviser').selectOption('20');
        await expect(page.getByRole('button', { name: 'Review replacement' })).toBeDisabled();
        await page.getByLabel('Eligible Adviser').selectOption('30');
        await sections.click(); await accounts.click(); await expect(page.getByLabel('Eligible Adviser')).toHaveValue('30');
        await page.getByRole('button', { name: 'Review replacement' }).click();
        dialog = page.getByRole('dialog', { name: 'Replace Main Research Adviser', exact: true });
        await expect(dialog).toContainText('Current: Synthetic First');
        await expect(dialog).toContainText('New designation: Synthetic Second');
        await page.evaluate(() => { window.__state.result = { success: false, kind: 'stale', message: 'The designation changed. Refresh and review.' }; });
        await dialog.getByRole('button', { name: 'Confirm replacement', exact: true }).click();
        await expect(dialog.getByRole('status')).toContainText('Refresh');
        await expect(dialog.getByRole('button', { name: 'Confirm replacement', exact: true })).toBeDisabled();
        await dialog.getByRole('button', { name: 'Refresh designation', exact: true }).click();
        await expect(dialog).toHaveCount(0);
        await expect(page.getByLabel('Eligible Adviser')).toHaveValue('');
        const third = { id: 40, firstName: 'Synthetic', lastName: 'Third', email: 'third@example.invalid' };
        const layoutConfiguration = { ...configured, current: { ...first, eligible: false }, eligibleAdvisers: [first, second, third], researchAdvisers: [
            { ...second, position: 1, eligible: true }, { ...third, position: 2, eligible: false },
        ] };
        await page.evaluate(configuration => window.renderPanel(configuration, 4), layoutConfiguration);
        for (const [width, theme] of [[360, 'light'], [360, 'dark'], [768, 'light'], [1280, 'light'], [1280, 'dark'], [1920, 'dark']]) {
            await page.setViewportSize({ width, height: 800 });
            await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
            await expect(page.getByRole('heading', { name: 'Main Research Adviser', exact: true })).toBeVisible();
            await expect(page.getByText('first@example.invalid', { exact: true })).toBeVisible();
            await expect(page.getByText('second@example.invalid', { exact: true })).toBeVisible();
            await expect(page.getByText('third@example.invalid', { exact: true })).toBeVisible();
            const overflow = await page.evaluate(() => [...document.querySelectorAll('main,section,select,label,button')].map(element => ({ tag: element.tagName, width: element.getBoundingClientRect().width, right: element.getBoundingClientRect().right })).filter(box => box.right > window.innerWidth));
            if (overflow.length) await page.screenshot({ path: path.join(evidence, 'ui-overflow.png') });
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no horizontal page overflow: ' + JSON.stringify(overflow));
            for (const tab of [accounts, sections]) assert.ok((await tab.boundingBox()).height >= 44);
            await page.screenshot({ path: path.join(evidence, `panel-${width}-${theme}.png`) });
        }
        await page.evaluate(() => { window.__state.delay = 150; window.__state.result = { success: false, uncertain: true, kind: 'uncertain', message: 'Refresh and verify before retrying.' }; });
        await page.evaluate(configuration => window.renderPanel(configuration, 6), configured);
        await page.getByLabel('Eligible Adviser').selectOption('30');
        await page.getByRole('button', { name: 'Review replacement' }).click();
        const before = await page.evaluate(() => window.__state.calls.length);
        await page.getByRole('dialog').locator('form').evaluate(form => { form.requestSubmit(); form.requestSubmit(); });
        await expect(page.getByRole('dialog').getByRole('status')).toContainText('Refresh and verify');
        assert.equal(await page.evaluate(() => window.__state.calls.length), before + 1);
        await expect(page.getByRole('button', { name: 'Confirm replacement', exact: true })).toBeDisabled();
        await page.evaluate(configuration => window.renderPanel(configuration, 5), { ...configured, current: { ...first, eligible: false } });
        await expect(page.getByText('Needs replacement', { exact: true })).toBeVisible();
        await expect(page.getByRole('alert').filter({ hasText: 'no longer an active Adviser' })).toBeVisible();
        assert.deepEqual(errors, []); assert.deepEqual(requests, []);
        console.log(JSON.stringify({ status: 'PASS', evidence, checks: 'Tabs, keyboard/panel state, empty/current/ineligible designation, explicit confirmation/cancel/focus, MRA and RA replacement/removal summaries, captured revisions, stale refresh, uncertain replay prevention, duplicate submit guard, 360/768/1280/1920 layout and Light/Dark. Synthetic data only.' }));
    } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
