/* eslint-disable @typescript-eslint/no-require-imports */
// Actual upload controller, deterministic React hook/Server Action/XMLHttpRequest doubles. No browser or network.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { randomUUID } = require('node:crypto');
const React = require('react'), Module = require('node:module');
const original = Module._load;
let hooks = [], cursor = 0, mode = 'normal', calls = [], saved = new Map();
const intent = randomUUID(), capability = { url: 'https://storage.example.invalid/upload?token=synthetic', publishableKey: 'sb_publishable_synthetic', expiresAt: new Date().toISOString() };
const actions = {
    initiateSubmissionUploadAction: async input => { calls.push(['initiate', input]); return { success: true, code: 'pending', intentId: intent, size: 10, fileName: 'synthetic.pdf', capability, message: 'Prepared.' }; },
    renewSubmissionUploadAction: async id => { calls.push(['renew', id]); return { success: true, code: 'pending', intentId: id, capability, message: 'Prepared.' }; },
    finalizeSubmissionUploadAction: async id => { calls.push(['finalize', id]); return { success: true, code: 'completed', intentId: id, submissionId: 1, version: 'v1', message: 'Research submitted successfully.' }; },
    getSubmissionUploadStatusAction: async id => { calls.push(['status', id]); return { success: true, code: 'pending', intentId: id, uploaded: true, message: 'Uploaded; confirm.' }; },
    cancelSubmissionUploadAction: async id => {
        calls.push(['cancel', id]);
        if (mode === 'cancel-failed') throw Error('synthetic cancellation uncertainty');
        return { success: true, code: mode === 'cancel-completed' ? 'completed' : 'closed', intentId: id, message: 'Cancelled.' };
    },
};
Module._load = function(id, ...args) {
    if (id.endsWith('.module.css')) return {};
    if (id === 'react') return { ...React, useState(initial) { const index = cursor++; if (!(index in hooks)) hooks[index] = typeof initial === 'function' ? initial() : initial;
        return [hooks[index], value => { hooks[index] = typeof value === 'function' ? value(hooks[index]) : value; }]; },
    useRef(initial) { const index = cursor++; return hooks[index] ??= { current: initial }; }, useEffect() {} };
    if (id === '@/lib/actions/submission-upload.action') return actions;
    return original.call(this, id, ...args);
};
const UploadDialog = require('../components/dashboard/submission-upload-dialog.tsx').default;
Module._load = original;
const previous = { storage: globalThis.sessionStorage, xhr: globalThis.XMLHttpRequest };
globalThis.sessionStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value), removeItem: key => saved.delete(key) };
globalThis.XMLHttpRequest = class {
    constructor() { this.upload = {}; this.status = 200; }
    open(method, url) { calls.push(['transport', method, url]); }
    setRequestHeader() {}
    send(file) { calls.push(['file', file]); queueMicrotask(() => mode === 'failed' ? this.onerror() : this.onload()); }
    abort() { this.onabort?.(); }
};
const render = () => { cursor = 0; return UploadDialog({ project: { id: 10, title: 'Synthetic project' }, onSuccess() {}, onClose() {} }); };
function data() { const form = new FormData(); form.set('file', new File(['%PDF-12345'], 'synthetic.pdf', { type: 'application/pdf' })); form.set('remarks', 'Synthetic remarks'); return form; }
function reset() { hooks = []; cursor = 0; calls = []; saved = new Map(); mode = 'normal'; }
function find(node, predicate) {
    if (!node || typeof node !== 'object') return undefined;
    if (predicate(node)) return node;
    for (const child of [node.props?.children, node.props?.transferControls].flat(Infinity)) {
        const result = find(child, predicate); if (result) return result;
    }
}
const editButton = dialog => find(dialog, node => node.type === 'button' && node.props.children === 'Change PDF or remarks');
const picker = dialog => find(dialog, node => node.type === 'input' && node.props.type === 'file');
const remarks = dialog => find(dialog, node => node.type === 'textarea');
test('upload completion remains in dialog and requires a second explicit finalization; only metadata reaches actions', async () => {
    reset(); let dialog = render(); assert.equal(dialog.props.submitLabel, 'Upload PDF');
    const first = await dialog.props.action(data()); assert.equal(first.keepOpen, true);
    assert.equal(calls.some(c => c[0] === 'finalize'), false);
    const input = calls.find(c => c[0] === 'initiate')[1]; assert.equal(input.size, 10); assert.equal(Object.values(input).some(value => value instanceof File), false);
    assert.ok([...saved.values()].every(value => value === intent)); assert.equal([...saved.values()].some(value => value.includes('token')), false);
    dialog = render(); assert.equal(dialog.props.submitLabel, 'Submit research');
    assert.equal((await dialog.props.action(new FormData())).success, true); assert.deepEqual(calls.find(c => c[0] === 'finalize'), ['finalize', intent]); assert.equal(saved.size, 0);
});
test('failed upload and reload recover the same intent through status without automatically finalizing', async () => {
    reset(); mode = 'failed'; await render().props.action(data());
    assert.equal(render().props.submitLabel, 'Check upload status');
    hooks = []; await render().props.action(new FormData());
    assert.equal(calls.find(c => c[0] === 'status')[1], intent); assert.equal(calls.some(c => c[0] === 'finalize'), false);
    assert.equal(render().props.submitLabel, 'Submit research');
});
test('invalid local files are rejected before initiation or direct transfer', async () => {
    reset(); const form = new FormData(); form.set('file', new File(['not PDF'], 'bad.txt', { type: 'text/plain' }));
    assert.equal((await render().props.action(form)).success, false); assert.equal(calls.length, 0);
});

test('changing a ready upload confirms cancellation before reopening file and remarks with a new intent', async () => {
    reset(); await render().props.action(data()); let dialog = render();
    assert.equal(picker(dialog), undefined); assert.equal(remarks(dialog).props.disabled, true);
    await editButton(dialog).props.onClick(); dialog = render();
    assert.deepEqual(calls.find(call => call[0] === 'cancel'), ['cancel', intent]);
    assert.equal(saved.size, 0); assert.ok(picker(dialog)); assert.equal(remarks(dialog).props.disabled, false);
    assert.equal(dialog.props.submitLabel, 'Upload PDF');
    const replacement = data(); replacement.set('file', new File(['%PDF-54321'], 'replacement.pdf', { type: 'application/pdf' })); replacement.set('remarks', 'Updated remarks');
    await dialog.props.action(replacement);
    const inputs = calls.filter(call => call[0] === 'initiate').map(call => call[1]);
    assert.equal(inputs.length, 2); assert.notEqual(inputs[0].requestKey, inputs[1].requestKey);
    assert.equal(inputs[1].fileName, 'replacement.pdf'); assert.equal(inputs[1].remarks, 'Updated remarks');
    assert.equal(calls.some(call => call[0] === 'finalize'), false);
});

test('restored upload checks status before allowing change; failed cancellation keeps recovery guarded', async () => {
    reset(); await render().props.action(data()); hooks = []; let dialog = render();
    assert.equal(editButton(dialog), undefined); assert.equal(picker(dialog), undefined);
    await dialog.props.action(new FormData()); dialog = render(); assert.ok(editButton(dialog));
    mode = 'cancel-failed'; await editButton(dialog).props.onClick(); dialog = render();
    assert.equal(dialog.props.submitLabel, 'Check upload status'); assert.equal(picker(dialog), undefined);
    assert.equal(remarks(dialog).props.disabled, true); assert.equal(saved.size, 1);
    assert.equal(calls.some(call => call[0] === 'finalize'), false);
});

test('cancellation finding an already completed submission does not reopen editable fields', async () => {
    reset(); await render().props.action(data()); mode = 'cancel-completed';
    let succeeded = 0; cursor = 0;
    const dialog = UploadDialog({ project: { id: 10, title: 'Synthetic project' }, onSuccess() { succeeded++; }, onClose() {} });
    await editButton(dialog).props.onClick(); assert.equal(succeeded, 1); assert.equal(saved.size, 0);
    assert.equal(calls.filter(call => call[0] === 'initiate').length, 1);
});
test.after(() => { if (previous.storage === undefined) delete globalThis.sessionStorage; else globalThis.sessionStorage = previous.storage;
    if (previous.xhr === undefined) delete globalThis.XMLHttpRequest; else globalThis.XMLHttpRequest = previous.xhr; });
