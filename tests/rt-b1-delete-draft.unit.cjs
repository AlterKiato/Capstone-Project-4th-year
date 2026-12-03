/* eslint-disable @typescript-eslint/no-require-imports */
// Focused offline service/actual-repository transaction double and component SSR.
// No live database connection or academic record mutation.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm'), ts = require('typescript');
function load(file, mocks = {}) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: {
        module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
    } }).outputText, { exports, process, Date, Error, require(id) {
        if (Object.hasOwn(mocks, id)) return mocks[id];
        if (id === 'server-only') return {};
        if (id === '@/lib/research-tracker-activation') return { localTrackerActivationConfigured: () => false };
        if (/lib\/db|postgres|dotenv/.test(id)) throw Error('Live adapter forbidden');
        return require(id.startsWith('@/') ? path.resolve(id.slice(2)) : id);
    } });
    return exports;
}
function fixture(count = 2) {
    const { drizzle } = require('drizzle-orm/pg-proxy'), schema = require('../db/schema/index.ts');
    const stamp = '2026-12-03T00:00:00Z';
    const state = { actor: { userId: 5, roleId: 2 }, main: true, fail: '', rollbacks: 0, locks: 0, queries: [],
        templates: [{ id: 11, name: 'Synthetic revision', school_year: '2026-2027', lifecycle_state: 'Draft', revision: 3, created_at: stamp, updated_at: stamp }, { id: 12, lifecycle_state: 'Historical' }],
        requirements: [...Array.from({ length: count }, (_, i) => ({ id: 21 + i, template_id: 11, display_sequence: i })), { id: 30, template_id: 12 }],
        papers: [{ id: 90, milestone_template_id: 12 }], milestones: [{ id: 91, template_id: 12, template_requirement_id: 30 }], logs: [{ action: 'Earlier history' }] };
    function project(query, rows) {
        const fields = [...query.split(' from ')[0].matchAll(/"(\w+)"/g)].map(match => match[1]);
        return { rows: rows.map(row => fields.map(field => row[field] ?? null)) };
    }
    const db = drizzle(async (query, params) => {
        state.queries.push({ query, params });
        if (query.startsWith('set ')) return { rows: [] };
        if (query.startsWith('select ')) {
            if (query.includes('from "research_papers"')) return { rows: state.papers.filter(row => row.milestone_template_id === params[0]).map(row => [row.id]) };
            if (query.includes('from "research_milestones"')) return { rows: state.milestones.filter(row => row.template_id === params[0] || state.requirements.some(req => req.template_id === params[1] && req.id === row.template_requirement_id)).map(row => [row.id]) };
            if (query.includes('from "research_milestone_template_requirements"')) return project(query, state.requirements.filter(row => row.template_id === params[0]));
            if (query.includes('from "research_milestone_templates"')) { assert.match(query, /for update$/); return project(query, state.templates.filter(row => row.id === params[0])); }
        }
        if (query.startsWith('delete from "research_milestone_template_requirements"')) {
            state.requirements = state.requirements.filter(row => row.template_id !== params[0]);
            if (state.fail === 'children') throw Error('synthetic child/FK failure');
            return { rows: [] };
        }
        if (query.startsWith('delete from "research_milestone_templates"')) {
            assert.match(query, /"id" = \$1.*"revision" = \$2.*"lifecycle_state" = \$3/);
            assert.deepEqual(params, [11, 3, 'Draft']);
            if (state.fail === 'parent') return { rows: [] };
            state.templates = state.templates.filter(row => row.id !== params[0]); return { rows: [[11]] };
        }
        if (query.startsWith('insert into "activity_logs"')) {
            if (state.fail === 'audit') throw Error('synthetic audit failure');
            state.logs.push({ actor: params[0], action: params[1], description: params[2] }); return { rows: [] };
        }
        throw Error(`Unexpected query: ${query}`);
    }, { schema });
    db.transaction = async operation => {
        const before = structuredClone({ templates: state.templates, requirements: state.requirements, papers: state.papers, milestones: state.milestones, logs: state.logs });
        try { return await operation(db); }
        catch (error) { Object.assign(state, before); state.rollbacks++; throw error; }
    };
    const repository = load('lib/repositories/research-milestone-template.repository.ts', {
        '@/db/schema': schema, './research-supervision.repository': { lockCurrentMainAdviser: async () => { state.locks++; return state.main; } },
    }).createResearchMilestoneTemplateRepository(db);
    const service = load('lib/services/research-milestone-template.service.ts', {
        '@/lib/db': { db: {} }, '@/lib/auth/main-adviser': { getCurrentMainAdviser: async () => state.actor },
        '@/lib/repositories/research-milestone-template.repository': { createResearchMilestoneTemplateRepository: () => repository },
    }).createResearchMilestoneTemplateService(repository, async () => state.actor);
    return { state, repository, service, apply: patch => service.mutate({ operation: 'delete', templateId: 11, expectedRevision: 3, ...patch }) };
}
test('current Main deletes empty/populated Draft revisions atomically, preserving all other records and history', async () => {
    for (const count of [0, 2]) {
        const { state, apply } = fixture(count), papers = structuredClone(state.papers), milestones = structuredClone(state.milestones);
        const result = await apply(); assert.equal(result.success, true, result.message);
        assert.deepEqual(state.templates, [{ id: 12, lifecycle_state: 'Historical' }]);
        assert.deepEqual(state.requirements, [{ id: 30, template_id: 12 }]);
        assert.deepEqual(state.papers, papers); assert.deepEqual(state.milestones, milestones);
        assert.equal(state.logs[0].action, 'Earlier history'); assert.equal(state.logs[1].actor, 5);
        assert.equal(state.logs[1].action, 'Research Milestone Template Deleted');
        assert.match(state.logs[1].description, new RegExp(`template 11;.*Synthetic revision; 2026-2027; revision 3; ${count} requirements`));
        const writes = state.queries.filter(row => /^(delete|insert)/.test(row.query)).map(row => row.query);
        assert.match(writes[0], /delete from "research_milestone_template_requirements"/);
        assert.match(writes[1], /delete from "research_milestone_templates"/); assert.match(writes[2], /insert into "activity_logs"/);
        assert.equal(state.locks, 1);
    }
});
test('missing/wrong-role/lost Main authority, invalid payload and stale revision cannot delete', async () => {
    for (const actor of [null, { userId: 5, roleId: 1 }, { userId: 5, roleId: 3 }]) {
        const { state, apply } = fixture(); state.actor = actor; assert.equal((await apply()).success, false); assert.equal(state.locks, 0);
    }
    for (const mode of ['main', 'stale', 'extra', 'missing']) {
        const { state, apply } = fixture(); if (mode === 'main') state.main = false;
        const patch = mode === 'stale' ? { expectedRevision: 2 } : mode === 'extra' ? { lifecycleState: 'Draft' } : mode === 'missing' ? { templateId: 999 } : {};
        assert.equal((await apply(patch)).success, false);
        assert.equal(state.templates.length, 2); assert.equal(state.queries.some(row => /^(delete|insert)/.test(row.query)), false);
    }
});
test('Active/Historical and paper or either milestone-reference path are rejected without writes', async () => {
    for (const mode of ['Active', 'Historical', 'paper', 'milestone', 'requirement']) {
        const { state, apply } = fixture();
        if (['Active', 'Historical'].includes(mode)) state.templates[0].lifecycle_state = mode;
        if (mode === 'paper') state.papers.push({ id: 92, milestone_template_id: 11 });
        if (mode === 'milestone') state.milestones.push({ id: 93, template_id: 11 });
        if (mode === 'requirement') state.milestones.push({ id: 94, template_id: null, template_requirement_id: 21 });
        const result = await apply(); assert.equal(result.success, false); assert.match(result.message, /Only Draft|referenced/);
        assert.equal(state.templates.length, 2); assert.equal(state.requirements.length, 3);
        assert.equal(state.queries.some(row => /^(delete|insert)/.test(row.query)), false);
    }
});
test('child/FK failure, conditional parent failure and audit failure restore the entire deletion without retry', async () => {
    for (const fail of ['children', 'parent', 'audit']) {
        const { state, apply } = fixture(), before = structuredClone({ templates: state.templates, requirements: state.requirements, logs: state.logs });
        state.fail = fail; assert.equal((await apply()).success, false); assert.equal(state.rollbacks, 1); assert.equal(state.locks, 1);
        assert.deepEqual(state.templates, before.templates); assert.deepEqual(state.requirements, before.requirements); assert.deepEqual(state.logs, before.logs);
    }
    const { state, repository } = fixture();
    await assert.rejects(repository.withOwner(5, scope => scope.deleteDraft({ id: 11, lifecycleState: 'Active', revision: 3 })), /Only Draft/);
    assert.equal(state.queries.some(row => row.query.startsWith('delete ')), false);
});
test('Draft-only compact action uses named safe-cancel confirmation, server revision and clears selection on success', async () => {
    const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
    for (const lifecycleState of ['Draft', 'Active', 'Historical']) {
        const row = { id: 11, name: 'Synthetic revision', schoolYear: '2026-2027', lifecycleState, revision: 3, requirements: [] };
        const values = [{ rows: [row], selected: row, activationReady: false }, '', 2, 11, 0, false, lifecycleState === 'Draft' ? 'delete' : null, null];
        let index = 0, dialog, input;
        const hooks = { ...React, useId: () => 'fixture', useEffect() {}, useState: initial => {
            const position = index++; if (values[position] === undefined) values[position] = initial;
            return [values[position], value => { values[position] = typeof value === 'function' ? value(values[position]) : value; }];
        } };
        const Templates = load('components/dashboard/research-tracker-templates.tsx', {
            react: hooks, './research-dialog': { default: props => { dialog = props; return React.createElement('section', null, props.children); } },
            './research-tracker.module.css': { default: { deleteDraft: 'deleteDraft' } }, './reload-control': { default: () => null }, './navigation-icon': { default: () => null },
            './research-tracker-import': { default: () => null, TrackerWorkbookDownload: () => null },
            '@/lib/actions/research-milestone-template.action': { mutateResearchMilestoneTemplateAction: async value => { input = value; return { success: true }; } },
        }).default;
        const html = renderToStaticMarkup(React.createElement(Templates));
        assert.equal(html.includes('>Delete Draft</button>'), lifecycleState === 'Draft');
        if (lifecycleState !== 'Draft') continue;
        assert.match(html, /class="deleteDraft"/); assert.match(html, /Delete <strong>Synthetic revision<\/strong> \(2026-2027\)/);
        assert.equal(dialog.initialFocus, 'cancel'); assert.equal(dialog.cancelFirst, true); assert.equal(dialog.showCancel, true);
        await dialog.action(); assert.equal(JSON.stringify(input), JSON.stringify({ operation: 'delete', templateId: 11, expectedRevision: 3 }));
        dialog.onSuccess(); assert.equal(values[3], undefined); assert.equal(values[2], 1); assert.equal(values[0], null); assert.equal(values[6], null); assert.equal(values[4], 1);
    }
});
