/* eslint-disable @typescript-eslint/no-require-imports */
// Read-only inventory. No application account passwords or Storage credentials read.
const fs = require('node:fs');
const crypto = require('node:crypto');
const { parse } = require('dotenv');
const postgres = require('postgres');
const { databaseConfiguration } = require('../../lib/db/config.ts');
const { verifyDatabaseIdentity } = require('../../lib/db/identity.ts');
const { verifyWp4Target } = require('../preview-wp4.ts');
async function main() {
  if (process.argv.length !== 3 || !require('node:path').isAbsolute(process.argv[2])) throw new Error('Private profile required.');
  const config = databaseConfiguration({ ...process.env, ...parse(fs.readFileSync(process.argv[2])) }, 'operator');
  verifyWp4Target(config); // Existing exact Preview project/session-route pins.
  const client = postgres(config.url, { ...config.options, max: 1, onnotice() {}, connect_timeout: 10,
    connection: { ...config.options.connection, default_transaction_read_only: true, statement_timeout: 10000, lock_timeout: 3000 } });
  try {
    const result = await client.begin('isolation level repeatable read read only', async tx => {
      const [mode] = await tx`select current_setting('transaction_read_only') as mode`;
      if (mode.mode !== 'on') throw new Error('Read-only required.');
      await verifyDatabaseIdentity(tx, config);
      const ledger = await tx`select hash,created_at::text as created_at from drizzle.__drizzle_migrations order by created_at,id`;
      const journal = JSON.parse(fs.readFileSync('db/migrations/meta/_journal.json', 'utf8')).entries;
      if (ledger.length !== 38 || journal.length !== 38 || ledger.some((r, i) => r.created_at !== String(journal[i].when) || r.hash !== crypto.createHash('sha256').update(fs.readFileSync(`db/migrations/${journal[i].tag}.sql`)).digest('hex'))) throw new Error('Exact 0037 ledger required.');
      const synthetic = await tx`select u.id,u.role_id,u.is_active,
        (not u.email_verification_required or u.email_verified_at is not null) as email_eligible,
        exists(select 1 from main_adviser_designation m where m.main_adviser_id=u.id) as mra,
        (select d.position from research_adviser_designations d where d.adviser_id=u.id and d.revoked_at is null) as ra_position,
        (select count(*)::int from group_members gm join research_groups g on g.id=gm.group_id where gm.user_id=u.id and g.status='active') as active_groups
        from users u where lower(u.email) like 'preview.%@example.com' or lower(u.email) like 'pr7-%@example.invalid' order by u.id limit 100`;
      const [ra] = await tx`select count(*)::int as current_ra_count from research_adviser_designations where revoked_at is null`;
      return { checkedAt: new Date().toISOString(), environment: config.environment, identityVerified: true, readOnly: true,
        ledgerEntries: ledger.length, currentRACount: ra.current_ra_count, syntheticCandidates: synthetic,
        scope: 'Known synthetic namespaces only; no personal accounts, passwords, hashes or tokens selected. Candidate labels do not authorize reuse.' };
    });
    console.log(JSON.stringify(result, null, 2));
  } finally { await client.end({ timeout: 2 }); }
}
main().catch(() => { console.error('PR7 read-only inventory stopped; no mutation attempted.'); process.exitCode = 1; });
