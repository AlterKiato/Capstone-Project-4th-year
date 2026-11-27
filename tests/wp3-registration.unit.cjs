/* eslint-disable @typescript-eslint/no-require-imports */
// Focused WP3-A3 regressions; no database, browser, provider or SMTP access.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const Module = require('node:module');
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'wp3a3-synthetic-jwt-secret-separate-from-otp';
const otpSecret = 'wp3a3-synthetic-otp-secret-separate-from-jwt';
process.env.THESISHS_EMAIL_OTP_SECRET = otpSecret;
let admission = 'allowed', exists = false, lookupError, insertError, lookups = 0, inserts = 0;
const original = Module._load;
const repository = {
    findUserByEmail: async () => { lookups++; if (lookupError) throw lookupError; return exists ? { id: 1 } : undefined; },
    createUser: async data => { inserts++; if (insertError) throw insertError; return { id: 1, ...data }; },
};
const mocks = {
    'server-only': {},
    '../repositories/user.repository': repository,
    '@/lib/auth/hash': { hashPassword: async () => 'synthetic-hash', comparePassword: async () => false },
    '@/lib/services/auth-rate-limit.service': { checkAuthAttempt: async () => ({ status: admission }) },
    '@/lib/auth/session': { createSession: async () => {}, deleteSession: async () => {} },
    '@/lib/auth/pending-verification': { createPendingVerification: async () => {}, deletePendingVerification: async () => {} },
    './email-verification.action': { requestVerificationAction: async () => ({ success: false }) },
    'next/navigation': { redirect: path => { throw Error('REDIRECT ' + path); } },
};
Module._load = function (id, ...args) { return Object.hasOwn(mocks, id) ? mocks[id] : original.call(this, id, ...args); };
const { registerSchema } = require('../lib/validations/auth.ts');
const { registerUser } = require('../lib/services/auth.service.ts');
const { registerAction } = require('../lib/actions/auth.action.ts');
const input = { firstName: 'Synthetic', lastName: 'Student', email: 'wp3a3@registration.invalid', password: 'Synthetic-password-2026', confirmPassword: 'Synthetic-password-2026' };
const form = data => { const value = new FormData(); for (const [key, text] of Object.entries(data)) value.set(key, text); return value; };

test('WP3-A3 registration regressions', async t => {
    await t.test('frontend schema accepts exact byte boundaries without composition rules', () => {
        for (const [password, expected] of [['a'.repeat(8), true], ['a'.repeat(72), true], ['a'.repeat(73), false], ['é'.repeat(36), true], ['é'.repeat(37), false], ['😀'.repeat(18), true], ['😀'.repeat(19), false], ['a'.repeat(7), false]])
            assert.equal(registerSchema.safeParse({ ...input, password, confirmPassword: password }).success, expected);
    });
    await t.test('missing OTP signing fails safely before account lookup or creation', async () => {
        const before = [lookups, inserts]; delete process.env.THESISHS_EMAIL_OTP_SECRET;
        const unknown = await registerUser(input); exists = true;
        assert.deepEqual(await registerUser(input), unknown);
        assert.match(unknown.message, /currently unavailable/); assert.equal(unknown.success, false);
        assert.deepEqual([lookups, inserts], before);
        exists = false; process.env.THESISHS_EMAIL_OTP_SECRET = otpSecret;
    });
    await t.test('limiter denial and infrastructure failures remain distinct and fail closed', async () => {
        const before = [lookups, inserts]; admission = 'limited';
        assert.match((await registerUser(input)).message, /15 minutes/);
        admission = 'unavailable'; assert.match((await registerUser(input)).message, /currently unavailable/);
        assert.deepEqual([lookups, inserts], before); admission = 'allowed';
    });
    await t.test('lookup conflicts and PostgreSQL unique races share a generic response; unexpected failures are safe', async () => {
        exists = true; const conflict = await registerUser(input); exists = false;
        insertError = { cause: { code: '23505' } }; assert.deepEqual(await registerUser(input), conflict); insertError = undefined;
        lookupError = Error('private database detail'); const failure = await registerUser(input); lookupError = undefined;
        assert.match(failure.message, /currently unavailable/); assert.ok(!failure.message.includes('private'));
    });
    await t.test('action returns field errors and bounded non-sensitive values, never passwords', async () => {
        const result = await registerAction({}, form({ ...input, password: 'short', confirmPassword: 'different' }));
        assert.ok(result.fieldErrors.password); assert.ok(result.fieldErrors.confirmPassword);
        assert.deepEqual(result.values, { firstName: input.firstName, lastName: input.lastName, email: input.email });
        assert.ok(!JSON.stringify(result).includes('short')); assert.ok(!JSON.stringify(result).includes('different'));
        exists = true; const conflict = await registerAction({}, form(input)); exists = false;
        assert.deepEqual(conflict.values, result.values); assert.ok(!JSON.stringify(conflict).includes(input.password));
    });
    await t.test('failed OTP delivery redirects to recovery after exactly one creation', async () => {
        const before = inserts;
        await assert.rejects(registerAction({}, form(input)), /REDIRECT \/verify-email\?delivery=unconfirmed/);
        assert.equal(inserts, before + 1);
    });
});
