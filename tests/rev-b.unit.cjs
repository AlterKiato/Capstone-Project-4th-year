/* eslint-disable @typescript-eslint/no-require-imports */
// Focused UI evidence only: no browser, adapters, database or REV-A suite execution.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const noteView = require('../lib/revision-editor-view.ts');
const { filterCorrections, appendRevisionNote, matchesRevisionNoteFilter, revisionNoteContext } = noteView;
const cycle = { feedbackId: 3, submissionId: 7, version: 'v2', editable: true, items: [] };
const items = [
    { id: 11, position: 0, correction: 'Explain sampling', reference: 'Page 3', officialResponse: null, responses: [] },
    { id: 12, position: 1, correction: 'Check citations', reference: 'Chapter 2', officialResponse: { actionTaken: 'Corrected', revision: 1 }, responses: [] },
];
test('search and saved-response filters combine without treating drafts as saved answers', () => {
    const rows = items.map(item => ({ cycle, item }));
    assert.deepEqual(filterCorrections(rows, 'PAGE 3', 'unanswered').map(x => x.item.id), [11]);
    assert.deepEqual(filterCorrections(rows, 'v2', 'answered').map(x => x.item.id), [12]);
    assert.equal(filterCorrections(rows, 'sampling', 'answered').length, 0);
    assert.equal(filterCorrections(rows, '', 'all').length, 2);
});
test('full Note and excerpt append preserve the complete response and reject overflow atomically', () => {
    assert.equal(appendRevisionNote('Existing response', '  Related Note  '), 'Existing response\n\nRelated Note');
    assert.equal(appendRevisionNote('Existing response', 'selected excerpt'), 'Existing response\n\nselected excerpt');
    assert.equal(appendRevisionNote('x'.repeat(1998), 'Y'), null);
    assert.equal(appendRevisionNote('', 'x'.repeat(2000)).length, 2000);
    assert.equal(appendRevisionNote('Unchanged', '   '), 'Unchanged');
});

test('revision Note filters and labels retain version/correction scope, including historical bookmarks', () => {
    const notes = [
        { revisionSubmissionId: null, revisionItemId: null },
        { revisionSubmissionId: 7, revisionItemId: null },
        { revisionSubmissionId: 7, revisionItemId: 11 },
        { revisionSubmissionId: 7, revisionItemId: 12 },
        { revisionSubmissionId: 6, revisionItemId: 9 },
    ];
    assert.equal(notes.filter(n => matchesRevisionNoteFilter(n, 'revision')).length, 4);
    assert.equal(notes.filter(n => matchesRevisionNoteFilter(n, 'ordinary')).length, 1);
    assert.deepEqual(notes.map(n => revisionNoteContext(n, 7, 11)), ['Research note', 'Revision note · General for this version',
        'Revision note · This correction', 'Revision note · Another correction', 'Revision note · Another reviewed version']);
});

test('workspace exposes revision labels before expansion for readers and bookmark controls only for creators', () => {
    const render = harness('components/dashboard/student-research-notes.tsx', {
        'next/link': { default() {} }, 'next/navigation': { useRouter: () => ({}) },
        '@/lib/actions/collaborative-workspace.action': {}, '@/lib/workspace/workspace-view': { workspaceHref() {} },
        './research-dialog': { default() {} }, './revision-note-bookmark': { default() {} },
        '@/lib/utils/research-navigation': {},
    });
    const note = { id: 20, title: 'Saved reference', content: 'Text', version: 2, updatedAt: '2026-12-04T00:00:00Z',
        revisionSubmissionId: 7, revisionItemId: 11, permissions: { edit: false } };
    const props = { project: { id: 1 }, result: { success: true, data: { notes: [note, { ...note, id: 21, revisionSubmissionId: null, revisionItemId: null }], tasks: [] } }, onBusyChange() {} };
    const tree = () => nodes(render(props));
    assert(tree().some(n => n.type === 'span' && n.props.children?.includes('Revision note · Correction linked')));
    assert.equal(tree().some(n => n.props.note), false);
    props.result.data.notes[0] = { ...note, permissions: { edit: true } };
    let control = tree().find(n => n.props.note); assert.equal(control.props.note.version, 2);
    const saved = { ...note }; delete saved.permissions;
    control.props.onChange({ ...saved, version: 3, revisionSubmissionId: null, revisionItemId: null });
    control = tree().find(n => n.props.note); assert.equal(control.props.note.revisionSubmissionId, null);
    // A newer refreshed server record takes precedence over the local mutation result.
    props.result.data.notes[0] = { ...note, version: 4, permissions: { edit: true } };
    assert.equal(tree().find(n => n.props.note).props.note.revisionSubmissionId, 7);
    tree().find(n => n.type === 'select').props.onChange({ target: { value: 'revision' } });
    assert.equal(tree().filter(n => n.type === 'li').length, 1);
});

test('revision Notes panel filters references and inserts only the selected excerpt without altering the Note', async () => {
    const source = { id: 20, title: 'Sampling', content: 'Before selected excerpt after', revisionSubmissionId: 7, revisionItemId: 11 };
    const render = harness('components/dashboard/revision-notes-panel.tsx', {
        './student-research-notes': { NoteDialog() {} },
        '@/lib/actions/collaborative-workspace.action': { readWorkspaceRevisionReferencesAction: async () => ({ success: true,
            data: { submissionId: 7, version: 'v2', corrections: items, notes: [source, { ...source, id: 21, revisionSubmissionId: null, revisionItemId: null }] } }) },
    }, true);
    let response = 'Existing response';
    const props = { paperId: 1, submissionId: 7, itemId: 11, canInsert: true, onBusyChange() {}, onInsert(text) { response = appendRevisionNote(response, text); } };
    const tree = () => nodes(render(props)); tree(); await new Promise(resolve => setImmediate(resolve));
    tree().find(n => n.type === 'select').props.onChange({ target: { value: 'revision' } });
    assert.equal(tree().filter(n => n.type === 'textarea').length, 1);
    assert.equal(tree().find(n => n.type === 'button' && n.props.children === 'Insert excerpt').props.disabled, true);
    tree().find(n => n.type === 'textarea').props.onSelect({ currentTarget: { value: source.content, selectionStart: 7, selectionEnd: 23 } });
    const insert = tree().find(n => n.type === 'button' && n.props.children === 'Insert excerpt');
    assert.equal(insert.props.disabled, false); insert.props.onClick();
    assert.equal(response, 'Existing response\n\nselected excerpt');
    assert.equal(source.content, 'Before selected excerpt after');
    assert.equal(tree().find(n => n.type === 'textarea').props.readOnly, true);
    tree().find(n => n.type === 'select').props.onChange({ target: { value: 'ordinary' } });
    assert.equal(tree().find(n => n.type === 'button' && n.props.children === 'Insert excerpt').props.disabled, true);
});
function harness(file = 'components/dashboard/revision-editor.tsx', mocks = {}, runEffects = false) {
    let cursor = 0; const slots = [], effects = [];
    const react = { useState(initial) { const i = cursor++; if (!(i in slots)) slots[i] = typeof initial === 'function' ? initial() : initial; return [slots[i], update => { slots[i] = typeof update === 'function' ? update(slots[i]) : update; }]; },
        useRef(initial) { const i = cursor++; return slots[i] ??= { current: initial }; }, useId() { return 'fixture'; },
        useTransition() { return [false, callback => callback()]; },
        useEffect(effect, deps) { if (!runEffects) return; const i = cursor++; if (!slots[i] || deps.some((value, index) => value !== slots[i][index])) { slots[i] = deps; effects.push(effect); } } };
    const exports = {}, empty = { default() { return null; } };
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText,
        { exports, requestAnimationFrame: callback => callback(), require(id) { if (id in mocks) return mocks[id]; if (id === 'react') return react; if (id.endsWith('.css')) return { default: {} };
            if (id === './revision-notes-panel' || id === './navigation-icon') return empty;
            if (id === '@/lib/revision-editor-view') return noteView;
            if (id !== 'react/jsx-runtime') throw Error('Unexpected dependency: ' + id); return require(id); } });
    return props => { cursor = 0; const tree = exports.default(props); effects.splice(0).forEach(effect => effect()); return tree; };
}
function nodes(tree) { if (!tree || typeof tree !== 'object') return []; if (Array.isArray(tree)) return tree.flatMap(nodes); return [tree, ...nodes(tree.props?.children)]; }
function fixture(editable = true) {
    const render = harness(); const drafts = {};
    const props = { paperId: 1, data: { canManage: false, cycles: [{ ...cycle, editable, items: structuredClone(items) }], gate: { eligible: true, sourceSubmissionId: 7 } }, drafts, pending: false,
        onChange(id, value) { drafts[id] = { value, expectedRevision: 0 }; }, onSave() {}, onKeepDraft() {}, onUseSaved() {} };
    return { props, drafts, render: () => nodes(render(props)) };
}
test('switching correction retains drafts; acknowledgement and filter membership changes preserve selection', () => {
    const f = fixture(); let tree = f.render();
    tree.find(n => n.type === 'textarea').props.onChange({ target: { value: 'Draft one' } });
    tree.find(n => n.type === 'button' && n.props['aria-label'] === 'Next correction').props.onClick();
    tree = f.render(); assert.equal(tree.find(n => n.type === 'h4').props.children, 'Check citations');
    tree.find(n => n.type === 'textarea').props.onChange({ target: { value: 'Draft two' } });
    tree.find(n => n.type === 'button' && n.props['aria-label'] === 'Previous correction').props.onClick();
    tree = f.render(); assert.equal(tree.find(n => n.type === 'textarea').props.value, 'Draft one');
    tree.find(n => n.type === 'select').props.onChange({ target: { value: 'unanswered' } });
    f.props.data = structuredClone(f.props.data); f.props.data.cycles[0].items[0].officialResponse = { actionTaken: 'Draft one', revision: 1 }; delete f.drafts[11];
    tree = f.render(); assert.equal(tree.find(n => n.type === 'h4').props.children, 'Explain sampling');
    assert.equal(f.drafts[12].value, 'Draft two');
    assert.equal(tree.find(n => n.type === 'textarea').props.value, 'Draft one');
});
test('read-only members have no response input, Save action or insertion capability', () => {
    const save = fixture().render().find(n => n.type === 'button' && n.props['aria-label'] === 'Save response');
    assert.equal(save.props.title, 'Save response');
    const tree = fixture(false).render();
    assert.equal(tree.filter(n => n.type === 'textarea').length, 0);
    assert.equal(tree.some(n => n.type === 'button' && n.props['aria-label'] === 'Save response'), false);
    assert.equal(tree.find(n => typeof n.type === 'function' && 'canInsert' in n.props).props.canInsert, false);
});
test('unknown save blocks editing/insertion; oversized insertion leaves draft intact', () => {
    const f = fixture(); f.drafts[11] = { value: 'Retained', expectedRevision: 0, kind: 'uncertain' };
    let tree = f.render(); assert.equal(tree.find(n => n.type === 'textarea').props.disabled, true);
    assert.equal(tree.find(n => typeof n.type === 'function' && 'canInsert' in n.props).props.canInsert, false);
    f.drafts[11] = { value: 'x'.repeat(1999), expectedRevision: 0 }; tree = f.render();
    tree.find(n => typeof n.type === 'function' && 'onInsert' in n.props).props.onInsert('Too long');
    assert.equal(f.drafts[11].value, 'x'.repeat(1999));
});
test('bookmark resolves current pending version, sends only its selected correction and pauses on conflict', async () => {
    const calls = []; let conflict = false;
    const render = harness('components/dashboard/revision-note-bookmark.tsx', {
        '@/lib/actions/revision.action': { readRevisionsAction: async () => ({ success: true, data: { gate: { eligible: true, sourceSubmissionId: 7 } } }) },
        '@/lib/actions/collaborative-workspace.action': {
            readWorkspaceRevisionReferencesAction: async input => { calls.push(input); return { success: true, data: { version: 'v2', corrections: items } }; },
            markWorkspaceNoteRevisionAction: async input => { calls.push(input); return conflict ? { success: false, kind: 'conflict', message: 'Note changed' }
                : { success: true, data: { ...props.note, version: props.note.version + 1, revisionSubmissionId: input.revision ? 7 : null, revisionItemId: input.revision ? 12 : null } }; },
        },
    });
    const props = { paperId: 1, note: { id: 20, version: 1, revisionSubmissionId: null, revisionItemId: null }, disabled: false, onChange(note) { props.note = note; } };
    const tree = () => nodes(render(props)), settle = () => new Promise(resolve => setImmediate(resolve));
    tree().find(n => n.type === 'button' && n.props['aria-label'] === 'Mark as revision Note').props.onClick(); await settle();
    tree().find(n => n.type === 'select').props.onChange({ target: { value: '12' } });
    tree().find(n => n.type === 'button' && n.props.children === 'Mark Note').props.onClick(); await settle();
    assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
        { paperId: 1, expectedSubmissionId: 7, itemId: null },
        { paperId: 1, noteId: 20, expectedVersion: 1, revision: { expectedSubmissionId: 7, itemId: 12 } },
    ]);
    assert.equal(tree().find(n => n.type === 'button' && n.props['aria-label'] === 'Unmark revision Note').props['aria-pressed'], true);
    tree().find(n => n.type === 'button' && n.props['aria-label'] === 'Unmark revision Note').props.onClick(); await settle();
    assert.equal(props.note.revisionSubmissionId, null);
    assert.equal(props.note.revisionItemId, null);
    assert.equal(calls[2].revision, null);
    assert.equal(calls[2].expectedVersion, 2);
    // A subsequent server read supplies the persisted association to a mounted control.
    props.note = { ...props.note, revisionSubmissionId: 7, revisionItemId: 12 };
    conflict = true;
    tree().find(n => n.type === 'button' && n.props['aria-label'] === 'Unmark revision Note').props.onClick(); await settle();
    assert.equal(tree().find(n => n.type === 'button' && n.props['aria-label'] === 'Unmark revision Note').props.disabled, true);
    assert.equal(calls.length, 4); // No automatic retry of the failed mutation.
    assert(tree().some(n => n.type === 'button' && n.props.children === 'Check latest Note'));
});
