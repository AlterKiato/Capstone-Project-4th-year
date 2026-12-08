/* eslint-disable @typescript-eslint/no-require-imports */
// Resolve owner-supplied test credentials through the already approved Preview
// connection. Never print passwords, emails, hashes or returned personal fields.
const fs = require('node:fs');
const path = require('node:path');
const { parse } = require('dotenv');
const postgres = require('postgres');
const { databaseConfiguration } = require('../../lib/db/config.ts');
const { verifyDatabaseIdentity } = require('../../lib/db/identity.ts');
const { verifyWp4Target } = require('../preview-wp4.ts');
const roles = ['admin', 'mra', 'ra'];
async function main() {
  const [profile, input, output] = process.argv.slice(2);
  if (![profile, input, output].every(p => typeof p === 'string' && path.isAbsolute(p)) || input === output ||
    path.dirname(input) !== path.dirname(output)) throw new Error('Private paths required.');
  const credentials = JSON.parse(fs.readFileSync(input, 'utf8'));
  if (Object.keys(credentials).sort().join(',') !== 'admin,mra,ra') throw new Error('Three account records required.');
  for (const role of roles) {
    const account = credentials[role];
    if (!account || Object.keys(account).sort().join(',') !== 'email,password' || typeof account.email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email.trim()) || typeof account.password !== 'string' ||
      account.password.length < 8 || account.password.length > 100) throw new Error('Template not populated.');
  }
  if (fs.existsSync(output)) throw new Error('Private output already exists.');
  const config = databaseConfiguration({ ...process.env, ...parse(fs.readFileSync(profile)) }, 'operator');
  verifyWp4Target(config);
  const client = postgres(config.url, { ...config.options, max: 1, onnotice() {},
    connection: { ...config.options.connection, default_transaction_read_only: true, statement_timeout: 10000 } });
  try {
    const accounts = await client.begin('isolation level repeatable read read only', async tx => {
      await verifyDatabaseIdentity(tx, config);
      const resolved = [];
      for (const role of roles) {
        const credential = credentials[role];
        const email = credential.email.trim().toLowerCase();
        const rows = await tx`select u.id,u.role_id,u.is_active,u.first_name,u.last_name,
          exists(select 1 from main_adviser_designation m where m.id=1 and m.main_adviser_id=u.id) as current_mra,
          (select d.position from research_adviser_designations d where d.adviser_id=u.id and d.revoked_at is null) as ra_position
          from users u where lower(u.email)=${email} limit 2`;
        const row = rows[0];
        if (rows.length !== 1 || !row.is_active || row.role_id !== (role === 'admin' ? 1 : 2) ||
          role === 'mra' && !row.current_mra || role === 'ra' && (row.current_mra || ![1, 2].includes(row.ra_position))) throw new Error('Current role/active designation refused.');
        // The owner-supplied file remains the sole persistent credential source.
        resolved.push({ id: row.id, role, firstName: row.first_name,
          lastName: row.last_name, active: true, currentMra: row.current_mra, raPosition: row.ra_position });
      }
      if (new Set(resolved.map(a => a.id)).size !== 3) throw new Error('Distinct accounts required.');
      return resolved;
    });
    fs.writeFileSync(output, JSON.stringify({ checkedAt: new Date().toISOString(), environment: 'preview', accounts }, null, 2), { flag: 'wx', mode: 0o600 });
    console.log(JSON.stringify({ resolved: accounts.map(a => ({ id: a.id, role: a.role, active: a.active, currentMra: a.currentMra, raPosition: a.raPosition })),
      note: 'Passwords remain private and are not yet authenticated. No fixture or account mutation.' }, null, 2));
  } finally { await client.end({ timeout: 2 }); }
}
main().catch(() => { console.error('Privileged credential resolution stopped: template incomplete, private output exists, or current account authority unavailable. No login or mutation attempted.'); process.exitCode = 1; });
