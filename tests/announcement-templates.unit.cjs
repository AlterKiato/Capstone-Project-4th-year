/* eslint-disable @typescript-eslint/no-require-imports */
// Offline preset and component-handler checks; no browser, account or database connection.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const presets = require('../lib/announcement-templates.ts');
const { publishAnnouncementSchema } = require('../lib/validations/announcement.ts');
const requestId = '11111111-1111-4111-8111-111111111111';

function nodes(tree) {
    if (!tree || typeof tree !== 'object') return [];
    return Array.isArray(tree) ? tree.flatMap(nodes) : [tree, ...nodes(tree.props?.children), ...nodes(tree.props?.footerControls)];
}
function fixture(props = {}) {
    const slots = [], calls = []; let cursor = 0;
    const react = {
        useState(initial) { const i = cursor++; if (!(i in slots)) slots[i] = initial; return [slots[i], update => { slots[i] = typeof update === 'function' ? update(slots[i]) : update; }]; },
        useRef(initial) { const i = cursor++; return slots[i] ??= { current: initial }; },
        useTransition: () => [false, callback => callback()],
    };
    const actions = Object.fromEntries(['publish', 'edit', 'archive'].map(kind => [`${kind}AnnouncementAction`, async input => { calls.push({ kind, input }); return { success: true }; }]));
    const exports = {}, Dialog = () => null;
    vm.runInNewContext(ts.transpileModule(fs.readFileSync('components/dashboard/announcement-controls.tsx', 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, { exports, crypto: { randomUUID: () => requestId }, require(id) {
        if (id === 'react') return react;
        if (id === 'next/navigation') return { useRouter: () => ({ refresh() {} }) };
        if (id === './research-dialog') return { default: Dialog };
        if (id === './navigation-icon') return { default: () => null };
        if (id.endsWith('.css')) return { default: {} };
        if (id === '@/lib/actions/announcement.actions') return actions;
        if (id === '@/lib/announcement-templates') return presets;
        if (id === '@/lib/auth/roles') return require('../lib/auth/roles.ts');
        if (id !== 'react/jsx-runtime') throw Error('Unexpected dependency: ' + id);
        return require(id);
    } });
    const tree = () => { cursor = 0; return nodes(exports.default(props)); };
    return { tree, calls, dialog: () => tree().find(n => n.type === Dialog).props,
        open: () => tree().find(n => n.type === 'button').props.onClick(),
        choose: value => tree().find(n => n.type === 'select').props.onChange({ target: { value } }),
        field: name => tree().find(n => n.props.name === name),
    };
}

test('all six presets retain the general workflow and produce bounded editable academic content', () => {
    assert.deepEqual(presets.announcementTemplates.map(p => p.label), ['General Announcement', 'Research Deadline', 'Proposal Defense', 'Final Oral Defense', 'Re-defense', 'Institutional Validation']);
    for (const [i, preset] of presets.announcementTemplates.entries()) {
        const f = fixture(); f.open(); f.choose(preset.id);
        assert.equal(f.field('title').props.value, preset.title);
        assert.equal(f.field('message').props.value, preset.message);
        if (!i) { assert.equal(preset.title + preset.message, ''); continue; }
        assert.match(preset.message, /(?:Date|Deadline|deadline):/);
        for (const field of ['time', 'venue', 'Research groups concerned:', 'Instructions:', 'Reminders:']) assert(preset.message.toLowerCase().includes(field.toLowerCase()));
        f.field('title').props.onChange({ target: { value: preset.title + ' edited' } });
        f.field('message').props.onChange({ target: { value: preset.message + '\nCustom reminder' } });
        const content = { title: f.field('title').props.value, message: f.field('message').props.value };
        assert(publishAnnouncementSchema.safeParse({ ...content, requestId, audience: { mode: 'everyone' } }).success);
    }
});

test('authored content survives switching/cancellation; only explicit replacement discards it', () => {
    const f = fixture(); f.open();
    f.field('title').props.onChange({ target: { value: 'My own title' } });
    f.field('message').props.onChange({ target: { value: 'My own message' } });
    f.choose('proposal');
    assert.equal(f.field('message').props.value, 'My own message');
    assert.equal(f.dialog().submitDisabled, true);
    f.tree().find(n => n.props['aria-label'] === 'Keep current announcement content').props.onClick();
    assert.equal(f.field('title').props.value, 'My own title');
    f.choose('final');
    f.tree().find(n => n.type === 'button' && n.props.children === 'Replace content').props.onClick();
    assert.equal(f.field('title').props.value, 'Final Oral Defense: [Research groups]');
    // Untouched generated text switches immediately; General restores blank free-form fields.
    f.choose('deadline'); assert.equal(f.field('title').props.value, 'Research Deadline: [Requirement]');
    f.field('message').props.onChange({ target: { value: 'Keep this edited deadline' } });
    f.choose('general'); assert.equal(f.field('message').props.value, 'Keep this edited deadline');
    f.tree().find(n => n.type === 'button' && n.props.children === 'Replace content').props.onClick();
    assert.equal(f.field('message').props.value, '');
    assert.equal(presets.announcementTemplateNeedsConfirmation({ title: ' ', message: '\n' }, presets.announcementTemplates[0]), false);
});

test('templates keep all four audience payloads and publication confirmation without sending template metadata', async () => {
    for (const mode of ['everyone', 'roles', 'strands', 'sections']) {
        const f = fixture({ variant: 'adviser', catalog: [{ id: 10, strand: 'STEM', section: 'A', schoolYear: '2026-2027' }] });
        f.open(); f.choose('validation');
        f.tree().filter(n => n.type === 'select')[1].props.onChange({ target: { value: mode } });
        if (mode === 'strands' || mode === 'sections') f.tree().filter(n => n.type === 'select')[2].props.onChange({ target: { value: '2026-2027' } });
        if (mode !== 'everyone') f.tree().find(n => n.type === 'input' && n.props.type === 'checkbox').props.onChange({ target: { checked: true } });
        assert.equal(f.dialog().submitDisabled, true);
        f.tree().filter(n => n.type === 'input' && n.props.type === 'checkbox').at(-1).props.onChange({ target: { checked: true } });
        assert.equal(f.dialog().submitDisabled, false);
        const data = new FormData(); data.set('title', f.field('title').props.value); data.set('message', f.field('message').props.value);
        await f.dialog().action(data);
        const payload = JSON.parse(JSON.stringify(f.calls[0].input));
        assert.equal(payload.audience.mode, mode); assert.equal(payload.requestId, requestId);
        assert.deepEqual(Object.keys(payload).sort(), ['audience', 'message', 'requestId', 'title']);
        assert(publishAnnouncementSchema.safeParse(payload).success);
        if (mode === 'strands') assert.deepEqual(payload.audience.strands, ['STEM']);
        if (mode === 'sections') assert.deepEqual(payload.audience.sectionIds, [10]);
        assert(f.tree().some(n => n.type === 'p' && typeof n.props.children === 'string' && n.props.children.includes('does not limit who can read it')));
        f.choose('redefense'); assert.equal(f.dialog().submitDisabled, true);
    }
});

test('existing record editing preserves original content and exposes no template selector or audience mutation', async () => {
    const record = { id: 9, revision: 3, title: 'Existing title', message: 'Existing text', audience: 'Students' };
    const f = fixture({ record, variant: 'adviser' }); f.open();
    assert.equal(f.field('title').props.value, record.title); assert.equal(f.field('message').props.value, record.message);
    assert.equal(f.tree().some(n => n.type === 'select'), false);
    const data = new FormData(); data.set('title', 'Edited existing title'); data.set('message', record.message);
    await f.dialog().action(data);
    assert.deepEqual(JSON.parse(JSON.stringify(f.calls)), [{ kind: 'edit', input: { id: 9, revision: 3, title: 'Edited existing title', message: record.message } }]);
});


test('shared Admin/Main creation keeps review in the fixed footer and leaves edit/standard layouts intact', () => {
    const wide = fixture({ variant: 'adviser' }); wide.open();
    assert.equal(wide.dialog().scrollContent, true);
    assert.equal(wide.dialog().iconClose, true);
    assert.equal(wide.dialog().footerControls.type, 'label');
    assert(nodes(wide.dialog().footerControls).some(n => n.type === 'input' && n.props.type === 'checkbox'));
    assert.equal(nodes(wide.dialog().children).filter(n => n.type === 'input' && n.props.type === 'checkbox').length, 0);
    const standard = fixture(); standard.open(); assert.equal(standard.dialog().scrollContent, false);
    const edit = fixture({ variant: 'adviser', record: { id: 9, revision: 1, title: 'Saved', message: 'Content', audience: 'Everyone' } }); edit.open();
    assert.equal(edit.dialog().scrollContent, false); assert.equal(edit.dialog().footerControls, undefined);
});
