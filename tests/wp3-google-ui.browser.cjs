/* eslint-disable @typescript-eslint/no-require-imports */
// Bounded synthetic component verification. No Next transport, provider login, DB or network.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { build } = require('esbuild');
const { chromium, expect } = require('@playwright/test');
async function main() {
    const out = 'test-results/wp3a2'; fs.mkdirSync(out, { recursive: true });
    const bundle = await build({ write: false, outfile: 'google.js', bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic',
        define: { 'process.env.NODE_ENV': '"production"' }, plugins: [{ name: 'synthetic-actions', setup(b) {
            b.onResolve({ filter: /lib\/actions\/google-auth.action/ }, () => ({ path: 'actions', namespace: 'synthetic' }));
            b.onLoad({ filter: /.*/, namespace: 'synthetic' }, () => ({ contents: `
export async function signInGoogleAction(){await new Promise(r=>setTimeout(r,150));return{success:false,message:'Google request could not be completed. Use your password.'}}
export async function connectGoogleAction(_,data){await new Promise(r=>setTimeout(r,150));return{success:false,message:data.get('password')==='synthetic-password'?'Synthetic provider cancelled.':'Password confirmation failed.'}}
export async function disconnectGoogleAction(){await new Promise(r=>setTimeout(r,150));return{success:true,message:'Google disconnected. You can still sign in with your password.'}}` }));
        } }], stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `
import React from 'react';import{createRoot}from'react-dom/client';import{GoogleLogin,GoogleConnectedAccount}from'./components/auth/google-controls';
const root=createRoot(document.getElementById('root'));window.renderGoogle=(mode)=>root.render(<main className="dashboard-page"><h1>Account</h1>{mode==='login'?<GoogleLogin/>:<GoogleConnectedAccount key={mode} linked={mode==='unavailable'?null:mode==='linked'} available={mode!=='disabled'}/>}</main>);window.renderGoogle('login');` } });
    const css = '@layer base {' + fs.readFileSync('node_modules/tailwindcss/preflight.css','utf8') + '}\n' +
        fs.readFileSync('app/globals.css','utf8').replace(/^@import.*$/m,'') + '\n' + bundle.outputFiles.find(f=>f.path.endsWith('.css')).text;
    const browser = await chromium.launch({ headless: true, args: ['--disable-gpu'] });
    const results = [], errors = [];
    try {
        const context = await browser.newContext({ viewport: { width:1280,height:900 } });
        const page = await context.newPage(); page.setDefaultTimeout(8000);
        page.on('pageerror', e => errors.push(e.message));
        await page.route('**/*', r => { throw Error('Unexpected external request: ' + r.request().url()); });
        await page.setContent('<html data-theme="light"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div></body></html>');
        await page.addStyleTag({ content:css }); await page.addScriptTag({ content:bundle.outputFiles.find(f=>f.path.endsWith('.js')).text });
        await expect(page.getByRole('button',{name:'Sign in with Google',exact:true})).toBeVisible();
        await page.screenshot({path:`${out}/google-login.png`,fullPage:true});
        await page.getByRole('button',{name:'Sign in with Google',exact:true}).click();
        await expect(page.getByRole('button',{name:'Continuing to Google...'})).toBeDisabled();
        await expect(page.getByRole('status')).toContainText('Use your password'); results.push('login pending and failure feedback');
        await page.evaluate(()=>window.renderGoogle('unlinked'));
        await page.getByLabel('Current password').fill('wrong-password'); await page.getByRole('button',{name:'Connect Google'}).click();
        await expect(page.getByRole('status')).toContainText('Password confirmation failed');
        await page.getByLabel('Current password').fill('synthetic-password'); await page.getByRole('button',{name:'Connect Google'}).click();
        await expect(page.getByRole('status')).toContainText('cancelled'); results.push('password confirmation and cancellation feedback');
        await page.evaluate(()=>window.renderGoogle('linked')); await page.getByLabel('Current password').fill('synthetic-password');
        await page.getByRole('button',{name:'Disconnect Google'}).click(); await expect(page.getByRole('status')).toContainText('disconnected');
        await expect(page.getByLabel('Current password')).toHaveValue(''); results.push('disconnect feedback and password clearing');
        for (const mode of ['disabled','unavailable']) {
            await page.evaluate(m=>window.renderGoogle(m),mode); await expect(page.getByRole('button',{name:'Connect Google'})).toHaveCount(0);
            await expect(page.getByLabel('Current password')).toHaveCount(0);
        } results.push('disabled and unavailable states');
        for (const width of [360,1280]) for (const theme of ['light','dark']) {
            await page.setViewportSize({width,height:900}); await page.evaluate(t=>{document.documentElement.dataset.theme=t;window.renderGoogle('unlinked');},theme);
            await expect(page.getByLabel('Current password')).toBeVisible();
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
            const button=page.getByRole('button',{name:'Connect Google'}); assert.ok((await button.boundingBox()).height>=44);
            const password = page.getByLabel('Current password');
            await password.fill('synthetic-password');
            await password.focus(); await page.keyboard.press('Tab');
            const visibility = page.getByRole('button', { name: 'Show password', exact: true });
            await expect(visibility).toBeFocused();
            await page.keyboard.press('Space');
            await expect(password).toHaveAttribute('type', 'text');
            await expect(page.getByRole('button', { name: 'Hide password', exact: true })).toBeFocused();
            await page.keyboard.press('Space');
            await expect(password).toHaveAttribute('type', 'password');
            await page.keyboard.press('Tab'); await expect(button).toBeFocused();
            await page.screenshot({path:`${out}/google-${width}-${theme}.png`,fullPage:true});
        } results.push('360/1280 Light/Dark, no overflow, keyboard and targets');
        assert.deepEqual(errors,[]);
        fs.writeFileSync(`${out}/browser-result.json`,JSON.stringify({pass:results.length,results,errors,synthetic:true,externalRequests:0},null,2));
        console.log(`PASS ${results.length} synthetic browser groups; no external requests or page errors`);
    } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
