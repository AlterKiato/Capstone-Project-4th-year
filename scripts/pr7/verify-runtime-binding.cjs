/* eslint-disable @typescript-eslint/no-require-imports */
// One bounded protected request, separate from load. No session/token fabricated.
// Operator connections are read-only; normal application ingress increments its
// existing operational limiter (and may prune its own expired limiter rows).
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { parse } = require('dotenv');
const postgres = require('postgres');
const { databaseConfiguration } = require('../../lib/db/config.ts');
const { verifyDatabaseIdentity } = require('../../lib/db/identity.ts');
const { verifyWp4Target } = require('../preview-wp4.ts');
const projectId = 'prj_A9LqhzMcaPIHWsKO3tcai83ptfr0';
const deploymentId = 'dpl_BFrfZapqoq4uRjLStYiaBG7vLVPT';
const origin = 'https://thesishs-j0dffwspk-thesi-shs-ai.vercel.app';
let stage = 'configuration';
function api(endpoint) {
  const cli = path.join(process.env.APPDATA, 'npm/node_modules/vercel/dist/vc.js');
  return JSON.parse(execFileSync(process.execPath, [cli, 'api', endpoint, '--scope', 'thesi-shs-ai'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000, windowsHide: true }));
}
async function main() {
  if (process.env.PR7_ALLOW_BINDING_PROBE !== 'owner-authorized-pr72' || !path.isAbsolute(process.argv[2] || '')) throw new Error('Authorization/profile required.');
  const config = databaseConfiguration({ ...process.env, ...parse(fs.readFileSync(process.argv[2])) }, 'operator');
  verifyWp4Target(config);
  stage = 'deployment';
  const deployment = api(`/v13/deployments/${deploymentId}`);
  if (deployment.readyState !== 'READY' || deployment.target !== null || deployment.projectId !== projectId ||
    deployment.url !== new URL(origin).hostname || deployment.meta?.githubCommitSha !== '1d1d55faae4703a287bbbe710ace81fa2b07b652') throw new Error('Deployment refused.');
  const project = api(`/v9/projects/${projectId}`);
  const bypass = Object.keys(project.protectionBypass || {})[0];
  if (!project.ssoProtection || !bypass || bypass.length < 20) throw new Error('Protection unavailable.');
  const envs = api(`/v10/projects/${projectId}/env`).envs;
  const targetEnv = envs.filter(e => e.key === 'THESISHS_DATABASE_TARGETS_JSON' && e.target?.length === 1 && e.target[0] === 'preview');
  const storageEnv = envs.filter(e => e.key === 'SUPABASE_URL' && e.target?.length === 1 && e.target[0] === 'preview');
  if (targetEnv.length !== 1 || storageEnv.length !== 1) throw new Error('Scoped configuration unavailable.');
  const targets = JSON.parse(api(`/v9/projects/${projectId}/env/${targetEnv[0].id}?decrypt=true`).value);
  const storage = new URL(api(`/v9/projects/${projectId}/env/${storageEnv[0].id}?decrypt=true`).value);
  if (targets.preview?.observed?.projectRef !== config.observed.projectRef || targets.preview.identity !== config.identity ||
    JSON.stringify(targets.preview.operator) !== JSON.stringify(config.endpoint) || targets.production?.reserved !== true ||
    targets.production.identity === targets.preview.identity || storage.origin !== `https://${config.observed.projectRef}.supabase.co`) throw new Error('Resource isolation refused.');
  stage = 'read-only identity';
  const client = postgres(config.url, { ...config.options, max: 1, onnotice() {},
    connection: { ...config.options.connection, default_transaction_read_only: true, statement_timeout: 10000 } });
  try {
    await client.begin('read only', tx => verifyDatabaseIdentity(tx, config));
    const snapshot = () => client`select key_digest,window_start::text as window,hit_count from auth_rate_limit_buckets where expires_at>clock_timestamp()`;
    const before = await snapshot();
    stage = 'one protected missing-bearer request';
    const start = Date.now();
    const response = await fetch(origin + '/api/mobile/v1/session', {
      redirect: 'manual', signal: AbortSignal.timeout(20000), headers: { 'x-vercel-protection-bypass': bypass },
    });
    const body = await response.json();
    const elapsedMs = Date.now() - start;
    const after = await snapshot();
    const old = new Map(before.map(r => [`${r.key_digest}:${r.window}`, r.hit_count]));
    const changes = after.map(r => ({ previous: old.get(`${r.key_digest}:${r.window}`) || 0, current: r.hit_count }))
      .filter(r => r.previous !== r.current);
    const increments = changes.every(r => r.current === r.previous + 1);
    const sessions = await client`select count(*)::int as count from pg_stat_activity where usename=${config.observed.runtimeRole} and datname=current_database()`;
    const verified = response.status === 401 && body.code === 'SESSION_INVALID' && increments && changes.length >= 1 && changes.length <= 2 && sessions[0].count >= 1;
    const result = { checkedAt: new Date().toISOString(), origin, sha: deployment.meta.githubCommitSha,
      identityVerified: true, deploymentReadyPreview: true, storageMatchesPreview: true, productionReserved: true,
      probeStatus: response.status, probeCode: body.code, elapsedMs, changedLiveLimiterBuckets: changes.length,
      eachIncrementedOnce: increments, runtimeConnectionsObserved: sessions[0].count, runtimeBindingVerified: verified,
      provenance: 'One protected missing-bearer request reached current guarded runtime; expected 401 and correlated operational limiter increments observed on independently verified Preview database. Sensitive URL not retrieved. No account session or fixture created.' };
    const output = 'test-results/pr7/runtime-binding.json';
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result, null, 2));
    if (!verified) process.exitCode = 1;
  } finally { await client.end({ timeout: 2 }); }
}
main().catch(() => { console.error(JSON.stringify({ stage, result: 'STOPPED; no automatic retry; configuration values withheld' })); process.exitCode = 1; });
