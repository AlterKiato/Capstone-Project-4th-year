import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { ORIGIN, SHA } from './contracts.mjs';
const require=createRequire(import.meta.url);
const{parse}=require('dotenv'),postgres=require('postgres');
const{databaseConfiguration}=require('../../lib/db/config.ts');
const{verifyDatabaseIdentity}=require('../../lib/db/identity.ts');
const{verifyWp4Target}=require('../preview-wp4.ts');
const directory='C:/ThesiSHS-Private/PR7';
let stage='configuration';
async function main(){
  if(process.env.PR7_ALLOW_FIXTURES!=='owner-authorized-pr72')throw new Error('Authorization required.');
  const manifestPath=`${directory}/fixture-manifest.json`;
  const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
  const credentials=JSON.parse(fs.readFileSync(`${directory}/fixture-credentials.json`,'utf8'));
  if(manifest.pendingIntent||manifest.groups.length!==8)throw new Error('Complete groups/no uncertain write required.');
  const sessionPath=`${directory}/student-leader-sessions.json`;
  const saved=fs.existsSync(sessionPath)?JSON.parse(fs.readFileSync(sessionPath,'utf8')):{origin:ORIGIN,sha:SHA,createdAt:new Date().toISOString(),accounts:[]};
  if(saved.origin!==ORIGIN||saved.sha!==SHA)throw new Error('Session source refused.');
  const save=()=>fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2),{mode:0o600});
  const intent=(kind,target)=>{manifest.pendingIntent={kind,target,startedAt:new Date().toISOString()};save();};
  const confirmed=()=>{delete manifest.pendingIntent;save();};
  const config=databaseConfiguration({...process.env,...parse(fs.readFileSync('C:/ThesiSHS-Private/Connections/preview-operator.env'))},'operator');verifyWp4Target(config);
  const storageOrigin=`https://${config.observed.projectRef}.supabase.co`;
  const reader=postgres(config.url,{...config.options,max:1,onnotice(){},connection:{...config.options.connection,default_transaction_read_only:true,statement_timeout:10000}});
  const cli=path.join(process.env.APPDATA,'npm/node_modules/vercel/dist/vc.js');
  const project=JSON.parse(execFileSync(process.execPath,[cli,'api','/v9/projects/prj_A9LqhzMcaPIHWsKO3tcai83ptfr0','--scope','thesi-shs-ai'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:30000,windowsHide:true}));
  const bypass=Object.keys(project.protectionBypass||{})[0];if(!project.ssoProtection||!bypass)throw new Error('Protected access unavailable.');
  const browser=await chromium.launch({headless:true});
  try{
    await reader.begin('read only',tx=>verifyDatabaseIdentity(tx,config));
    for(const group of manifest.groups){
      const student=credentials.users.find(u=>u.id===group.members[0]);
      const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
      try{
        await context.route('**/*',route=>{
          const u=new URL(route.request().url());
          if(u.origin===ORIGIN)return route.continue({headers:{...route.request().headers(),'x-vercel-protection-bypass':bypass}});
          if(u.origin===storageOrigin&&u.pathname.startsWith('/storage/v1/object/'))return route.continue();
          return route.abort();
        });
        const page=await context.newPage();page.setDefaultTimeout(25000);
        let session=saved.accounts.find(a=>a.id===student.id);
        if(session){
          await context.addCookies([{name:'thesishs_session',value:session.cookie,url:ORIGIN,secure:true,httpOnly:true,sameSite:'Lax'}]);
        }else{
          stage=`group ${group.slot}: first Student login`;
          await page.goto(ORIGIN+'/login');await page.locator('#email').fill(student.email);await page.locator('#password').fill(student.password);
          const start=Date.now();await page.getByRole('button',{name:'Login',exact:true}).click();
          await page.waitForURL(u=>u.origin===ORIGIN&&u.pathname==='/dashboard/student');
          const cookie=(await context.cookies(ORIGIN)).find(c=>c.name==='thesishs_session');
          if(!cookie?.httpOnly||!cookie.secure)throw new Error('Genuine session absent.');
          session={id:student.id,role:'student',cookie:cookie.value,marker:student.firstName,loginMs:Date.now()-start};saved.accounts.push(session);
          saved.createdAt=new Date().toISOString();fs.writeFileSync(sessionPath,JSON.stringify(saved,null,2),{mode:0o600});
        }
        await page.goto(ORIGIN+'/dashboard/student/submissions');
        let paper=manifest.papers.find(p=>p.groupId===group.id);
        const title=`PR7 ${manifest.run} Project ${group.slot}`;
        if(!paper){
          stage=`group ${group.slot}: create project`;
          const collision=await reader`select id from research_papers where title=${title}`;if(collision.length)throw new Error('Project collision.');
          await page.getByRole('button',{name:'Create Project',exact:true}).click();
          const dialog=page.getByRole('dialog',{name:'Create Research Project',exact:true});
          await dialog.locator('[name=groupId]').selectOption(String(group.id));await dialog.locator('[name=title]').fill(title);
          await dialog.locator('[name=abstract]').fill(`Synthetic PR7 workload fixture for ${manifest.run}, group ${group.slot}. This project contains no real participant data, study findings, verified email ownership, consent, academic approval, clearance or publication. It exercises the existing project, Tracker and private submission workflows.`);
          intent('create-project',{groupId:group.id,slot:group.slot});await dialog.getByRole('button',{name:'Create project',exact:true}).click();await dialog.waitFor({state:'hidden'});
          const rows=await reader`select id,status from research_papers where title=${title} and group_id=${group.id}`;
          if(rows.length!==1||rows[0].status!=='Draft')throw new Error('Project readback failed.');
          paper={id:rows[0].id,groupId:group.id,slot:group.slot,title};manifest.papers.push(paper);confirmed();
        }
        if(!manifest.submissions.some(s=>s.paperId===paper.id)){
          stage=`group ${group.slot}: upload synthetic PDF`;
          await page.goto(ORIGIN+`/dashboard/student/submissions?project=${paper.id}`);
          await page.getByRole('button',{name:'Submit PDF',exact:true}).click();
          const dialog=page.getByRole('dialog',{name:'Submit Research PDF',exact:true});
          await dialog.locator('input[type=file]').setInputFiles(path.resolve('test-results/pr7/pdf/synthetic-pr7-manuscript.pdf'));
          await dialog.locator('[name=remarks]').fill(`Synthetic PR7 fixture ${manifest.run}; retain history after testing.`);
          intent('upload-synthetic-pdf',{paperId:paper.id,studentId:student.id});
          await dialog.getByRole('button',{name:'Upload PDF',exact:true}).click();
          await dialog.getByRole('button',{name:'Submit research',exact:true}).waitFor({timeout:60000});
          stage=`group ${group.slot}: finalize synthetic submission`;
          manifest.pendingIntent.kind='finalize-synthetic-pdf';save();
          await dialog.getByRole('button',{name:'Submit research',exact:true}).click();await dialog.waitFor({state:'hidden',timeout:60000});
          const rows=await reader`select id,submitted_by,status,version from submissions where paper_id=${paper.id} order by id`;
          if(rows.length!==1||rows[0].submitted_by!==student.id||rows[0].status!=='Submitted')throw new Error('Submission readback failed.');
          manifest.submissions.push({id:rows[0].id,paperId:paper.id,groupId:group.id,version:rows[0].version,status:'Submitted'});confirmed();
        }
        const milestones=await reader`select count(*)::int as count from research_milestones where paper_id=${paper.id}`;
        console.log(JSON.stringify({group:group.slot,studentId:student.id,paperId:paper.id,submissionId:manifest.submissions.find(s=>s.paperId===paper.id).id,trackerMilestones:milestones[0].count}));
      }finally{await context.close();}
      await new Promise(resolve=>setTimeout(resolve,5000));
    }
  }finally{await browser.close();await reader.end({timeout:2});}
}
main().catch(error=>{console.error(JSON.stringify({stopped:true,stage,errorType:error?.name,strictLocatorConflict:/strict mode violation/.test(error?.message||''),note:'No automatic login/upload/finalization retry. Reconcile private pending intent and actual durable state; no secrets logged.'}));process.exitCode=1;});
