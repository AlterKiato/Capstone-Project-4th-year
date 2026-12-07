/* eslint-disable @typescript-eslint/no-require-imports */
// Essential RT-OPT component/controller checks. Synthetic hooks/actions, no DB/browser.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm'), ts = require('typescript');
const React = require('react'), runtime = require('react/jsx-runtime'), { renderToStaticMarkup } = require('react-dom/server');
function harness(values = []) {
    const h = { values, refs: [], nodes: [], effects: [], cursor: 0, refCursor: 0, calls: [], dialog: null };
    h.react = { ...React, useId: () => 'fixture', useEffect: effect => h.effects.push(effect), useRef: value => h.refs[h.refCursor++] ??= { current: value },
        useState: initial => { const i = h.cursor++; if (!(i in h.values)) h.values[i] = typeof initial === 'function' ? initial() : initial;
            return [h.values[i], value => { h.values[i] = typeof value === 'function' ? value(h.values[i]) : value; }]; } };
    h.router = { push: (...args) => h.calls.push(['push', ...args]), replace: (...args) => h.calls.push(['replace', ...args]), refresh: () => h.calls.push(['refresh']) };
    h.render = (Component, props = {}) => { h.cursor = 0; h.refCursor = 0; h.nodes = []; h.effects = []; return renderToStaticMarkup(React.createElement(Component, props)); };
    h.load = (file, mocks = {}, globals = {}) => {
        const exports = {};
        vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText,
            { exports, process, console, URL, URLSearchParams, FormData, Error, Date, Event, ...globals, require(id) {
                if (Object.hasOwn(mocks, id)) return mocks[id];
                if (id === 'server-only') return {};
                if (id === 'react') return h.react;
                if (id === 'react/jsx-runtime') return { ...runtime, jsx: (type, props, key) => { h.nodes.push({ type, props }); return runtime.jsx(type, props, key); }, jsxs: (type, props, key) => { h.nodes.push({ type, props }); return runtime.jsxs(type, props, key); } };
                if (id.endsWith('.module.css')) return { default: new Proxy({}, { get: (_, key) => String(key) }) };
                if (id === 'next/link') return { default: ({ children, ...props }) => React.createElement('a', props, children) };
                if (id === 'next/navigation') return { useRouter: () => h.router, usePathname: () => '/dashboard/student/submissions', useSearchParams: () => new URLSearchParams() };
                if (id === './research-dialog') return { default: props => { h.dialog = props; return React.createElement('section', null, props.children); } };
                if (id === './research-navigation-guard' || id === './navigation-icon') return { default: () => null };
                if (id === './reload-control') return { default: () => null };
                if (id === './dashboard-skeleton') return { ProgressCardSkeleton: () => React.createElement('span', null, 'Loading progress'), TrackerTabSkeleton: () => null };
                if (id === './student-project-links') return { default: () => null };
                if (id === './verified-milestone-ring') return { default: () => React.createElement('span', null, 'Verified ring') };
                if (/lib\/db|postgres|dotenv/.test(id)) throw Error('Live adapter forbidden');
                return require(id.startsWith('@/') ? path.resolve(id.slice(2)) : id);
            } }); return exports;
    };
    const text = children => Array.isArray(children) ? children.map(text).join('') : typeof children === 'string' ? children : text(children?.props?.children ?? '');
    h.button = name => h.nodes.find(node => node.type === 'button' && (text(node.props.children) === name || node.props['aria-label'] === name));
    return h;
}
const stamp = '2026-12-03T03:00:00Z';
function milestone(patch = {}) { return { id: 7, paperId: 17, title: 'Topic approval', verificationType: 'manual', dueDate: '2026-12-10', baselineDueDate: '2026-12-10', effectiveDueDate: '2026-12-10', description: 'Details', completionCriteria: 'Criterion', submissionId: null, verifiedBy: null, verifiedAt: null, currentManualAttemptId: null, revision: 4, evidence: null, attempts: [], canMutate: true, ...patch }; }
function progress(rows, patch = {}) { return { paper: { id: 17, title: 'Authorized paper', groupName: 'Authorized group' }, today: '2026-12-03', milestones: rows, submissions: [], canManage: false, ...patch }; }
function controller(h, read = async () => ({ success: false }), mutate = async () => ({ success: true })) {
    return h.load('components/dashboard/research-progress.tsx', { '@/lib/actions/research-progress.action': { readResearchProgressAction: read, mutateResearchProgressAction: mutate } }).default;
}

test('Student compact rows retain returned feedback, deadlines, sequence and eligible explicit request', async () => {
    const returned = { id: 2, milestoneId: 7, state: 'Returned', returnReason: 'Clarify the topic', notes: 'Original request', requestedAt: stamp };
    const h = harness([progress([milestone({ attempts: [returned] })]), false, '', null, 0]);
    let input; const Component = controller(h, undefined, async value => { input = value; return { success: true }; });
    let html = h.render(Component, { paperId: 17, presentation: 'student' });
    assert.match(html, /Clarify the topic/); assert.match(html, /Next deadline/); assert.match(html, /Verified ring/); assert.doesNotMatch(html, /Original deadline/);
    h.button('Resubmit request').props.onClick(); h.render(Component, { paperId: 17, presentation: 'student', embedded: true });
    assert.equal(h.dialog.embedded, true); const form = new FormData(); form.set('notes', 'Revised request'); await h.dialog.action(form);
    assert.equal(JSON.stringify(input), JSON.stringify({ operation: 'request', paperId: 17, milestoneId: 7, expectedRevision: 4, notes: 'Revised request' }));
    const pending = milestone({ pendingAttempt: { id: 3, notes: 'Pending' } }); h.values[0] = progress([pending]); h.values[3] = null;
    html = h.render(Component, { paperId: 17, presentation: 'student', quick: true }); assert.equal(h.button('Request verification'), undefined); assert.doesNotMatch(html, /Verification history|Verified ring/);
});

test('completed manuscript hides request actions but retains explicit replacement warning; unconfigured is distinct', async () => {
    const evidence = { id: 9, paperId: 17, version: 'v1', status: 'Approved' };
    const h = harness([progress([milestone({ verificationType: 'manuscript', submissionId: 9, evidence, verifiedBy: 5, verifiedAt: stamp })], { submissions: [evidence, { ...evidence, id: 10, version: 'v2' }] }), false, '', null, 0]);
    const Component = controller(h); let html = h.render(Component, { paperId: 17, presentation: 'student' });
    assert.match(html, /Completed/); assert.equal(h.button('Request verification'), undefined);
    h.button('Replace evidence for Topic approval').props.onClick(); html = h.render(Component, { paperId: 17, presentation: 'student', embedded: true });
    assert.match(html, /replacing this evidence clears completion/); assert.equal(h.nodes.find(node => node.type === 'input' && node.props.name === 'confirmReplacement').props.required, true);
    h.values[0] = progress([]); h.values[3] = null; html = h.render(Component, { paperId: 17, presentation: 'student' });
    assert.match(html, /Milestones are not configured/); assert.doesNotMatch(html, /Verified ring/);
});

test('targeted Main view fetches current scoped detail and uses its revision/attempt, never queue data', async () => {
    const h = harness(), reads = [], writes = [];
    const Component = controller(h, async input => { reads.push(input); return { success: true, data: progress([milestone({ revision: 12, pendingAttempt: { id: 22, revision: 3, notes: 'Fresh notes' } }), milestone({ id: 8, title: 'Other requirement' })], { canManage: true }) }; }, async input => { writes.push(input); return { success: false, message: 'This milestone changed. Reload.' }; });
    h.render(Component, { paperId: 17, targetMilestoneId: 7, embedded: true }); h.effects.forEach(effect => effect()); await Promise.resolve(); await Promise.resolve();
    const html = h.render(Component, { paperId: 17, targetMilestoneId: 7, embedded: true });
    assert.equal(JSON.stringify(reads), JSON.stringify([{ paperId: 17 }])); assert.match(html, /Authorized paper/); assert.match(html, /Fresh notes/); assert.doesNotMatch(html, /Other requirement/);
    h.button('Return request').props.onClick(); h.render(Component, { paperId: 17, targetMilestoneId: 7, embedded: true });
    const form = new FormData(); form.set('reason', 'Needs clarification'); const result = await h.dialog.action(form);
    assert.equal(result.success, false); assert.equal(writes[0].expectedRevision, 12); assert.equal(writes[0].attemptId, 22); assert.equal(writes[0].expectedAttemptRevision, 3);
    h.values[3] = null; const missing = h.render(Component, { paperId: 17, targetMilestoneId: 999, embedded: true });
    assert.match(missing, /milestone is unavailable/); assert.equal(h.button('Verify completion'), undefined);
});

test('quick panel reuses exact selected paper controller, closes with draft guard and restores opener focus', () => {
    const h = harness(); let sheet, panel, closed = 0, guarded = 0, focused = 0, fallbackPresent = true;
    const Component = h.load('components/dashboard/quick-milestone-panel.tsx', {
        '@/components/ui/sheet': { default: props => { sheet = props; return React.createElement('aside', null, props.children); } },
        './research-progress': { default: props => { panel = props; return null; } },
        '@/lib/utils/research-navigation': { confirmResearchNavigation: () => { guarded++; return false; } },
    }, { document: { querySelector: () => fallbackPresent ? { focus() { focused++; } } : null, getElementById: () => ({ focus() { focused += 100; } }) } }).default;
    const html = h.render(Component, { paper: { id: 17, title: 'Selected paper' }, onClose() { closed++; } });
    assert.equal(panel.paperId, 17); assert.equal(panel.quick, true); assert.equal(panel.embedded, true); assert.equal(sheet.variant, 'context');
    assert.match(html, /tracker\?paper=17/); h.refs[0].current = {}; sheet.onOpenChange(false); assert.equal(guarded, 1); assert.equal(closed, 0);
    sheet.onCloseAutoFocus({ preventDefault() {} }); assert.equal(focused, 1);
    const opener = { isConnected: true, disabled: false, focus() { focused += 10; } };
    h.render(Component, { paper: { id: 17, title: 'Selected paper' }, opener, onClose() {} });
    sheet.onCloseAutoFocus({ preventDefault() {} }); assert.equal(focused, 11);
    opener.isConnected = false; sheet.onCloseAutoFocus({ preventDefault() {} }); assert.equal(focused, 12);
    fallbackPresent = false; sheet.onCloseAutoFocus({ preventDefault() {} }); assert.equal(focused, 112);
});

test('template count SQL preserves outer correlation and yields different per-template totals offline', async () => {
    const { drizzle } = require('drizzle-orm/pg-proxy'), { sql } = require('drizzle-orm'), { DatabaseSync } = require('node:sqlite');
    const schema = require('../db/schema/index.ts');
    let expression;
    const tx = { select(fields) {
        if (fields.requirementCount) expression = fields.requirementCount;
        const query = { from: () => query, where: () => query, orderBy: () => query, limit: () => query, offset: () => query,
            then: (resolve, reject) => Promise.resolve(fields.requirementCount ? [] : [{ id: 5 }]).then(resolve, reject) };
        return query;
    } };
    const h = harness();
    const { createResearchMilestoneTemplateRepository } = h.load('lib/repositories/research-milestone-template.repository.ts', {
        '@/db/schema': schema, './research-supervision.repository': { currentMainAdviserPredicate: () => sql`true` }, '@/lib/research-tracker-activation': {},
    });
    await createResearchMilestoneTemplateRepository({ transaction: run => run(tx) }).list(5, 1);
    const db = drizzle(() => { throw Error('No database execution'); });
    const generated = db.select({ id: schema.researchMilestoneTemplates.id, requirementCount: expression.as('requirementCount') }).from(schema.researchMilestoneTemplates).toSQL();
    assert.match(generated.sql, /"research_milestone_template_requirements"\."template_id" = "research_milestone_templates"\."id"/);
    const fixture = new DatabaseSync(':memory:');
    try {
        fixture.exec('CREATE TABLE research_milestone_templates (id INTEGER PRIMARY KEY); CREATE TABLE research_milestone_template_requirements (id INTEGER PRIMARY KEY, template_id INTEGER); INSERT INTO research_milestone_templates VALUES (1),(2),(3)');
        const insert = fixture.prepare('INSERT INTO research_milestone_template_requirements VALUES (?, ?)');
        for (let id = 1; id <= 8; id++) insert.run(id, id <= 2 ? 2 : 3);
        assert.deepEqual(fixture.prepare(generated.sql).all().map(row => [row.id, row.requirementCount]), [[1, 0], [2, 2], [3, 6]]);
    } finally { fixture.close(); }
});

test('import Back restores upload focus without clearing the selected file or metadata', () => {
    const file = new File(['synthetic'], 'chosen.xlsx');
    const h = harness([file, { confirmationToken: null, rows: [], mode: 'create', name: 'Template', schoolYear: '2026-2027' }, 'preview', false, false, '', 'Template', '2026-2027', false]);
    const Import = h.load('components/dashboard/research-tracker-import.tsx', { '@/lib/actions/research-tracker-import.actions': {} }).default;
    h.render(Import, { onClose() {}, onSaved() {} });
    let focused = 0; h.refs[2].current = { querySelector: () => ({ focus() { focused++; } }) };
    h.dialog.footerControls.props.onClick(); h.render(Import, { onClose() {}, onSaved() {} }); h.effects.forEach(run => run());
    assert.equal(focused, 1); assert.equal(h.values[0], file); assert.equal(h.values[6], 'Template'); assert.equal(h.values[7], '2026-2027');
    assert.equal(h.values[1], null); assert.equal(h.values[2], 'select');
});

test('Student academic status is contained in a collapsed disclosure with its content preserved', () => {
    const h = harness();
    const Status = h.load('components/dashboard/student-academic-status.tsx', {
        '@/lib/actions/academic-presentation.action': { readAcademicPresentationAction: async () => { throw Error('Unexpected read'); } },
        './academic-status-summary': { default: ({ data }) => React.createElement('section', null, `Academic summary for ${data.project.id}`) },
    }).default;
    let html = h.render(Status, { paperId: 17 });
    assert.match(html, /<details class="disclosure">/);
    assert.match(html, /<summary>View academic status<\/summary>/);
    assert.match(html, /Loading academic status/);
    assert.doesNotMatch(html, /<details[^>]* open/);
    h.values[0] = { paperId: 17, data: { project: { id: 17 } } };
    html = h.render(Status, { paperId: 17 });
    assert.match(html, /Academic summary for 17/);
    assert.doesNotMatch(html, /<details[^>]* open/);
});

function student(h, extra = {}, globals = {}) {
    return h.load('components/dashboard/student-research.tsx', {
        './quick-milestone-panel': { default: props => { h.panel = props; return null; } },
        './revision-checklist': { default: () => null }, './submission-upload-dialog': { default: props => { h.upload = props; return null; } },
        './student-feedback-dialog': { default: () => null }, './student-evaluation-dialog': { default: () => null },
        './student-active-project-memory': { default: () => null }, './student-academic-status': { default: () => null },
        '@/lib/hooks/use-student-active-project': { useStudentActiveProject: () => ({ switching: false, switchProject: async (id, navigate) => { h.calls.push(['remember', id]); navigate(); } }) },
        '@/lib/hooks/use-research-location': { useResearchLocation: () => h.location ?? '', replaceResearchUrl: update => { const url = new URL(h.location); update(url); h.location = url.href; } },
        '@/app/dashboard/student/submissions/DownloadSubmissionButton': { default: () => null },
        '@/lib/actions/student-research.action': { createStudentResearchAction: async () => { throw Error('Unexpected create'); } },
        ...extra,
    }, globals).default;
}
const workspace = { groups: [{ id: 1 }], projects: [{ id: 17, groupId: 1, title: 'Authorized paper', status: 'Draft', abstract: 'Synthetic abstract' }], submissions: [] };
test('Submissions has no Progress reader; optional post-submission shortcut opens the same selected-paper panel', () => {
    const h = harness(['', false, null, 'upload', null, undefined, { paperId: 17, attempt: 0 }, false, 17, undefined, { history: true, revisions: false }]);
    const Component = student(h), props = { studentId: 3, workspace, target: { project: '17' }, capabilities: { 1: { canSubmit: true, leaderPresent: true } } };
    let html = h.render(Component, props); assert.doesNotMatch(html, /research-progress-tab|>Progress<|Loading research progress/); assert.ok(h.button('Milestones')); assert.equal(h.panel, undefined);
    h.upload.onSuccess(); assert.equal(h.values[3], null); assert.equal(h.values[5], 17); assert.deepEqual(h.calls, [['refresh']]);
    html = h.render(Component, props); assert.match(html, /View milestones/); const opener = { isConnected: true, disabled: false };
    h.button('View milestones').props.onClick({ currentTarget: opener }); h.render(Component, props); assert.equal(h.panel.opener, opener);
    const toolbarOpener = { isConnected: true, disabled: false };
    h.button('Milestones').props.onClick({ currentTarget: toolbarOpener }); h.render(Component, props); assert.equal(h.panel.opener, toolbarOpener);
    assert.equal(h.nodes.find(node => node.type === 'h2' && node.props.id === 'project-heading').props.tabIndex, -1);
    assert.equal(h.panel.paper.id, 17); assert.equal(h.upload.onSuccess !== undefined, true);
});

test('legacy Progress hash routes the resolved authorized project to Tracker; project changes update URL', async () => {
    const h = harness(); h.location = 'https://local.invalid/dashboard/student/submissions?project=17#research-progress';
    const Component = student(h, { '@/lib/utils/research-navigation': { confirmResearchNavigation: () => true } }, { requestAnimationFrame: fn => { fn(); return 1; }, cancelAnimationFrame() {} });
    const props = { workspace, target: { project: '17' } }; h.render(Component, props); h.effects.forEach(effect => effect());
    assert.equal(h.calls[0][1], '/dashboard/student/tracker?paper=17');
    const selector = h.nodes.find(node => node.type === 'select' && node.props.id === 'research-project');
    // Guard and authorized choices are supplied by the actual parent workspace.
    assert.ok(selector);
    h.calls.length = 0;
    await selector.props.onChange({ target: { value: '999' } }); assert.deepEqual(h.calls, [], 'Foreign project selection never reaches preference or routing');
    await selector.props.onChange({ target: { value: '17' } });
    assert.deepEqual(structuredClone(h.calls), [['remember', 17], ['push', '/dashboard/student/submissions?project=17', { scroll: false }]]);
});

test('Main compact table and targeted queue URLs preserve filters and reset view pagination', () => {
    const data = { summary: { configured: 6, verified: 1, awaiting: 1, overdue: 0, papers: 1, unconfigured: 0 }, papers: [{ id: 17, title: 'Authorized paper', groupName: 'Group', schoolYear: '2026-2027', configured: 6, verified: 1, overdue: 0, awaiting: 1 }], queue: [{ id: 7, paperId: 17, title: 'Topic approval', paperTitle: 'Authorized paper', verificationType: 'manual' }], hasMore: false };
    const query = { page: 3, schoolYear: '2026-2027', strand: 'STEM', section: 'A', archived: false }, h = harness(['overview', query, data, '', undefined, 0, false]);
    const Component = h.load('components/dashboard/research-tracker.tsx', { './research-progress': { default: () => null }, './research-tracker-templates': { default: () => null }, './tracker-progress-dialog': { default: () => null }, './main-research-progress': { default: () => null }, '@/lib/actions/research-tracker.action': {} }).default;
    let html = h.render(Component, { main: true }); assert.match(html, /<table/); assert.match(html, /1\/6/);
    h.button('Verification queue').props.onClick(); let url = new URL(h.calls.at(-1)[1], 'https://local.invalid'); assert.equal(url.searchParams.get('page'), '1'); assert.equal(url.searchParams.get('strand'), 'STEM');
    h.values[0] = 'queue'; html = h.render(Component, { main: true }); assert.doesNotMatch(html, /<table/); assert.match(html, /1 awaiting verification/);
    h.button('Review Topic approval').props.onClick(); url = new URL(h.calls.at(-1)[1], 'https://local.invalid');
    assert.equal(url.searchParams.get('paper'), '17'); assert.equal(url.searchParams.get('milestone'), '7'); assert.equal(url.searchParams.get('page'), '3');
    h.values[2] = { ...data, queue: [] }; h.render(Component, { main: true }); h.effects.at(-1)(); assert.match(h.calls.at(-1)[1], /page=2/);
});

test('template import/revision select their returned Draft ID; replacement/activation/delete remain explicit', async () => {
    const row = { id: 2, name: 'Template', schoolYear: '2026-2027', lifecycleState: 'Historical', revision: 1, requirements: [], requirementCount: 0 };
    const h = harness([{ rows: [row], selected: row, activationReady: false }, '', 1, 2, 0, false, 'revise', null]); let importer;
    const Component = h.load('components/dashboard/research-tracker-templates.tsx', { './research-tracker-import': { default: props => { importer = props; return null; }, TrackerWorkbookDownload: () => null }, '@/lib/actions/research-milestone-template.action': { mutateResearchMilestoneTemplateAction: async () => ({ success: true, data: { id: 99 } }) } }).default;
    const html = h.render(Component); assert.match(html, /Historical/); assert.doesNotMatch(html, />Delete Draft</);
    await h.dialog.action(); assert.equal(h.values[3], 99);
    h.values[6] = null; h.values[7] = 'create'; h.render(Component); importer.onSaved(100); assert.equal(h.values[3], 100);
});

test('navigation guard blocks pending/declined dirty navigation and accepts only local Tracker returns', () => {
    const h = harness(); let alert = 0;
    const { confirmResearchNavigation } = h.load('lib/utils/research-navigation.ts', {}, { window: { alert() { alert++; }, confirm: () => false } });
    assert.equal(confirmResearchNavigation({ querySelector: selector => selector.includes('pending') ? {} : null }), false); assert.equal(alert, 1);
    assert.equal(confirmResearchNavigation({ querySelector: selector => selector.includes('dirty') ? {} : null }), false);
    assert.equal(confirmResearchNavigation({ querySelector: () => null }), true);
    const { safeTrackerReturn, trackerHref } = h.load('lib/utils/tracker-navigation.ts');
    assert.equal(safeTrackerReturn('https://evil.invalid/dashboard/adviser/tracker'), undefined); assert.equal(safeTrackerReturn('//evil.invalid'), undefined);
    assert.equal(safeTrackerReturn('/dashboard/adviser/tracker?view=queue&page=2&paper=17&milestone=7'), '/dashboard/adviser/tracker?view=queue&page=2&paper=17&milestone=7');
    assert.equal(trackerHref({ view: 'queue', page: 1, archived: false }), '/dashboard/adviser/tracker?view=queue&page=1');
});

test('embedded shared form retains dirty cancel protection, pending marker and uncertain response without another dialog', async () => {
    const h = harness(), current = { dataset: {} }; let closed = 0, saved = 0;
    const Component = h.load('components/dashboard/research-dialog.tsx', {}, {
        window: { confirm: () => false }, FormData: class { constructor(form) { assert.equal(form, current); } },
    }).default;
    const props = { embedded: true, title: 'Request verification', children: React.createElement('textarea', { name: 'notes' }), showCancel: true, submitLabel: 'Save', onClose() { closed++; }, onSuccess() { saved++; },
        action: async () => { assert.equal(current.dataset.researchPending, 'true'); return { success: false, message: 'Outcome uncertain. Reload before retrying.' }; } };
    let html = h.render(Component, props); assert.doesNotMatch(html, /<dialog/);
    h.refs[1].current = current;
    const form = h.nodes.find(node => node.type === 'form'); form.props.onChange();
    assert.equal(current.dataset.researchDirty, 'true'); h.button('Cancel').props.onClick(); assert.equal(closed, 0);
    await form.props.onSubmit({ preventDefault() {}, currentTarget: current });
    assert.equal(current.dataset.researchPending, 'false'); assert.equal(saved, 0); assert.equal(current.dataset.researchDirty, 'true');
    html = h.render(Component, props); assert.match(html, /Outcome uncertain/);
});

test('Back/Forward interception keeps a rejected dirty document and allows ordinary clean traversal', () => {
    const h = harness(), handlers = {}, calls = []; let dirty = true;
    const window = { location: { href: 'https://local.invalid/dashboard/student/submissions?project=17', assign: url => calls.push(['assign', url]) },
        history: { state: { __NA: true },
            pushState(state, unused, url) { this.state = state; window.location.href = url; calls.push(['push', state, unused, url]); },
            replaceState(state) { this.state = state; }, go: delta => calls.push(['go', delta]) },
        dispatchEvent: event => { calls.push(['event', event.type]); return true; },
        addEventListener: (name, fn) => { handlers[name] = fn; }, removeEventListener: name => { delete handlers[name]; } };
    const Component = h.load('components/dashboard/research-navigation-guard.tsx', { '@/lib/utils/research-navigation': { confirmResearchNavigation: () => false } }, {
        window, document: { querySelector: () => dirty ? {} : null, addEventListener() {}, removeEventListener() {} },
    }).default;
    h.render(Component); const cleanups = h.effects.map(effect => effect());
    const first = window.history.state;
    window.history.pushState({ __NA: true }, '', 'https://local.invalid/dashboard/student/submissions?project=18');
    const second = window.history.state;
    assert.equal(first.__NA, true); assert.equal(second.__NA, true);
    calls.length = 0;
    handlers.popstate({ state: first, stopImmediatePropagation: () => calls.push(['stopped']) });
    assert.deepEqual(calls, [['stopped'], ['go', 1]], 'Rejected Back restores the existing entry without destroying Forward history');
    handlers.popstate({ state: second }); // Browser's restoration event must not prompt or restore again.
    assert.equal(calls.filter(call => call[0] === 'go').length, 1);
    calls.length = 0; dirty = false;
    for (const state of [first, second]) handlers.popstate({ state, stopImmediatePropagation: () => calls.push(['stopped']) });
    assert.equal(calls.filter(call => ['go', 'push', 'assign', 'stopped'].includes(call[0])).length, 0);
    cleanups.forEach(cleanup => cleanup()); assert.equal(handlers.popstate, undefined);
});
