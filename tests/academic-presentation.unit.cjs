/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
const { presentAcademicStatus } = require('../lib/academic-presentation.ts');
function source() { return { project: { id: 1, title: 'Synthetic title', groupName: 'Synthetic group', schoolYear: '2026-2027', strand: 'STEM', section: 'A', members: ['Synthetic Student'] },
    current: { id: 31, paperId: 1, submissionId: 11, recommendation: 'Approved with Minor Revisions', score: 88, requiresRedefense: false, evaluationDate: '2026-12-05', remarks: 'PRIVATE ACADEMIC REMARK' },
    evidence: { paperId: 1, archived: false, templateAssigned: false, submissions: [{ id: 11, paperId: 1, version: 'v1', status: 'Revision Required' }, { id: 12, paperId: 1, version: 'v2', status: 'Approved' }],
        corrections: [{ id: 21, sourceSubmissionId: 11, official: true, response: { actionTaken: 'Done', revision: 1, frozenBySubmissionId: 12 } }], revisionHistoryValid: true, tracker: { assigned: 1, verified: 1 } },
    clearances: [{ id: 41, submissionId: 12, clearedAt: '2026-12-05T00:00:00Z', adviser: 'Synthetic Main', invalidatedAt: null, remarks: 'PRIVATE CLEARANCE REMARK' }],
    publication: { published: true, version: 'v2', publishedAt: '2026-12-05T00:00:00Z' } }; }
function load(file, deps = {}) { const exports = {}; vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText, { exports, require(id) {
        if (id === 'server-only') return {}; if (id === 'react') return React; if (id === 'react/jsx-runtime') return require(id);
        if (id.endsWith('.module.css')) return { default: {} }; if (id in deps) return deps[id]; throw Error(id);
    } }); return exports; }
const Form = load('components/dashboard/research-clearance-form.tsx', { '@/lib/academic-presentation': require('../lib/academic-presentation.ts') }).default;
const Summary = load('components/dashboard/academic-status-summary.tsx', { '@/lib/academic-presentation': require('../lib/academic-presentation.ts'), 'next/link': { default: ({ children, ...props }) => React.createElement('a', props, children) } }).default;
const render = (Component, data) => renderToStaticMarkup(React.createElement(Component, { data }));
test('cleared Minor Revisions summary separates evaluated/final versions and excludes private remarks', () => {
    const data = presentAcademicStatus(source()); assert.equal(data.academic.evaluatedVersion, 'v1'); assert.equal(data.manuscript.version, 'v2');
    const html = render(Summary, data) + render(Form, data); assert.match(html, /Approved with Minor Revisions/); assert.match(html, /Valid Clearance/); assert.match(html, /Published/);
    assert.doesNotMatch(JSON.stringify(data) + html, /PRIVATE|"remarks"|actionTaken|fileUrl/); assert.match(html, /routine manuscript revisions do not require another defense/i);
});
test('incomplete or missing prerequisites still produce a truthful signature preparation form', () => {
    const s = source(); s.clearances = []; s.current.score = null; s.evidence.tracker = { assigned: 1, verified: 0 };
    const data = presentAcademicStatus(s), html = render(Form, data); assert.equal(data.eligible, false);
    assert.match(html, /For Institutional Signatures/); assert.match(html, /Pending \/ not recorded/); assert.match(html, /0 \/ 1 officially verified/);
    assert.match(html, /Physical institutional signatures/); assert.match(html, /not a certified official institutional form/); assert.doesNotMatch(html, /Current Recorded Approval/);
    s.current = null; s.evidence.tracker = { assigned: 0, verified: 0 }; assert.match(render(Form, presentAcademicStatus(s)), /Not configured/);
});
test('invalidated clearance is not printed as current approval even when publication persists', () => {
    const s = source(); s.clearances[0].invalidatedAt = '2026-12-05T01:00:00Z';
    const data = presentAcademicStatus(s), html = render(Form, data); assert.equal(data.clearance.state, 'renewal');
    assert.match(html, /Previous clearance invalidated/); assert.match(html, /not a current approval/); assert.match(html, /Published/); assert.doesNotMatch(html, /Recorded by Synthetic Main/);
});
test('presentation service validates input and current account without granting resource access', async () => {
    const state = { actor: { userId: 7, roleId: 3 }, allowed: true, calls: 0 };
    const repository = { read: async (user, role, project) => { state.calls++; return state.allowed && user === 7 && role === 3 && project === 1 ? source() : null; } };
    const service = load('lib/services/academic-presentation.service.ts', { '@/lib/db': { db: {} }, '@/lib/auth/current-account': { getCurrentAccount: async () => state.actor },
        '@/lib/academic-results': require('../lib/academic-results.ts'), '@/lib/academic-presentation': require('../lib/academic-presentation.ts'),
        '@/lib/repositories/academic-presentation.repository': { createAcademicPresentationRepository: () => repository } }).createAcademicPresentationService(repository, async () => state.actor);
    assert(await service.read(1)); assert.equal(await service.read({ paperId: 1, roleId: 1 }), null); assert.equal(await service.read(2), null);
    state.allowed = false; assert.equal(await service.read(1), null); state.actor = null; assert.equal(await service.read(1), null);
    state.actor = { userId: 7, roleId: 4 }; assert.equal(await service.read(1), null);
});
test('existing official result prioritizes current outcome with explicit score, reassessment and subsequent-defense controls', () => {
    const Component = load('components/dashboard/academic-evaluation-results.tsx', { './research-dialog': { default: () => null }, './navigation-icon': { default: () => null },
        '@/lib/actions/academic-result.action': {}, '@/lib/academic-results': require('../lib/academic-results.ts') }).default;
    const current = { ...source().current, version: 1, kind: 'initial', recordedAt: '2026-12-05T00:00:00Z', recorder: 'Synthetic Main' };
    const initial = { paperId: 1, title: 'Synthetic', archived: false, current, results: [current], submissions: [{ id: 11, version: 'v1' }, { id: 12, version: 'v2' }] };
    const html = renderToStaticMarkup(React.createElement(Component, { initial, submissionId: 12, latestVersion: 'v2' }));
    assert.doesNotMatch(html, /Record initial official result<\/button>/); assert.match(html, /Record reassessment/); assert.match(html, /Record subsequent actual defense/);
    assert.match(html, /<dt>Evaluated manuscript<\/dt><dd>v1<\/dd>/);
    assert.match(html, /Current official academic result/); assert.match(html, /Approved with Minor Revisions/);
    assert.match(html, /Official score<\/span><strong>88\.00 <small>\/ 100<\/small><\/strong>/);
    assert.match(html, /Latest manuscript: v2/);
    current.score = null; assert.match(renderToStaticMarkup(React.createElement(Component, { initial, submissionId: 12 })), /Complete pending score/);
});
test('student requirements map all eight condition codes without altering shared blockers', () => {
    const { studentRequirementMessage } = require('../lib/academic-presentation.ts');
    const codes = ['project', 'academic_result', 'score', 'redefense', 'corrections_documented', 'responses', 'manuscript', 'tracker'];
    const mapped = codes.map(code => studentRequirementMessage(code));
    assert.equal(new Set(mapped).size, 8);
    for (const msg of mapped) assert.doesNotMatch(msg, /Additional clearance requirement is pending/);

    const s = source(); s.clearances = []; s.current.score = null; s.evidence.tracker = { assigned: 1, verified: 0 };
    const data = presentAcademicStatus(s);
    assert.deepEqual(data.unmetConditionCodes, ['score', 'tracker']);
    assert.match(data.blockers[0], /Official consolidated score is pending or unavailable\./);
    assert.match(data.blockers[1], /Configure at least one Tracker milestone/);

    const html = render(Summary, data);
    assert.match(html, /Remaining requirements \(2\)/);
    assert.match(html, /Waiting for your Adviser to record your official consolidated score\./);
    assert.match(html, /Complete all assigned Tracker milestones and wait for your Adviser to officially verify each one\./);
});
test('printable clearance form maps all eight condition codes with Remaining Requirements heading', () => {
    const { printableRequirementMessage } = require('../lib/academic-presentation.ts');
    const codes = ['project', 'academic_result', 'score', 'redefense', 'corrections_documented', 'responses', 'manuscript', 'tracker'];
    const mapped = codes.map(code => printableRequirementMessage(code));
    assert.equal(new Set(mapped).size, 8);
    for (const msg of mapped) assert.doesNotMatch(msg, /Additional clearance requirement is pending/);

    const s = source(); s.clearances = []; s.current.score = null; s.evidence.tracker = { assigned: 1, verified: 0 };
    const data = presentAcademicStatus(s);
    const html = render(Form, data);
    assert.match(html, /<strong>Remaining Requirements<\/strong>/);
    assert.doesNotMatch(html, /Remaining system requirements/);
    assert.match(html, /Official consolidated score is pending or unavailable\./);
    assert.match(html, /At least one Tracker milestone must be configured, with every assigned milestone officially verified\./);
});
