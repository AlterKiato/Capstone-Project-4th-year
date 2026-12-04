/* eslint-disable @typescript-eslint/no-require-imports */
// Bounded local React-development browser regression. No app routes, accounts or database.
// HistoryWriter reproduces the installed Next HistoryUpdater's insertion-effect write.
const assert = require('node:assert/strict');
const http = require('node:http');
const { build } = require('esbuild');
const { chromium, expect } = require('@playwright/test');

async function main() {
    const result = await build({ write: false, bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic',
        define: { 'process.env.NODE_ENV': '"development"' }, stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `
import React,{StrictMode,useEffect,useInsertionEffect,useState}from'react';
import{createRoot}from'react-dom/client';
import Guard,{installResearchHistoryGuard}from'./components/dashboard/research-navigation-guard';
import{useResearchLocation,replaceResearchUrl,RESEARCH_LOCATION_EVENT}from'./lib/hooks/use-research-location';
import Memory from'./components/dashboard/student-active-project-memory';
import{useStudentActiveProject}from'./lib/hooks/use-student-active-project';
let cleanup;window.events=0;window.addEventListener(RESEARCH_LOCATION_EVENT,()=>window.events++);
function HistoryWriter({target}){useInsertionEffect(()=>{if(target)window.history.pushState({__NA:true,fixture:'Next state'},'',target)},[target]);return null}
function App(){const[target,setTarget]=useState(''),[draft,setDraft]=useState(''),[operation,setOperation]=useState(false);const href=useResearchLocation();const{switchProject}=useStudentActiveProject(7);
const current=new URL(href||location.href),project=Number(current.searchParams.get('project')||current.searchParams.get('paper')||window.fixtureProject||167);window.setOperation=setOperation;
useEffect(()=>{const discard=()=>setDraft('');document.addEventListener('thesishs:discard-research',discard);window.ready=true;return()=>document.removeEventListener('thesishs:discard-research',discard)},[]);
window.remount=()=>{const captured=history.pushState.bind(history);history.pushState=function nextWrapper(...args){return captured(...args)};cleanup?.();cleanup=installResearchHistoryGuard(window,document)};
window.dispose=()=>cleanup?.();
return <><Guard/><HistoryWriter target={target}/><p id="location">{href}</p><input aria-label="Revision draft" data-research-dirty={!!draft} value={draft} onChange={e=>setDraft(e.target.value)}/>
{window.preferenceFixture&&<><Memory key={current.pathname+project} studentId={7} projectId={project}/><span data-research-pending={operation}/>
{[['Student Dashboard',''],['Research Tracker','/tracker'],['My Research & Submission','/submissions'],['Group Workspace','/workspace']].map(([label,path])=><a key={path} href={'/dashboard/student'+path} onClick={e=>{e.preventDefault();setTarget('/dashboard/student'+path)}}>{label}</a>)}
<button onClick={()=>switchProject(project+1,()=>setTarget(current.pathname+'?project='+(project+1)))}>Switch project</button></>}
<a href="?project=2" onClick={e=>{e.preventDefault();setTarget('?project=2')}}>Project two</a>
<a href="?project=3" onClick={e=>{e.preventDefault();setTarget('?project=3')}}>Project three</a>
<button onClick={()=>replaceResearchUrl(url=>url.searchParams.set('tab','revisions'))}>Revisions tab</button></>}
createRoot(document.getElementById('root')).render(<StrictMode><App/></StrictMode>);
` }, plugins: [{ name: 'preference-action-only', setup(b) {
            b.onResolve({ filter: /^@\/lib\/actions\/student-active-project.action$/ }, () => ({ path: 'preference', namespace: 'fixture' }));
            b.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ contents: `export function rememberStudentProjectAction(input){window.preferenceCalls=(window.preferenceCalls||0)+1;if(window.preferenceMode==='complete'){window.fixtureProject=input.projectId;return Promise.resolve({success:true})};if(window.preferenceMode==='fail')return Promise.reject(Error('synthetic preference failure'));return new Promise(resolve=>{window.finishPreferences=()=>{window.preferenceMode='complete';window.fixtureProject=input.projectId;resolve({success:true})}})}` }));
        } }] });
    const server = http.createServer((req, res) => {
        res.setHeader('content-type', req.url === '/fixture.js' ? 'text/javascript' : 'text/html');
        res.end(req.url === '/fixture.js' ? result.outputFiles[0].text : '<html><body><div id="root"></div><script src="/fixture.js"></script></body></html>');
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    let browser;
    try {
        browser = await chromium.launch({ headless: true });
        const page = await browser.newPage(); const errors = [];
        page.on('console', event => { if (event.type() === 'error') errors.push(event.text()); });
        page.on('pageerror', error => errors.push(error.message));
        const origin = `http://127.0.0.1:${server.address().port}`;
        await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
        async function confirm(action, accept) {
            const handled = new Promise((resolve, reject) => page.once('dialog', dialog => {
                (accept ? dialog.accept() : dialog.dismiss()).then(resolve, reject);
            }));
            await action(); await handled;
        }
        if (process.argv.includes('--preference') || process.argv.includes('--expect-pending-warning')) {
            await page.addInitScript(() => { window.preferenceFixture = true; window.preferenceMode = 'pending'; });
            const dialogs = []; let accept = false;
            page.on('dialog', dialog => { dialogs.push(dialog.message()); return accept ? dialog.accept() : dialog.dismiss(); });
            await page.goto(origin + '/dashboard/student?project=167'); await page.waitForFunction(() => window.ready && window.preferenceCalls > 0);
            await page.getByRole('link', { name: 'Research Tracker', exact: true }).click();
            const warning = 'Please wait for the current request before leaving.';
            if (process.argv.includes('--expect-pending-warning')) {
                assert.deepEqual(dialogs, [warning]); assert.equal(new URL(page.url()).pathname, '/dashboard/student');
                console.log(JSON.stringify({ reproduced: true, warning, source: 'actual project Memory pending marker with delayed preference action', authenticatedApp: 'NOT TESTED' })); return;
            }
            await expect(page).toHaveURL(/\/tracker\?paper=167/);
            for (const [label, path] of [['My Research & Submission', '/submissions'], ['Group Workspace', '/workspace'], ['Student Dashboard', '']]) {
                await page.getByRole('link', { name: label, exact: true }).click();
                await expect(page).toHaveURL(new RegExp('/dashboard/student'+path+'\\?project=167'));
            }
            assert.deepEqual(dialogs, []); // Unfinished background work never blocks ordinary links.
            await page.evaluate(() => window.finishPreferences());
            await page.getByRole('button', { name: 'Switch project', exact: true }).click();
            await expect(page).toHaveURL(/project=168/);
            await page.getByRole('link', { name: 'Research Tracker', exact: true }).click();
            await expect(page).toHaveURL(/\/tracker\?paper=168/);
            await page.evaluate(() => { window.preferenceMode = 'fail'; });
            await page.getByRole('link', { name: 'Group Workspace', exact: true }).click();
            await expect(page.getByRole('status')).toContainText('could not be remembered');
            await page.getByRole('link', { name: 'Student Dashboard', exact: true }).click();
            await expect(page).toHaveURL(/\/student\?project=168/); assert.deepEqual(dialogs, []);
            await page.evaluate(() => window.setOperation(true));
            await page.getByRole('link', { name: 'Research Tracker', exact: true }).click();
            assert.deepEqual(dialogs, [warning]);
            await page.evaluate(() => window.setOperation(false));
            await page.getByLabel('Revision draft').fill('Keep this official response draft');
            await page.getByRole('link', { name: 'Research Tracker', exact: true }).click();
            await expect(page.getByLabel('Revision draft')).toHaveValue('Keep this official response draft');
            assert.equal(dialogs.length, 2); accept = true;
            await page.getByRole('link', { name: 'Research Tracker', exact: true }).click();
            await expect(page).toHaveURL(/\/tracker\?paper=168/);
            await expect(page.getByLabel('Revision draft')).toHaveValue('');
            assert.equal(dialogs.length, 3); assert.deepEqual(errors, []);
            console.log(JSON.stringify({ status: 'PASS', checks: ['four-page navigation during unfinished preference write', 'navigation immediately after switch', 'completed/failed preference work releases local UI', 'consequential pending protection', 'dirty cancel and accepted discard', 'no insertion-effect warning'], authenticatedApp: 'NOT TESTED', mobilePwa: 'NOT TESTED' })); return;
        }
        await page.goto(origin + '/?project=1'); await page.waitForFunction(() => window.ready);
        await expect(page.locator('#location')).toContainText('project=1');
        await page.getByText('Project two', { exact: true }).click();
        await expect(page.locator('#location')).toContainText('project=2');
        if (process.argv.includes('--expect-warning')) {
            assert(errors.some(error => error.includes('useInsertionEffect must not schedule updates')));
            console.log(JSON.stringify({ reproduced: true, warning: 'useInsertionEffect must not schedule updates', evidence: 'actual guard/hook + development React insertion-effect history write' }));
            return;
        }
        await page.getByRole('button', { name: 'Revisions tab' }).click();
        await expect(page.locator('#location')).toContainText('tab=revisions');
        await page.getByLabel('Revision draft').fill('Retain this draft');
        await confirm(() => page.getByText('Project three', { exact: true }).click(), false);
        await expect(page.locator('#location')).toContainText('project=2');
        await expect(page.getByLabel('Revision draft')).toHaveValue('Retain this draft');
        await confirm(() => page.getByText('Project three', { exact: true }).click(), true);
        await expect(page.locator('#location')).toContainText('project=3');
        await expect(page.getByLabel('Revision draft')).toHaveValue('');
        await page.getByLabel('Revision draft').fill('Back draft');
        await confirm(() => page.evaluate(() => history.back()), false);
        await expect(page.locator('#location')).toContainText('project=3');
        await expect(page.getByLabel('Revision draft')).toHaveValue('Back draft');
        await confirm(() => page.evaluate(() => history.back()), true);
        await expect(page.locator('#location')).toContainText('project=2');
        await expect(page.getByLabel('Revision draft')).toHaveValue('');
        await page.evaluate(() => history.forward());
        await expect(page.locator('#location')).toContainText('project=3');
        // A router wrapper retains a bound guard across cleanup/remount, as in Fast Refresh.
        await page.evaluate(() => { window.remount(); window.remount(); window.dispose(); window.remount(); });
        const before = await page.evaluate(() => ({ position: history.state.__thesishsResearchPosition, events: window.events, length: history.length }));
        await page.evaluate(() => history.pushState({ __NA: true, fixture: 'preserved' }, '', '?project=4'));
        await expect(page.locator('#location')).toContainText('project=4');
        const after = await page.evaluate(() => ({ position: history.state.__thesishsResearchPosition, events: window.events, length: history.length, fixture: history.state.fixture }));
        assert.equal(after.position, before.position + 1); assert.equal(after.events, before.events + 1);
        assert.equal(after.length, before.length + 1); assert.equal(after.fixture, 'preserved');
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ status: 'PASS', checks: ['insertion-effect write without warning', 'normal project and replace navigation', 'discard/cancel with draft retention', 'rejected and accepted Back plus Forward', 'StrictMode and retained-wrapper remount; one active notification'], errors, authenticatedApp: 'NOT TESTED', mobilePwa: 'NOT TESTED' }));
    } finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
