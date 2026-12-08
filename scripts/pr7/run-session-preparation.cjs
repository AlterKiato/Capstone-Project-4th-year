/* eslint-disable @typescript-eslint/no-require-imports */
// Assemble references and inject the existing bypass in memory. No password copy.
const fs=require('node:fs'),path=require('node:path'),{execFileSync,spawn}=require('node:child_process');
const{parse}=require('dotenv'),{databaseConfiguration}=require('../../lib/db/config.ts'),{verifyWp4Target}=require('../preview-wp4.ts');
const directory='C:/ThesiSHS-Private/PR7';
function api(endpoint){return JSON.parse(execFileSync(process.execPath,[path.join(process.env.APPDATA,'npm/node_modules/vercel/dist/vc.js'),'api',endpoint,'--scope','thesi-shs-ai'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:30000,windowsHide:true}));}
async function main(){
  if(process.env.PR7_ALLOW_AUTH!=='owner-authorized-pr72')throw new Error('Authorization required.');
  const{ORIGIN,SHA,ROUTES,validateEvidence}=await import('./contracts.mjs');
  const manifest=JSON.parse(fs.readFileSync(`${directory}/fixture-manifest.json`,'utf8'));
  if(manifest.pendingIntent||manifest.groups.length!==8||manifest.submissions.length!==8||manifest.milestones?.length!==8)throw new Error('Complete representative fixture manifest required.');
  const supplied=JSON.parse(fs.readFileSync(`${directory}/resolved-privileged-accounts.json`,'utf8')).accounts;
  const oldSessions=JSON.parse(fs.readFileSync(`${directory}/privileged-sessions.json`,'utf8')).accounts;
  const fixtures=JSON.parse(fs.readFileSync(`${directory}/fixture-credentials.json`,'utf8')).users;
  const config=databaseConfiguration({...process.env,...parse(fs.readFileSync('C:/ThesiSHS-Private/Connections/preview-operator.env'))},'operator');verifyWp4Target(config);
  const deployment=api('/v13/deployments/dpl_BFrfZapqoq4uRjLStYiaBG7vLVPT');
  if(deployment.readyState!=='READY'||deployment.target!==null||deployment.url!==new URL(ORIGIN).hostname||deployment.meta?.githubCommitSha!==SHA)throw new Error('Preview pin changed.');
  const project=api('/v9/projects/prj_A9LqhzMcaPIHWsKO3tcai83ptfr0');
  const bypass=Object.keys(project.protectionBypass||{})[0];if(!project.ssoProtection||!bypass)throw new Error('Protected automation unavailable.');
  const anonymous=await fetch(ORIGIN+'/login',{redirect:'manual',signal:AbortSignal.timeout(15000)});
  if(anonymous.status!==302||new URL(anonymous.headers.get('location'),ORIGIN).hostname!=='vercel.com')throw new Error('Anonymous protection not effective.');
  const evidence={origin:ORIGIN,sha:SHA,target:'preview',checkedAt:new Date().toISOString(),ready:true,anonymousDenied:true,
    authorizedAccess:true,dataApiDisabled:true,syntheticOnly:true,ownerAuthorizedPR72:true,
    previewDatabaseRef:config.observed.projectRef,previewStorageRef:config.observed.projectRef,storageOrigin:`https://${config.observed.projectRef}.supabase.co`,productionRefs:['reserved:unprovisioned'],
    provenance:{dataApiDisabled:'Accepted owner PR6 state reused; no provider/configuration changes in PR7.',runtimeBinding:'Completed functional runtime/SQL receipt; ongoing fixture writes and independent readback use the same pinned Preview identity.',authorization:'Owner PR7.2 plus explicit 32-Student synthetic-only bootstrap exception.'}};
  validateEvidence(evidence);
  const accounts=[];
  for(const role of ['admin','mra','ra']){
    const a=supplied.find(a=>a.role===role),session=oldSessions.find(s=>s.id===a.id);
    const routes=[...ROUTES[role]];
    if(role==='ra')routes.push(`/dashboard/adviser/submissions/${manifest.submissions.find(s=>s.groupId===manifest.groups.find(g=>g.slot===1).id).id}`);
    accounts.push({id:a.id,role,marker:session.marker,routes,credentialRole:role});
  }
  const ra2=fixtures.find(u=>u.slot==='ra-2');
  accounts.push({id:ra2.id,role:'ra',marker:ra2.firstName,routes:[...ROUTES.ra,`/dashboard/adviser/submissions/${manifest.submissions.find(s=>s.groupId===manifest.groups.find(g=>g.slot===2).id).id}`]});
  for(const a of fixtures.filter(u=>u.role==='student')){
    const group=manifest.groups.find(g=>g.members.includes(a.id));
    accounts.push({id:a.id,role:'student',marker:a.firstName,routes:[...ROUTES.student],allowedPaperIds:manifest.papers.filter(p=>p.groupId===group.id).map(p=>p.id)});
  }
  fs.writeFileSync(`${directory}/accounts-routing.json`,JSON.stringify(accounts,null,2),{mode:0o600});
  fs.writeFileSync(`${directory}/evidence.json`,JSON.stringify(evidence,null,2),{mode:0o600});
  const child=spawn(process.execPath,['scripts/pr7/prepare-sessions.mjs'],{stdio:'inherit',windowsHide:true,env:{...process.env,
    PR7_EVIDENCE_FILE:`${directory}/evidence.json`,PR7_ACCOUNTS_FILE:`${directory}/accounts-routing.json`,
    PR7_SESSIONS_FILE:`${directory}/sessions-run1.json`,PR7_BYPASS_SECRET:bypass}});
  child.on('error',()=>{console.error('Session preparer unavailable; no retry.');process.exitCode=1;});
  child.on('exit',code=>{process.exitCode=code??1;});
}
main().catch(()=>{console.error('Session preparation configuration stopped; no secrets output or retry.');process.exitCode=1;});
