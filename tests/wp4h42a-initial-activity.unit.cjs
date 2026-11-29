/* eslint-disable @typescript-eslint/no-require-imports */
// Offline page/service composition and hook-state checks. No browser, server, or database connection.
// node --import tsx --test tests/wp4h42a-initial-activity.unit.cjs
const assert = require('node:assert/strict');
const { test } = require('node:test');
const Module = require('node:module');
const React = require('react');
const original = Module._load;
let harness = null, serviceCalls = [], activityResult;
const hooks = { ...React,
    useState: initial => harness.state(initial), useRef: initial => harness.ref(initial),
    useId: () => 'activity-controls-test', useEffect: effect => harness.effects.push(effect),
};
Module._load = function(id, ...args) {
    if (id === 'react') return hooks;
    if (id === 'server-only') return {};
    if (id === '@/lib/auth/authorization') return { requireRole: async () => ({ userId: 2, email: 'owner@example.invalid' }) };
    if (id === '@/lib/auth/main-adviser') return { getCurrentMainAdviser: async () => ({ userId: 2 }) };
    if (id === 'next/navigation') return { redirect: () => { throw Error('REDIRECT'); } };
    if (id === '@/lib/services/dashboard.service') return {
        getAdminDashboardStats: async () => ({ success: false, message: 'No overview fixture' }),
        getAdminRecentActivities: async () => { throw Error('Removed preview must not fetch'); },
    };
    if (id === '@/lib/services/admin-report.service') return { getAdminReport: async () => ({ ok: false, status: 503, message: 'No snapshot fixture' }) };
    if (id === '@/lib/services/main-adviser-report.service') return { getMainAdviserReport: async () => ({ ok: false, status: 503, message: 'No snapshot fixture' }) };
    if (id === '@/lib/services/period-activity.service') return { getPeriodActivityReport: async (request, role) => {
        serviceCalls.push({ request, role }); return typeof activityResult === 'function' ? activityResult(request) : activityResult;
    } };
    if (id === '@/components/dashboard/dashboard-header' || id === '@/components/dashboard/local-ai-assistance') return { default: () => null };
    return original.call(this, id, ...args);
};
require.extensions['.css'] = module => { module.exports = {}; };
const data = require('../lib/reporting/period-activity.ts');
const { resolveReportPeriod } = require('../lib/reporting/admin-report.ts');
const Controls = require('../components/dashboard/period-activity-controls.tsx').default;
const AdminPage = require('../app/dashboard/admin/reports/page.tsx').default;
const MainPage = require('../app/dashboard/adviser/reports/page.tsx').default;
function report(period, submissions = 2, approved = 1) {
    const resolved = resolveReportPeriod(period);
    return data.buildActivityReport('admin', { period: resolved, reportingStartUtc: resolved.startInclusive,
        effectiveStartInclusive: resolved.startInclusive, status: 'full' }, { submissions, approved, revisionRequired: 0 }, new Date());
}
function nodes(node) {
    if (Array.isArray(node)) return node.flatMap(nodes);
    return React.isValidElement(node) ? [node, ...nodes(node.props.children)] : [];
}
function text(node) {
    if (Array.isArray(node)) return node.map(text).join(' ');
    return React.isValidElement(node) ? text(node.props.children) : typeof node === 'string' || typeof node === 'number' ? String(node) : '';
}
function mount(props) {
    const slots = []; let cursor = 0;
    harness = {
        effects: [],
        state(initial) {
            const index = cursor++;
            if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
            return [slots[index], value => { slots[index] = typeof value === 'function' ? value(slots[index]) : value; }];
        },
        ref(initial) { const index = cursor++; return slots[index] ??= { current: initial }; },
    };
    return () => { cursor = 0; harness.effects = []; return Controls(props); };
}
const flush = () => new Promise(resolve => setImmediate(resolve));

test('each page awaits one authorized current-month read and passes that response to the existing state owner', async () => {
    for (const [Page, role] of [[AdminPage, 'admin'], [MainPage, 'main']]) {
        serviceCalls = [];
        let finish;
        activityResult = request => new Promise(resolve => { finish = () => resolve({ ok: true, report: report(request.period) }); });
        let rendered = false;
        const pending = Page().then(tree => { rendered = true; return tree; });
        await flush();
        assert.equal(serviceCalls.length, 1); assert.equal(rendered, false, 'No client controls exist before initial response completes');
        finish();
        const tree = await pending;
        const control = nodes(tree).find(node => node.type === Controls);
        assert.equal(serviceCalls[0].role, role); assert.equal(serviceCalls[0].request.format, 'preview');
        assert.deepEqual(serviceCalls[0].request.period, control.props.defaults.monthly);
        assert.deepEqual(control.props.initialReport.totals, { submissions: 2, approved: 1, revisionRequired: 0 });
        assert.equal(control.props.initialError, undefined);
        if (role === 'admin') { assert.doesNotMatch(text(tree), /Recent System Activity|The overview and report tables are separate/); assert.match(text(tree), /View Activity Logs/); }
    }
});

test('unavailable initial reads stay errors with no zero chart; before-start classification and Main denial survive page composition', async () => {
    serviceCalls = [];
    activityResult = { ok: false, status: 422, coverageStatus: 'before-start', message: 'Before reporting start' };
    const tree = await AdminPage();
    const control = nodes(tree).find(node => node.type === Controls);
    assert.equal(control.props.initialReport, null); assert.equal(control.props.initialCoverageStatus, 'before-start');
    const view = mount(control.props)();
    assert.match(text(view), /Before reporting start/); assert.match(text(view), /BEFORE REPORTING START/);
    assert.equal(nodes(view).filter(node => node.type === 'table').length, 0);
    activityResult = { ok: false, status: 403, message: 'Denied' };
    await assert.rejects(MainPage(), /REDIRECT/);
});

test('rerenders and development effect replay add no initial fetch; period selection, duplicate manual submits and later props preserve state ownership', async () => {
    const defaults = data.defaultActivityPeriods();
    const initialReport = report(defaults.monthly);
    const props = { kind: 'admin', availability: 'configured', defaults, initialReport };
    const render = mount(props);
    let requests = [], complete;
    const originalFetch = global.fetch;
    global.fetch = async (_url, options) => { requests.push(JSON.parse(options.body)); return new Promise(resolve => { complete = resolve; }); };
    try {
        let view = render();
        const effects = [...harness.effects];
        const cleanup = effects.map(effect => effect());
        cleanup.forEach(fn => fn?.()); effects.forEach(effect => effect());
        view = render(); view = render();
        assert.equal(requests.length, 0);
        assert.equal(nodes(view).filter(node => node.type === 'table').length, 1);
        const anchor = nodes(view).find(node => node.type === 'a' && text(node).includes('Change Period'));
        assert.equal(anchor.props.href, '#activity-controls-test');
        assert.equal(nodes(view).find(node => node.type === 'h2' && node.props.id === 'activity-controls-test').props.tabIndex, -1);
        nodes(view).find(node => node.type === 'input' && node.props.type === 'month').props.onChange({ target: { value: '2026-12' } });
        view = render(); assert.equal(requests.length, 0); assert.equal(nodes(view).filter(node => node.type === 'table').length, 0);
        const submit = nodes(view).find(node => node.type === 'form').props.onSubmit;
        submit({ preventDefault() {} }); submit({ preventDefault() {} });
        assert.equal(requests.length, 1); assert.equal(requests[0].period.value, '2026-12');
        assert.equal(nodes(render()).find(node => node.type === 'fieldset').props.disabled, true);
        const updated = report({ kind: 'monthly', value: '2026-12' }, 9);
        complete(new Response(JSON.stringify(updated))); await flush();
        props.initialReport = report(defaults.monthly, 99);
        view = render();
        assert.equal(nodes(view).find(node => typeof node.type === 'function' && node.props.label === 'Research Activity Summary').props.rows[0].value, 9);
        assert.equal(nodes(view).find(node => node.type === 'table').props.children[2].props.children[0].props.children[1].props.children, '9');
        const download = nodes(view).find(node => node.type === 'button' && text(node).includes('Download activity report'));
        assert.equal(download.props.disabled, false); download.props.onClick();
        assert.equal(requests.length, 2); assert.equal(requests[1].format, 'xlsx'); assert.deepEqual(requests[1].expectedTotals, updated.totals);
        complete(new Response(JSON.stringify({ message: 'Activity changed. Update activity tables before downloading.' }), { status: 409 })); await flush();
        view = render(); assert.match(text(view), /Activity changed/); assert.equal(nodes(view).filter(node => node.type === 'table').length, 0);
        nodes(view).find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
        const zero = report({ kind: 'monthly', value: '2026-12' }, 0, 0);
        complete(new Response(JSON.stringify(zero))); await flush();
        assert.equal(nodes(render()).find(node => typeof node.type === 'function' && node.props.label === 'Research Activity Summary').props.rows[0].value, 0);
    } finally { global.fetch = originalFetch; }
});
