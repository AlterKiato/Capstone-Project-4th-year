/* eslint-disable @typescript-eslint/no-require-imports */
// Offline policy/service checks only. PostgreSQL receipts are recorded separately.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const rules = require('../lib/academic-results.ts');
const base = { paperId: 1, submissionId: 11, expectedVersion: 0, kind: 'initial', evaluationDate: '2026-12-01',
    score: null, recommendation: 'For Re-defense', remarks: 'Official institutional outcome.' };
function fixture() {
    const state = { actor: { userId: 7, roleId: 2 }, main: true, archived: false, results: [], writes: 0, fail: false };
    const view = () => ({ paperId: 1, title: 'Synthetic project', archived: state.archived,
        submissions: [{ id: 11, version: 'v1' }, { id: 12, version: 'v2' }], results: [...state.results], current: state.results[0] ?? null });
    const repository = { withMain: async (actor, project, work) => state.main && actor === 7 && project === 1 ? work({
        read: async () => view(), append: async (input, transition) => {
            state.writes++; if (state.fail) throw Error('Synthetic transport failure');
            const content = { ...input }; delete content.expectedVersion;
            state.results.unshift({ ...content, ...transition, id: state.writes, recordedBy: 7, recorder: 'Synthetic Main', recordedAt: '2026-12-05T00:00:00Z' });
        },
    }) : null };
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/services/academic-result.service.ts', 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, { exports, require(id) {
        if (id === 'server-only') return {};
        if (id === '@/lib/db') return { db: {} };
        if (id === '@/lib/auth/main-adviser') return { getCurrentMainAdviser: async () => state.actor };
        if (id === '@/lib/repositories/academic-result.repository') return { createAcademicResultRepository: () => repository };
        if (id === '@/lib/academic-results') return rules;
        throw Error('Unexpected dependency: ' + id);
    } });
    return { state, service: exports.createAcademicResultService(repository, async () => state.actor) };
}
test('exact recommendations support pending and bounded scores without score-derived outcomes', async () => {
    assert.equal(rules.academicRecommendations.length, 4);
    for (const recommendation of rules.academicRecommendations) for (const score of [null, 0, 87.25, 100]) {
        const { service } = fixture(); const r = await service.record({ ...base, recommendation, score });
        assert.equal(r.success, true); assert.equal(r.data.current.score, score); assert.equal(r.data.current.recommendation, recommendation);
    }
    for (const patch of [{ score: -1 }, { score: 100.01 }, { score: Infinity }, { score: NaN }, { score: 3.141 },
        { recommendation: 'Passed' }, { remarks: ' \n ' }, { remarks: 'x'.repeat(4001) }, { evaluationDate: '2026-02-30' }, { requiresRedefense: false }]) {
        const { service, state } = fixture(); assert.equal((await service.record({ ...base, ...patch })).success, false); assert.equal(state.writes, 0);
    }
});
test('score completion and reassessment append history but retain outstanding re-defense until a subsequent actual defense', async () => {
    const { service, state } = fixture(); await service.record(base);
    const first = structuredClone(state.results[0]);
    assert.equal((await service.record({ ...base, kind: 'score_completion', expectedVersion: 1, score: 84, recommendation: 'Approved' })).success, false);
    const completed = await service.record({ ...base, kind: 'score_completion', expectedVersion: 1, score: 84 });
    assert(completed.success); assert.equal(completed.data.current.requiresRedefense, true);
    assert.equal((await service.record({ ...base, kind: 'score_completion', expectedVersion: 2, score: 85 })).success, false);
    const revised = await service.record({ ...base, kind: 'reassessment', expectedVersion: 2, recommendation: 'Approved', score: 85 });
    assert(revised.success); assert.equal(revised.data.current.requiresRedefense, true);
    assert.equal((await service.record({ ...base, kind: 'reassessment', expectedVersion: 3, submissionId: 12 })).success, false);
    assert.equal((await service.record({ ...base, kind: 'subsequent_defense', expectedVersion: 3, evaluationDate: '2026-11-30' })).success, false);
    const next = await service.record({ ...base, kind: 'subsequent_defense', expectedVersion: 3, submissionId: 12, evaluationDate: '2026-12-05', recommendation: 'Approved with Minor Revisions' });
    assert(next.success); assert.equal(next.data.current.requiresRedefense, false); assert.equal(next.data.current.version, 4);
    assert.deepEqual(state.results.at(-1), first); assert.equal(state.results.length, 4);
    assert.equal((await service.record({ ...base, kind: 'reassessment', expectedVersion: 1 })).success, false);
});
test('current Main authority, project/submission scope and archive protection precede writes and reads', async () => {
    for (const change of [s => s.actor = null, s => s.actor.roleId = 1, s => s.actor.roleId = 3, s => s.main = false]) {
        const { service, state } = fixture(); change(state);
        assert.equal((await service.record(base)).success, false); assert.equal((await service.read(1)).success, false); assert.equal(state.writes, 0);
    }
    const { service, state } = fixture();
    assert.equal((await service.record({ ...base, submissionId: 999 })).success, false);
    assert.equal((await service.record({ ...base, paperId: 999 })).success, false);
    state.archived = true; assert.equal((await service.record(base)).success, false); assert.equal(state.writes, 0);
    assert.equal((await service.read(1)).data.archived, true);
});
test('uncertain writes are reported once without automatic replay', async () => {
    const { service, state } = fixture(); state.fail = true;
    const result = await service.record(base); assert.equal(result.success, false); assert.equal(result.uncertain, true); assert.equal(state.writes, 1);
});
test('migration adds one independent table, a composite submission/project FK and immutable history triggers', () => {
    const previous = JSON.parse(fs.readFileSync('db/migrations/meta/0033_snapshot.json', 'utf8'));
    const next = JSON.parse(fs.readFileSync('db/migrations/meta/0034_snapshot.json', 'utf8'));
    assert.equal(next.prevId, previous.id); assert.equal(Object.keys(next.tables).length, Object.keys(previous.tables).length + 1);
    for (const [name, table] of Object.entries(previous.tables)) assert.deepEqual(next.tables[name], table);
    const sql = fs.readFileSync('db/migrations/0034_academic_evaluation_results.sql', 'utf8');
    assert.match(sql, /FOREIGN KEY \("submission_id","paper_id"\).*"submissions"\("id","paper_id"\)/);
    assert.match(sql, /BEFORE UPDATE OR DELETE/); assert.match(sql, /BEFORE TRUNCATE/);
    assert.doesNotMatch(sql, /(?:^|;)\s*(?:DROP|DELETE|UPDATE|TRUNCATE)\s/im);
    assert.doesNotMatch(sql, /ALTER TABLE "(?:research_papers|submissions|submission_evaluations|repositories)"/);
});

function uiFixture(initial, response, children) {
    const slots = [], calls = []; let cursor = 0;
    const react = { useState(initial) { const i = cursor++; if (!(i in slots)) slots[i] = initial; return [slots[i], value => { slots[i] = value; }]; } };
    const exports = {}, Dialog = () => null;
    vm.runInNewContext(ts.transpileModule(fs.readFileSync('components/dashboard/academic-evaluation-results.tsx', 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, { exports, require(id) {
        if (id === 'react') return react;
        if (id === './research-dialog') return { default: Dialog };
        if (id === './navigation-icon') return { default: () => null };
        if (id.endsWith('.css')) return { default: {} };
        if (id === '@/lib/academic-results') return rules;
        if (id === '@/lib/actions/academic-result.action') return { recordAcademicResultAction: async input => { calls.push(input); return response; } };
        if (id !== 'react/jsx-runtime') throw Error('Unexpected UI dependency'); return require(id);
    } });
    function nodes(tree) { if (!tree || typeof tree !== 'object') return []; return Array.isArray(tree) ? tree.flatMap(nodes) : [tree, ...nodes(tree.props?.children)]; }
    const tree = () => { cursor = 0; return nodes(exports.default({ initial, submissionId: 12, children })); };
    return { tree, calls, dialog: () => tree().find(n => n.type === Dialog).props };
}
test('score completion UI retains exact defense identity and blocks repeat after an uncertain response', async () => {
    const f = fixture(); await f.service.record(base); const initial = (await f.service.read(1)).data;
    const ui = uiFixture(initial, { success: false, uncertain: true, message: 'Reload before retrying' });
    ui.tree().find(n => n.type === 'button').props.onClick();
    assert.equal(ui.tree().some(n => n.props.name === 'recommendation'), false);
    const form = new FormData(); form.set('score', '80'); form.set('remarks', 'Official score supplied'); form.set('submissionId', '999'); form.set('evaluationDate', '2027-01-01'); form.set('recommendation', 'Approved');
    await ui.dialog().action(form);
    assert.equal(ui.calls[0].submissionId, 11); assert.equal(ui.calls[0].evaluationDate, base.evaluationDate); assert.equal(ui.calls[0].recommendation, 'For Re-defense');
    assert.equal(ui.dialog().submitDisabled, true);
});
test('subsequent defense requires a fresh recommendation/score; archived projects expose only history', async () => {
    const f = fixture(); await f.service.record({ ...base, score: 80 }); const initial = (await f.service.read(1)).data;
    const ui = uiFixture(initial); ui.tree().find(n => n.type === 'button').props.onClick();
    ui.tree().find(n => n.props.name === 'kind').props.onChange({ target: { value: 'subsequent_defense' } });
    assert.equal(ui.tree().find(n => n.props.name === 'recommendation').props.defaultValue, '');
    assert.equal(ui.tree().find(n => n.props.name === 'score').props.defaultValue, '');
    assert(ui.tree().some(n => n.props.name === 'evaluationDate' && n.props.required));
    assert.equal(uiFixture({ ...initial, archived: true }).tree().some(n => n.type === 'button'), false);
});

test('current official result and decisions precede compact history without losing original result details', async () => {
    const f = fixture(); await f.service.record({ ...base, score: 80 }); const initial = (await f.service.read(1)).data;
    initial.results.push({ ...initial.current, id: 99, version: 0, score: 0, recorder: 'Original MRA', remarks: 'Original official remarks' });
    const decisions = { type: 'section', props: { 'data-decision-slot': true } };
    const tree = uiFixture(initial, undefined, decisions).tree();
    const slot = tree.findIndex(node => node.props['data-decision-slot']);
    assert(tree.findIndex(node => node.type === 'h3') < slot);
    const history = tree.findIndex(node => node.type === 'details' && node.props.children?.[0]?.props.children?.[0] === 'Academic result history (');
    assert(history > slot);
    assert(tree.some(node => node.props.children === 'Original official remarks'));
    assert(tree.some(node => Array.isArray(node.props.children) && node.props.children.includes('Original MRA')));
    assert(tree.some(node => Array.isArray(node.props.children) && node.props.children.includes('0.00 / 100')));
});
