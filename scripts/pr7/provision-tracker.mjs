import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { ORIGIN, SHA } from './contracts.mjs';
const require=createRequire(import.meta.url),{parse}=require('dotenv'),postgres=require('postgres');
const{databaseConfiguration}=require('../../lib/db/config.ts'),{verifyDatabaseIdentity}=require('../../lib/db/identity.ts'),{verifyWp4Target}=require('../preview-wp4.ts');
const directory='C:/ThesiSHS-Private/PR7';let stage='configuration';
async function main(){
  if(process.env.PR7_ALLOW_FIXTURES!=='owner-authorized-pr72')throw new Error('Authorization required.');
  const file=`${directory}/fixture-manifest.json`,manifest=JSON.parse(fs.readFileSync(file,'utf8'));
  if(manifest.pendingIntent||manifest.papers.length!==8||manifest.submissions.length!==8)throw new Error('Completed fixture papers required.');
  const saved=JSON.parse(fs.readFileSync(`${directory}/privileged-sessions.json`,'utf8'));
  if(saved.origin!==ORIGIN||saved.sha!==SHA)throw new Error('Pinned sessions required.');
  const mra=saved.accounts.find(a=>a.role==='mra');
  const config=databaseConfiguration({...process.env,...parse(fs.readFileSync('C:/ThesiSHS-Private/Connections/preview-operator.env'))},'operator');verifyWp4Target(config);
  const reader=postgres(config.url,{...config.options,max:1,onnotice(){},connection:{...config.options.connection,default_transaction_read_only:true,statement_timeout:10000}});
  const cli=path.join(process.env.APPDATA,'npm/node_modules/vercel/dist/vc.js');
  const project=JSON.parse(execFileSync(process.execPath,[cli,'api','/v9/projects/prj_A9LqhzMcaPIHWsKO3tcai83ptfr0','--scope','thesi-shs-ai'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:30000,windowsHide:true}));
  const bypass=Object.keys(project.protectionBypass||{})[0];if(!bypass||!project.ssoProtection)throw new Error('Protected access required.');
  const browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
  try{
    await reader.begin('read only',tx=>verifyDatabaseIdentity(tx,config));
    await context.addCookies([{name:'thesishs_session',value:mra.cookie,url:ORIGIN,secure:true,httpOnly:true,sameSite:'Lax'}]);
    await context.route('**/*',route=>new URL(route.request().url()).origin===ORIGIN?route.continue({headers:{...route.request().headers(),'x-vercel-protection-bypass':bypass}}):route.abort());
    const page=await context.newPage();page.setDefaultTimeout(25000);
    manifest.milestones??=[];
    for(const paper of manifest.papers){
      if(manifest.milestones.some(m=>m.paperId===paper.id))continue;
      stage=`paper ${paper.id}: create pending manual requirement`;
      const title=`PR7 pending synthetic requirement ${paper.slot}`;
      const collision=await reader`select id from research_milestones where paper_id=${paper.id}`;if(collision.length)throw new Error('Unexpected existing requirement; no overwrite.');
      await page.goto(ORIGIN+`/dashboard/adviser/tracker?paper=${paper.id}`);
      await page.getByRole('button',{name:'Create requirement',exact:true}).click();
      const form=page.locator('form:has(input[name=title])');
      await form.locator('[name=title]').fill(title);await form.locator('[name=description]').fill('Synthetic workload requirement only; no real evidence, academic decision or completion.');
      await form.locator('[name=completionCriteria]').fill('Retain as unverified synthetic test data.');await form.locator('[name=verificationType]').selectOption('manual');
      await form.locator('[name=dueDate]').fill('2026-12-31');
      manifest.pendingIntent={kind:'create-pending-requirement',target:{paperId:paper.id,title},startedAt:new Date().toISOString()};fs.writeFileSync(file,JSON.stringify(manifest,null,2),{mode:0o600});
      await form.getByRole('button',{name:'Save',exact:true}).click();await page.getByRole('heading',{name:title,exact:true}).waitFor();
      const rows=await reader`select id,verified_at,verification_type from research_milestones where paper_id=${paper.id} and title=${title}`;
      if(rows.length!==1||rows[0].verified_at!==null||rows[0].verification_type!=='manual')throw new Error('Pending requirement readback failed.');
      manifest.milestones.push({id:rows[0].id,paperId:paper.id,verified:false});delete manifest.pendingIntent;fs.writeFileSync(file,JSON.stringify(manifest,null,2),{mode:0o600});
      console.log(JSON.stringify({paperId:paper.id,milestoneId:rows[0].id,verified:false}));
    }
  }finally{await context.close();await browser.close();await reader.end({timeout:2});}
}
main().catch(error=>{console.error(JSON.stringify({stopped:true,stage,errorType:error?.name,note:'No automatic mutation retry. Reconcile pending intent before continuation; no secrets logged.'}));process.exitCode=1;});
