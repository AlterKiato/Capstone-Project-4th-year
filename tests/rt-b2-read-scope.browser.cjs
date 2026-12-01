/* eslint-disable @typescript-eslint/no-require-imports */
// Bounded component checks using outputs of the actual repository/service SQL fixture.
const assert=require('node:assert/strict'),fs=require('node:fs'),{createHash}=require('node:crypto');
const {build}=require('esbuild'),{chromium,expect}=require('@playwright/test');
async function main(){
 const evidence=JSON.parse(fs.readFileSync('test-results/rt-b2/read-snapshots.json','utf8'));
 const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
 assert.equal(evidence.repositorySha,sha('lib/repositories/research-progress.repository.ts'));assert.equal(evidence.serviceSha,sha('lib/services/research-progress.service.ts'));
 for(const name of ['activeStudent','activeMain','archivedMain'])assert(evidence.snapshots[name]);
 const bundle=await build({write:false,outfile:'scope.js',bundle:true,platform:'browser',format:'iife',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},
 stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`import React from 'react';import {createRoot} from 'react-dom/client';import Progress from './components/dashboard/research-progress';const root=createRoot(document.getElementById('root'));window.render=mode=>{window.mode=mode;root.render(<Progress key={mode} paperId={20}/>)};window.render('activeStudent');`},
 plugins:[{name:'read-fixture',setup(b){b.onResolve({filter:/^@\/lib\/actions\/research-progress.action$/},a=>({path:a.path,namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},()=>({loader:'js',contents:`export const readResearchProgressAction=async()=>({success:true,data:window.snapshots[window.mode]});export const mutateResearchProgressAction=async()=>{throw Error('No UI writes authorized by this check')};`}));}}]});
 const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')).text,css=bundle.outputFiles.find(f=>f.path.endsWith('.css'))?.text??'';
 const browser=await chromium.launch({headless:true,args:['--disable-gpu']}),context=await browser.newContext(),page=await context.newPage(),errors=[];
 try{
 page.on('pageerror',error=>errors.push(error.message));
 await context.route('**/*',route=>route.request().url()==='https://tracker.invalid/'?route.fulfill({contentType:'text/html',body:`<!doctype html><html lang="en"><style>${css}</style><div id="root"></div><script>window.snapshots=${JSON.stringify(evidence.snapshots)};</script><script>${js}</script></html>`}):route.abort());
 await page.goto('https://tracker.invalid/');await expect(page.getByRole('button',{name:'Request verification',exact:true})).toBeEnabled();assert.equal(await page.getByText('Archived research progress is read-only.',{exact:true}).count(),0);assert.equal(await page.getByRole('button',{name:'Create requirement',exact:true}).count(),0);
 await page.evaluate(()=>window.render('activeMain'));await expect(page.getByRole('button',{name:'Create requirement',exact:true})).toBeEnabled();await expect(page.getByRole('button',{name:'Edit Scoped manual requirement',exact:true})).toBeEnabled();await expect(page.getByRole('button',{name:'Verify completion',exact:true})).toBeEnabled();assert.equal(await page.getByText('Archived research progress is read-only.',{exact:true}).count(),0);
 await page.evaluate(()=>window.render('archivedMain'));await expect(page.getByText('Archived research progress is read-only.',{exact:true})).toBeVisible();assert.equal(await page.getByRole('button',{name:/Create requirement|Edit Scoped|Extend deadline|Verify completion|Request verification|Link Approved evidence/}).count(),0);await expect(page.getByRole('button',{name:'Reload progress',exact:true})).toBeEnabled();assert.deepEqual(errors,[]);
 console.log('PASS: actual repository/service snapshots drive active Student/Main controls and archived Main read-only controls/message. SQL double and intercepted mocked-action transport; no DB/hosted acceptance.');
 }finally{await context.close();await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
