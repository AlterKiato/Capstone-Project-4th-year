/* eslint-disable @typescript-eslint/no-require-imports */
// Offline guard/SSR checks only. No database connections or academic mutations.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ts = require('typescript');
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');

function load(file, mocks = {}, env = {}) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, { exports, process: { env }, require(id) {
        if (id === 'server-only') return {};
        if (Object.hasOwn(mocks, id)) return mocks[id];
        if (id === '@/lib/db' || /postgres|dotenv/.test(id)) throw Error('Live adapter forbidden');
        return require(id.startsWith('@/') ? path.resolve(id.slice(2)) : id);
    } });
    return exports;
}
const guard = load('lib/research-tracker-activation.ts');
const local = { THESISHS_LOCAL_TRACKER_ACTIVATION: 'true', NODE_ENV: 'development', DATABASE_URL: 'postgres://postgres:synthetic-only@localhost:5432/thesishs_ai' };
const identity = { database: 'thesishs_ai', address: '::1', port: 5432, oid: '16387', cluster: '7652422818440234372',
    username: 'postgres', login: 'postgres', owner: 'postgres', superuser: true };
const ledger = require('drizzle-orm/migrator').readMigrationFiles({ migrationsFolder: 'db/migrations' })
    .map((row, i) => ({ id: i + 1, hash: row.hash, created_at: String(row.folderMillis) }));

test('explicit validated local configuration and exact live observation permit readiness', () => {
    assert.equal(guard.localTrackerActivationConfigured(local), true);
    assert.equal(guard.localTrackerActivationIdentityMatches(identity, ledger), true);
});

test('default-off, malformed, hosted and remote configurations fail closed', () => {
    const patches = [{ THESISHS_LOCAL_TRACKER_ACTIVATION: undefined }, { THESISHS_LOCAL_TRACKER_ACTIVATION: 'TRUE' },
        { THESISHS_LOCAL_TRACKER_ACTIVATION: ' true ' }, { NODE_ENV: 'test' }, { NODE_ENV: 'production' },
        { VERCEL: '0' }, { VERCEL_ENV: 'development' }, { VERCEL_URL: '' }, { VERCEL_REGION: 'local' },
        { DATABASE_URL: undefined }, { DATABASE_URL: 'invalid' }, { DATABASE_URL: local.DATABASE_URL.replace('localhost', 'remote.example.invalid') },
        { DATABASE_URL: local.DATABASE_URL.replace('5432', '55439') }, { DATABASE_URL: local.DATABASE_URL.replace('thesishs_ai', 'other') },
        { THESISHS_DATABASE_ENV: 'preview' }, { THESISHS_DATABASE_CONNECTION_MODE: 'session' }];
    for (const patch of patches) assert.equal(guard.localTrackerActivationConfigured({ ...local, ...patch }), false, JSON.stringify(Object.keys(patch)));
    assert.equal(guard.localTrackerActivationConfigured({}), false);
});

test('identity, role and complete ordered ledger must match; drift fails closed', () => {
    for (const [key, value] of Object.entries({ database: 'other', address: '127.0.0.1', port: 55439, oid: '1', cluster: '1',
        username: 'other', login: 'other', owner: 'other', superuser: false })) {
        assert.equal(guard.localTrackerActivationIdentityMatches({ ...identity, [key]: value }, ledger), false, key);
    }
    assert.equal(guard.localTrackerActivationIdentityMatches(undefined, ledger), false);
    for (const rows of [ledger.slice(0, 31), ledger.slice(0, 32), ledger.slice(0, 33), ledger.slice(0, 34), ledger.slice(0, 35), ledger.slice(0, 36), ledger.slice(0, 37), [...ledger, ledger[37]], [...ledger].reverse(),
        ledger.map((r, i) => i === 0 ? { ...r, hash: '0'.repeat(64) } : r),
        ledger.map((r, i) => i === 37 ? { ...r, created_at: '1' } : r),
        ledger.map((r, i) => i === 1 ? { ...r, id: 1 } : r)]) {
        assert.equal(guard.localTrackerActivationIdentityMatches(identity, rows), false);
    }
});

const template = { id: 10, name: 'Synthetic template', schoolYear: '2026-2027', lifecycleState: 'Draft', revision: 0,
    requirements: [{ id: 1, title: 'Synthetic requirement', verificationType: 'manual', displaySequence: 0, baselineDueDate: '2026-12-10' }] };
function serviceFixture(env = local) {
    const state = { scopedReady: true, displayReady: true, scopedChecks: 0, ownerCalls: 0, activateCalls: 0, actor: { userId: 5, roleId: 2 } };
    const scope = { read: async () => template, localActivationReady: async () => { state.scopedChecks++; return state.scopedReady; },
        activate() { state.activateCalls++; throw Error('Academic activation forbidden in this verification'); } };
    const repository = { list: async () => ({ rows: [template], selected: template, hasMore: false }),
        localActivationReady: async () => state.displayReady,
        withOwner: async (_actor, operation) => { state.ownerCalls++; return operation(scope); } };
    const service = load('lib/services/research-milestone-template.service.ts', {
        '@/lib/db': { db: {} }, '@/lib/auth/main-adviser': { getCurrentMainAdviser: async () => state.actor },
        '@/lib/repositories/research-milestone-template.repository': { createResearchMilestoneTemplateRepository: () => repository },
        '@/lib/research-tracker-activation': guard,
    }, env);
    return { service, state };
}
const activation = { operation: 'activate', templateId: 10, expectedRevision: 0 };

test('application singleton derives display readiness server-side and still blocks default/hosted mutations', async () => {
    const allowed = serviceFixture();
    assert.equal((await allowed.service.readResearchMilestoneTemplates({})).data.activationReady, true);
    allowed.state.displayReady = false;
    assert.equal((await allowed.service.readResearchMilestoneTemplates({})).data.activationReady, false);
    for (const env of [{ ...local, THESISHS_LOCAL_TRACKER_ACTIVATION: undefined }, { ...local, NODE_ENV: 'production' }, { ...local, VERCEL: '1' }]) {
        const { service, state } = serviceFixture(env);
        assert.equal((await service.readResearchMilestoneTemplates({})).data.activationReady, false);
        assert.equal((await service.mutateResearchMilestoneTemplate(activation)).success, false);
        assert.equal(state.ownerCalls, 0); assert.equal(state.activateCalls, 0);
    }
});

test('stale client readiness cannot bypass the check inside the owner transaction', async () => {
    const { service, state } = serviceFixture();
    assert.equal((await service.readResearchMilestoneTemplates({})).data.activationReady, true);
    state.scopedReady = false;
    assert.equal((await service.mutateResearchMilestoneTemplate(activation)).success, false);
    assert.equal(state.ownerCalls, 1); assert.equal(state.scopedChecks, 1); assert.equal(state.activateCalls, 0);
});

test('client readiness injection and non-Main authority cannot enable activation', async () => {
    const { service, state } = serviceFixture();
    assert.equal((await service.mutateResearchMilestoneTemplate({ ...activation, activationReady: true })).success, false);
    assert.equal(state.ownerCalls, 0);
    state.actor = null;
    assert.equal((await service.mutateResearchMilestoneTemplate(activation)).success, false);
    assert.equal(state.activateCalls, 0);
});

test('existing dialog uses readiness only for presentation, defaulting to disabled', () => {
    for (const ready of [true, false, undefined]) {
        const states = [{ rows: [template], selected: template, hasMore: false, activationReady: ready }, '', 1, 10, 0, false, 'activate', null];
        const Component = load('components/dashboard/research-tracker-templates.tsx', {
            react: { ...React, useState: () => [states.shift(), () => {}], useEffect() {}, useId: () => 'fixture' },
            '@/lib/actions/research-milestone-template.action': {},
            './research-dialog': { default: props => React.createElement('section', null, props.children,
                React.createElement('button', { disabled: props.submitDisabled }, props.submitLabel)) },
            './reload-control': { default: () => null }, './navigation-icon': { default: () => null },
            './dashboard-skeleton': { TrackerTabSkeleton: () => null },
            './research-tracker.module.css': { default: {} },
            './research-tracker-import': { default: () => null, TrackerWorkbookDownload: () => null },
        }).default;
        const html = renderToStaticMarkup(React.createElement(Component));
        if (ready === true) { assert.match(html, /Local activation available/); assert.match(html, /<button>Activate template<\/button>/); }
        else { assert.match(html, /Activation guarded/); assert.match(html, /disabled="">Activation guarded<\/button>/); }
    }
});
