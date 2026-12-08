/* eslint-disable @typescript-eslint/no-require-imports */
// Owner-approved PR7.2 exception: exactly 32 marked synthetic Preview Students.
// No public registration/auth logic change, verified-email claim or existing-user UPDATE.
const fs = require('node:fs');
const crypto = require('node:crypto');
const { parse } = require('dotenv');
const postgres = require('postgres');
const { hashPassword } = require('../../lib/auth/hash.ts');
const { databaseConfiguration } = require('../../lib/db/config.ts');
const { verifyDatabaseIdentity } = require('../../lib/db/identity.ts');
const { verifyWp4Target } = require('../preview-wp4.ts');
const directory = 'C:/ThesiSHS-Private/PR7';
const run = 'pr72-20261208-review';
const tables = ['users','activity_logs','research_groups','group_members','research_papers','submissions',
  'academic_evaluation_results','research_clearances','main_adviser_designation','research_adviser_designations','research_group_adviser_assignments'];
let executionBegan = false, commitObserved = false;
async function main() {
  if (process.env.PR7_ALLOW_STUDENT_BOOTSTRAP !== 'owner-approved-32-synthetic-only') throw new Error('Explicit fixture exception required.');
  const file = `${directory}/fixture-credentials.json`, receiptFile = `${directory}/fixture-manifest.json`;
  if (fs.existsSync(file) || fs.existsSync(receiptFile)) throw new Error('Existing private fixture state requires reconciliation; no replay.');
  const actors = JSON.parse(fs.readFileSync(`${directory}/resolved-privileged-accounts.json`, 'utf8')).accounts;
  const admin = actors.find(a => a.role === 'admin'), mra = actors.find(a => a.role === 'mra'), ra = actors.find(a => a.role === 'ra');
  if (!admin || !mra || !ra) throw new Error('Resolved actors required.');
  const config = databaseConfiguration({ ...process.env, ...parse(fs.readFileSync('C:/ThesiSHS-Private/Connections/preview-operator.env')) }, 'operator');
  verifyWp4Target(config);
  const users = Array.from({ length: 32 }, (_, i) => ({ slot: `student-${i + 1}`, role: 'student', id: null,
    firstName: `PR7S${String(i + 1).padStart(2, '0')}`, lastName: run,
    email: `pr7-${run}-student-${i + 1}@example.invalid`, password: crypto.randomBytes(24).toString('base64url') }));
  const hashes = await Promise.all(users.map(u => hashPassword(u.password)));
  fs.writeFileSync(file, JSON.stringify({ run, users }, null, 2), { flag: 'wx', mode: 0o600 });
  const client = postgres(config.url, { ...config.options, max: 1, onnotice() {},
    connection: { ...config.options.connection, statement_timeout: 10000, lock_timeout: 3000, idle_in_transaction_session_timeout: 30000 } });
  const snapshot = async (tx, excludedUsers = [], excludedLogs = []) => {
    const output = {};
    for (const table of tables) {
      const excluded = table === 'users' ? excludedUsers : table === 'activity_logs' ? excludedLogs : [];
      const rows = await tx`select count(*)::int as count,md5(coalesce(string_agg(md5(to_jsonb(t)::text),'' order by to_jsonb(t)::text),'')) as digest
        from ${tx(table)} t where not (t.id = any(${excluded}::int[]))`;
      output[table] = { ...rows[0] };
    }
    return output;
  };
  try {
    const result = await client.begin('isolation level repeatable read', async tx => {
      await verifyDatabaseIdentity(tx, config);
      const locked = await tx`select id,role_id,is_active from users where id=any(${[admin.id,mra.id,ra.id].sort((a,b)=>a-b)}::int[]) order by id for update`;
      if (locked.length !== 3 || !locked.every(a => a.is_active && a.role_id === (a.id === admin.id ? 1 : 2))) throw new Error('Actor authority changed.');
      const [main] = await tx`select main_adviser_id from main_adviser_designation where id=1 for share`;
      const designated = await tx`select adviser_id,position from research_adviser_designations where revoked_at is null order by position for share`;
      if (main?.main_adviser_id !== mra.id || !designated.some(d => d.adviser_id === ra.id && d.position === 1)) throw new Error('Current designations changed.');
      const ledger = await tx`select hash,created_at::text as created_at from drizzle.__drizzle_migrations order by created_at,id`;
      const journal = JSON.parse(fs.readFileSync('db/migrations/meta/_journal.json', 'utf8')).entries;
      if (ledger.length !== 38 || journal.length !== 38 || ledger.some((r,i) => r.created_at !== String(journal[i].when) || r.hash !== crypto.createHash('sha256').update(fs.readFileSync(`db/migrations/${journal[i].tag}.sql`)).digest('hex'))) throw new Error('Ledger/source drift.');
      const collision = await tx`select count(*)::int as count from users where email=any(${users.map(u=>u.email)}::text[])`;
      if (collision[0].count !== 0) throw new Error('Synthetic namespace collision.');
      const before = await snapshot(tx);
      const ids = [], logs = [];
      executionBegan = true;
      for (let i=0; i<users.length; i++) {
        const u = users[i];
        const [created] = await tx`insert into users(first_name,last_name,email,password,role_id,is_active,email_verification_required)
          values(${u.firstName},${u.lastName},${u.email},${hashes[i]},3,true,false) returning id,email_verified_at,institution_confirmed_at,institution_confirmed_by,google_subject`;
        if (!created || created.email_verified_at !== null || created.institution_confirmed_at !== null || created.institution_confirmed_by !== null || created.google_subject !== null) throw new Error('Fixture invariants failed.');
        ids.push(created.id);
        const [audit] = await tx`insert into activity_logs(user_id,action,description) values(${admin.id},'PR7 Synthetic Student Fixture Created',${`${run}; synthetic user ${created.id}; explicit owner bootstrap; no verified ownership or AI eligibility.`}) returning id`;
        logs.push(audit.id);
      }
      const after = await snapshot(tx, ids, logs);
      if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error('Existing data preservation failed.');
      return { run, ids, logs, before, environment: 'preview', target: crypto.createHash('sha256').update(JSON.stringify(config.observed)).digest('hex') };
    });
    commitObserved = true;
    users.forEach((u,i) => { u.id = result.ids[i]; });
    fs.writeFileSync(file, JSON.stringify({ run, users }, null, 2), { mode: 0o600 });
    fs.writeFileSync(receiptFile, JSON.stringify({ ...result, createdAt: new Date().toISOString(), groups: [], papers: [], submissions: [], ra2: null }, null, 2), { flag: 'wx', mode: 0o600 });
    await client.end({ timeout: 2 });
    const reader = postgres(config.url, { ...config.options, max: 1, onnotice() {}, connection: { ...config.options.connection, default_transaction_read_only: true, statement_timeout: 10000 } });
    try {
      await reader.begin('read only', async tx => {
        await verifyDatabaseIdentity(tx, config);
        const actual = await tx`select id,role_id,is_active,email_verification_required,email_verified_at,institution_confirmed_at from users where id=any(${result.ids}::int[]) order by id`;
        if (actual.length !== 32 || actual.some(u => u.role_id !== 3 || !u.is_active || u.email_verification_required || u.email_verified_at !== null || u.institution_confirmed_at !== null)) throw new Error('Durable fixture readback failed.');
        if (JSON.stringify(await snapshot(tx,result.ids,result.logs)) !== JSON.stringify(result.before)) throw new Error('Independent existing data preservation failed.');
      });
    } finally { await reader.end({ timeout: 2 }); }
    const summary = { checkedAt: new Date().toISOString(), run, createdStudents: 32, studentIds: result.ids,
      auditRows: result.logs.length, independentReadback: true, existingRowsPreservedAcrossTables: tables.length,
      executionBegan, commitObserved, passwordsOrHashesLogged: false, note: 'Explicit synthetic-only bootstrap exception. No email verification, institutional confirmation, AI eligibility, existing account update or global auth change.' };
    fs.writeFileSync('test-results/pr7/student-bootstrap.json', JSON.stringify(summary,null,2), { flag: 'wx' });
    console.log(JSON.stringify(summary,null,2));
  } finally { await client.end({ timeout: 2 }); }
}
main().catch(() => { console.error(JSON.stringify({ stopped: true, executionBegan, commitObserved,
  durableInspectionRequired: executionBegan, note: 'No automatic retry, reset or cleanup. Private fixture files retained; no secrets output.' })); process.exitCode = 1; });
