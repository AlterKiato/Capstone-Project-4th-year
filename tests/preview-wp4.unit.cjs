/* eslint-disable @typescript-eslint/no-require-imports */
// Offline operator contracts only: no credentials, database, backup or application workflow.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const source = require('../scripts/preview-migration-source.ts');
const wp4 = require('../scripts/preview-wp4.ts');
const cli = require('../scripts/migrate-preview-wp4.ts');
const config = () => ({ environment: 'preview', purpose: 'operator', mode: 'session',
    endpoint: { host: 'aws-0-ap-southeast-1.pooler.supabase.com', port: 5432, database: 'postgres', user: 'thesishs_preview_operator.cbkplqkkjuoglpimwmib' },
    observed: { provider: 'supabase', projectRef: 'cbkplqkkjuoglpimwmib', databaseOid: '5', cluster: '7678069749886157684', runtimeRole: 'thesishs_preview_runtime', operatorRole: 'thesishs_preview_operator' },
    options: { ssl: { rejectUnauthorized: true, ca: 'synthetic-public-ca' } } });
const ledger = n => source.wp4MigrationSource().migrations.slice(0, n).map((m, i) => ({ id: i * 2 + 1, hash: m.hash, created_at: String(m.folderMillis) }));

test('all 30 artifacts are pinned while every legacy operator retains its bounded range/digest', () => {
    const all = source.wp4MigrationSource();
    assert.equal(all.migrations.length, 30); assert.equal(all.hash, source.WP4_SOURCE_DIGEST);
    for (const [name, count, digest] of [
        ['previewMigrationSource', 16, source.PREVIEW_SOURCE_DIGEST], ['workspaceMigrationSource', 17, source.WORKSPACE_SOURCE_DIGEST],
        ['supervisionMigrationSource', 18, source.SUPERVISION_SOURCE_DIGEST], ['progressMigrationSource', 19, source.PROGRESS_SOURCE_DIGEST],
        ['revisionMigrationSource', 20, source.REVISION_SOURCE_DIGEST], ['emailOtpMigrationSource', 21, source.EMAIL_OTP_SOURCE_DIGEST],
        ['evaluationTemplateMigrationSource', 22, source.EVALUATION_TEMPLATE_SOURCE_DIGEST],
        ['submissionEvaluationMigrationSource', 23, source.SUBMISSION_EVALUATION_SOURCE_DIGEST],
        ['coEvaluationMigrationSource', 24, source.CO_EVALUATION_SOURCE_DIGEST],
    ]) { const legacy = source[name](); assert.equal(legacy.migrations.length, count); assert.equal(legacy.hash, digest); assert.deepEqual(legacy.migrations, all.migrations.slice(0, count)); }
    assert.deepEqual(all.pendingTags.map(t => t.slice(0, 4)), ['0024','0025','0026','0027','0028','0029']);
});

test('changed SQL/snapshots/journal and unknown suffixes fail source validation, including legacy entry points', () => {
    const original = process.cwd();
    const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'thesishs-wp4-source-'));
    try {
        fs.mkdirSync(path.join(fixture, 'db'));
        fs.cpSync(path.join(original, 'db/migrations'), path.join(fixture, 'db/migrations'), { recursive: true });
        process.chdir(fixture);
        for (const relative of ['db/migrations/0024_group_leadership.sql','db/migrations/0027_google_auth.sql',
            ...[24,25,26,27,28,29].map(i => `db/migrations/meta/00${i}_snapshot.json`), 'db/migrations/meta/_journal.json']) {
            const bytes = fs.readFileSync(relative);
            try { fs.appendFileSync(relative, '\n'); assert.throws(() => source.wp4MigrationSource()); assert.throws(() => source.coEvaluationMigrationSource()); }
            finally { fs.writeFileSync(relative, bytes); }
        }
        const journalPath = 'db/migrations/meta/_journal.json', bytes = fs.readFileSync(journalPath);
        for (const mutate of [j => j.entries.pop(), j => j.entries.push({...j.entries.at(-1), idx:30}),
            j => j.entries[24].idx = 23, j => j.entries[24].when = j.entries[23].when, j => j.entries[24].tag = 'foreign']) {
            const journal = JSON.parse(bytes); mutate(journal);
            try { fs.writeFileSync(journalPath, JSON.stringify(journal, null, 2)); assert.throws(() => source.wp4MigrationSource()); }
            finally { fs.writeFileSync(journalPath, bytes); }
        }
        assert.equal(source.wp4MigrationSource().migrations.length, 30);
    } finally {
        process.chdir(original);
        const resolved = path.resolve(fixture);
        assert.equal(path.dirname(resolved), path.resolve(os.tmpdir()));
        assert.ok(path.basename(resolved).startsWith('thesishs-wp4-source-'));
        fs.rmSync(resolved, { recursive: true });
    }
});

test('only exact 0023 predecessor history is accepted, with nonconsecutive IDs allowed', () => {
    source.verifyWp4Predecessor(ledger(24));
    for (const n of [0,21,23,25,26,27,28,29,30]) assert.throws(() => source.verifyWp4Predecessor(ledger(n)));
    for (const mutate of [r => r[0].hash = 'foreign', r => r[23].created_at = '0', r => r[1].id = r[0].id, r => r.reverse()]) {
        const rows = ledger(24); mutate(rows); assert.throws(() => source.verifyWp4Predecessor(rows));
    }
});

test('new delegation columns need explicit UPDATE when the existing membership grant is column-scoped', () => {
    const observed = ['users','research_groups','group_members'].map(table_name => ({table_name,privilege:'UPDATE',allowed:table_name !== 'group_members'}));
    assert.deepEqual(wp4.missingWp4ColumnUpdates(observed), ['can_manage_tasks','can_submit_pdfs','can_send_messages']
        .map(column => ({table:'group_members',column,privilege:'UPDATE'})));
    assert.equal(wp4.missingWp4ColumnUpdates(observed.map(r => ({...r,allowed:true}))).length,0);
});

test('WP4 CLI keeps inspection separate and refuses incomplete execution; target guards run before connecting', async () => {
    const profile = path.resolve('synthetic-private-profile.env');
    assert.equal(cli.wp4Arguments(['--inspect','--profile',profile]).options.get('--profile'), profile);
    for (const args of [[], ['--execute','--profile',profile], ['--inspect','--profile','relative.env'],
        ['--inspect','--profile',profile,'--repair','yes'], ['--inspect','--profile',profile,'--profile',profile]]) assert.throws(() => cli.wp4Arguments(args));
    wp4.verifyWp4Target(config());
    for (const mutate of [c => c.environment = 'production', c => c.environment = 'development', c => c.purpose = 'runtime',
        c => c.endpoint.host = 'localhost', c => c.endpoint.port = 6543, c => c.endpoint.database = 'thesishs_ai',
        c => c.observed.projectRef = 'foreign', c => c.observed.cluster = 'foreign', c => c.observed.databaseOid = '16387',
        c => c.observed.runtimeRole = c.observed.operatorRole, c => c.endpoint.user = 'postgres', c => c.mode = 'direct',
        c => c.options.ssl.rejectUnauthorized = false, c => delete c.options.ssl.ca]) {
        const bad = config(); mutate(bad); assert.throws(() => wp4.verifyWp4Target(bad));
        let connections = 0;
        await assert.rejects(wp4.readWp4Preview(() => { connections++; throw Error('No connection allowed'); }, bad));
        assert.equal(connections, 0);
    }
    const text = fs.readFileSync(path.join(__dirname, '../scripts/migrate-preview-wp4.ts'), 'utf8');
    assert.match(text, /default_transaction_read_only: true/);
    assert.match(text, /if \(!execute\)/);
    assert.match(text, /confirm-quiet-window/);
});

function fakeSql({ readOnly = 'on', rows = ledger(24), locks = true } = {}) {
    const queries = [];
    const sql = async (strings) => {
        const query = strings.join('?'); queries.push(query);
        if (query.includes("current_setting('transaction_read_only')")) return [{read_only:readOnly}];
        if (query.includes('from drizzle.__drizzle_migrations')) return rows;
        if (query.includes('as lockable')) return [{table_name:'users',readable:true,lockable:locks}];
        return [];
    };
    sql.queries = queries; return sql;
}
test('predecessor inspection delegates exact catalog verification and emits only SELECT privilege observations', async () => {
    const sql = fakeSql(); let catalogCalls = 0;
    const result = await wp4.inspectWp4Predecessor(sql, config(), async (_sql, _config, mode) => {
        catalogCalls++; assert.equal(mode,'evaluation'); return {empty:false,ledger:ledger(24),target:'target',catalog:'catalog',preservedData:'data'};
    });
    assert.equal(catalogCalls,1); assert.equal(result.readOnly,true); assert.equal(result.executionAvailable,false);
    assert.equal(result.pendingMigrations.length,6); assert.equal(result.missingNewSequenceGrants.length,2);
    assert.ok(sql.queries.every(q => /^select\b/i.test(q)));
    for (const options of [{readOnly:'off'}, {rows:ledger(25)}]) {
        let calls = 0;
        await assert.rejects(wp4.inspectWp4Predecessor(fakeSql(options),config(),async () => { calls++; throw Error('Must not reach catalog'); }));
        assert.equal(calls,0);
    }
    await assert.rejects(wp4.inspectWp4Predecessor(fakeSql({locks:false}),config(),async () => ({empty:false,ledger:ledger(24)})));
    await assert.rejects(wp4.inspectWp4Predecessor(fakeSql(),config(),async () => { throw Error('Catalog mismatch'); }));
});

test('orchestration uses repeatable-read READ ONLY and closes the connection on refusal', async () => {
    const sql = fakeSql({readOnly:'off'}); let closed = 0, begin;
    sql.begin = async (mode, work) => { begin = mode; return work(sql); };
    sql.end = async () => { closed++; };
    await assert.rejects(wp4.readWp4Preview(() => sql, config()));
    assert.equal(begin,'isolation level repeatable read read only'); assert.equal(closed,1);
    assert.ok(sql.queries.every(q => /^select\b|^set local search_path=pg_catalog,public$/i.test(q)));
});
