/* eslint-disable @typescript-eslint/no-require-imports */
// Offline only. Optional ignored configuration exercises the exact private roster;
// assertions intentionally never print credential values.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const load = Module._load;
Module._load = function (id, ...args) { return id === 'server-only' ? {} : load.call(this, id, ...args); };
const { demoStudentAccounts, DEMO_STUDENT_EXPIRES_AT: expiry } = require('../lib/auth/demo-student-accounts.ts');
const { GET } = require('../app/api/demo-student-accounts/route.ts');
const { loginSchema } = require('../lib/validations/auth.ts');
Module._load = load;
const host = 'thesishs-ai-git-feature-development-thesi-shs-ai.vercel.app';
const env = { VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'feature/development', THESISHS_DEMO_STUDENT_ENABLED: 'true' };
const configured = fs.existsSync('.env.demo-login.local')
    ? require('dotenv').parse(fs.readFileSync('.env.demo-login.local')).THESISHS_DEMO_STUDENT_ACCOUNTS : undefined;

test('private credential serialization preserves login-valid strings', { skip: !configured }, () => {
    const accounts = JSON.parse(configured);
    const roundtrip = JSON.parse(JSON.stringify(accounts));
    assert.equal(accounts.length, 9);
    assert.ok(roundtrip.every((account, index) => typeof account.password === 'string' &&
        account.password === accounts[index].password && loginSchema.safeParse(account).success));
    assert.equal(accounts.find(account => account.name === 'Christian Tolentino')?.password.length, 32);
});

test('missing, malformed and invalid configuration fails closed', () => {
    for (const value of [undefined, '', '{', 'null', '[]', '{}', 'x'.repeat(8193)])
        assert.equal(demoStudentAccounts({ ...env, THESISHS_DEMO_STUDENT_ACCOUNTS: value }, host, expiry - 1), null);
});
test('Preview branch, host, enabled flag and fixed expiration are mandatory', () => {
    const valid = { ...env, THESISHS_DEMO_STUDENT_ACCOUNTS: configured };
    for (const override of [{ VERCEL_ENV: 'production' }, { VERCEL_ENV: 'development' }, { VERCEL_ENV: undefined },
        { VERCEL_TARGET_ENV: 'production' }, { VERCEL_GIT_COMMIT_REF: 'main' }, { THESISHS_DEMO_STUDENT_ENABLED: undefined }])
        assert.equal(demoStudentAccounts({ ...valid, ...override }, host, expiry - 1), null);
    for (const badHost of [null, 'localhost:3000', 'thesishs-ai.vercel.app', `${host}.evil.invalid`])
        assert.equal(demoStudentAccounts(valid, badHost, expiry - 1), null);
    for (const now of [expiry, expiry + 1, NaN]) assert.equal(demoStudentAccounts(valid, host, now), null);
});
test('private CSV configuration contains exactly the allowed nine; substitutions are denied', { skip: !configured }, () => {
    const accounts = JSON.parse(configured);
    const valid = { ...env, THESISHS_DEMO_STUDENT_ACCOUNTS: configured };
    assert.equal(demoStudentAccounts(valid, host, expiry - 1)?.length, 9);
    assert.equal(demoStudentAccounts({ ...valid, THESISHS_DEMO_STUDENT_ACCOUNTS: JSON.stringify([...accounts].reverse()) }, host, expiry - 1)?.length, 9);
    const altered = change => {
        const copy = structuredClone(accounts); change(copy);
        assert.equal(demoStudentAccounts({ ...valid, THESISHS_DEMO_STUDENT_ACCOUNTS: JSON.stringify(copy) }, host, expiry - 1), null);
    };
    altered(a => a.pop()); altered(a => a.push(a[0])); altered(a => { a[1] = a[0]; });
    altered(a => { a[0].name = 'Administrator'; });
    altered(a => { a[0].email = 'admin@demo.example.invalid'; });
    altered(a => { a[0].email = 'student@school.edu'; });
    altered(a => { a[0].role = 'admin'; }); altered(a => { a[0].password = ''; });
});
test('disabled endpoint returns no credentials and forbids browser/CDN caching', async () => {
    const response = GET(new Request('https://localhost/api/demo-student-accounts'));
    assert.equal(response.status, 404);
    assert.equal(JSON.stringify(await response.json()), '{"available":false}');
    for (const key of ['Cache-Control', 'CDN-Cache-Control', 'Vercel-CDN-Cache-Control'])
        assert.ok(response.headers.get(key).includes('no-store'));
});
test('endpoint exposes the exact roster only before expiration on HTTPS Preview', { skip: !configured }, async () => {
    const previous = { ...process.env };
    const realNow = Date.now;
    try {
        Object.assign(process.env, env, { THESISHS_DEMO_STUDENT_ACCOUNTS: configured });
        delete process.env.VERCEL_TARGET_ENV;
        Date.now = () => expiry - 1000;
        const response = GET(new Request(`https://${host}/api/demo-student-accounts`));
        assert.equal(response.status, 200);
        const data = await response.json();
        assert.equal(data.accounts.length, 9);
        assert.ok(JSON.stringify(data.accounts) === JSON.stringify(JSON.parse(configured)));
        assert.equal(data.remainingMs, 1000);
        assert.equal(GET(new Request(`http://${host}/api/demo-student-accounts`)).status, 404);
        Date.now = () => expiry;
        const expired = GET(new Request(`https://${host}/api/demo-student-accounts`));
        assert.equal(expired.status, 404);
        assert.equal(JSON.stringify(await expired.json()), '{"available":false}');
    } finally {
        Date.now = realNow;
        for (const key of Object.keys(process.env)) if (!(key in previous)) delete process.env[key];
        Object.assign(process.env, previous);
    }
});
