/* eslint-disable @typescript-eslint/no-require-imports */
// Focused offline eligibility and repository-query checks; no database connection or mutation.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const { academicClearanceEligibility: calculate } = require('../lib/academic-clearance.ts');
const rules = require('../lib/academic-results.ts');
const submission = (id, version, status = 'Approved', paperId = 1) => ({ id, paperId, version, status });
function fixture() {
    return { current: { id: 31, paperId: 1, submissionId: 11, version: 1, kind: 'initial', evaluationDate: '2026-12-01',
        score: 87, recommendation: 'Approved with Minor Revisions', remarks: 'Synthetic result', requiresRedefense: false },
    evidence: { paperId: 1, archived: false, templateAssigned: true,
        submissions: [submission(11, 'v1', 'Revision Required'), submission(12, 'v2')],
        corrections: [{ id: 21, sourceSubmissionId: 11, official: true,
            response: { actionTaken: 'Corrected the stated issue.', revision: 1, frozenBySubmissionId: 12 } }],
        tracker: { assigned: 2, verified: 2 }, revisionHistoryValid: true } };
}
const result = f => calculate(f.current, f.evidence);
const blocked = (f, code) => assert(result(f).unmetConditions.some(row => row.code === code), code);
function load(file, dependencies) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        fileName: file,
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, { exports, require: id => {
        if (id === 'server-only') return {};
        if (id in dependencies) return dependencies[id];
        throw Error('Unexpected dependency ' + id);
    } });
    return exports;
}
test('all prerequisites qualify a newer corrected approved manuscript with an earlier academic result, without granting clearance', () => {
    const f = fixture(), r = result(f);
    assert.equal(r.eligible, true); assert.equal(r.academicResultId, 31); assert.equal(r.finalManuscript.id, 12);
    assert.equal(r.corrections.completed, 1); assert.equal(r.unmetConditions.length, 0);
    assert.equal('clearanceGranted' in r, false); assert.equal('grant' in r, false);
    f.evidence.submissions.reverse(); assert.equal(result(f).finalManuscript.id, 12);
});
test('missing, unrelated and pending-score official results block; zero is an available score', () => {
    const f = fixture(); f.current = null; blocked(f, 'academic_result'); blocked(f, 'score');
    for (const patch of [{ submissionId: 999 }, { paperId: 2 }, { score: null }, { score: NaN }, { score: 101 }]) {
        const f = fixture(); Object.assign(f.current, patch); assert.equal(result(f).eligible, false);
    }
    const zero = fixture(); zero.current.score = 0; assert.equal(result(zero).eligible, true);
});
test('retained re-defense blocks even Approved reassessment; satisfactory subsequent outcome uses the authoritative cleared flag', () => {
    const f = fixture(); Object.assign(f.current, { recommendation: 'Approved', kind: 'reassessment', requiresRedefense: true });
    blocked(f, 'redefense');
    Object.assign(f.current, { kind: 'subsequent_defense', requiresRedefense: false });
    assert.equal(result(f).eligible, true);
});
test('missing, draft, blank, oversized, invalid and unrelated official responses cannot qualify', () => {
    const changes = [f => f.evidence.corrections[0].response = null,
        f => f.evidence.corrections[0].response.frozenBySubmissionId = null,
        f => f.evidence.corrections[0].response.frozenBySubmissionId = 999,
        f => f.evidence.corrections[0].response.frozenBySubmissionId = 11,
        f => f.evidence.corrections[0].response.actionTaken = ' \n ',
        f => f.evidence.corrections[0].response.actionTaken = 'x'.repeat(2001),
        f => f.evidence.corrections[0].response.revision = 0,
        f => f.evidence.corrections[0].official = false,
        f => f.evidence.corrections[0].sourceSubmissionId = 999,
        f => f.evidence.revisionHistoryValid = false,
        f => f.evidence.submissions[1].paperId = 2,
        f => f.evidence.submissions[1].version = 'v3'];
    for (const change of changes) { const f = fixture(); change(f); blocked(f, 'responses'); }
});
test('minor and major outcomes need documented applicable corrections; Approved cannot bypass mandatory history', () => {
    for (const recommendation of ['Approved with Minor Revisions', 'Approved with Major Revisions']) {
        const f = fixture(); f.current.recommendation = recommendation; assert.equal(result(f).eligible, true);
        f.evidence.corrections = []; blocked(f, 'corrections_documented');
        const older = fixture(); older.current.recommendation = recommendation; older.current.submissionId = 12;
        blocked(older, 'corrections_documented');
    }
    const f = fixture(); f.current.recommendation = 'Approved'; f.evidence.corrections[0].response = null; blocked(f, 'responses');
    f.evidence.corrections = []; assert.equal(result(f).eligible, true);
});
test('latest numeric manuscript approval is independent of older approval and evaluated submission identity', () => {
    for (const status of ['Submitted', 'Under Review', 'Revision Required']) {
        const f = fixture(); f.evidence.submissions.push(submission(13, 'v3', status)); blocked(f, 'manuscript');
    }
    const f = fixture(); f.evidence.submissions.push(submission(13, 'v10', 'Submitted')); blocked(f, 'manuscript');
    f.evidence.submissions[2].status = 'Approved'; assert.equal(result(f).eligible, true);
    f.evidence.submissions[2].version = 'invalid'; blocked(f, 'manuscript');
});
test('unconfigured, zero and incomplete Trackers block; explicitly configured manual legacy milestones can qualify', () => {
    for (const tracker of [{ assigned: 0, verified: 0 }, { assigned: 2, verified: 1 }, { assigned: 2, verified: 0 }]) {
        const f = fixture(); f.evidence.tracker = tracker; blocked(f, 'tracker');
    }
    const f = fixture(); f.evidence.templateAssigned = false; assert.equal(result(f).eligible, true);
    f.evidence.tracker = { assigned: 0, verified: 0 }; assert.equal(result(f).tracker.configured, false); blocked(f, 'tracker');
    f.evidence.archived = true; blocked(f, 'project'); assert.equal(result(f).mutationRestricted, true);
});
test('service checks input/current Main authority, scopes repository access and fails closed on unavailable reads', async () => {
    const f = fixture(); const state = { actor: { userId: 7, roleId: 2 }, main: true, fail: false, reads: 0 };
    const repository = { withMain: async (actor, project, work) => {
        state.reads++; if (state.fail) throw Error('unavailable');
        return state.main && actor === 7 && project === 1 ? work({ academic: { current: f.current }, evidence: f.evidence }) : null;
    } };
    const mod = load('lib/services/academic-clearance.service.ts', {
        '@/lib/db': { db: {} }, '@/lib/auth/main-adviser': { getCurrentMainAdviser: async () => state.actor },
        '@/lib/academic-results': rules, '@/lib/academic-clearance': { academicClearanceEligibility: calculate },
        '@/lib/repositories/academic-result.repository': { createAcademicResultRepository: () => ({}) },
        '@/lib/repositories/academic-clearance.repository': { createAcademicClearanceRepository: () => repository },
    });
    const service = mod.createAcademicClearanceService(repository, async () => state.actor);
    assert.equal((await service.read(1)).data.eligible, true);
    for (const value of [0, -1, '1', { paperId: 1, verified: 10 }]) assert.equal((await service.read(value)).success, false);
    for (const actor of [null, { userId: 7, roleId: 1 }, { userId: 7, roleId: 3 }]) {
        state.actor = actor; assert.equal((await service.read(1)).success, false);
    }
    state.actor = { userId: 7, roleId: 2 }; state.main = false; assert.equal((await service.read(1)).success, false);
    state.main = true; assert.equal((await service.read(2)).success, false);
    f.evidence.archived = true; assert.equal((await service.read(1)).data.eligible, false);
    state.fail = true; assert.equal((await service.read(1)).success, false);
});
test('repository uses project-scoped joins, official group responses and the shared manual/manuscript SQL predicate', async () => {
    const orm = require('drizzle-orm'), schema = require('../db/schema/index.ts');
    const { PgDialect } = require('drizzle-orm/pg-core');
    const predicate = load('lib/repositories/research-progress-predicate.ts', { 'drizzle-orm': orm, '@/db/schema': schema });
    const dialect = new PgDialect(), queries = [], f = fixture();
    const queue = [[{ templateId: 2 }], f.evidence.submissions,
        [{ id: 41, submissionId: 11, decision: 'Revision Required' }],
        [{ id: 21, feedbackId: 41, sourceSubmissionId: 11, ...f.evidence.corrections[0].response }], [{ assigned: 2, verified: 2 }]];
    const tx = { select(fields) {
        const query = { fields };
        const chain = { from(table) { query.table = table; return chain; }, innerJoin() { return chain; }, leftJoin() { return chain; },
            where(condition) { query.where = dialect.sqlToQuery(condition); return chain; },
            then(resolve, reject) { queries.push(query); return Promise.resolve(queue.shift()).then(resolve, reject); } };
        return chain;
    } };
    const mod = load('lib/repositories/academic-clearance.repository.ts', { 'drizzle-orm': orm, '@/db/schema': schema,
        './academic-result.repository': {}, './research-progress-predicate': predicate });
    const evidence = await mod.readAcademicClearanceEvidence(tx, 1, false);
    assert.equal(calculate(f.current, evidence).eligible, true); assert.equal(queries.length, 5);
    for (const q of queries) assert.deepEqual(q.where.params, [1]);
    const sql = dialect.sqlToQuery(queries[4].fields.verified).sql;
    assert.match(sql, /verification_type.*manuscript/s); assert.match(sql, /verification_type.*manual/s);
    assert.match(sql, /Resolved/); assert.match(sql, /Approved/); assert.match(sql, /resolved_by/); assert.match(sql, /paper_id/);
    assert.equal(queries[3].fields.actionTaken, schema.revisionGroupResponses.actionTaken);
    assert.match(fs.readFileSync('lib/repositories/academic-result.repository.ts', 'utf8'), /lockCurrentMainAdviser\(tx, actorId\)/);
});

test('read-only summary presents blockers, counts and review readiness without any grant control', () => {
    const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
    const mod = load('components/dashboard/academic-clearance-eligibility.tsx', {
        'react/jsx-runtime': require('react/jsx-runtime'), './academic-clearance-eligibility.module.css': { default: {} },
    });
    const f = fixture();
    const render = () => renderToStaticMarkup(React.createElement(mod.default, { result: result(f) }));
    const ready = render(); assert.match(ready, /System prerequisites satisfied/); assert.match(ready, /eligibility alone does not grant/);
    assert.doesNotMatch(ready, /<button|<form/); assert.match(ready, /<summary>/);
    f.current.score = null; const blocked = render(); assert.match(blocked, /Outstanding requirements \(/); assert.doesNotMatch(blocked, /System prerequisites satisfied/);
    assert(blocked.indexOf("Official consolidated score is pending") < blocked.indexOf("Satisfied requirements"));
});
