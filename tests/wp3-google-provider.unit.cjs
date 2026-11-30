/* eslint-disable @typescript-eslint/no-require-imports */
// Real pinned OIDC library and cryptography; intercepted HTTPS endpoints only. No network/accounts.
const assert = require('node:assert/strict');
const { test, before, beforeEach, after } = require('node:test');
const Module = require('node:module');
const original = Module._load, originalFetch = global.fetch;
Module._load = function(id, ...args) { if (id === 'server-only') return {}; return original.call(this, id, ...args); };
const saved = { ...process.env };
Object.assign(process.env, { NODE_ENV: 'test', JWT_SECRET: 'synthetic-google-key-'.repeat(3) });
const config = require('../lib/auth/google-config.ts');
const flow = require('../lib/auth/google-flow.ts');
const provider = require('../lib/auth/google-provider.ts');
const settings = { clientId: 'synthetic.apps.googleusercontent.com', clientSecret: 'synthetic-secret-only-1234', redirectUri: 'https://app.example.invalid/api/auth/google/callback' };
let crypto, privateKey, publicJwk, badKey, patch, calls, context;
before(async () => {
    crypto = await import('jose');
    const keys = await crypto.generateKeyPair('RS256'); privateKey = keys.privateKey;
    publicJwk = { ...await crypto.exportJWK(keys.publicKey), kid: 'synthetic-key', use: 'sig', alg: 'RS256' };
    badKey = (await crypto.generateKeyPair('RS256')).privateKey;
});
beforeEach(() => {
    patch = {}; calls = []; context = { state: flow.googleRandom(), nonce: flow.googleRandom(), verifier: flow.googleRandom() };
    global.fetch = async (url, options) => {
        calls.push({ url: String(url), options });
        assert.equal(options.redirect, 'error'); assert.equal(options.cache, 'no-store'); assert.ok(options.signal);
        if (String(url) === 'https://www.googleapis.com/oauth2/v3/certs') return Response.json({ keys: [publicJwk] });
        assert.equal(String(url), 'https://oauth2.googleapis.com/token');
        assert.equal(options.body.get('code_verifier'), context.verifier);
        assert.equal(options.body.get('redirect_uri'), settings.redirectUri);
        assert.equal(options.body.get('client_id'), settings.clientId);
        assert.equal(options.body.get('client_secret'), settings.clientSecret);
        if (patch.pkce) return Response.json({ error: 'invalid_grant' }, { status: 400 });
        const now = Math.floor(Date.now()/1000);
        const claims = { iss: 'https://accounts.google.com', aud: settings.clientId, sub: 'stable-subject', email: 'student@example.invalid',
            email_verified: true, nonce: context.nonce, iat: now, exp: now + 300, ...patch };
        delete claims.signature; delete claims.pkce;
        const idToken = await new crypto.SignJWT(claims).setProtectedHeader({ alg: 'RS256', kid: 'synthetic-key' }).sign(patch.signature ? badKey : privateKey);
        return Response.json({ access_token: 'synthetic-not-retained', token_type: 'Bearer', id_token: idToken, expires_in: 300 });
    };
});
after(() => { Module._load = original; global.fetch = originalFetch; for (const key of Object.keys(process.env)) if (!(key in saved)) delete process.env[key]; Object.assign(process.env, saved); });
const callback = () => new URL(`${settings.redirectUri}?state=${context.state}&code=synthetic-code`);
test('configuration defaults off and invalid values fail closed without throwing', () => {
    const names = ['THESISHS_GOOGLE_AUTH_ENABLED','THESISHS_GOOGLE_CLIENT_ID','THESISHS_GOOGLE_CLIENT_SECRET','THESISHS_GOOGLE_REDIRECT_URI','VERCEL_ENV'];
    for (const n of names) delete process.env[n];
    assert.equal(config.googleAuthConfiguration(), null);
    Object.assign(process.env, { THESISHS_GOOGLE_AUTH_ENABLED: 'enabled', THESISHS_GOOGLE_CLIENT_ID: settings.clientId,
        THESISHS_GOOGLE_CLIENT_SECRET: settings.clientSecret, THESISHS_GOOGLE_REDIRECT_URI: settings.redirectUri });
    assert.deepEqual(config.googleAuthConfiguration(), settings);
    for (const uri of ['http://app.example.invalid/api/auth/google/callback', `${settings.redirectUri}?next=https://evil.invalid`, 'https://u:p@app.example.invalid/api/auth/google/callback', 'https://app.example.invalid/other']) {
        process.env.THESISHS_GOOGLE_REDIRECT_URI = uri; assert.equal(config.googleAuthConfiguration(), null);
    }
    process.env.THESISHS_GOOGLE_REDIRECT_URI = settings.redirectUri;
    process.env.VERCEL_ENV = 'production'; assert.equal(config.googleAuthConfiguration(), null);
    Object.assign(process.env, { NODE_ENV: 'production', VERCEL: '1' });
    assert.deepEqual(config.googleAuthConfiguration(), settings);
    for (const [name, values] of Object.entries({
        THESISHS_GOOGLE_AUTH_ENABLED: [undefined, '', 'disabled', 'true'],
        THESISHS_GOOGLE_CLIENT_ID: [undefined, 'invalid'],
        THESISHS_GOOGLE_CLIENT_SECRET: [undefined, 'short'],
        THESISHS_GOOGLE_REDIRECT_URI: [undefined, 'http://app.example.invalid/api/auth/google/callback', `${settings.redirectUri}?tracking=1`],
        JWT_SECRET: [undefined, 'short', ` ${'x'.repeat(32)}`],
        VERCEL: [undefined, '', '0'], NODE_ENV: [undefined, 'development', 'test'],
    })) {
        const previous = process.env[name];
        for (const value of values) {
            if (value === undefined) delete process.env[name]; else process.env[name] = value;
            assert.equal(config.googleAuthConfiguration(), null, `Production rejects invalid ${name}`);
        }
        if (previous === undefined) delete process.env[name]; else process.env[name] = previous;
    }
    process.env.VERCEL_ENV = 'preview'; assert.deepEqual(config.googleAuthConfiguration(), settings);
    delete process.env.VERCEL; delete process.env.VERCEL_ENV; process.env.NODE_ENV = 'development';
    process.env.THESISHS_GOOGLE_REDIRECT_URI = 'http://127.0.0.1:3000/api/auth/google/callback';
    assert.equal(config.googleAuthConfiguration().redirectUri, process.env.THESISHS_GOOGLE_REDIRECT_URI);
    process.env.VERCEL = '1'; assert.equal(config.googleAuthConfiguration(), null);
    delete process.env.VERCEL; process.env.NODE_ENV = 'test'; process.env.THESISHS_GOOGLE_REDIRECT_URI = settings.redirectUri;
});
test('authorization uses independent nonce/state and S256 PKCE, exact scopes and fixed endpoints', async () => {
    const url = new URL(await provider.googleAuthorizationUrl(settings, context));
    assert.equal(url.origin, 'https://accounts.google.com'); assert.equal(url.pathname, '/o/oauth2/v2/auth');
    assert.equal(url.searchParams.get('scope'), 'openid email'); assert.equal(url.searchParams.get('response_type'), 'code');
    assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
    assert.notEqual(url.searchParams.get('code_challenge'), context.verifier);
    assert.equal(url.searchParams.get('nonce'), context.nonce); assert.equal(url.searchParams.get('state'), context.state);
    assert.equal(url.searchParams.has('access_type'), false); assert.equal(calls.length, 0);
});
test('signed identity is verified against JWKS; only subject and verified email leave provider boundary', async () => {
    assert.deepEqual(await provider.exchangeGoogleIdentity(settings, callback(), context), { subject: 'stable-subject', email: 'student@example.invalid' });
    assert.ok(calls.some(c => c.url.endsWith('/certs')), 'Signature verification must actually fetch keys');
});
test('real library rejects invalid signature, issuer, audience, expiration and nonce', async t => {
    for (const [label, invalid] of Object.entries({ signature: { signature: true }, issuer: { iss: 'https://evil.invalid' },
        audience: { aud: 'another-client' }, expiry: { exp: 1 }, nonce: { nonce: 'wrong-nonce' } })) {
        await t.test(label, async () => { patch = invalid; await assert.rejects(provider.exchangeGoogleIdentity(settings, callback(), context)); });
    }
});
test('state and token-endpoint PKCE rejection fail closed', async () => {
    const wrong = callback(); wrong.searchParams.set('state', flow.googleRandom());
    await assert.rejects(provider.exchangeGoogleIdentity(settings, wrong, context)); assert.equal(calls.length, 0);
    patch = { pkce: true }; await assert.rejects(provider.exchangeGoogleIdentity(settings, callback(), context));
});
test('authorized party is checked; mutable/unverified email does not change subject identity', async () => {
    patch = { azp: 'wrong-client' }; await assert.rejects(provider.exchangeGoogleIdentity(settings, callback(), context));
    patch = { aud: [settings.clientId, 'other'] }; await assert.rejects(provider.exchangeGoogleIdentity(settings, callback(), context));
    patch = { email_verified: false }; assert.deepEqual(await provider.exchangeGoogleIdentity(settings, callback(), context), { subject: 'stable-subject', email: undefined });
    patch = { email: 'changed@example.invalid' }; assert.equal((await provider.exchangeGoogleIdentity(settings, callback(), context)).subject, 'stable-subject');
});
test('temporary context is authenticated encrypted, purpose-bound and tamper resistant', async () => {
    const encrypted = await flow.protectGoogleContext({ nonce: context.nonce, verifier: context.verifier });
    assert.ok(!encrypted.includes(context.verifier) && !encrypted.includes(context.nonce));
    assert.deepEqual(await flow.openGoogleContext(encrypted), { nonce: context.nonce, verifier: context.verifier });
    await assert.rejects(flow.openGoogleContext(encrypted + 'x'));
    const old = await new crypto.EncryptJWT({ nonce: context.nonce, verifier: context.verifier }).setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
        .setExpirationTime(1).encrypt(new Uint8Array(32));
    await assert.rejects(flow.openGoogleContext(old));
});
test('callback rejects duplicate/missing/unsafe fields and arbitrary destinations', () => {
    const s = context.state;
    for (const query of [`state=${s}&code=a&code=b`, `state=${s}&code=x&next=https://evil.invalid`, `state=${s}`, `state=${s}&code=a&error=access_denied`, 'state=bad&code=a'])
        assert.equal(flow.googleCallbackParameters(new URLSearchParams(query)), null);
    assert.equal(flow.googleCallbackParameters(new URLSearchParams(`state=${s}&error=access_denied`)).cancelled, true);
});
