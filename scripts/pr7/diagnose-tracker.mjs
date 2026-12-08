import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {ORIGIN,flightValues,actionKind,studentReadWithinScope} from './contracts.mjs';
const directory='C:/ThesiSHS-Private/PR7';
try {
  const sessions=JSON.parse(fs.readFileSync(`${directory}/sessions-run1.json`));
  const source=sessions.accounts.find(a=>a.id===7),target=sessions.accounts.find(a=>a.id===11),t=source.actions.tracker;
  const project=JSON.parse(execFileSync(process.execPath,[`${process.env.APPDATA}/npm/node_modules/vercel/dist/vc.js`,'api','/v9/projects/prj_A9LqhzMcaPIHWsKO3tcai83ptfr0','--scope','thesi-shs-ai'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:30000,windowsHide:true}));
  const response=await fetch(ORIGIN+t.path,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(20000),headers:{Cookie:`thesishs_session=${target.cookie}`,'x-vercel-protection-bypass':Object.keys(project.protectionBypass)[0],'Next-Action':t.id,Origin:ORIGIN,Accept:'text/x-component','Content-Type':t.contentType,...(t.router?{'Next-Router-State-Tree':t.router}:{})},body:t.body});
  const body=await response.text();
  console.log(JSON.stringify({status:response.status,bytes:body.length,kind:actionKind(body),withinScope:studentReadWithinScope(target,'tracker',body),records:flightValues(body).map(v=>({type:typeof v,keys:v&&typeof v==='object'?Object.keys(v):[],success:v?.success,dataType:typeof v?.data,dataKeys:v?.data&&typeof v.data==='object'?Object.keys(v.data):[],dataReference:typeof v?.data==='string'&&/^\$[a-f0-9]+$/.test(v.data)?v.data:null}))}));
}catch(error){console.log(JSON.stringify({stopped:true,type:error.name,code:error.code||null}));process.exitCode=1;}
