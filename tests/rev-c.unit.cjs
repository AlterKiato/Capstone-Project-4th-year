/* eslint-disable @typescript-eslint/no-require-imports */
// Focused offline UI/action checks; no live adapters, provider calls or database fixtures.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), ts = require('typescript');
const view = require('../lib/adviser-revision-view.ts');
const clock = '2026-12-04T04:00:00Z';
const response = { id: 1, actionTaken: 'Revised sampling', revision: 2, createdBy: 3, updatedBy: 4,
    creatorName: 'Original author', editorName: 'Latest editor', createdAt: clock, updatedAt: clock, frozenBySubmissionId: 8 };
const cycle = { feedbackId: 5, submissionId: 7, version: 'v1', createdAt: clock, editable: false, items: [
    { id: 11, position: 0, correction: 'Explain sampling', reference: 'Page 3', officialResponse: response, responses: [
        { studentId: 3, studentName: 'Legacy author', actionTaken: 'Historical sampling', revision: 1, updatedAt: clock, frozenBySubmissionId: 8 }] },
    { id: 12, position: 1, correction: 'Explain citations', reference: '', officialResponse: { ...response, id: 2, frozenBySubmissionId: 9 }, responses: [] },
] };
const data = { canManage: true, cycles: [cycle], frozenResponses: [], gate: {} };
const settle = () => new Promise(resolve => setImmediate(resolve));

function load(file, mocks = {}, globals = {}) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText,
        { ...globals, exports, Date, FormData, console, require(id) {
            if (Object.hasOwn(mocks, id)) return mocks[id];
            if (id === 'server-only' || id.endsWith('.css')) return { default: {} };
            if (/lib\/db|dotenv|^postgres$/.test(id)) throw Error('Live adapter forbidden');
            return require(id.startsWith('@/') ? path.resolve(id.slice(2)) : id);
        } });
    return exports;
}
function ui(file, mocks, globals = {}, exportName = 'default') {
    let cursor = 0; const slots = [], effects = [];
    const react = { useCallback: fn => fn, useId: () => 'fixture', useState(initial) { const i = cursor++; if (!(i in slots)) slots[i] = initial; return [slots[i], value => { slots[i] = typeof value === 'function' ? value(slots[i]) : value; }]; },
        useRef(value) { return slots[cursor++] ??= { current: value }; },
        useEffect(effect, deps) { const i = cursor++; if (!slots[i] || !deps || deps.some((value, index) => value !== slots[i].deps?.[index])) {
            slots[i]?.cleanup?.(); effects.push(() => { slots[i] = { deps, cleanup: effect() }; });
        } } };
    const component = load(file, { react, ...mocks }, globals)[exportName];
    return props => { cursor = 0; let tree = component(props); if (typeof tree.type === 'function') tree = tree.type(tree.props); effects.splice(0).forEach(effect => effect()); return tree; };
}
function nodes(tree) { if (!tree || typeof tree !== 'object') return []; if (Array.isArray(tree)) return tree.flatMap(nodes); return [tree, ...nodes(tree.props?.children)]; }
const text = tree => { if (tree == null || typeof tree === 'boolean') return ''; if (Array.isArray(tree)) return tree.map(text).join(' '); return typeof tree === 'object' ? text(tree.props?.children) : String(tree); };

test('submitted context uses exact frozen identity, preserves attribution/history and never infers a legacy official answer', () => {
    const before = JSON.stringify(data), rows = view.adviserRevisionRows(data, 8, 'submitted');
    assert.equal(rows.length, 1); assert.equal(rows[0].item.officialResponse.editorName, 'Latest editor');
    assert.equal(view.adviserRevisionRows(data, 9, 'submitted')[0].item.id, 12);
    assert.equal(view.adviserRevisionRows(data, 8, 'current').length, 0);
    assert.equal(view.adviserRevisionRows(data, 7, 'current').length, 2);
    assert.equal(view.adviserRevisionRows({ ...data, canManage: false }, 8, 'history').length, 0);
    const legacy = structuredClone(data); legacy.cycles[0].items[0].officialResponse = null;
    const row = view.adviserRevisionRows(legacy, 8, 'submitted')[0];
    assert.equal(row.item.officialResponse, null); assert.equal(row.item.responses[0].studentName, 'Legacy author');
    assert.equal(view.filterAdviserRevisions([row], 'HISTORICAL', 'unanswered').length, 1);
    assert.equal(JSON.stringify(data), before);
});

test('Adviser revision UI scopes/searches read-only responses, retries failed reads and removes revoked-authority data', async () => {
    let result = { success: true, data }, calls = [];
    const render = ui('app/dashboard/adviser/submissions/AdviserRevisionReview.tsx', {
        'next/link': { default() {} }, '@/components/dashboard/reload-control': { default() {} },
        '@/lib/actions/revision.action': { readRevisionsAction: async input => { calls.push(input); return result; } },
        '@/lib/adviser-revision-view': view,
    });
    const props = { paperId: 1, submissionId: 8, version: 'v2', versions: [{ id: 7, version: 'v1' }, { id: 8, version: 'v2' }] };
    const tree = () => render(props); tree(); await settle();
    assert.match(text(tree()), /Submitted \/ Frozen/); assert.match(text(tree()), /Frozen with v2/);
    assert.match(text(tree()), /Original author/); assert.match(text(tree()), /Latest editor/);
    assert.equal(nodes(tree()).some(node => node.type === 'textarea'), false);
    nodes(tree()).find(node => node.props.name === 'revisionSearch').props.onChange({ target: { value: 'citations' } });
    assert.match(text(tree()), /No corrections match/);
    nodes(tree()).find(node => node.props.name === 'revisionContext').props.onChange({ target: { value: 'history' } });
    assert.match(text(tree()), /Explain citations/);
    const reload = () => nodes(tree()).find(node => node.props.label === 'Check latest revision responses').props.onClick();
    result = { success: false, message: 'Synthetic read failure' }; reload(); tree(); await settle();
    assert.match(text(tree()), /Synthetic read failure/); assert.doesNotMatch(text(tree()), /Explain citations/);
    result = { success: true, data: { ...data, canManage: false } }; reload(); tree(); await settle();
    assert.match(text(tree()), /unavailable/); assert.doesNotMatch(text(tree()), /Explain sampling/);
    assert(calls.every(input => input.paperId === 1 && !('actorId' in input)));
});

test('official decision action distinguishes unconfirmed writes from validation failures and keeps correction payload intact', async () => {
    let mode = 'throw', calls = [], refreshed = [];
    const action = load('lib/actions/adviser-feedback.action.ts', {
        '@/lib/push/request': { requestResearchPush: () => () => {} },
        '@/lib/auth/authorization': { requireRole: async () => ({ userId: 1 }) },
        'next/cache': { revalidatePath: value => refreshed.push(value) },
        '@/lib/services/adviser-feedback.service': { createAdviserFeedback: async (...input) => { calls.push(input); if (mode === 'throw') throw Error('Unconfirmed'); return { success: true, message: 'Recorded' }; } },
    }).createAdviserFeedbackAction;
    const form = new FormData(); form.set('submissionId', '8'); form.set('comments', 'Official feedback'); form.set('decision', 'Revision Required');
    form.set('revisionItems', JSON.stringify([{ correction: 'New version correction', reference: 'Page 4' }]));
    assert.equal((await action(form)).kind, 'uncertain'); assert.equal(refreshed.length, 0); assert.equal(calls.length, 1);
    form.set('revisionItems', '{'); const failed = await action(form); assert.equal(failed.success, false); assert.equal(failed.kind, undefined); assert.equal(calls.length, 1);
    form.set('revisionItems', JSON.stringify([{ correction: 'New version correction', reference: 'Page 4' }])); mode = 'success';
    assert.equal((await action(form)).success, true); assert.equal(calls[1][5][0].correction, 'New version correction');
    assert(refreshed.includes('/dashboard/adviser/submissions/8'));
});

test('Revisions directly authors requirements without a duplicated response inspector and closes authoring after a decision', () => {
    const empty = { default() {} }, Inspector = () => null;
    const render = ui('app/dashboard/adviser/submissions/ReviewTabs.tsx', {
        '@/components/dashboard/main-delegation-panel': empty, './AdviserRevisionReview': { default: Inspector },
        './RevisionDraft': { RevisionDraftEditor() {} }, '@/components/dashboard/navigation-icon': empty,
    });
    const props = { submissionId: 8, version: 'v2', editable: true };
    let tree = nodes(render(props));
    tree.find(node => node.props.role === 'tab' && text(node) === ' Revisions').props.onClick();
    tree = nodes(render(props));
    assert(tree.some(node => typeof node.props.onReview === 'function'));
    assert.equal(tree.some(node => node.type === Inspector), false);
    props.editable = false; tree = nodes(render(props));
    assert.equal(tree.some(node => typeof node.props.onReview === 'function'), false);
    assert(text(render(props)).includes('Under Review'));
});

test('academic tab keeps its server slot mounted, preserves tab switching and limits historical UI to Main', () => {
    const empty = { default() {} }, history = { default() {} };
    const render = ui('app/dashboard/adviser/submissions/ReviewTabs.tsx', {
        '@/components/dashboard/main-delegation-panel': history, './AdviserRevisionReview': empty,
        './RevisionDraft': { RevisionDraftEditor() {} }, '@/components/dashboard/navigation-icon': empty,
    });
    const academic = { type: 'section', props: { children: 'Authorized academic presentation' } };
    const props = { paperId: 1, submissionId: 8, version: 'v2', versions: [], editable: true, academicCompletion: academic, showHistory: true };
    let tree = nodes(render(props));
    assert.deepEqual(tree.filter(node => node.props.role === 'tab').map(node => text(node).trim()), ['Review', 'Revisions', 'Academic Completion']);
    assert.equal(tree.find(node => node.props['data-review-view'] === 'academic').props.hidden, true);
    assert.equal(tree.filter(node => node === academic).length, 1);
    assert(tree.some(node => node.type === history.default));
    tree.find(node => node.props.role === 'tab' && text(node).trim() === 'Academic Completion').props.onClick();
    tree = nodes(render(props));
    assert.equal(tree.find(node => node.props['data-review-view'] === 'academic').props.hidden, false);
    tree.find(node => node.props.role === 'tab' && text(node).trim() === 'Review').props.onClick();
    props.showHistory = false;
    tree = nodes(render(props));
    assert.equal(tree.filter(node => node === academic).length, 1);
    assert.equal(tree.some(node => node.type === history.default), false);
    assert.equal(tree.filter(node => node.props.role === 'tab').length, 3);
});

test('unconfirmed Adviser decisions retain drafts and disable resubmission; known failures remain editable', async () => {
    for (const outcome of ['uncertain', 'throw', 'validation']) {
        let calls = 0;
        const revisions = { items: [], setItems() {}, setLocked() {} }, draft = { setDirty() {}, setPending() {}, registerConfirmationCancel: () => () => {} };
        const empty = { default() {} };
        const render = ui('app/dashboard/adviser/submissions/FeedbackForm.tsx', {
            'next/navigation': { useRouter: () => ({ refresh() {} }) },
            '@/lib/actions/adviser-feedback.action': { createAdviserFeedbackAction: async () => { calls++; if (outcome === 'throw') throw Error('Transport'); return { success: false, kind: outcome, message: 'Synthetic decision result' }; } },
            '@/lib/utils/review-confirmation': { createReviewConfirmation: value => value, matchesReviewConfirmation: () => true },
            './ReviewDraftBoundary': { useReviewDraft: () => draft, useReviewDraftStatus: () => ({ dirty: true, session: 1 }) },
            './FeedbackEditor': empty, '@/components/feedback-content': empty, './UnsavedFeedbackToast': empty,
            './OfficialFeedbackDraft': { useOfficialFeedbackDraft: () => ({ register() {} }) },
            './RevisionDraft': { useRevisionDraft: () => revisions }, '@/components/dashboard/context-help': empty, '@/components/dashboard/navigation-icon': empty,
            '@/components/dashboard/submission-evaluation': { ...empty, EvaluationConfirmation() {}, useSubmissionEvaluation: () => ({ assignment: {}, assessments: [], draft: {}, busy: false }) },
            '@/lib/submission-evaluation': { assessEvaluation() {} },
        });
        const tree = () => render({ submissionId: 8 }); tree();
        nodes(tree()).find(node => typeof node.props.onChange === 'function' && node.props.onError).props.onChange('Retained official feedback');
        const submit = () => tree().props.onSubmit({ preventDefault() {}, currentTarget: { reportValidity: () => true } });
        submit(); nodes(tree()).find(node => node.type === 'button' && text(node).includes('Confirm &')).props.onClick(); await settle();
        assert.equal(calls, 1);
        assert.equal(nodes(tree()).find(node => node.props.onError).props.value, 'Retained official feedback');
        if (outcome !== 'validation') {
            assert.match(text(tree()), /Further decisions are paused/);
            assert.equal(nodes(tree()).find(node => node.props.onError).props.disabled, true);
            submit(); assert.equal(calls, 1);
        } else assert.equal(nodes(tree()).find(node => node.props.onError).props.disabled, false);
    }
});

test('floating revision launcher lazily binds the exact manuscript and restores focus without initial browser markup', () => {
    const empty = { default() {} }, Inspector = () => null;
    const render = ui('app/dashboard/adviser/submissions/FloatingRevisionReview.tsx', {
        'react-dom': { createPortal: tree => tree }, './AdviserRevisionReview': { default: Inspector }, '@/components/dashboard/navigation-icon': empty,
    });
    const props = { paperId: 1, submissionId: 8, version: 'v1', versions: [{ id: 8, version: 'v1' }, { id: 9, version: 'v2' }] };
    let tree = nodes(render(props)); const button = tree.find(node => node.type === 'button');
    let restored = 0; button.props.ref.current = { focus() { restored++; } };
    assert.equal(tree.some(node => node.type === Inspector), false);
    button.props.onClick(); tree = nodes(render(props));
    const inspector = tree.find(node => node.type === Inspector);
    assert.equal(inspector.props.submissionId, 8); assert.equal(inspector.props.version, 'v1');
    tree.find(node => typeof node.props.onClose === 'function').props.onClose();
    assert.equal(restored, 1); assert.equal(nodes(render(props)).some(node => node.type === Inspector), false);
    nodes(render(props)).find(node => node.type === 'button').props.onClick();
    props.submissionId = 9; props.version = 'v2';
    assert.equal(nodes(render(props)).some(node => node.type === Inspector), false);
    nodes(render(props)).find(node => node.type === 'button').props.onClick();
    assert.equal(nodes(render(props)).find(node => node.type === Inspector).props.submissionId, 9);
});

test('non-modal revision window clamps dragging, shields the PDF only during drag, and supports keyboard move and Escape', () => {
    const empty = { default() {} }; let closed = 0, captured = false, released = 0;
    const render = ui('app/dashboard/adviser/submissions/FloatingRevisionReview.tsx', {
        'react-dom': { createPortal: tree => tree }, './AdviserRevisionReview': empty, '@/components/dashboard/navigation-icon': empty,
    }, { document: { body: {} }, window: { innerWidth: 1280, innerHeight: 900, matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {} },
        ResizeObserver: class { observe() {} disconnect() {} } }, 'RevisionReviewWindow');
    const props = { version: 'v1', onClose() { closed++; }, children: 'Revision content' };
    let tree = nodes(render(props));
    const panel = tree.find(node => node.props.role === 'dialog'), handle = tree.find(node => node.props.onPointerDown);
    assert.equal(panel.props['aria-modal'], 'false');
    panel.props.ref.current = { style: {}, getBoundingClientRect: () => ({ left: 100, top: 100, width: 700, height: 500 }) };
    const capture = { focus() {}, setPointerCapture() { captured = true; }, hasPointerCapture() { return captured; }, releasePointerCapture() { captured = false; released++; } };
    handle.props.ref.current = capture;
    handle.props.onPointerDown({ isPrimary: true, button: 0, pointerId: 1, clientX: 100, clientY: 100, preventDefault() {}, currentTarget: capture });
    tree = nodes(render(props)); assert(tree.some(node => node.props['aria-hidden'] === 'true'));
    tree.find(node => node.props.onPointerMove).props.onPointerMove({ pointerId: 1, clientX: 10000, clientY: 10000 });
    tree = nodes(render(props));
    assert.equal(tree.find(node => node.props.role === 'dialog').props.style.left, 568);
    assert.equal(tree.find(node => node.props.role === 'dialog').props.style.top, 388);
    tree.find(node => node.props.onPointerUp).props.onPointerUp();
    tree = nodes(render(props)); assert.equal(tree.some(node => node.props['aria-hidden'] === 'true'), false); assert.equal(released, 1);
    tree.find(node => node.props.onPointerDown).props.onKeyDown({ key: 'ArrowLeft', preventDefault() {} });
    tree = nodes(render(props)); assert.equal(tree.find(node => node.props.role === 'dialog').props.style.left, 76);
    tree.find(node => node.props.role === 'dialog').props.onKeyDown({ key: 'Escape', preventDefault() {}, stopPropagation() {} });
    assert.equal(closed, 1);
});
