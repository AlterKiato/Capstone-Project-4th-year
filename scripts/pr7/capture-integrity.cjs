/* eslint-disable @typescript-eslint/no-require-imports */
// Opaque hashes/counts of academic/business rows; never selects credential columns.
const fs=require('node:fs'),{parse}=require('dotenv'),postgres=require('postgres');
const{databaseConfiguration}=require('../../lib/db/config.ts'),{verifyDatabaseIdentity}=require('../../lib/db/identity.ts'),{verifyWp4Target}=require('../preview-wp4.ts');
async function main(){
  const phase=process.argv[2];if(!['before','after'].includes(phase))throw new Error('Phase required.');
  const output=`test-results/pr7/integrity-${phase}.json`;if(fs.existsSync(output))throw new Error('Existing receipt retained.');
  const config=databaseConfiguration({...process.env,...parse(fs.readFileSync('C:/ThesiSHS-Private/Connections/preview-operator.env'))},'operator');verifyWp4Target(config);
  const client=postgres(config.url,{...config.options,max:1,onnotice(){},connection:{...config.options.connection,default_transaction_read_only:true,statement_timeout:10000}});
  try{
    const tables=await client.begin('isolation level repeatable read read only',async tx=>{
      await verifyDatabaseIdentity(tx,config);
      const catalog=await tx`select table_name as name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by table_name`;
      const names=catalog.map(t=>t.name).filter(n=>/^(research_|submissions$|submission_(feedback|evaluation|correction)|feedbacks?$|revision_|academic_evaluation_results$|repositories$|activity_logs$|group_members$|group_messages$|main_adviser_designation$|task_notes$|tasks$|group_tasks$|notifications$|co_adviser_review_assignments$)/.test(n));
      if(!['research_papers','submissions','research_clearances','research_milestones','academic_evaluation_results','group_members'].every(n=>names.includes(n)))throw new Error('Academic catalog incomplete.');
      const rows={};
      for(const name of names){
        const[value]=await tx`select count(*)::int as count,md5(coalesce(string_agg(md5(to_jsonb(t)::text),'' order by to_jsonb(t)::text),'')) as digest from ${tx(name)} t`;
        rows[name]={...value};
      }
      const[accounts]=await tx`select count(*)::int as count,md5(coalesce(string_agg(md5(row(id,role_id,is_active,email_verification_required,email_verified_at,institution_confirmed_at,institution_confirmed_by,academic_section_id)::text),'' order by id),'')) as digest from users`;
      rows.account_authority={...accounts};return rows;
    });
    const receipt={checkedAt:new Date().toISOString(),phase,readOnly:true,identityVerified:true,tables,
      excluded:'Passwords, tokens, email addresses, auth/OTP buckets, push capabilities and other operational state are not selected. This is covered-state preservation evidence, not universal certification.'};
    if(phase==='after'){
      const before=JSON.parse(fs.readFileSync('test-results/pr7/integrity-before.json','utf8'));
      receipt.matchesBefore=JSON.stringify(before.tables)===JSON.stringify(tables);
      receipt.changedTables=[...new Set([...Object.keys(before.tables),...Object.keys(tables)])].filter(n=>JSON.stringify(before.tables[n])!==JSON.stringify(tables[n]));
      if(!receipt.matchesBefore)process.exitCode=1;
    }
    fs.writeFileSync(output,JSON.stringify(receipt,null,2),{flag:'wx'});
    console.log(JSON.stringify({phase,checkedAt:receipt.checkedAt,tables:Object.keys(tables).length,matchesBefore:receipt.matchesBefore,changedTables:receipt.changedTables}));
  }finally{await client.end({timeout:2});}
}
main().catch(()=>{console.error('Read-only integrity capture stopped; no mutation, repair or retry.');process.exitCode=1;});
