/* eslint-disable @typescript-eslint/no-require-imports */
// Real services, sessions, bcrypt and Drizzle SQL. Transactional driver is synthetic;
// this is NOT PostgreSQL uniqueness, locking or concurrency evidence.
const assert = require('node:assert/strict');
const { test, before, beforeEach, after } = require('node:test');
const Module = require('node:module');
const fs = require('node:fs');
const { drizzle } = require('drizzle-orm/pg-proxy');
const bcrypt = require('bcrypt');
let state, jar = new Map(), cookieOptions = new Map(), hash, depth = 0;
const saved = { ...process.env }, original = Module._load;
Object.assign(process.env, { NODE_ENV: 'test', JWT_SECRET: 'synthetic-google-session-'.repeat(3),
    THESISHS_GOOGLE_AUTH_ENABLED: 'enabled', THESISHS_GOOGLE_CLIENT_ID: 'synthetic.apps.googleusercontent.com',
    THESISHS_GOOGLE_CLIENT_SECRET: 'synthetic-client-secret-1234', THESISHS_GOOGLE_REDIRECT_URI: 'https://app.example.invalid/api/auth/google/callback' });
delete process.env.VERCEL_ENV;
function matches(row, query, params) {
    const where = query.match(/ where ([\s\S]*?)(?: order by| limit| for | returning|$)/)?.[1] ?? '';
    for (const m of where.matchAll(/(?:"\w+"\.)?"(\w+)" = \$(\d+)/g)) if (row[m[1]] !== params[Number(m[2])-1]) return false;
    if (where.includes('"consumed_at" is null') && row.consumed_at) return false;
    if (where.includes('"expires_at" > clock_timestamp()') && new Date(row.expires_at) <= new Date()) return false;
    return true;
}
function projected(rows, query, method) {
    if (method === 'execute') return { rows };
    const fields = query.startsWith('select ') ? query.match(/^select ([\s\S]*?) from /)[1] : query.split(' returning ')[1];
    if (!fields) return { rows: [] };
    if (fields.includes('is not null')) return { rows: rows.map(r => [r.google_subject != null]) };
    const columns = fields.split(',').map(f => f.match(/"(\w+)"\s*$/)?.[1]);
    assert.ok(columns.every(Boolean), 'Unexpected projection');
    return { rows: rows.map(row => columns.map(c => row[c] ?? null)) };
}
const db = drizzle(async (query, params, method) => {
    state.queries.push({ query, params, depth });
    if (/^set local/.test(query)) return { rows: [] };
    if (query === 'select clock_timestamp() as "now"') return { rows: [{ now: new Date().toISOString() }] };
    if (query.startsWith('delete from "google_auth_attempts" where state_digest in')) {
        assert.match(query, /limit 32 for update skip locked/);
        state.google_auth_attempts = state.google_auth_attempts.filter(r => new Date(r.expires_at) > new Date());
        return { rows: [] };
    }
    if (query.startsWith('select ')) {
        if (state.noGoogleSchema && query.includes('google_subject')) throw Error('synthetic missing Google migration');
        const table = query.match(/ from "(\w+)"/)[1];
        return projected(state[table].filter(r => matches(r, query, params)).slice(0, query.includes('limit ') ? 1 : undefined), query, method);
    }
    if (query.startsWith('insert into ')) {
        const [, table, cols, vals] = query.match(/^insert into "(\w+)" \(([^)]+)\) values \(([^)]+)\)/);
        if (table === 'activity_logs' && state.failAudit) throw Error('synthetic audit failure');
        const row = {};
        [...cols.matchAll(/"(\w+)"/g)].forEach((m, i) => {
            const value = vals.split(',')[i].trim().match(/^\$(\d+)$/);
            row[m[1]] = value ? params[Number(value[1])-1] : null;
        });
        // PostgreSQL returns timestamp-without-timezone text without a trailing Z.
        if (row.account_updated_at) row.account_updated_at = row.account_updated_at.replace(/Z$/, '');
        state[table].push(row); return projected([row], query, method);
    }
    if (query.startsWith('delete from ')) {
        const table = query.match(/^delete from "(\w+)"/)[1];
        state[table] = state[table].filter(r => !matches(r, query, params)); return { rows: [] };
    }
    if (query.startsWith('update ')) {
        const table = query.match(/^update "(\w+)"/)[1], rows = state[table].filter(r => matches(r, query, params));
        const set = query.match(/ set ([\s\S]*?) where /)[1];
        for (const row of rows) {
            if (table === 'users' && /google_subject/.test(set) && params[0] && state.users.some(r => r !== row && r.google_subject === params[0])) throw Error('synthetic unique subject conflict');
            for (const m of set.matchAll(/"(\w+)" = (\$\d+|clock_timestamp\(\)|null)/g)) row[m[1]] = m[2] === 'null' ? null : m[2].startsWith('$') ? params[Number(m[2].slice(1))-1] : new Date().toISOString();
        }
        return projected(rows, query, method);
    }
    throw Error('Unexpected focused SQL: ' + query);
});
db.transaction = async work => {
    const tables = structuredClone({ users: state.users, google_auth_attempts: state.google_auth_attempts, activity_logs: state.activity_logs });
    depth++;
    try { const result = await work(db); if (state.failCommit) throw Error('synthetic uncertain commit'); return result; }
    catch (e) { Object.assign(state, tables); throw e; } finally { depth--; }
};
Module._load = function(id, ...args) {
    if (id === 'server-only' || id === 'dotenv/config') return {};
    if (id === '@/lib/db') return { db };
    if (id === 'postgres') throw Error('Live PostgreSQL is forbidden');
    if (id === 'next/headers') return {
        cookies: async () => ({ get: n => jar.has(n) ? { value: jar.get(n) } : undefined,
            set: (n,v,o) => { jar.set(n,v); cookieOptions.set(n,o); }, delete: n => jar.delete(n) }),
        headers: async () => new Headers({ origin: state.origin, host: 'app.example.invalid' }),
    };
    if (id === '@/lib/services/auth-rate-limit.service' || id === './auth-rate-limit.service') return {
        allowAuthAttempt: async op => { state.limits.push(op); return !state.limited; }, checkAuthAttempt: async () => ({ status: 'allowed' }),
    };
    if (id === '@/lib/auth/google-provider') return {
        googleAuthorizationUrl: async (_settings, context) => { state.context = context; return `https://accounts.google.com/o/oauth2/v2/auth?state=${context.state}`; },
        exchangeGoogleIdentity: async () => { state.providerCalls++; if (state.duringProvider) await state.duringProvider(); return state.identity; },
    };
    return original.call(this, id, ...args);
};
const service = require('../lib/services/google-auth.service.ts');
const repo = require('../lib/repositories/google-auth.repository.ts');
const session = require('../lib/auth/session.ts');
const jwt = require('../lib/auth/jwt.ts');
const flow = require('../lib/auth/google-flow.ts');
const auth = require('../lib/services/auth.service.ts');
const activity = require('../lib/validations/admin-activity.ts');
const callback = extra => `https://app.example.invalid/api/auth/google/callback?state=${state.context.state}&${extra ?? 'code=synthetic-code'}`;
before(async () => { hash = await bcrypt.hash('synthetic-password', 12); });
beforeEach(() => {
    jar.clear(); cookieOptions.clear();
    process.env.THESISHS_GOOGLE_AUTH_ENABLED = 'enabled';
    state = { users: [{ id: 21, role_id: 3, email: 'student@example.invalid', first_name: 'Synthetic', last_name: 'Student',
        password: hash, is_active: true, email_verification_required: false, email_verified_at: null,
        google_subject: null, updated_at: '2026-11-25 00:00:00.000', created_at: '2026-11-25 00:00:00.000' }],
        google_auth_attempts: [], activity_logs: [], queries: [], limits: [], providerCalls: 0,
        identity: { subject: 'stable-subject', email: 'student@example.invalid' }, origin: 'https://app.example.invalid' };
});
after(() => { Module._load = original; for (const key of Object.keys(process.env)) if (!(key in saved)) delete process.env[key]; Object.assign(process.env, saved); });
async function loginPassword() {
    await session.createSession({ userId: 21, roleId: state.users[0].role_id, email: state.users[0].email });
}
async function beginLink() { await loginPassword(); const r = await service.beginGoogleAuthentication('link', 'synthetic-password'); assert.equal(r.success, true); }
test('link, subject-only login and unlink preserve password, OTP fields and role', async () => {
    await beginLink();
    const attempt = state.google_auth_attempts[0];
    assert.notEqual(attempt.session_digest, jar.get('thesishs_session'));
    assert.ok(!attempt.protected_context.includes(state.context.verifier));
    assert.equal(cookieOptions.get(flow.GOOGLE_BROWSER_COOKIE).httpOnly, true);
    assert.equal(await service.completeGoogleAuthentication(callback()), '/dashboard/settings?google=linked');
    assert.equal(state.users[0].google_subject, 'stable-subject'); assert.equal(state.users[0].email_verified_at, null);
    assert.equal(state.users[0].password, hash); assert.equal(state.users[0].role_id, 3);
    await session.deleteSession(); state.identity.email = 'mutable-email@example.invalid';
    assert.equal((await service.beginGoogleAuthentication('login')).success, true);
    assert.equal(await service.completeGoogleAuthentication(callback()), '/dashboard');
    assert.equal((await session.getSession()).userId, 21);
    assert.equal((await jwt.verifyToken(jar.get('thesishs_session'))).email, 'student@example.invalid');
    assert.equal((await service.disconnectGoogle('synthetic-password')).success, true);
    assert.equal(state.users[0].google_subject, null);
    assert.equal((await auth.validateCredentials({ email: 'student@example.invalid', password: 'synthetic-password' })).status, 'authenticated');
    assert.deepEqual(state.activity_logs.map(r => r.action), ['Google Account Linked','Google Sign-In','Google Account Unlinked']);
    assert.ok(state.activity_logs.every(r => activity.safeActivityDescription(r.action, r.description)));
    assert.ok(!JSON.stringify(state.activity_logs).includes('stable-subject'));
});
test('unknown identity and post-unlink login issue no session or account', async () => {
    assert.equal((await service.beginGoogleAuthentication('login')).success, true);
    assert.equal(await service.completeGoogleAuthentication(callback()), '/login?google=failed');
    assert.equal(await session.getSession(), null); assert.equal(state.users.length, 1); assert.equal(state.activity_logs.length, 0);
});
test('a new link attempt invalidates the previous flow even with its original browser cookie', async () => {
    await beginLink(); const oldUrl = callback(), oldBrowser = jar.get(flow.GOOGLE_BROWSER_COOKIE);
    assert.equal((await service.beginGoogleAuthentication('link', 'synthetic-password')).success, true);
    const newUrl = callback(), newBrowser = jar.get(flow.GOOGLE_BROWSER_COOKIE);
    jar.set(flow.GOOGLE_BROWSER_COOKIE, oldBrowser);
    assert.equal(await service.completeGoogleAuthentication(oldUrl), '/login?google=failed');
    jar.set(flow.GOOGLE_BROWSER_COOKIE, newBrowser);
    assert.equal(await service.completeGoogleAuthentication(newUrl), '/dashboard/settings?google=linked');
    assert.equal(state.activity_logs.length, 1);
});
test('a valid replacement session for the same account does not satisfy exact-session binding', async () => {
    await beginLink(); const { SignJWT } = await import('jose');
    const payload = await jwt.verifyToken(jar.get('thesishs_session'));
    jar.set('thesishs_session', await new SignJWT({ ...payload, jti: 'replacement-session' }).setProtectedHeader({ alg: 'HS256' })
        .sign(new TextEncoder().encode(process.env.JWT_SECRET)));
    assert.ok(await session.getSession());
    assert.equal(await service.completeGoogleAuthentication(callback()), '/dashboard/settings?google=failed');
    assert.equal(state.users[0].google_subject, null); assert.equal(state.providerCalls, 0);
});
test('identity removal during a login exchange prevents session establishment', async () => {
    state.users[0].google_subject = 'stable-subject';
    assert.equal((await service.beginGoogleAuthentication('login')).success, true);
    state.duringProvider = async () => {
        assert.equal(await repo.unlinkGoogleAccount({ userId:21, roleId:3, passwordHash:hash,
            confirmedAt:new Date(), accountUpdatedAt:new Date('2026-11-25T00:00:00.000Z') }), true);
    };
    assert.equal(await service.completeGoogleAuthentication(callback()), '/login?google=failed');
    assert.equal(await session.getSession(), null); assert.deepEqual(state.activity_logs.map(r=>r.action), ['Google Account Unlinked']);
});
test('linking denies incorrect password, missing login, unsafe origin and disabled configuration', async () => {
    assert.equal((await service.beginGoogleAuthentication('link', 'synthetic-password')).success, false);
    await loginPassword(); assert.equal((await service.beginGoogleAuthentication('link', 'wrong-password')).success, false);
    state.origin = 'https://evil.example.invalid'; assert.equal((await service.beginGoogleAuthentication('link', 'synthetic-password')).success, false);
    state.origin = 'https://app.example.invalid'; process.env.THESISHS_GOOGLE_AUTH_ENABLED = 'disabled';
    assert.equal((await service.beginGoogleAuthentication('link', 'synthetic-password')).success, false);
    assert.equal(state.google_auth_attempts.length, 0);
});
test('mismatched or unverified email cannot link; Gmail alias equivalence is not applied', async () => {
    for (const email of [undefined, 'other@example.invalid', 'student+tag@example.invalid']) {
        await beginLink(); state.identity.email = email;
        assert.equal(await service.completeGoogleAuthentication(callback()), email === undefined
            ? '/dashboard/settings?google=failed' : '/dashboard/settings?google=email_mismatch');
        assert.equal(state.users[0].google_subject, null);
    }
});
test('duplicate subject association rolls back identity change and audit', async () => {
    state.users.push({ ...state.users[0], id: 22, email: 'other@example.invalid', google_subject: 'stable-subject' });
    await beginLink(); assert.equal(await service.completeGoogleAuthentication(callback()), '/dashboard/settings?google=failed');
    assert.equal(state.users[0].google_subject, null); assert.equal(state.activity_logs.length, 0);
});
test('atomic claim rejects repeated, expired and wrong-browser attempts before provider access', async () => {
    await beginLink(); const url = callback(), rawBrowser = jar.get(flow.GOOGLE_BROWSER_COOKIE);
    jar.set(flow.GOOGLE_BROWSER_COOKIE, flow.googleRandom()); assert.equal(await service.completeGoogleAuthentication(url), '/login?google=failed');
    jar.set(flow.GOOGLE_BROWSER_COOKIE, rawBrowser); state.google_auth_attempts[0].expires_at = '2000-01-01T00:00:00.000Z';
    assert.equal(await service.completeGoogleAuthentication(url), '/login?google=failed'); assert.equal(state.providerCalls, 0);
    await beginLink(); const row = state.google_auth_attempts[0];
    assert.ok(await repo.consumeGoogleAttempt(row.state_digest, row.browser_digest));
    assert.equal(await repo.consumeGoogleAttempt(row.state_digest, row.browser_digest), null);
});
test('logout, exact-session replacement and role/status changes reject linking', async () => {
    await beginLink(); await session.deleteSession(); assert.match(await service.completeGoogleAuthentication(callback()), /failed$/);
    await beginLink(); jar.set('thesishs_session', jar.get('thesishs_session') + 'x'); assert.match(await service.completeGoogleAuthentication(callback()), /failed$/);
    await beginLink(); state.duringProvider = async () => { state.users[0].is_active = false; };
    assert.match(await service.completeGoogleAuthentication(callback()), /failed$/); assert.equal(state.users[0].google_subject, null);
});
test('changes during provider exchange and expired password confirmation fail final locked check', async () => {
    await beginLink(); state.duringProvider = async () => { state.users[0].updated_at = '2026-11-26 00:00:00.000'; };
    assert.match(await service.completeGoogleAuthentication(callback()), /failed$/);
    state.duringProvider = undefined; await beginLink(); state.google_auth_attempts[0].password_confirmed_at = '2000-01-01T00:00:00.000Z';
    assert.match(await service.completeGoogleAuthentication(callback()), /failed$/); assert.equal(state.users[0].google_subject, null);
});
test('disconnect invalidates already-claimed linking callbacks in flight', async () => {
    await beginLink(); state.duringProvider = async () => { assert.equal((await service.disconnectGoogle('synthetic-password')).success, true); };
    assert.match(await service.completeGoogleAuthentication(callback()), /failed$/); assert.equal(state.users[0].google_subject, null);
});
test('pending Student, Panel and inactive accounts cannot obtain Google sessions', async () => {
    for (const changes of [{ email_verification_required: true }, { role_id: 4 }, { is_active: false }]) {
        const account = { ...state.users[0] }; Object.assign(state.users[0], changes, { google_subject: 'stable-subject' });
        assert.equal((await service.beginGoogleAuthentication('login')).success, true);
        assert.equal(await service.completeGoogleAuthentication(callback()), '/login?google=failed'); assert.equal(await session.getSession(), null);
        state.users[0] = account;
    }
});
test('Admin, Adviser and grandfathered Student keep their role; active sessions are never replaced', async () => {
    for (const role of [1,2,3]) {
        await session.deleteSession(); state.users[0].role_id = role; state.users[0].google_subject = 'stable-subject';
        assert.equal((await service.beginGoogleAuthentication('login')).success, true);
        assert.equal(await service.completeGoogleAuthentication(callback()), '/dashboard'); assert.equal((await session.getSession()).roleId, role);
        const existing = jar.get('thesishs_session'); assert.equal((await service.beginGoogleAuthentication('login')).success, false);
        assert.equal(jar.get('thesishs_session'), existing);
    }
});
test('active-session callback conflict and provider cancellation have no identity/session side effects', async () => {
    assert.equal((await service.beginGoogleAuthentication('login')).success, true); await loginPassword();
    const prior = jar.get('thesishs_session'); assert.equal(await service.completeGoogleAuthentication(callback()), '/login?google=failed');
    assert.equal(jar.get('thesishs_session'), prior);
    await beginLink(); assert.equal(await service.completeGoogleAuthentication(callback('error=access_denied')), '/dashboard/settings?google=cancelled');
    assert.equal(state.providerCalls, 0); assert.equal(state.activity_logs.length, 0);
});
test('audit failures roll back link/unlink and uncertain session commits do not deliver a session', async () => {
    await beginLink(); state.failAudit = true; assert.match(await service.completeGoogleAuthentication(callback()), /failed$/);
    assert.equal(state.users[0].google_subject, null); state.failAudit = false;
    state.users[0].google_subject = 'stable-subject'; state.failAudit = true;
    assert.equal((await service.disconnectGoogle('synthetic-password')).success, false); assert.equal(state.users[0].google_subject, 'stable-subject');
    state.failAudit = false; await session.deleteSession(); assert.equal((await service.beginGoogleAuthentication('login')).success, true);
    state.duringProvider = async () => { state.failCommit = true; };
    assert.match(await service.completeGoogleAuthentication(callback()), /failed$/); assert.equal(await session.getSession(), null);
});
test('disabled provider still permits secure unlink and existing authentication without Google schema', async () => {
    state.users[0].google_subject = 'stable-subject'; await loginPassword(); process.env.THESISHS_GOOGLE_AUTH_ENABLED = 'disabled';
    assert.equal((await service.disconnectGoogle('synthetic-password')).success, true); assert.equal(state.providerCalls, 0);
    state.noGoogleSchema = true;
    assert.equal((await auth.validateCredentials({ email: state.users[0].email, password: 'synthetic-password' })).status, 'authenticated');
    assert.equal((await session.getSession()).userId, 21);
    await session.deleteSession(); assert.equal(await session.getSession(), null);
});
test('limiter denial and unsafe callback destinations fail closed', async () => {
    state.limited = true; assert.equal((await service.beginGoogleAuthentication('login')).success, false);
    assert.equal(state.google_auth_attempts.length, 0); state.limited = false;
    await beginLink(); assert.equal(await service.completeGoogleAuthentication(callback() + '&next=https://evil.invalid'), '/login?google=failed');
    assert.equal(state.providerCalls, 0);
});
test('callback route uses a fixed redirect and private, non-referring responses even when disabled', async () => {
    process.env.THESISHS_GOOGLE_AUTH_ENABLED = 'disabled';
    const { GET } = require('../app/api/auth/google/callback/route.ts');
    const response = await GET(new Request('https://app.example.invalid/api/auth/google/callback?next=https://evil.invalid'));
    assert.equal(response.status,303); assert.equal(response.headers.get('location'),'/login?google=failed');
    assert.match(response.headers.get('cache-control'),/private, no-store/); assert.equal(response.headers.get('referrer-policy'),'no-referrer');
    process.env.NODE_ENV = 'production'; await flow.setGoogleBrowser(flow.googleRandom());
    assert.equal(cookieOptions.get(flow.GOOGLE_BROWSER_COOKIE).secure,true);
    assert.equal(cookieOptions.get(flow.GOOGLE_BROWSER_COOKIE).maxAge,300); process.env.NODE_ENV = 'test';
});
test('additive migration and snapshot preserve historical source and approved exclusions', () => {
    const migration = fs.readFileSync('db/migrations/0027_google_auth.sql','utf8');
    assert.match(migration, /UNIQUE\("google_subject"\)/); assert.match(migration, /interval '5 minutes'/);
    assert.doesNotMatch(migration, /DROP |UPDATE "users"|institution|email_verified_at|ALTER COLUMN/i);
    const snapshot = JSON.parse(fs.readFileSync('db/migrations/meta/0027_snapshot.json'));
    assert.ok(snapshot.tables['public.users'].columns.google_subject);
    assert.equal(snapshot.tables['public.google_auth_attempts'].columns.state_digest.primaryKey, true);
    const entries = JSON.parse(fs.readFileSync('db/migrations/meta/_journal.json')).entries;
    const matches = entries.filter(entry => entry.tag === '0027_google_auth');
    assert.equal(matches.length, 1);
    assert.equal(matches[0].idx, 27);
    assert.equal(entries[27], matches[0]);
    for (let i = 1; i < entries.length; i++) {
        assert.equal(entries[i].idx, entries[i - 1].idx + 1);
        assert.ok(entries[i].when > entries[i - 1].when);
    }
});
