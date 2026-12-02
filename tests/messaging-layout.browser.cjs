/* eslint-disable @typescript-eslint/no-require-imports */
// Real full-page messaging components/CSS, synthetic account/client/view/routing.
// No backend, message delivery, account session or external network access.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), assert = require('node:assert/strict');
const { build } = require('esbuild'), { chromium, expect } = require('@playwright/test');
async function main() {
    const bundle = await build({ write: false, outfile: 'messaging-layout.js', bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
        stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `
import React,{useState}from'react';import{createRoot}from'react-dom/client';import Workspace from'./components/dashboard/messaging/messaging-workspace';import{Context}from'./components/dashboard/messaging/messaging-context';
import{DashboardIdentityProvider}from'./components/dashboard/dashboard-header';import shell from'./components/dashboard/dashboard-shell.module.css';
const group={groupId:1,name:'Synthetic Research Group',strand:'STEM',section:'A',canRead:true,canSend:true};const visible=()=>{};
const messages=Array.from({length:40},(_,i)=>({id:i+1,groupId:1,senderId:i%2?20:30,senderName:'Synthetic Student',content:i===10?'long-word-'.repeat(60):'Synthetic message '+(i+1),createdAt:'2026-12-02T08:'+String(i).padStart(2,'0')+':00Z'}));
function App(){const[view,setView]=useState({selected:1,phase:'ready',conversation:group,conversations:Array.from({length:25},(_,i)=>({...group,groupId:i+1,name:'Research Group '+(i+1)})),messages,draft:'',ackBoundary:null,loadingOlder:false,hasOlder:false,nextOffset:null,unread:null,notice:'',uncertain:false,sending:false});
const client={select(){},draft:value=>setView(v=>({...v,draft:value})),send(){window.sends=(window.sends||0)+1},acknowledgeDisplayed(){},retry(){}};window.lock=()=>setView(v=>({...v,conversation:{...group,canSend:false,sendDeniedReason:'Synthetic read-only assignment'}}));
return <DashboardIdentityProvider roleId={2} displayName="Synthetic Adviser"><div className={shell.shell} data-shell-variant="main-inset" data-desktop-navigation="navbar" data-sidebar-mode="compact" data-navigation-profile="browser" data-messaging-route="true"><header style={{height:64,marginBottom:16,flexShrink:0}}>Synthetic navigation boundary</header><div className={shell.content}>
<Context.Provider value={{client,view,userId:20,roleId:2,base:'/dashboard/adviser/messages',setPageConversationVisible:visible}}><Workspace/></Context.Provider></div></div></DashboardIdentityProvider>}
createRoot(document.getElementById('root')).render(<App/>);` }, plugins: [{ name: 'messaging-layout-fixture', setup(b) {
            b.onResolve({ filter: /^next\/(navigation|link)$|notification-bell$|theme-selector$/ }, args => ({ path: args.path, namespace: 'fixture' }));
            b.onLoad({ filter: /.*/, namespace: 'fixture' }, args => ({ loader: 'tsx', resolveDir: process.cwd(), contents: args.path === 'next/navigation' ? `export const useSearchParams=()=>new URLSearchParams('group=1');export const usePathname=()=>'/dashboard/adviser/messages';export const useRouter=()=>({push(){}});` : args.path === 'next/link' ? `export default function Link({prefetch,scroll,onNavigate,children,...props}){return <a {...props} onClick={e=>{e.preventDefault();onNavigate?.()}}>{children}</a>}` : `export default function Control(){return null}` }));
        } }] });
    const css = '@layer base {' + fs.readFileSync('node_modules/tailwindcss/preflight.css', 'utf8') + '}\n' + fs.readFileSync('app/globals.css', 'utf8').replace('@import "tailwindcss";', '') + '\n' + bundle.outputFiles.find(f => f.path.endsWith('.css')).text;
    const browser = await chromium.launch({ headless: true }), page = await browser.newPage({ viewport: { width: 1920, height: 900 } });
    const evidence = fs.mkdtempSync(path.join(os.tmpdir(), 'thesishs-messaging-layout-')), errors = [];
    page.on('pageerror', error => errors.push(error.message)); await page.route('**/*', route => route.abort());
    try {
        await page.setContent('<html data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div></body></html>');
        await page.addStyleTag({ content: css }); await page.addScriptTag({ content: bundle.outputFiles.find(f => f.path.endsWith('.js')).text });
        const history = page.getByLabel('Message history', { exact: true }), composer = page.getByRole('textbox', { name: 'Message', exact: true });
        for (const width of [1920, 1280, 768, 390]) {
            await page.setViewportSize({ width, height: 900 }); await expect(composer).toBeVisible();
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `No horizontal overflow at ${width}`);
            assert.ok(await history.evaluate(el => el.scrollHeight > el.clientHeight), 'History scrolls independently');
            const input = await composer.boundingBox(); assert.ok(input.y + input.height <= 900, 'Composer remains visible');
            if (width >= 768) {
                const alignment = await history.evaluate(el => { const list = el.querySelector('ol'), incoming = el.querySelector('[data-own="false"] > div'), own = el.querySelector('[data-own="true"] > div');const a=list.getBoundingClientRect(),b=incoming.getBoundingClientRect(),c=own.getBoundingClientRect();return {list:a.width,left:b.left-a.left,right:a.right-c.right}; });
                assert.ok(Math.abs(alignment.left) <= 1 && Math.abs(alignment.right) <= 1, 'Bubbles follow the conversation edges');
                if (width === 1920) assert.ok(alignment.list > 1000, 'History uses the wide conversation pane');
            }
            if ([1920,390].includes(width)) await page.screenshot({ path: path.join(evidence, `messages-${width}.png`), fullPage: true });
        }
        await page.setViewportSize({ width: 1280, height: 900 }); await composer.fill('Preserved draft\nSecond line\nThird line');
        await page.setViewportSize({ width: 1920, height: 900 }); await expect(composer).toHaveValue('Preserved draft\nSecond line\nThird line');
        await history.evaluate(el => el.scrollTop = 0); await expect(page.getByRole('button', { name: /Jump to latest/ })).toBeVisible();
        await page.getByRole('button', { name: /Jump to latest/ }).click();
        assert.ok(await history.evaluate(el => el.scrollHeight - el.scrollTop - el.clientHeight < 2));
        const list = page.getByRole('region', { name: 'Loaded research group conversations' }); assert.ok(await list.evaluate(el => el.scrollHeight > el.clientHeight));
        await page.evaluate(() => window.lock()); await expect(page.getByText('Read-only access.', { exact: false })).toBeVisible(); await expect(composer).toHaveCount(0);
        assert.equal(await page.evaluate(() => window.sends || 0), 0); assert.deepEqual(errors, []);
        console.log(JSON.stringify({ status: 'PASS', evidence, errors }, null, 2));
    } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
