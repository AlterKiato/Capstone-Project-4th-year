/* eslint-disable @typescript-eslint/no-require-imports */
// Offline SQL-shape, aggregate projection and static React rendering evidence; no PostgreSQL connection.
// node --import tsx --test tests/wp4h-analytics.unit.cjs
const assert = require('node:assert/strict');
const { test } = require('node:test');
const Module = require('node:module');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { drizzle } = require('drizzle-orm/pg-proxy');
const queries = [], transactions = [];
const db = drizzle(async (query, params) => {
    queries.push({ query, params });
    if (query.includes('left join "academic_sections"')) return { rows: [[11, '2025-2026', 'STEM', 'A', 2], [12, '2026-2027', 'STEM', 'A', 3], [13, '2026-2027', 'ABM', 'A', 1], [null, null, null, null, 2]] };
    if (query.includes('group by "users"."role_id"')) return { rows: [[3, 8]] };
    if (/^select "id" from "main_adviser_designation"/.test(query)) return { rows: [[1]] };
    if (query.includes('count(distinct')) return { rows: [[4, 2]] };
    if (query.includes('from "research_milestones"')) return { rows: [[true, true, true, 3], [false, false, false, 2], [false, false, true, 1]] };
    if (query.includes('from "research_papers"')) return { rows: [['Draft', 4]] };
    return { rows: [[8]] };
});
db.transaction = async (work, options) => { transactions.push(options); return work(db); };
const original = Module._load;
Module._load = function(id, ...args) {
    if (id === 'server-only') return {};
    if (id === '@/lib/db') return { db };
    return original.call(this, id, ...args);
};
require.extensions['.css'] = module => { module.exports = {}; };
const analytics = require('../lib/reporting/analytics.ts');
const dashboard = require('../lib/repositories/dashboard.repository.ts');
const admin = require('../lib/repositories/admin-report.repository.ts');
const main = require('../lib/repositories/main-adviser-report.repository.ts');
const adminData = require('../lib/reporting/admin-report.ts');
const mainData = require('../lib/reporting/main-adviser-report.ts');
const Bars = require('../components/dashboard/compact-bar-chart.tsx').default;
const Donut = require('../components/dashboard/donut-chart.tsx').default;
const Radial = require('../components/dashboard/radial-progress-chart.tsx').default;
const Controls = require('../components/dashboard/admin-report-controls.tsx').default;
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));
const sum = rows => rows.reduce((total, row) => total + row.value, 0);
const request = (reportType, sections, format = 'preview') => ({ reportType, sections, selection: 'custom', format });

test('Student affiliation query is Student-only, one row per nullable stable section, with no active/account/group filter', async () => {
    queries.length = 0;
    const result = await dashboard.aggregateStudentAffiliation(db);
    const { query, params } = queries[0];
    assert.match(query, /from "users" left join "academic_sections" on "users"\."academic_section_id" = "academic_sections"\."id"/);
    assert.match(query, /where "users"\."role_id" = \$1 group by "academic_sections"\."id"/);
    assert.deepEqual(params, [3]);
    assert.doesNotMatch(query, /is_active|research_groups|group_members|distinct|email|password|limit /);
    assert.equal(result.total, 8); assert.equal(sum(result.strands), 8); assert.equal(sum(result.sections), 8);
    assert.equal(result.strands.find(row => row.label === 'STEM').value, 5);
    assert.deepEqual(result.sections.filter(row => row.label.endsWith('STEM · A')).map(row => row.id).sort(), ['section-11', 'section-12']);
    assert.equal(result.sections.find(row => row.id === 'unassigned').value, 2);
    assert.equal(result.sections.length, 4);
    const empty = analytics.projectStudentAffiliation([]);
    assert.equal(empty.total, 0); assert.deepEqual(empty.strands, [{ id: 'unassigned', label: 'Unassigned', value: 0 }]);
});

test('affiliation and milestone analytics follow existing selections and read-only repeatable snapshots; export rows stay unchanged', async () => {
    queries.length = 0;
    const snapshot = await admin.readAdminReportSnapshot(['users']);
    assert.equal(snapshot.studentAffiliation.total, 8);
    const preview = adminData.buildAdminReport(request('current-summary', ['users']), snapshot, new Date());
    const exported = adminData.buildAdminReport(request('current-summary', ['users'], 'xlsx'), snapshot, new Date());
    assert.equal(preview.analytics.studentAffiliation.total, 8);
    assert.deepEqual(preview.sections, exported.sections); assert.equal(exported.analytics, undefined);
    queries.length = 0;
    assert.equal((await admin.readAdminReportSnapshot(['groups'])).studentAffiliation, undefined);
    assert.equal(queries.length, 1);
    queries.length = 0;
    const mainSnapshot = await main.readMainAdviserReportSnapshot(2, ['papers']);
    assert.deepEqual(mainSnapshot.milestoneProgress, { configured: 6, verified: 3, notYetVerified: 3, papersWithMilestones: 2, papersWithoutMilestones: 2 });
    const milestoneQueries = queries.filter(row => /research_milestones/.test(row.query));
    assert.equal(milestoneQueries.length, 2);
    for (const { query, params } of milestoneQueries) {
        assert.match(query, /"research_groups"\."status" = /); assert.ok(params.includes('active'));
        assert.match(query, /main_adviser_designation/); assert.doesNotMatch(query, /created_at|due_date|limit /);
    }
    assert.match(milestoneQueries[0].query, /count\(distinct "research_papers"\."id"\)/);
    assert.match(milestoneQueries[0].query, /count\(distinct "research_milestones"\."paper_id"\)/);
    assert.match(milestoneQueries[1].query, /group by "research_milestones"\."verified_by" is not null/);
    const mainPreview = mainData.buildMainAdviserReport(request('current-supervision-summary', ['papers']), mainSnapshot, new Date());
    const mainExport = mainData.buildMainAdviserReport(request('current-supervision-summary', ['papers'], 'pdf'), mainSnapshot, new Date());
    assert.deepEqual(mainPreview.sections, mainExport.sections); assert.equal(mainExport.analytics, undefined);
    assert.equal(mainPreview.analytics.milestoneProgress.verified, 3);
    queries.length = 0;
    assert.equal((await main.readMainAdviserReportSnapshot(2, ['groups'])).milestoneProgress, undefined);
    assert.ok(queries.every(row => !row.query.includes('research_milestones')));
    assert.ok(transactions.every(options => options.isolationLevel === 'repeatable read' && options.accessMode === 'read only'));
});

test('all completion-presence combinations reuse milestoneCompleted; unconfigured and configured-zero remain distinct', () => {
    const buckets = [];
    for (const hasVerifier of [false, true]) for (const hasVerification of [false, true]) for (const hasSubmission of [false, true]) buckets.push({ hasVerifier, hasVerification, hasSubmission, count: 1 });
    assert.deepEqual(analytics.summarizeMilestoneBuckets(buckets, 4, 2), { configured: 8, verified: 1, notYetVerified: 7, papersWithMilestones: 2, papersWithoutMilestones: 2 });
    const empty = analytics.summarizeMilestoneBuckets([], 3, 0);
    const html = render(Radial, { progress: empty });
    assert.match(html, /Not configured/); assert.match(html, /Unavailable/); assert.doesNotMatch(html, /0%|stroke-dasharray/);
    for (const [verified, expected] of [[0, '0%'], [4, '100%']]) {
        const markup = render(Radial, { progress: { configured: 4, verified, notYetVerified: 4 - verified, papersWithMilestones: 1, papersWithoutMilestones: 2 } });
        assert.ok(markup.includes(expected)); assert.match(markup, /Papers without milestones/);
        if (verified) assert.match(markup, /stroke-dasharray="100 0"/); else assert.doesNotMatch(markup, /stroke-dasharray/);
    }
});

test('donuts render zero, empty, single and proportional distributions with visible summaries and decorative SVG', () => {
    const props = { label: 'Outcomes', totalLabel: 'Official decisions', emptyMessage: 'No decisions.' };
    for (const rows of [[], [{ label: 'Approved', value: 0, color: 'var(--feedback)' }]]) {
        const html = render(Donut, { ...props, rows });
        assert.match(html, /No decisions/); assert.doesNotMatch(html, /stroke-dasharray/);
    }
    const single = render(Donut, { ...props, rows: [{ label: 'Approved', value: 4, color: 'var(--feedback)' }] });
    assert.match(single, /stroke-dasharray="100 0"/); assert.match(single, /4 \(100%\)/);
    const mixed = render(Donut, { ...props, rows: [{ label: 'Approved', value: 3, color: 'var(--feedback)' }, { label: 'Revision Required', value: 1, color: 'var(--revision)' }] });
    assert.match(mixed, /stroke-dasharray="75 25"/); assert.match(mixed, /stroke-dasharray="25 75"/); assert.match(mixed, /stroke-dashoffset="-75"/);
    assert.match(mixed, /3 \(75%\)/); assert.match(mixed, /1 \(25%\)/); assert.match(mixed, /aria-hidden="true" focusable="false"/);
});

test('bar charts retain all long cohort labels, stable IDs, zero baseline and proportional dimensions', () => {
    const rows = Array.from({ length: 80 }, (_, index) => ({ id: `section-${index}`, label: `2026-2027 · Long configured strand · Section ${index}`, value: index }));
    for (const vertical of [false, true]) {
        const html = render(Bars, { label: 'Students', rows, emptyMessage: 'No Students', vertical, scrollable: true });
        assert.equal((html.match(/<dt>/g) || []).length, 80); assert.ok(html.includes(rows[79].label));
        assert.match(html, /role="region" aria-label="Students categories" tabindex="0"/);
        assert.ok(html.includes(`${vertical ? 'height' : 'width'}:0%`)); assert.ok(html.includes(`${vertical ? 'height' : 'width'}:100%`));
    }
    assert.match(render(Bars, { label: 'Empty', rows: [], emptyMessage: 'No Students' }), /No Students/);
    assert.match(render(Bars, { label: 'Ratio', rows: [{ label: 'A', value: 1 }, { label: 'B', value: 4 }], emptyMessage: '' }), /width:25%/);
});

test('selected report charts use snapshot metadata only, and period outcomes use official response totals', () => {
    const base = { title: 'Report', reportType: 'current-summary', generatedAt: new Date().toISOString(), scope: 'Admin', timezone: 'Asia/Manila', notes: [], sections: [] };
    const html = render(Controls, { initialReport: { ...base, analytics: { studentAffiliation: analytics.projectStudentAffiliation([]) } } });
    assert.match(html, /Registered Students by Academic Section/);
    assert.doesNotMatch(render(Controls, { initialReport: base }), /<h3>Registered Students/);
    const mainHtml = render(Controls, { kind: 'main', initialReport: { ...base, reportType: 'current-supervision-summary', analytics: { milestoneProgress: analytics.summarizeMilestoneBuckets([], 2, 0) } } });
    assert.match(mainHtml, /Research Milestone Progress/); assert.match(mainHtml, /Independent of the activity reporting period/);
    const periodSource = fs.readFileSync('components/dashboard/period-activity-controls.tsx', 'utf8');
    assert.match(periodSource, /value: report\.totals\.approved/); assert.match(periodSource, /value: report\.totals\.revisionRequired/);
    assert.match(periodSource, /Excludes Co-Adviser recommendations/);
    assert.match(periodSource, /expectedTotals: report!\.totals/);
});
