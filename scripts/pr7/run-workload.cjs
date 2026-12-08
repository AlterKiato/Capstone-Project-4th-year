/* eslint-disable @typescript-eslint/no-require-imports */
// Local-only execution controller. Exact prepared stages; no CLI stage overrides.
const fs=require('node:fs'),path=require('node:path'),{execFileSync,spawn}=require('node:child_process');
const directory='C:/ThesiSHS-Private/PR7',bin='C:/Program Files/k6/k6.exe';
let stage='configuration';
function api(endpoint){return JSON.parse(execFileSync(process.execPath,[path.join(process.env.APPDATA,'npm/node_modules/vercel/dist/vc.js'),'api',endpoint,'--scope','thesi-shs-ai'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:30000,windowsHide:true}));}
async function main(){
  if(process.env.PR7_ALLOW_LOAD!=='owner-authorized-pr72')throw new Error('Execution authorization required.');
  const{ORIGIN,SHA,validateAccounts,validateEvidence}=await import('./contracts.mjs');
  const sessions=JSON.parse(fs.readFileSync(`${directory}/sessions-run1.json`,'utf8'));
  if(!sessions.complete||sessions.origin!==ORIGIN||sessions.sha!==SHA)throw new Error('Complete genuine sessions required.');
  validateAccounts(sessions.accounts,true);
  if(fs.existsSync('test-results/pr7/metrics-run1.json')||fs.existsSync('test-results/pr7/workload-control.json'))throw new Error('Existing run retained; no replay.');
  const project=api('/v9/projects/prj_A9LqhzMcaPIHWsKO3tcai83ptfr0');
  const deployment=api('/v13/deployments/dpl_BFrfZapqoq4uRjLStYiaBG7vLVPT');
  const bypass=Object.keys(project.protectionBypass||{})[0];
  if(!project.ssoProtection||!bypass||deployment.target!==null||deployment.readyState!=='READY'||deployment.meta?.githubCommitSha!==SHA||deployment.url!==new URL(ORIGIN).hostname)throw new Error('Current Preview pin/protection refused.');
  const evidence=JSON.parse(fs.readFileSync(`${directory}/evidence.json`,'utf8'));evidence.checkedAt=new Date().toISOString();validateEvidence(evidence);
  fs.writeFileSync(`${directory}/evidence.json`,JSON.stringify(evidence,null,2),{mode:0o600});
  const env={...Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('K6_'))),
    PR7_EVIDENCE_FILE:`${directory}/evidence.json`,PR7_SESSIONS_FILE:`${directory}/sessions-run1.json`,
    PR7_BYPASS_SECRET:bypass,PR7_SUMMARY_FILE:'test-results/pr7/summary-run1.json',
    K6_NO_USAGE_REPORT:'true',K6_WEB_DASHBOARD:'false'};
  stage='k6 inspect';
  const runnerConfig='test-results/pr7/k6-config.json';
  if(fs.existsSync(runnerConfig)){if(fs.readFileSync(runnerConfig,'utf8')!=='{}')throw new Error('Local runner config refused.');}
  else fs.writeFileSync(runnerConfig,'{}',{flag:'wx'});
  try{const options=execFileSync(bin,['--config',runnerConfig,'inspect','--include-system-env-vars','scripts/pr7/workload.mjs'],{env,encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:30000,windowsHide:true});
    fs.writeFileSync('test-results/pr7/k6-inspect.json',options,{flag:'wx'});
  }catch(error){fs.writeFileSync(`${directory}/inspect.stderr.log`,error.stderr||'No diagnostic available',{mode:0o600});throw new Error('Inspect failed.');}
  stage='integrity baseline';execFileSync(process.execPath,['--require','tsx/cjs','scripts/pr7/capture-integrity.cjs','before'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000,windowsHide:true});
  stage='database observation';
  const observer=spawn(process.execPath,['--require','tsx/cjs','scripts/pr7/observe-connections.cjs','C:/ThesiSHS-Private/Connections/preview-operator.env','test-results/pr7/database-samples.jsonl','780'],{stdio:['ignore','pipe','pipe'],windowsHide:true});
  let k6=null,monitorFailed=false,monitorCode=null,buffer='',firstResolve,firstReject;
  const first=new Promise((resolve,reject)=>{firstResolve=resolve;firstReject=reject;});
  const observerDone=new Promise(resolve=>observer.on('exit',code=>{
    monitorCode=code;if(code!==0){monitorFailed=true;firstReject(new Error('Observer stopped.'));if(k6)k6.kill('SIGTERM');}resolve();
  }));
  observer.on('error',()=>{monitorFailed=true;firstReject(new Error('Observer unavailable.'));if(k6)k6.kill('SIGTERM');});
  observer.stdout.on('data',chunk=>{
    buffer+=chunk.toString();let at;
    while((at=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,at);buffer=buffer.slice(at+1);try{
      const sample=JSON.parse(line);console.log(JSON.stringify(sample));if(sample.monitorSample)firstResolve();if(sample.monitorStopped){monitorFailed=true;if(k6)k6.kill('SIGTERM');}
    }catch{/* Non-JSON observer output is not forwarded. */}}
  });
  const observerError=fs.openSync(`${directory}/observer.stderr.log`,'wx');observer.stderr.on('data',chunk=>fs.writeSync(observerError,chunk));
  try{await Promise.race([first,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Observer initial sample timed out.')),30000))]);}
  catch(error){observer.kill('SIGTERM');fs.closeSync(observerError);throw error;}
  stage='controlled workload';
  const control={origin:ORIGIN,sha:SHA,startedAt:new Date().toISOString(),maximumUsers:36,distribution:{student:32,mra:1,ra:2,admin:1},status:'running'};
  const save=()=>fs.writeFileSync('test-results/pr7/workload-control.json',JSON.stringify(control,null,2));save();
  const stdout=fs.openSync(`${directory}/k6.stdout.log`,'wx'),stderr=fs.openSync(`${directory}/k6.stderr.log`,'wx');
  k6=spawn(bin,['--config',runnerConfig,'run','--out','json=test-results/pr7/metrics-run1.json','scripts/pr7/workload.mjs'],{env,stdio:['ignore',stdout,stderr],windowsHide:true});
  control.runnerPid=process.pid;control.k6Pid=k6.pid;save();
  console.log(JSON.stringify({workloadStarted:true,startedAt:control.startedAt,maximumUsers:36,plannedSeconds:705}));
  const code=await new Promise((resolve,reject)=>{k6.on('exit',resolve);k6.on('error',reject);});
  control.endedAt=new Date().toISOString();control.k6ExitCode=code;control.status='workload ended; observing recovery';control.abortedByDatabaseObserver=monitorFailed;save();
  fs.closeSync(stdout);fs.closeSync(stderr);
  console.log(JSON.stringify({workloadEnded:true,endedAt:control.endedAt,k6ExitCode:code,observingRecovery:true}));
  await observerDone;fs.closeSync(observerError);
  control.recoveryObservationEndedAt=new Date().toISOString();control.databaseObserverExitCode=monitorCode;
  stage='single post-recovery read';
  const admin=sessions.accounts.find(a=>a.role==='admin'),readStarted=Date.now();
  try{
    const response=await fetch(ORIGIN+admin.routes[0],{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{Cookie:`thesishs_session=${admin.cookie}`,'x-vercel-protection-bypass':bypass}});
    const body=await response.text();
    control.postRecoveryRead={checkedAt:new Date().toISOString(),role:'admin',status:response.status,wallMs:Date.now()-readStarted,success:response.status===200&&body.includes(admin.marker)&&!/\d+:E\{|"digest":/.test(body)};
  }catch{control.postRecoveryRead={checkedAt:new Date().toISOString(),role:'admin',wallMs:Date.now()-readStarted,success:false,transportFailure:true};}
  stage='post-workload integrity';
  try{execFileSync(process.execPath,['--require','tsx/cjs','scripts/pr7/capture-integrity.cjs','after'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000,windowsHide:true});control.integrityMatched=true;}
  catch{control.integrityMatched=false;}
  control.status='completed; review actual evidence';save();console.log(JSON.stringify(control));
  if(code!==0||monitorCode!==0||!control.integrityMatched||!control.postRecoveryRead.success)process.exitCode=1;
}
main().catch(()=>{console.error(JSON.stringify({stopped:true,stage,note:'No automatic workload retry or secret output. Review private diagnostics and retained local receipts.'}));process.exitCode=1;});
