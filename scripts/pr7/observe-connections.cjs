/* eslint-disable @typescript-eslint/no-require-imports */
// One sanitized, read-only Preview resource snapshot. No SQL/configuration writes.
const fs = require('node:fs');
const path = require('node:path');
const { parse } = require('dotenv');
const postgres = require('postgres');
const { databaseConfiguration } = require('../../lib/db/config.ts');
const { verifyDatabaseIdentity } = require('../../lib/db/identity.ts');
const { verifyWp4Target } = require('../preview-wp4.ts');
async function main() {
  if (!path.isAbsolute(process.argv[2] || '') || !process.argv[3]?.startsWith('test-results/pr7/')) throw new Error('Profile/output required.');
  const seconds=process.argv[4]===undefined?0:Number(process.argv[4]);
  if(!Number.isInteger(seconds)||seconds<0||seconds>900)throw new Error('Bounded observation duration required.');
  const config = databaseConfiguration({ ...process.env, ...parse(fs.readFileSync(process.argv[2])) }, 'operator');
  verifyWp4Target(config);
  const client = postgres(config.url, { ...config.options, max: 1, onnotice() {},
    connection: { ...config.options.connection, default_transaction_read_only: true, statement_timeout: 10000 } });
  try {
    const take = () => client.begin('read only', async tx => {
      await verifyDatabaseIdentity(tx, config);
      const [connections] = await tx`select count(*)::int as database_sessions,
        count(*) filter(where usename=${config.observed.runtimeRole})::int as runtime_sessions,
        count(*) filter(where usename=${config.observed.runtimeRole} and state='active')::int as runtime_active,
        count(*) filter(where usename=${config.observed.runtimeRole} and state='idle')::int as runtime_idle,
        count(*) filter(where usename=${config.observed.runtimeRole} and state is not null)::int as runtime_states_visible,
        count(*) filter(where usename=${config.observed.runtimeRole} and wait_event_type='Lock')::int as runtime_lock_waits
        from pg_stat_activity where datname=current_database()`;
      const [database] = await tx`select numbackends,xact_commit,xact_rollback,deadlocks,temp_bytes::text,blk_read_time,blk_write_time,
        current_setting('max_connections')::int as server_max_connections
        from pg_stat_database where datname=current_database()`;
      return { checkedAt: new Date().toISOString(), environment: 'preview', readOnly: true, identityVerified: true,
        connections, database, limits: 'Snapshot/cumulative counters only. Restricted operator visibility may hide other sessions details. Not pooler quotas, CPU/memory, per-request attribution, or a load-test result.' };
    });
    if(seconds){
      fs.writeFileSync(process.argv[3],'',{flag:'wx'});
      const deadline=Date.now()+seconds*1000;
      while(Date.now()<deadline){
        try{
          const sample=await take();fs.appendFileSync(process.argv[3],JSON.stringify(sample)+'\n');
          console.log(JSON.stringify({monitorSample:true,checkedAt:sample.checkedAt,databaseSessions:sample.connections.database_sessions,runtimeSessions:sample.connections.runtime_sessions,visibleRuntimeStates:sample.connections.runtime_states_visible,deadlocks:sample.database.deadlocks}));
        }catch(error){
          const sample={checkedAt:new Date().toISOString(),monitorStopped:true,errorCode:typeof error?.code==='string'?error.code:'UNAVAILABLE'};
          fs.appendFileSync(process.argv[3],JSON.stringify(sample)+'\n');console.log(JSON.stringify(sample));process.exitCode=1;return;
        }
        await new Promise(resolve=>setTimeout(resolve,Math.min(15000,Math.max(0,deadline-Date.now()))));
      }
    }else{
      const result=await take();fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2),{flag:'wx'});console.log(JSON.stringify(result,null,2));
    }
  } finally { await client.end({ timeout: 2 }); }
}
main().catch(() => { console.error('Preview observation stopped; no mutation or retry.'); process.exitCode = 1; });
