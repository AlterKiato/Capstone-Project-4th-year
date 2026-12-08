import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { ORIGIN, SHA } from './contracts.mjs';
const require = createRequire(import.meta.url);
const { parse } = require('dotenv'), postgres = require('postgres');
const { databaseConfiguration } = require('../../lib/db/config.ts');
const { verifyDatabaseIdentity } = require('../../lib/db/identity.ts');
const { verifyWp4Target } = require('../preview-wp4.ts');
const directory = 'C:/ThesiSHS-Private/PR7';
let stage = 'configuration';
async function main() {
  if (process.env.PR7_ALLOW_FIXTURES !== 'owner-authorized-pr72') throw new Error('Fixture authorization required.');
  const manifestPath = `${directory}/fixture-manifest.json`, credentialsPath = `${directory}/fixture-credentials.json`;
  const manifest = JSON.parse(fs.readFileSync(manifestPath,'utf8'));
  const credentials = JSON.parse(fs.readFileSync(credentialsPath,'utf8'));
  if (manifest.pendingIntent) throw new Error('Uncertain prior write requires independent reconciliation.');
  const sessions = JSON.parse(fs.readFileSync(`${directory}/privileged-sessions.json`,'utf8'));
  if (sessions.origin !== ORIGIN || sessions.sha !== SHA || !sessions.accounts.find(a=>a.role==='mra')) throw new Error('Real sessions required.');
  const save = () => fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2),{mode:0o600});
  const intent = (kind,target) => { manifest.pendingIntent={kind,target,startedAt:new Date().toISOString()}; save(); };
  const confirmed = () => { delete manifest.pendingIntent; save(); };
  const config=databaseConfiguration({...process.env,...parse(fs.readFileSync('C:/ThesiSHS-Private/Connections/preview-operator.env'))},'operator');
  verifyWp4Target(config);
  const reader=postgres(config.url,{...config.options,max:1,onnotice(){},connection:{...config.options.connection,default_transaction_read_only:true,statement_timeout:10000}});
  const cli=path.join(process.env.APPDATA,'npm/node_modules/vercel/dist/vc.js');
  const project=JSON.parse(execFileSync(process.execPath,[cli,'api','/v9/projects/prj_A9LqhzMcaPIHWsKO3tcai83ptfr0','--scope','thesi-shs-ai'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:30000,windowsHide:true}));
  const bypass=Object.keys(project.protectionBypass||{})[0];
  if(!project.ssoProtection||!bypass)throw new Error('Protected access required.');
  const browser=await chromium.launch({headless:true});
  const open=async role=>{
    const account=sessions.accounts.find(a=>a.role===role);
    const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
    await context.addCookies([{name:'thesishs_session',value:account.cookie,url:ORIGIN,secure:true,httpOnly:true,sameSite:'Lax'}]);
    await context.route('**/*',route=>new URL(route.request().url()).origin===ORIGIN?route.continue({headers:{...route.request().headers(),'x-vercel-protection-bypass':bypass}}):route.abort());
    const page=await context.newPage();page.setDefaultTimeout(20000);return{context,page};
  };
  try{
    await reader.begin('read only',tx=>verifyDatabaseIdentity(tx,config));
    const mra=sessions.accounts.find(a=>a.role==='mra');
    let ra2=credentials.users.find(u=>u.slot==='ra-2');
    if(!ra2){ra2={slot:'ra-2',role:'ra',id:null,firstName:'PR7RA02',lastName:manifest.run,email:`pr7-${manifest.run}-ra-2@example.invalid`,password:crypto.randomBytes(24).toString('base64url')};credentials.users.push(ra2);fs.writeFileSync(credentialsPath,JSON.stringify(credentials,null,2),{mode:0o600});}
    if(!manifest.ra2){
      stage='create synthetic Adviser account';
      const collision=await reader`select id from users where lower(email)=${ra2.email}`;
      if(collision.length)throw new Error('Account collision; no adoption/retry.');
      const{context,page}=await open('admin');
      try{
        await page.goto(ORIGIN+'/dashboard/admin/users');
        await page.getByRole('button',{name:'New Account',exact:true}).click();
        const dialog=page.getByRole('dialog',{name:'Create Account',exact:true});
        for(const[name,value]of Object.entries({firstName:ra2.firstName,lastName:ra2.lastName,email:ra2.email,password:ra2.password,confirmPassword:ra2.password}))await dialog.locator(`[name="${name}"]`).fill(value);
        await dialog.getByLabel('Role',{exact:true}).selectOption('2');
        intent('create-ra2',ra2.slot);
        await dialog.getByRole('button',{name:'Create account',exact:true}).click();
        await dialog.waitFor({state:'hidden'});
        const rows=await reader`select id,role_id,is_active from users where lower(email)=${ra2.email}`;
        if(rows.length!==1||rows[0].role_id!==2||!rows[0].is_active)throw new Error('New Adviser readback failed.');
        ra2.id=rows[0].id;manifest.ra2={id:ra2.id,designationId:null};
        fs.writeFileSync(credentialsPath,JSON.stringify(credentials,null,2),{mode:0o600});confirmed();
      }finally{await context.close();}
    }
    if(!manifest.ra2.designationId){
      stage='designate vacant RA position 2';
      const vacant=await reader`select id from research_adviser_designations where position=2 and revoked_at is null`;
      if(vacant.length)throw new Error('RA position 2 no longer vacant.');
      const{context,page}=await open('admin');
      try{
        await page.goto(ORIGIN+'/dashboard/admin/users');
        stage='open vacant RA2 designation dialog';
        await page.getByRole('button',{name:'Designate Research Adviser 2',exact:true}).click();
        const dialog=page.getByRole('dialog',{name:'Research Adviser 2',exact:true});
        stage='select new RA2 designation candidate';
        await dialog.locator('select').selectOption(String(manifest.ra2.id));
        stage='submit vacant RA2 designation';
        intent('designate-ra2',manifest.ra2.id);
        await dialog.getByRole('button',{name:'Confirm designation',exact:true}).click();
        await dialog.waitFor({state:'hidden'});
        const rows=await reader`select id from research_adviser_designations where adviser_id=${manifest.ra2.id} and position=2 and revoked_at is null`;
        if(rows.length!==1)throw new Error('RA designation readback failed.');
        manifest.ra2.designationId=rows[0].id;confirmed();
      }finally{await context.close();}
    }
    console.log(JSON.stringify({ra2Created:manifest.ra2.id,designationId:manifest.ra2.designationId,existingMraAndRa1Preserved:true}));
    const designations=await reader`select id,position from research_adviser_designations where revoked_at is null order by position`;
    if(designations.length!==2)throw new Error('Exactly two current RAs required.');
    const{context,page}=await open('mra');
    try{
      for(let index=0;index<8;index++){
        const name=`PR7_${manifest.run}_${index+1}`;
        let group=manifest.groups.find(g=>g.slot===index+1);
        stage=`group ${index+1}: create`;
        await page.goto(ORIGIN+'/dashboard/adviser/groups');
        if(!group){
          const collision=await reader`select id from research_groups where group_name=${name}`;
          if(collision.length)throw new Error('Group collision; no adoption/retry.');
          await page.getByRole('button',{name:'New Group',exact:true}).click();
          const dialog=page.getByRole('dialog',{name:'Create research group',exact:true});
          for(const[key,value]of Object.entries({groupName:name,strand:'TEST',section:'PR7',schoolYear:'2026-2027'}))await dialog.locator(`[name="${key}"]`).fill(value);
          intent('create-group',index+1);
          await dialog.getByRole('button',{name:'+ Create group',exact:true}).click();
          await dialog.waitFor({state:'hidden'});
          const rows=await reader`select id,adviser_id,status from research_groups where group_name=${name}`;
          if(rows.length!==1||rows[0].adviser_id!==mra.id||rows[0].status!=='active')throw new Error('Group readback failed.');
          group={slot:index+1,id:rows[0].id,name,members:[],leaderMemberId:null,designationId:null};manifest.groups.push(group);confirmed();
        }
        await page.getByLabel('Search groups',{exact:true}).fill(name);
        await page.getByRole('button',{name:`Members for ${name}`,exact:true}).click();
        const management=page.getByRole('dialog',{name,exact:true});
        const students=credentials.users.filter(u=>u.role==='student').slice(index*4,index*4+4);
        for(const student of students){
          if(group.members.includes(student.id))continue;
          stage=`group ${index+1}: add ${student.slot}`;
          const before=await reader`select id from group_members where user_id=${student.id}`;
          if(before.length)throw new Error('Student membership collision.');
          await management.getByLabel('Search Students',{exact:true}).fill(student.firstName);
          const button=management.getByRole('button',{name:`Add ${student.firstName} ${student.lastName} to ${name}`,exact:true});
          intent('add-member',{groupId:group.id,userId:student.id});await button.click();
          await management.getByRole('heading',{name:`Current Members (${group.members.length+1})`,exact:true}).waitFor();
          const rows=await reader`select id from group_members where group_id=${group.id} and user_id=${student.id}`;
          if(rows.length!==1)throw new Error('Membership readback failed.');
          group.members.push(student.id);confirmed();
        }
        if(!group.leaderMemberId){
          stage=`group ${index+1}: appoint leader`;
          const[member]=await reader`select id from group_members where group_id=${group.id} and user_id=${students[0].id}`;
          await management.getByRole('tab',{name:'Leadership',exact:true}).click();
          await management.getByRole('button',{name:'Appoint leader',exact:true}).click();
          await management.getByLabel('Select eligible member').selectOption(String(member.id));
          intent('appoint-leader',{groupId:group.id,memberId:member.id});
          await management.getByRole('button',{name:'Confirm appointment',exact:true}).click();
          await management.getByRole('button',{name:'Replace leader',exact:true}).waitFor();
          const[g]=await reader`select leader_member_id from research_groups where id=${group.id}`;
          if(g.leader_member_id!==member.id)throw new Error('Leader readback failed.');
          group.leaderMemberId=member.id;confirmed();
        }
        await management.getByRole('button',{name:'Done',exact:true}).click();
        if(!group.designationId){
          stage=`group ${index+1}: assign RA`;
          await page.getByRole('button',{name:`View details for ${name}`,exact:true}).click();
          await page.getByRole('button',{name:'Assign Research Adviser',exact:true}).click();
          const dialog=page.getByRole('dialog',{name:'Assign Research Adviser',exact:true});
          const designation=designations[index%2];
          await dialog.locator('select').selectOption(String(designation.id));
          intent('assign-ra',{groupId:group.id,designationId:designation.id});
          await dialog.getByRole('button',{name:'Confirm assignment',exact:true}).click();await dialog.waitFor({state:'hidden'});
          const rows=await reader`select id from research_group_adviser_assignments where group_id=${group.id} and designation_id=${designation.id} and ended_at is null`;
          if(rows.length!==1)throw new Error('RA assignment readback failed.');
          group.designationId=designation.id;confirmed();
        }
        console.log(JSON.stringify({group:group.slot,id:group.id,members:group.members.length,leaderAppointed:true,assignedRAPosition:index%2+1}));
      }
    }finally{await context.close();}
    console.log(JSON.stringify({completed:true,newStudents:32,newRa:manifest.ra2.id,newGroups:manifest.groups.length}));
  }finally{await browser.close();await reader.end({timeout:2});}
}
main().catch(error=>{console.error(JSON.stringify({stopped:true,stage,errorType:error?.name,
  strictLocatorConflict:/strict mode violation/i.test(error?.message||''),
  note:'No retry or cleanup. Inspect private pendingIntent and durable state before continuation; no raw errors or credentials logged.'}));process.exitCode=1;});
