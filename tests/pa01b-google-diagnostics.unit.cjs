/* eslint-disable @typescript-eslint/no-require-imports */
// Diagnostic-only checks. No authentication flow, credentials, database or network.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(relative, dependencies, logger) {
    const compiledModule = { exports: {} };
    const source = ts.transpileModule(fs.readFileSync(require.resolve(relative), 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    vm.runInNewContext(source, { module: compiledModule, exports: compiledModule.exports, console: { warn: logger },
        require(id) { assert.ok(Object.hasOwn(dependencies, id), `Unexpected dependency: ${id}`); return dependencies[id]; },
        fetch() { throw new Error('Network forbidden'); }, URL, Uint8Array, AbortSignal }, { filename: relative });
    return compiledModule.exports;
}
function diagnostics(logger) { return load('../lib/auth/google-diagnostics.ts', { 'server-only': {} }, logger); }
const sentinel = 'PRIVATE-code-token-state-nonce-password-cookie-secret-email-subject';
test('only allowlisted scalars survive exception and metadata sanitization', () => {
    const lines = [];
    const { logGoogleFailure } = diagnostics(line => lines.push(line));
    logGoogleFailure('token_exchange', 'exception', {
        error: { code: 'OAUTH_RESPONSE_BODY_ERROR', error: 'invalid_client', message: sentinel, stack: sentinel,
            response: { body: sentinel }, cause: { email: sentinel } },
        httpStatus: 401, endpoint: 'token', secret: sentinel,
    });
    assert.deepEqual(JSON.parse(lines[0]), { event: 'google_auth_failure', stage: 'token_exchange', outcome: 'exception',
        provider_endpoint: 'token', provider_http_status: 401, error_classification: 'provider_rejected',
        error_code: 'OAUTH_RESPONSE_BODY_ERROR', provider_error: 'invalid_client' });
    logGoogleFailure(sentinel, sentinel, { error: { code: sentinel, error: sentinel, message: sentinel },
        httpStatus: sentinel, endpoint: sentinel });
    assert.deepEqual(JSON.parse(lines[1]), { event: 'google_auth_failure', stage: 'callback', outcome: 'exception', error_classification: 'unclassified' });
    logGoogleFailure('token_exchange', 'exception', { error: { code: 'OAUTH_RESPONSE_BODY_ERROR', error: sentinel } });
    assert.equal(JSON.parse(lines[2]).provider_error, undefined);
    assert.ok(lines.every(line => !line.includes(sentinel)));
});
test('wrapped SQLSTATE is allowlisted; cyclic causes are bounded; logger failures do not escape', () => {
    const lines = [];
    const { logGoogleFailure } = diagnostics(line => lines.push(line));
    const error = { message: sentinel, cause: { code: '42501', detail: sentinel, query: sentinel, parameters: [sentinel] } };
    error.cause.cause = error;
    logGoogleFailure('persistence', 'exception', { error, httpStatus: 999 });
    assert.deepEqual(JSON.parse(lines[0]), { event: 'google_auth_failure', stage: 'persistence', outcome: 'exception',
        error_classification: 'database_error', sqlstate: '42501' });
    assert.doesNotThrow(() => diagnostics(() => { throw new Error(sentinel); }).logGoogleFailure('persistence', 'exception', { error }));
    assert.ok(!lines[0].includes(sentinel));
});
test('provider diagnostics distinguish HTTP rejection from validation and rethrow the original error', async () => {
    const lines = [];
    const diagnostic = diagnostics(line => lines.push(JSON.parse(line)));
    const customFetch = Symbol('customFetch');
    let responseStatus = 401;
    let originalError = { code: 'OAUTH_RESPONSE_BODY_ERROR', error: 'invalid_client', message: sentinel };
    const oidc = { customFetch, Configuration: class {}, ClientSecretPost() {}, enableNonRepudiationChecks() {},
        async authorizationCodeGrant(config) {
            await config[customFetch]('https://oauth2.googleapis.com/token', {});
            throw originalError;
        } };
    // Replace the fetch guard only in this isolated VM with an in-memory response.
    const source = fs.readFileSync(require.resolve('../lib/auth/google-provider.ts'), 'utf8');
    const compiledModule = { exports: {} };
    vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, {
        module: compiledModule, exports: compiledModule.exports, require(id) {
            const dependencies = { 'server-only': {}, 'openid-client': oidc, zod: {}, './google-flow': {}, './google-diagnostics': diagnostic };
            assert.ok(Object.hasOwn(dependencies, id)); return dependencies[id];
        }, fetch: async () => ({ status: responseStatus }), Uint8Array, AbortSignal,
    });
    const exchange = () => compiledModule.exports.exchangeGoogleIdentity({}, {}, {});
    await assert.rejects(exchange, error => error === originalError);
    assert.equal(lines[0].stage, 'token_exchange'); assert.equal(lines[0].provider_http_status, 401);
    responseStatus = 200;
    originalError = { code: 'OAUTH_JWT_CLAIM_COMPARISON_FAILED', cause: { claims: sentinel }, message: sentinel };
    await assert.rejects(exchange, error => error === originalError);
    assert.equal(lines[1].stage, 'identity_validation'); assert.equal(lines[1].error_classification, 'identity_validation_failed');
    assert.ok(!JSON.stringify(lines).includes(sentinel));
});
