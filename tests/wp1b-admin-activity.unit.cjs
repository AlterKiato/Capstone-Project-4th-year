/* eslint-disable @typescript-eslint/no-require-imports */
// Offline services/Drizzle/page checks. No database, credentials, Storage or hosted requests.
// node --import tsx --test --test-concurrency=1 tests/wp1b-admin-activity.unit.cjs
const assert = require('node:assert/strict');
const { test, beforeEach } = require('node:test');
const Module = require('node:module');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { drizzle } = require('drizzle-orm/pg-proxy');
const contract = require('../lib/validations/admin-activity.ts');
const out = 'test-results/wp1b-admin-activity';
let state, principal;
const events = Array.from({ length: 46 }, (_, i) => ({ id: i + 1, actorId: 2,
    actorName: 'Current Actor', action: `Historical Event ${i + 1}`, description: 'PRIVATE_MANUSCRIPT_BODY',
    recordedAt: i === 45 ? '2026-11-19 12:00:00.123456' : '2026-11-20 12:00:00.123456' }));
Object.assign(events[0], { action: 'User Activated', description: 'Historical user name was activated.' });
Object.assign(events[1], { action: 'Research Group Created', description: 'Created research group "PRIVATE_GROUP_TEXT".' });
Object.assign(events[2], { action: 'Research Submission Approved', description: 'Submission v2 for research paper 1 was approved.' });
Object.assign(events[3], { action: 'Co-Adviser Review Delegated', description: 'Assignment 3; submission 2; Co-Adviser 4.' });
Object.assign(events[4], { action: 'Evaluation Template Created', description: 'Evaluation template 1; revision 1; 3 criteria; 4 rating levels.' });
Object.assign(events[5], { action: 'Research Milestone Created' });
Object.assign(events[6], { action: 'token: SYNTHETIC_PRIVATE_TOKEN' });
Object.assign(events[7], { action: 'Research Submission Approved', description: 'password=SYNTHETIC_PRIVATE_PASSWORD' });
Object.assign(events[8], { actorName: null });
Object.assign(events[9], { actorName: '<img src=x onerror=alert(1)>' });
Object.assign(events[10], { actorName: 'cookie: SYNTHETIC_PRIVATE_COOKIE' });
function selected(query, params) {
    const where = query.match(/ where ([\s\S]*?)(?: order by| limit|$)/)?.[1] ?? '';
    const category = where.match(/"activity_logs"\."action" (not in|in) \(([^)]+)\)/);
    const actions = category ? [...category[2].matchAll(/\$(\d+)/g)].map(m => params[Number(m[1]) - 1]) : [];
    const search = where.match(/ilike \$(\d+)/);
    const term = search ? params[Number(search[1]) - 1].slice(1, -1).replace(/\\([\\%_])/g, '$1').toLowerCase() : '';
    return state.rows.filter(row => (!category || (category[1] === 'in' ? actions.includes(row.action) : !actions.includes(row.action))) &&
        (!term || [row.action, row.actorName ?? '', String(row.actorId)].some(text => text.toLowerCase().includes(term))))
        .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt) || b.id - a.id);
}
const db = drizzle(async (query, params) => {
    state.queries.push({ query, params });
    assert.ok(query.startsWith('select '), 'History cannot write data');
    if (state.failure) throw Error('PRIVATE_CONNECTION_INFORMATION');
    if (/from "users"/.test(query) && !query.includes('activity_logs')) return { rows: state.guardDenied ? [] : [[1]] };
    const rows = selected(query, params);
    if (query.includes('count(*)')) return { rows: [[rows.length]] };
    const limit = Number(params[Number(query.match(/limit \$(\d+)/)[1]) - 1]);
    const offset = Number(params[Number(query.match(/offset \$(\d+)/)?.[1] ?? 0) - 1] ?? 0);
    if (!query.includes('left join')) return { rows: rows.slice(0, limit).map(r => [r.id, r.action, r.recordedAt.replace(' ', 'T')]) };
    return { rows: rows.slice(offset, offset + limit).map(r => [r.id, r.actorId, r.actorName, r.action,
        contract.safeActivityDescription(r.action, r.description), r.recordedAt]) };
});
db.transaction = async (work, options) => { state.transactions.push(options); return work(db); };
const original = Module._load;
Module._load = function(id, ...args) {
    if (id === 'server-only') return {};
    if (id === '@/lib/db') return { db };
    if (id === '@/lib/repositories/user.repository') return { findUserById: async () => state.account };
    if (id === '@/lib/auth/session') return { getSession: async () => {
        state.authorityReads++;
        if (state.revokeAt && state.authorityReads >= state.revokeAt) state.account.isActive = false;
        if (!state.session) return null;
        return (await principal.resolveCurrentAccount(state.session)).status === 'active' ? state.session : null;
    } };
    if (id === 'next/navigation') return { redirect: path => { throw Error(`REDIRECT:${path}`); } };
    if (id === 'next/link') return { __esModule: true, default: ({ href, prefetch, ...props }) => { void prefetch; return React.createElement('a', { href, ...props }); } };
    if (id === '@/components/dashboard/dashboard-header') return { __esModule: true, default: ({ title }) => React.createElement('h1', null, title) };
    return original.call(this, id, ...args);
};
require.extensions['.css'] = module => { module.exports = {}; };
principal = require('../lib/auth/account-principal.ts');
const service = require('../lib/services/activity-log.service.ts');
const dashboard = require('../lib/services/dashboard.service.ts');
const View = require('../components/dashboard/admin-activity-logs.tsx').default;
const { AdminActivity } = require('../components/dashboard/admin-overview.tsx');
const Page = require('../app/dashboard/admin/activity-logs/page.tsx').default;
const Loading = require('../app/dashboard/admin/activity-logs/loading.tsx').default;
const navigation = require('../lib/constants/dashboard-navigation.ts');
beforeEach(() => { state = { session: { userId: 1, roleId: 1, email: 'admin@example.invalid' },
    account: { id: 1, roleId: 1, isActive: true, emailVerificationRequired: false, emailVerifiedAt: null },
    rows: structuredClone(events), queries: [], transactions: [], authorityReads: 0 }; });

test('active Admin gets exactly twenty rows per page with timestamp/ID ordering and unchanged timestamp text', async () => {
    const results = [];
    for (const page of ['1', '2', '3']) { const result = await service.getAdminActivityLogs({ page }); assert.ok(result.success); results.push(result); }
    assert.deepEqual(results.map(r => r.records.length), [20, 20, 6]);
    assert.deepEqual(results[0].records.map(r => r.id), Array.from({ length: 20 }, (_, i) => 45 - i));
    assert.deepEqual(results[2].records.map(r => r.id), [5, 4, 3, 2, 1, 46]);
    assert.ok(results[0].hasNext && !results[0].hasPrevious); assert.ok(!results[2].hasNext && results[2].hasPrevious);
    assert.equal(results[0].records[0].recordedAt, '2026-11-20 12:00:00.123456');
    assert.ok(state.transactions.every(t => t.accessMode === 'read only' && t.isolationLevel === 'repeatable read'));
    for (const { query, params } of state.queries.filter(q => q.query.includes('left join') && !q.query.includes('count(*)'))) {
        assert.match(query, /order by "activity_logs"\."created_at" desc, "activity_logs"\."id" desc/);
        assert.equal(params[Number(query.match(/limit \$(\d+)/)[1]) - 1], 20);
        assert.match(query, /to_char/); assert.doesNotMatch(query, /at time zone|ip_address|password|email|file_url|comments/);
    }
});

test('anonymous, non-Admin, inactive and stale-role callers are denied before reading history; revocation is rechecked', async () => {
    for (const session of [null, { userId: 1, roleId: 2 }, { userId: 1, roleId: 3 }, { userId: 1, roleId: 4 }]) {
        state.session = session; assert.equal((await service.getAdminActivityLogs({})).kind, 'denied'); assert.equal(state.queries.length, 0);
    }
    state.session = { userId: 1, roleId: 1 }; state.account.isActive = false;
    assert.equal((await service.getAdminActivityLogs({})).kind, 'denied'); assert.equal(state.queries.length, 0);
    state.account.isActive = true; state.account.roleId = 2;
    assert.equal((await service.getAdminActivityLogs({})).kind, 'denied'); assert.equal(state.queries.length, 0);
    state.account.roleId = 1; state.guardDenied = true;
    assert.equal((await service.getAdminActivityLogs({})).kind, 'denied'); assert.ok(state.queries.every(q => !q.query.includes('activity_logs')));
    state.guardDenied = false; state.authorityReads = 0; state.revokeAt = 2;
    const revoked = await service.getAdminActivityLogs({}); assert.equal(revoked.kind, 'denied'); assert.ok(!Object.hasOwn(revoked, 'records'));
});

test('invalid/oversized/duplicate filters reject without history queries; search is parameterized and escapes LIKE wildcards', async () => {
    for (const input of [{ page: '0' }, { page: '-1' }, { page: '1001' }, { page: '1.2' }, { page: ['1', '2'] },
        { q: 'x'.repeat(101) }, { q: 'bad\nvalue' }, { category: 'invented' }, { category: ['users'] }, { actorId: 1 }, { q: 'password=PRIVATE' }]) {
        assert.equal((await service.getAdminActivityLogs(input)).kind, 'invalid'); assert.equal(state.queries.length, 0);
    }
    const q = "%' OR 1=1 --_";
    const result = await service.getAdminActivityLogs({ q }); assert.ok(result.success); assert.equal(result.total, 0);
    assert.ok(state.queries.every(entry => !entry.query.includes(q)));
    assert.ok(state.queries.some(entry => entry.params.includes("%\\%' OR 1=1 --\\_%")));
});

test('category and text search combine; unknown historical events remain under Other', async () => {
    const filtered = await service.getAdminActivityLogs({ category: 'reviews', q: 'Submission' }); assert.ok(filtered.success);
    assert.deepEqual(filtered.records.map(r => r.id), [8, 3]);
    const other = await service.getAdminActivityLogs({ category: 'other', q: 'Historical', page: '2' }); assert.ok(other.success);
    assert.ok(other.records.length > 0 && other.records.every(r => r.category === 'other'));
    const href = new URL(contract.activityHistoryHref(other.query, 1), 'https://audit.example.invalid');
    assert.equal(href.searchParams.get('category'), 'other'); assert.equal(href.searchParams.get('q'), 'Historical'); assert.equal(href.searchParams.get('page'), '1');
});

test('only reviewed metadata descriptions are exposed; sensitive payloads are withheld and HTML is rendered as text', async () => {
    const result = await service.getAdminActivityLogs({ page: '2' }); assert.ok(result.success);
    assert.equal(result.records.find(r => r.id === 11).actorName, null);
    assert.equal(result.records.find(r => r.id === 9).actorName, null);
    assert.equal(result.records.find(r => r.id === 7).action, 'Other recorded event');
    const last = await service.getAdminActivityLogs({ page: '3' }); assert.ok(last.success);
    assert.equal(last.records.find(r => r.id === 3).description, events[2].description);
    assert.equal(last.records.find(r => r.id === 1).description, null);
    const text = JSON.stringify([result, last]); assert.doesNotMatch(text, /PRIVATE_MANUSCRIPT|PRIVATE_GROUP|SYNTHETIC_PRIVATE|ipAddress|password|tokenDigest|fileUrl/);
    const html = renderToStaticMarkup(React.createElement(View, { result }));
    assert.match(html, /&lt;img/); assert.doesNotMatch(html, /<img|<script/); assert.match(html, /User ID 2/);
    assert.match(html, /timezone interpretation is unverified/);
});

test('page uses server role authorization; empty/error/loading states and the five-row Recent Activity remain intact', async () => {
    for (const session of [null, { userId: 1, roleId: 2 }, { userId: 1, roleId: 3 }]) {
        state.session = session; await assert.rejects(Page({ searchParams: Promise.resolve({}) }), /REDIRECT/); assert.equal(state.queries.length, 0);
    }
    state.session = { userId: 1, roleId: 1 };
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) })); assert.match(html, /Activity Logs/);
    const recent = await dashboard.getAdminRecentActivities(); assert.ok(recent.success); assert.equal(recent.data.length, 5);
    assert.deepEqual(recent.data.map(r => r.id), [45, 44, 43, 42, 41]);
    const card = renderToStaticMarkup(React.createElement(AdminActivity, { title: 'Recent Activity', result: recent }));
    assert.match(card, /href="\/dashboard\/admin\/activity-logs"/); assert.match(card, /View All Activity/);
    for (const role of [1, 2, 3, 4]) assert.equal(navigation.dashboardLinks(role).some(link => link.href === contract.ACTIVITY_HISTORY_PATH), role === 1);
    state.rows = []; const empty = await service.getAdminActivityLogs({});
    assert.match(renderToStaticMarkup(React.createElement(View, { result: empty })), /No activity records match/);
    state.failure = true; const failure = await service.getAdminActivityLogs({}); assert.equal(failure.kind, 'unavailable');
    assert.doesNotMatch(JSON.stringify(failure), /PRIVATE_CONNECTION/);
    assert.match(renderToStaticMarkup(React.createElement(Loading)), /aria-busy="true"/);
});

test('write bounded synthetic UI receipts for the existing esbuild/Chromium verification pattern', async () => {
    fs.mkdirSync(out, { recursive: true });
    const fixtures = {};
    for (const input of [{}, { page: '2' }, { page: '3' }, { category: 'other', q: 'Historical' }, { category: 'other', q: 'Historical', page: '2' }, { q: 'no matching event' }]) {
        const key = JSON.stringify(contract.adminActivityQuerySchema.parse(input)); fixtures[key] = await service.getAdminActivityLogs(input);
    }
    fixtures.invalid = await service.getAdminActivityLogs({ page: '0' });
    state.failure = true; fixtures.unavailable = await service.getAdminActivityLogs({});
    fs.writeFileSync(`${out}/fixtures.json`, JSON.stringify(fixtures));
});
