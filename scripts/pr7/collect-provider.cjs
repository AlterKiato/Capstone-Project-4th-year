/* eslint-disable @typescript-eslint/no-require-imports */
// Read only pinned Preview observability. Raw provider output remains private.
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const directory='C:/ThesiSHS-Private/PR7';
function stats(values){const a=values.filter(v=>typeof v==='number'&&v>=0).sort((a,b)=>a-b);return {samples:a.length,min:a[0]??null,max:a.at(-1)??null,p95:a.length?a[Math.floor((a.length-1)*.95)]:null};}
async function main(){
  const control=JSON.parse(fs.readFileSync('test-results/pr7/workload-control.json'));
  if(!control.endedAt||!control.recoveryObservationEndedAt)throw new Error('Completed observation window required.');
  const result={since:control.startedAt,until:control.recoveryObservationEndedAt,pinnedPreviewOnly:true,sources:{}};
  for(const kind of ['requests','function-invocations','runtime']){
    const rawPath=`${directory}/provider-${kind}.jsonl`,errorPath=`${directory}/provider-${kind}.stderr.log`;
    if(fs.existsSync(rawPath)||fs.existsSync(errorPath))throw new Error('Existing provider evidence retained; no replay.');
    try{
      const raw=execFileSync(process.execPath,[`${process.env.APPDATA}/npm/node_modules/vercel/dist/vc.js`,'logs',kind,'--deployment','dpl_BFrfZapqoq4uRjLStYiaBG7vLVPT','--environment','preview','--project','prj_A9LqhzMcaPIHWsKO3tcai83ptfr0','--scope','thesi-shs-ai','--since',control.startedAt,'--until',control.recoveryObservationEndedAt,'--limit','10000','--json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:45000,maxBuffer:24*1024*1024,windowsHide:true});
      fs.writeFileSync(rawPath,raw,{flag:'wx',mode:0o600});
      const rows=raw.trim().split('\n').filter(Boolean).map(l=>JSON.parse(l)),records=rows.filter(r=>r.type!=='summary'),summary=rows.find(r=>r.type==='summary');
      const data=records.map(r=>r.data||r),statuses={},errors={},levels={};
      for(const d of data){if(d.httpStatus!==undefined)statuses[d.httpStatus]=(statuses[d.httpStatus]||0)+1;if(d.errorCode)errors[d.errorCode]=(errors[d.errorCode]||0)+1;if(d.level)levels[d.level]=(levels[d.level]||0)+1;}
      result.sources[kind]={available:true,recordTypes:[...new Set(rows.map(r=>r.type))],records:records.length,hasMore:Boolean(summary?.data?.next||summary?.next),statuses,errors,levels,
        functionDurationMs:stats(data.map(d=>d.functionDurationMs)),functionCpuTimeMs:stats(data.map(d=>d.functionCpuTimeMs)),peakMemoryMb:stats(data.map(d=>d.peakMemoryMb)),
        connectionFailureTextMatches:data.filter(d=>/too many (clients|connections)|remaining connection slots|connection pool.*exhaust|ECONNREFUSED|connection timeout/i.test(typeof d.message==='string'?d.message:'')).length};
    }catch(error){
      fs.writeFileSync(errorPath,error.stderr||'Provider query or parsing unavailable.',{flag:'wx',mode:0o600});
      result.sources[kind]={available:false,processStatus:error.status??null,note:'See private diagnostic; no provider configuration changed or query retry.'};
    }
    console.log(JSON.stringify({providerSource:kind,...result.sources[kind]}));
  }
  fs.writeFileSync('test-results/pr7/provider-summary.json',JSON.stringify(result,null,2),{flag:'wx'});
}
main().catch(()=>{console.error('Provider collection stopped; retain evidence.');process.exitCode=1;});
