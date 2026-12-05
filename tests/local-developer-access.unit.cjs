/* eslint-disable @typescript-eslint/no-require-imports */
// Offline security checks only: no database connections or account/session writes.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, mocks, env = {}) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, { exports, URL, process: { env }, require(id) {
        if (id === 'server-only') return {};
        if (Object.hasOwn(mocks, id)) return mocks[id];
        if (id.startsWith('@/')) throw Error(`Unexpected dependency ${id}`);
        return require(id);
    } });
    return exports;
}
const localConfig = { environment: 'development', purpose: 'runtime', endpoint: { host: 'localhost' } };
const policy = load('lib/auth/local-developer-access.ts', {
    '@/lib/db/config': { databaseConfiguration: env => {
        if (env.invalid) throw Error('invalid');
        return { ...localConfig, ...(env.stage ? { environment: env.stage } : {}),
            endpoint: { host: env.dbHost || 'localhost' } };
    } },
});
test('environment gate rejects Preview, Production, tests, Vercel markers and nonlocal databases', () => {
    assert.equal(policy.localDeveloperAccessEnabled({ NODE_ENV: 'development' }), true);
    for (const env of [
        { NODE_ENV: 'production' }, { NODE_ENV: 'test' }, {},
        { NODE_ENV: 'development', VERCEL_ENV: 'preview' },
        { NODE_ENV: 'development', VERCEL: '1' },
        { NODE_ENV: 'development', VERCEL_URL: '' },
        { NODE_ENV: 'development', dbHost: 'db.example.test' },
        { NODE_ENV: 'development', stage: 'preview' },
        { NODE_ENV: 'development', invalid: 'true' },
    ]) assert.equal(policy.localDeveloperAccessEnabled(env), false);
});
test('request gate rejects missing, foreign and mismatching origins, LAN and deceptive hosts', () => {
    for (const host of ['localhost:3000', '127.0.0.1:3000', '[::1]:3000']) {
        assert.equal(policy.localDeveloperRequestAllowed(host), true);
        assert.equal(policy.localDeveloperRequestAllowed(host, `http://${host}`), true);
    }
    for (const [host, origin] of [
        ['localhost:3000', null], ['localhost:3000', 'null'],
        ['localhost:3000', 'https://evil.test'], ['localhost:3000', 'http://localhost:3001'],
        ['192.168.1.10:3000', 'http://192.168.1.10:3000'],
        ['localhost.evil.test', 'http://localhost.evil.test'],
        ['localhost:3000', 'http://localhost:3000/path'], [null, null],
    ]) assert.equal(policy.localDeveloperRequestAllowed(host, origin), false);
});
function fixture(options = {}) {
    let reads = 0;
    const service = load('lib/services/local-developer-access.service.ts', {
        '@/lib/auth/local-developer-access': { ...policy, localDeveloperAccessEnabled: () => options.enabled !== false },
        '@/lib/auth/roles': { ROLE_IDS: { ADMIN: 1, ADVISER: 2, STUDENT: 3 } },
        '@/lib/repositories/user.repository': {
            findUsersByRoleId: async () => { reads++; return options.admins || [{ id: 1, roleId: 1, email: 'admin@example.test', isActive: true }]; },
            findUserById: async id => { reads++; return options.user || { id, roleId: id === 1 ? 1 : 2, email: 'test@example.test', isActive: true }; },
        },
        '@/lib/repositories/research-supervision.repository': {
            findCurrentMainAdviserId: async () => { reads++; return options.mainId === undefined ? 2 : options.mainId; },
        },
    }, options.env);
    return { resolve: target => service.resolveLocalDeveloperAccount(target, 'localhost:3000', 'http://localhost:3000'), reads: () => reads };
}
test('disabled gate and forged Student/account IDs perform no account lookup', async () => {
    for (const target of ['student', '1', 1, null, { roleId: 1 }]) {
        const f = fixture();
        assert.equal((await f.resolve(target)).success, false);
        assert.equal(f.reads(), 0);
    }
    const f = fixture({ enabled: false });
    assert.equal((await f.resolve('admin')).success, false);
    assert.equal(f.reads(), 0);
});
test('resolves only the eligible Admin or currently designated MRA', async () => {
    assert.equal((await fixture().resolve('admin')).account.userId, 1);
    assert.equal((await fixture().resolve('mra')).account.userId, 2);
    assert.equal((await fixture({ mainId: null }).resolve('mra')).success, false);
    for (const user of [{ id: 2, roleId: 3, isActive: true }, { id: 2, roleId: 2, isActive: false }])
        assert.equal((await fixture({ user }).resolve('mra')).success, false);
});
test('multiple Admins require an explicit matching local email', async () => {
    const admins = [1, 4].map(id => ({ id, roleId: 1, isActive: true, email: `${id}@example.test` }));
    assert.equal((await fixture({ admins }).resolve('admin')).success, false);
    const f = fixture({ admins, env: { THESISHS_LOCAL_DEVELOPER_ADMIN_EMAIL: '1@example.test' } });
    assert.equal((await f.resolve('admin')).account.userId, 1);
    assert.equal((await fixture({ admins: [] }).resolve('admin')).success, false);
});
test('action cannot create a session for a rejected target and redirects only after normal session creation', async () => {
    const calls = [];
    let success = false;
    const account = { userId: 1, roleId: 1, email: 'synthetic@example.test' };
    const action = load('lib/actions/local-developer-access.action.ts', {
        'next/headers': { headers: async () => new Map([['host', 'localhost:3000'], ['origin', 'http://localhost:3000']]) },
        'next/navigation': { redirect: path => { calls.push(path); throw Error('redirect'); } },
        '@/lib/services/local-developer-access.service': { resolveLocalDeveloperAccount: async () => success ? { success: true, account } : { success: false, message: 'denied' } },
        '@/lib/auth/session': { createSession: async value => { assert.equal(value, account); calls.push('session'); } },
        '@/lib/auth/pending-verification': { deletePendingVerification: async () => calls.push('pending-cleared') },
    });
    const form = new FormData(); form.set('account', 'admin');
    assert.equal((await action.localDeveloperLoginAction({}, form)).message, 'denied');
    assert.deepEqual(calls, []);
    success = true;
    await assert.rejects(action.localDeveloperLoginAction({}, form), /redirect/);
    assert.deepEqual(calls, ['session', 'pending-cleared', '/dashboard']);
});
