/* eslint-disable @typescript-eslint/no-require-imports */
// Analyze retained, sanitized k6 samples; no network or private credentials.
const fs=require('node:fs'),readline=require('node:readline');
const stages=['ramp-5','baseline','ramp-15','moderate','ramp-30','target','ramp-36','headroom','ramp-down','cooldown'];
const seconds={baseline:60,moderate:120,target:180,headroom:120};
const buckets=Object.fromEntries(stages.map(s=>[s,{requestMs:[],dashboardMs:[],heavyMs:[],statuses:{},names:{},roles:{},slots:new Set(),valid:0,invalid:0}]));
const pct=(values,p)=>{if(!values.length)return null;const a=[...values].sort((x,y)=>x-y),i=(a.length-1)*p,l=Math.floor(i);return +(a[l]+(a[Math.ceil(i)]-a[l])*(i-l)).toFixed(2);};
const distribution=a=>({samples:a.length,p50:pct(a,.5),p95:pct(a,.95),p99:pct(a,.99),max:a.length?Math.max(...a):null});
async function main(){
  const totals={},vus=[];let scenarioStart=null;
  for await(const line of readline.createInterface({input:fs.createReadStream('test-results/pr7/metrics-run1.json'),crlfDelay:Infinity})){
    const record=JSON.parse(line);if(record.type!=='Point')continue;
    const {metric,data}=record,{value,tags={}}=data,b=buckets[tags.stage];
    if(metric==='stage_elapsed_s'&&scenarioStart===null)scenarioStart=Date.parse(data.time)-value*1000;
    if(metric==='vus')vus.push({time:Date.parse(data.time),value});
    if(['authentication_failures','unexpected_denials','rate_limits','connection_exhaustion_responses','authorization_violations'].includes(metric))totals[metric]=(totals[metric]||0)+value;
    if(!b)continue;
    if(metric==='http_req_duration'){
      b.requestMs.push(value);b.statuses[tags.status]=(b.statuses[tags.status]||0)+1;b.names[tags.name]=(b.names[tags.name]||0)+1;
      b.roles[tags.role]=(b.roles[tags.role]||0)+1;if(tags.slot)b.slots.add(tags.slot);
    }
    if(metric==='dashboard_ms')b.dashboardMs.push(value);
    if(metric==='heavy_ms')b.heavyMs.push(value);
    if(metric==='ordinary_success'){if(value)b.valid++;else b.invalid++;}
  }
  const boundaries=[30,90,120,240,285,465,495,615,645,705];
  const result={generatedAt:new Date().toISOString(),scenarioStart:scenarioStart?new Date(scenarioStart).toISOString():null,abortCounters:totals,stages:{}};
  for(let i=0;i<stages.length;i++){
    const s=stages[i],b=buckets[s],start=i?boundaries[i-1]:0;
    const counts=vus.filter(v=>scenarioStart!==null&&(v.time-scenarioStart)/1000>=start&&(v.time-scenarioStart)/1000<boundaries[i]).map(v=>v.value);
    result.stages[s]={requests:distribution(b.requestMs),dashboard:distribution(b.dashboardMs),heavy:distribution(b.heavyMs),statuses:b.statuses,requestNames:b.names,requestRoleCounts:b.roles,
      distinctUserSlots:b.slots.size,observedPeakVUs:counts.length?Math.max(...counts):null,validRequests:b.valid,invalidRequests:b.invalid,
      ordinarySuccessRate:b.valid+b.invalid?b.valid/(b.valid+b.invalid):null,requestsPerSecond:seconds[s]?b.requestMs.length/seconds[s]:null};
  }
  fs.writeFileSync('test-results/pr7/analysis-run1.json',JSON.stringify(result,null,2),{flag:'wx'});console.log(JSON.stringify(result,null,2));
}
main().catch(()=>{console.error('Analysis stopped; retain original samples.');process.exitCode=1;});
