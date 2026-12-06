/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const { clearanceGrantSchema } = require('../lib/research-clearance.ts');
const { academicClearanceEligibility } = require('../lib/academic-clearance.ts');
function load(file, deps) {
    const exports = {}; vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file,
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText,
    { exports, require: id => { if (id === 'server-only') return {}; if (id in deps) return deps[id]; throw Error(id); } }); return exports;
}
const input = { paperId: 1, submissionId: 11, academicResultId: 31, expectedLatestId: null,
    externalConfirmed: true, physicalConfirmed: true, remarks: 'Institutional verification complete.' };
function fixture() {
    const state = { actor: { userId: 7, roleId: 2 }, authorized: true, history: [], fail: false, writes: 0,
        academic: { current: { id: 31, paperId: 1, submissionId: 11, score: 88, recommendation: 'Approved', requiresRedefense: false }, archived: false },
        evidence: { paperId: 1, archived: false, templateAssigned: false, submissions: [{ id: 11, paperId: 1, version: 'v1', status: 'Approved' }],
            corrections: [], revisionHistoryValid: true, tracker: { assigned: 1, verified: 1 } } };
    const repository = { withMain: async (actor, id, work) => state.authorized && actor === 7 && id === 1 ? work({ transaction: {}, read: async () => state.academic }) : null };
    const persistence = { readResearchClearances: async () => state.history, readAcademicClearanceEvidence: async () => state.evidence,
        insertResearchClearance: async (_, data) => { state.writes++; if (state.fail) throw Error('transport'); state.history.unshift({ ...data, id: state.writes, invalidatedAt: null }); return state.writes; } };
    const service = load('lib/services/research-clearance.service.ts', {
        '@/lib/db': { db: {} }, '@/lib/auth/main-adviser': { getCurrentMainAdviser: async () => state.actor },
        '@/lib/academic-results': require('../lib/academic-results.ts'), '@/lib/research-clearance': { clearanceGrantSchema },
        '@/lib/academic-clearance': { academicClearanceEligibility },
        '@/lib/repositories/academic-result.repository': { createAcademicResultRepository: () => repository },
        '@/lib/repositories/academic-clearance.repository': persistence, '@/lib/repositories/research-clearance.repository': persistence,
    }).createResearchClearanceService(repository, async () => state.actor, persistence);
    return { state, service };
}
test('clearance requires explicit confirmations, bounded remarks and exact expected identities', () => {
    assert(clearanceGrantSchema.safeParse(input).success);
    for (const patch of [{ externalConfirmed: false }, { physicalConfirmed: false }, { remarks: ' ' }, { remarks: 'x'.repeat(4001) },
        { paperId: '1' }, { eligible: true }, { expectedLatestId: 0 }]) assert.equal(clearanceGrantSchema.safeParse({ ...input, ...patch }).success, false);
});
test('grant rechecks live authority, archive restrictions and authoritative eligibility before writing', async () => {
    for (const mutate of [s => s.actor = null, s => s.actor.roleId = 1, s => s.authorized = false,
        s => s.evidence.archived = true, s => s.evidence.tracker.verified = 0, s => s.academic.current.score = null]) {
        const { state, service } = fixture(); mutate(state); assert.equal((await service.grant(input)).success, false); assert.equal(state.writes, 0);
    }
    const { state, service } = fixture(); assert.equal((await service.grant({ ...input, submissionId: 12 })).success, false);
    assert.equal((await service.grant({ ...input, academicResultId: 32 })).success, false); assert.equal(state.writes, 0);
});
test('single valid decision, permanent invalidation history and explicit renewal with stale-request rejection', async () => {
    const { state, service } = fixture(); assert((await service.grant(input)).success);
    assert.equal((await service.grant(input)).success, false); state.history[0].invalidatedAt = '2026-12-05T00:00:00Z';
    assert.equal((await service.read(1)).data.current, null); assert.equal((await service.grant(input)).success, false);
    assert((await service.grant({ ...input, expectedLatestId: 1 })).success); assert.equal(state.history.length, 2);
});
test('uncertain clearance failures never report success or retry automatically', async () => {
    const { state, service } = fixture(); state.fail = true; const r = await service.grant(input);
    assert.equal(r.success, false); assert.equal(r.uncertain, true); assert.equal(state.writes, 1); assert.equal(state.history.length, 0);
});
test('publication checks valid clearance identity and preserves signing/role boundaries on all service entry points', async () => {
    const state = { clearance: null, entry: undefined, signed: 0, writes: 0, active: true };
    const mod = load('lib/services/repository-publication.service.ts', {
        '@/lib/auth/roles': { ROLE_IDS: { ADMIN: 1 } }, '@/lib/validations/repository-publication': require('../lib/validations/repository-publication.ts'),
        '@/lib/validations/submission-document': require('../lib/validations/submission-document.ts'),
        '@/lib/repositories/user.repository': { findUserById: async () => ({ roleId: 1, isActive: state.active }) },
        '@/lib/services/storage.service': { createResearchDocumentSignedUrl: async () => { state.signed++; } },
        '@/lib/repositories/repository-publication.repository': {
            withPublicationContext: async (_, __, work) => work({ tx: {}, user: { roleId: 1, isActive: state.active }, paper: { id: 1, status: 'Approved' },
                submission: { id: 11, version: 'v1', fileUrl: 'research/1/v1/synthetic.pdf' }, entry: state.entry, clearance: state.clearance }),
            writePublication: async () => { state.writes++; return { id: 5 }; }, findPublicationById: async () => ({ id: 5, paperId: 1 }),
        },
    });
    assert.equal((await mod.publishResearch(1, 7)).success, false); assert.equal(state.signed, 0);
    state.clearance = { submissionId: 12, invalidatedAt: null }; assert.equal((await mod.publishResearch(1, 7)).success, false);
    state.clearance = { submissionId: 11, invalidatedAt: 'invalidated' }; assert.equal((await mod.publishResearch(1, 7)).success, false);
    state.clearance.invalidatedAt = null; assert((await mod.publishResearch(1, 7)).success); assert.equal(state.signed, 1);
    state.entry = { id: 5, isPublished: false }; state.clearance = null;
    assert.equal((await mod.changeResearchPublication(5, true, 7)).success, false);
    state.entry.isPublished = true; assert((await mod.changeResearchPublication(5, false, 7)).success);
    state.active = false; assert.equal((await mod.publishResearch(1, 7)).success, false);
});
test('read-only status/history and disabled incomplete grant render without granting or exposing a second workflow', () => {
    const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
    const Component = load('components/dashboard/final-research-clearance.tsx', {
        react: React, 'next/link': { default: ({ children, ...props }) => React.createElement('a', props, children) }, 'react/jsx-runtime': require('react/jsx-runtime'), 'next/navigation': { useRouter: () => ({ refresh() {} }) },
        './research-dialog': { default: () => null }, '@/lib/actions/research-clearance.action': {}, './academic-evaluation-results.module.css': { default: {} },
    }).default;
    const f = fixture().state, eligibility = academicClearanceEligibility(f.academic.current, f.evidence);
    let html = renderToStaticMarkup(React.createElement(Component, { eligibility: { ...eligibility, eligible: false }, history: [], current: null }));
    assert.match(html, /disabled=""/); assert.match(html, /Not yet granted/);
    assert(html.indexOf("Not yet granted") < html.indexOf("Grant Clearance and Final Approval"));
    assert.match(html, /View or Print Clearance Form/); assert.match(html, /does not grant approval/);
    const record = { id: 1, submissionId: 11, academicResultId: 31, remarks: 'Verified', adviser: 'Synthetic Main', clearedAt: '2026-12-05T00:00:00Z', invalidatedAt: null };
    html = renderToStaticMarkup(React.createElement(Component, { eligibility, history: [record], current: record }));
    assert.match(html, /Final Research Paper Approved/); assert.doesNotMatch(html, /<button/);
    const invalidated = { ...record, invalidatedAt: '2026-12-06T00:00:00Z', invalidationReason: 'Academic evidence changed', remarks: 'Original verification remarks' };
    html = renderToStaticMarkup(React.createElement(Component, { eligibility, history: [invalidated], current: null, versions: [{ id: 11, version: 'v1' }] }));
    assert(html.indexOf('Academic evidence changed') < html.indexOf('Grant Clearance and Final Approval'));
    assert.match(html, /Clearance history/); assert.match(html, /Original verification remarks/); assert.match(html, /Synthetic Main/); assert.match(html, /v1/);
});
