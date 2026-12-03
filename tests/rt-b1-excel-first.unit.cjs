/* eslint-disable @typescript-eslint/no-require-imports */
// Focused offline parser/service/transaction-double checks; no PostgreSQL.
const { test, after } = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm'), Module = require('module');
const ts = require('typescript'), ExcelJS = require('exceljs'), JSZip = require('jszip');
const { SignJWT, decodeJwt } = require('jose');
function load(file, mocks = {}) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText,
        { exports, process, Buffer, TextEncoder, FormData, File, Date, Error, require(id) {
            if (id === 'server-only') return {};
            if (id === '@/lib/research-tracker-activation') return { localTrackerActivationConfigured: () => false };
            if (Object.hasOwn(mocks, id)) return mocks[id];
            if (/lib\/db|postgres|dotenv/.test(id)) throw Error('Live adapter forbidden');
            return require(id.startsWith('@/') ? path.resolve(id.slice(2)) : id);
        } });
    return exports;
}
const oldLoad = Module._load;
Module._load = function(id, ...args) { return id === 'server-only' ? {} : oldLoad.call(this, id, ...args); };
const workbook = require('../lib/research-tracker-import/workbook.ts');
Module._load = oldLoad;
const oldSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = 'synthetic-excel-first-test-secret';
after(() => { if (oldSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = oldSecret; });
const cells = [0, 'Synthetic requirement', '', '', 'Manual', '2026-12-10'];
async function bytes(rows = [cells]) {
    const book = new ExcelJS.Workbook(), sheet = book.addWorksheet('Research Tracker');
    sheet.addRow(workbook.TRACKER_IMPORT_HEADERS); rows.forEach(row => sheet.addRow(row));
    return Buffer.from(await book.xlsx.writeBuffer());
}
function form(content, token, patch = {}) {
    const value = new FormData(); value.set('mode', 'create'); value.set('name', 'Synthetic institutional template'); value.set('schoolYear', '2026-2027');
    value.set('file', new File([content], 'synthetic.xlsx'));
    if (token) { value.set('confirmationToken', token); value.set('confirmImport', 'on'); }
    for (const [key, item] of Object.entries(patch)) value.set(key, item);
    return value;
}
function fixture() {
    const state = { actor: { userId: 5, roleId: 2 }, main: true, rows: [], logs: [], reads: 0, creates: 0, rollbacks: 0, failAt: '' };
    let pending = Promise.resolve();
    const repository = {
        list: async () => { state.reads++; return null; },
        withOwner: (_actor, operation) => {
            const run = pending.then(async () => {
                if (!state.main) return null;
                const before = structuredClone({ rows: state.rows, logs: state.logs });
                try { return await operation({
                    importAlreadyProcessed: async id => state.logs.some(row => row.description.includes(`import request ${id};`)),
                    create: async draft => {
                        state.creates++; const row = { id: state.rows.length + 1, ...structuredClone(draft), lifecycleState: 'Draft', revision: 0 };
                        state.rows.push(row);
                        if (state.failAt === 'requirements') throw Error('synthetic requirement failure');
                        return row;
                    },
                    read: async id => state.rows.find(row => row.id === id),
                    update: async (row, draft) => Object.assign(row, draft, { revision: row.revision + 1 }),
                    log: async (action, id, description) => { if (state.failAt === 'audit') throw Error('synthetic audit failure'); state.logs.push({ action, id, description }); },
                }); } catch (error) { state.rows = before.rows; state.logs = before.logs; state.rollbacks++; throw error; }
            });
            pending = run.catch(() => {}); return run;
        },
    };
    const templates = load('lib/services/research-milestone-template.service.ts', {
        '@/lib/db': { db: {} }, '@/lib/auth/main-adviser': { getCurrentMainAdviser: async () => state.actor },
        '@/lib/repositories/research-milestone-template.repository': { createResearchMilestoneTemplateRepository: () => repository },
    }).createResearchMilestoneTemplateService(repository, async () => state.actor);
    const api = load('lib/services/research-tracker-import.service.ts', {
        '@/lib/auth/main-adviser': { getCurrentMainAdviser: async () => state.actor },
        './research-milestone-template.service': { readResearchMilestoneTemplates: templates.read, replaceDraftFromWorkbook: templates.replaceFromWorkbook, createDraftFromWorkbook: templates.createFromWorkbook },
    }).createTrackerImportService({ read: templates.read, replace: templates.replaceFromWorkbook, create: templates.createFromWorkbook }, async () => state.actor);
    return { state, api, templates };
}

test('direct preview needs no existing Draft; confirmation saves all requirements and audit together', async () => {
    const { state, api } = fixture(), content = await bytes(), preview = await api.preview(form(content));
    assert.equal(preview.success, true); assert.equal(preview.preview.mode, 'create'); assert.equal(preview.preview.confirmationToken !== null, true);
    assert.equal(state.reads, 0); assert.equal(state.rows.length, 0); assert.equal(state.logs.length, 0);
    assert.equal((await api.confirm(form(content, preview.preview.confirmationToken))).success, true);
    assert.equal(state.rows.length, 1); assert.equal(state.rows[0].requirements.length, 1); assert.equal(state.rows[0].lifecycleState, 'Draft');
    assert.equal(state.logs.length, 1); assert.match(state.logs[0].description, /import request .*; 1 requirements; workbook SHA-256 [a-f0-9]{64}/);
});

test('malformed or invalid workbook and metadata produce no writes', async () => {
    const { state, api } = fixture();
    assert.equal((await api.preview(form(Buffer.from('not XLSX')))).success, false);
    assert.equal((await api.preview(form(await bytes(), null, { name: '' }))).success, false);
    const preview = await api.preview(form(await bytes([[0, '', '', '', 'Manual', '2026-12-10']])));
    assert.equal(preview.success, true); assert.equal(preview.preview.confirmationToken, null);
    assert.equal((await api.confirm(form(await bytes(), 'invalid'))).success, false);
    assert.equal(state.creates, 0); assert.equal(state.rows.length, 0);
});

test('preview metadata errors reach dialog feedback; full school year reaches the action', async () => {
    const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
    let dialog, index = 0, calls = 0, serverFailure = true;
    const values = [new File(['synthetic'], 'synthetic.xlsx'), null, 'select', false, false, '', 'Template', '2022-2027'];
    const hooks = { ...React, useId: () => 'fixture', useRef: () => ({ current: null }), useEffect() {}, useState: initial => {
        const position = index++;
        if (values[position] === undefined) values[position] = typeof initial === 'function' ? initial() : initial;
        return [values[position], value => { values[position] = value; }];
    } };
    const Import = load('components/dashboard/research-tracker-import.tsx', {
        react: hooks, './research-dialog': { default: props => { dialog = props; return React.createElement('section', null, props.children); } },
        './research-tracker.module.css': { default: {} }, './research-tracker-import.module.css': { default: {} },
        '@/lib/actions/research-tracker-import.actions': { previewTrackerImportAction: async input => {
            calls++; assert.equal(input.get('schoolYear'), '2026-2027'); assert.equal(input.get('name'), 'Template');
            assert.equal(input.get('mode'), 'create'); assert.equal(input.get('file').name, 'synthetic.xlsx');
            return serverFailure ? { success: false, message: 'Correct worksheet row 2: enter a valid deadline.' }
                : { success: true, preview: { mode: 'create', name: 'Template', schoolYear: '2026-2027', rows: [], importedCount: 0, confirmationToken: null } };
        }, confirmTrackerImportAction: () => { throw Error('Preview must not confirm'); } },
    }).default;
    const render = () => { index = 0; return renderToStaticMarkup(React.createElement(Import, { onClose() {}, onSaved() {} })); };
    values[7] = undefined;
    const initial = render(), currentYear = Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Manila' }).format(new Date()));
    assert.equal(values[7], `${currentYear}-${currentYear + 1}`);
    assert.equal((initial.match(/<option /g) || []).length, 6);
    values[7] = '2022-2027';
    render();
    assert.match((await dialog.action()).message, /consecutive school years/); assert.equal(calls, 0);
    values[7] = '2026-2027'; assert.match(render(), /2026-2027/);
    assert.equal((await dialog.action()).message, 'Correct worksheet row 2: enter a valid deadline.'); assert.equal(calls, 1);
    values[0] = null; render(); assert.match((await dialog.action()).message, /Choose one nonempty/); assert.equal(calls, 1);
    values[0] = new File(['synthetic'], 'synthetic.xlsx'); values[6] = ' '; render(); assert.match((await dialog.action()).message, /template name/); assert.equal(calls, 1);
    values[6] = 'Template'; serverFailure = false; render(); assert.equal((await dialog.action()).success, true); assert.equal(values[2], 'preview');
    assert.equal(calls, 2);
    const { state, api } = fixture();
    const rejected = await api.preview(form(await bytes(), null, { schoolYear: '2022-2027' }));
    assert.equal(rejected.success, false); assert.match(rejected.message, /consecutive school year/); assert.equal(state.creates, 0);
});

test('two-step review preserves Back state, compact rows and explicit replacement confirmation', async () => {
    const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
    let dialog, index = 0, confirms = 0;
    const file = new File(['synthetic'], 'selected.xlsx');
    const preview = { mode: 'replace', templateId: 7, name: 'Draft', schoolYear: '2026-2027', replacement: true, existingCount: 1, importedCount: 2,
        confirmationToken: 'signed-token', rows: [{ rowNumber: 2, values: ['0', 'Topic', 'Description', 'Criteria', 'Manual', '2026-12-10'], errors: [] },
            { rowNumber: 3, values: ['1', 'Proposal', 'More detail', 'More criteria', 'Manuscript', '2026-12-20'], errors: [] }] };
    const values = [file, preview, 'preview', false, false, '', 'Template', '2026-2027', false];
    const hooks = { ...React, useId: () => `fixture-${index}`, useRef: () => ({ current: null }), useEffect() {}, useState: initial => {
        const position = index++; if (values[position] === undefined) values[position] = typeof initial === 'function' ? initial() : initial;
        return [values[position], value => { values[position] = typeof value === 'function' ? value(values[position]) : value; }];
    } };
    const Import = load('components/dashboard/research-tracker-import.tsx', { react: hooks,
        './research-dialog': { default: props => { dialog = props; return React.createElement('section', null, props.children); } },
        './research-tracker-import.module.css': { default: {} }, '@/lib/actions/research-tracker-import.actions': {
            confirmTrackerImportAction: async input => { confirms++; assert.equal(input.get('templateId'), '7'); assert.equal(input.get('file').name, 'selected.xlsx'); assert.equal(input.get('confirmationToken'), 'signed-token');
                assert.equal(input.get('confirmImport'), 'on'); assert.equal(input.get('confirmReplacement'), 'on'); return { success: false, message: 'Synthetic result' }; },
        } }).default;
    const render = () => { index = 0; return renderToStaticMarkup(React.createElement(Import, { target: { id: 7, name: 'Draft', schoolYear: '2026-2027' }, onClose() {}, onSaved() {} })); };
    let html = render(); assert.match(html, /2 valid requirements · 0 errors/); assert.match(html, /<table/); assert.match(html, /Description/); assert.match(html, /Criteria/);
    assert.equal((html.match(/aria-expanded="false"/g) || []).length, 2); assert.equal(dialog.submitDisabled, true); assert.equal(dialog.scrollContent, true);
    assert.equal((await dialog.action()).success, false); assert.equal(confirms, 0);
    values[3] = true; render(); assert.equal(dialog.submitDisabled, true);
    values[4] = true; render(); assert.equal(dialog.submitDisabled, false);
    dialog.footerControls.props.onClick(); assert.equal(values[0], file); assert.equal(values[7], '2026-2027'); assert.equal(values[1], null); assert.equal(values[2], 'select'); assert.equal(values[3], false);
    values[1] = { ...preview, confirmationToken: null, rows: [{ ...preview.rows[0], errors: ['Correct deadline in row 2.'] }] }; values[2] = 'preview'; values.length = 9;
    html = render(); assert.match(html, /aria-expanded="true"/); assert.match(html, /Correct deadline in row 2/); assert.equal(dialog.submitDisabled, true);
    values[1] = preview; values[3] = true; values[4] = true; render(); await dialog.action(); assert.equal(confirms, 1); assert.equal(values[2], 'result');
});

test('requirement/audit failure rolls back creation; uncertain outcomes are never retried', async () => {
    for (const failAt of ['requirements', 'audit']) {
        const { state, api } = fixture(), content = await bytes(), preview = await api.preview(form(content));
        state.failAt = failAt;
        const result = await api.confirm(form(content, preview.preview.confirmationToken));
        assert.equal(result.success, false); assert.equal(result.uncertain, true);
        assert.equal(state.creates, 1); assert.equal(state.rollbacks, 1); assert.equal(state.rows.length, 0); assert.equal(state.logs.length, 0);
    }
});

test('confirmation binds workbook, normalized name/year, actor, mode and expiration', async () => {
    const { state, api } = fixture(), content = await bytes(), token = (await api.preview(form(content))).preview.confirmationToken;
    for (const input of [form(content, token, { name: 'Different' }), form(content, token, { schoolYear: '2027-2028' }),
        form(await bytes([[1, ...cells.slice(1)]]), token), form(content, token + 'x'), form(content, token, { templateId: '7' })])
        assert.equal((await api.confirm(input)).success, false);
    const expired = await new SignJWT(decodeJwt(token)).setProtectedHeader({ alg: 'HS256', typ: 'research-tracker-draft-import' })
        .setExpirationTime('0s').sign(new TextEncoder().encode(process.env.JWT_SECRET));
    assert.equal((await api.confirm(form(content, expired))).success, false);
    state.actor = { userId: 6, roleId: 2 }; assert.equal((await api.confirm(form(content, token))).success, false);
    assert.equal(state.creates, 0);
});

test('same signed confirmation cannot create duplicate templates, including concurrent calls', async () => {
    const { state, api } = fixture(), content = await bytes(), token = (await api.preview(form(content))).preview.confirmationToken;
    const results = await Promise.all([api.confirm(form(content, token)), api.confirm(form(content, token))]);
    assert.equal(results.filter(row => row.success).length, 1); assert.equal(state.creates, 1); assert.equal(state.logs.length, 1);
});

test('lost authority, manual public creation and manual requirement addition remain blocked', async () => {
    const { state, api, templates } = fixture(), content = await bytes(), token = (await api.preview(form(content))).preview.confirmationToken;
    state.main = false; assert.equal((await api.confirm(form(content, token))).success, false); assert.equal(state.creates, 0);
    state.main = true;
    assert.equal((await templates.mutate({ operation: 'create', draft: { name: 'Manual', schoolYear: '2026-2027', requirements: [] } })).success, false);
    assert.equal((await api.confirm(form(content, token))).success, true);
    const row = state.rows[0]; row.requirements[0].id = 25;
    const draft = { name: row.name, schoolYear: row.schoolYear, requirements: [{ ...row.requirements[0], id: 999 }] };
    assert.equal((await templates.mutate({ operation: 'update', templateId: row.id, expectedRevision: row.revision, draft })).success, false);
    draft.requirements[0].id = 25; draft.requirements[0].title = 'Edited detail';
    assert.equal((await templates.mutate({ operation: 'update', templateId: row.id, expectedRevision: row.revision, draft })).success, true);
    assert.equal(state.rows[0].requirements[0].title, 'Edited detail');
    state.actor = { userId: 3, roleId: 3 }; assert.equal((await api.preview(form(content))).success, false);
});

test('valid prefixed SpreadsheetML works; prefixed formulas are still rejected', async () => {
    async function prefixed(content) {
        const zip = await JSZip.loadAsync(content);
        for (const name of ['xl/workbook.xml', 'xl/worksheets/sheet1.xml']) {
            const xml = (await zip.file(name).async('string')).replace('xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', 'xmlns:q="http://schemas.openxmlformats.org/spreadsheetml/2006/main"')
                .replace(/<(\/?)([A-Za-z][A-Za-z0-9]*)(?=[\s/>])/g, '<$1q:$2');
            zip.file(name, xml);
        }
        return zip.generateAsync({ type: 'nodebuffer' });
    }
    assert.equal((await workbook.parseTrackerWorkbook(await prefixed(await bytes())))[0].requirement.title, cells[1]);
    const invalid = await workbook.parseTrackerWorkbook(await prefixed(await bytes([[0, { formula: '1+1', result: 2 }, ...cells.slice(2)]])));
    assert.equal(Boolean(invalid[0].requirement), false); assert(invalid[0].errors.length);
    const zip = await JSZip.loadAsync(await bytes());
    zip.file('xl/workbook.xml', (await zip.file('xl/workbook.xml').async('string')).replace('http://schemas.openxmlformats.org/spreadsheetml/2006/main', 'https://example.invalid/foreign'));
    await assert.rejects(workbook.parseTrackerWorkbook(await zip.generateAsync({ type: 'nodebuffer' })), /namespace/);
});

test('actual repository creates requirements/audit in one owner transaction and rolls back an audit failure', async () => {
    const { drizzle } = require('drizzle-orm/pg-proxy'), schema = require('../db/schema/index.ts');
    const state = { templates: 0, requirements: 0, audit: [], rollbacks: 0, failAudit: false, locks: 0 };
    const requestId = '11111111-1111-4111-8111-111111111111', stamp = '2026-12-03T00:00:00Z';
    const row = { id: 11, name: 'Imported', school_year: '2026-2027', lifecycle_state: 'Draft', revision: 0, created_at: stamp, updated_at: stamp };
    const db = drizzle(async (query, params) => {
        if (/^set /.test(query)) return { rows: [] };
        if (query.includes('from "activity_logs"')) return { rows: state.audit.filter(entry => entry.description.includes(params[2].slice(1, -1))).map(entry => [entry.id]) };
        if (query.startsWith('insert into "research_milestone_templates"')) {
            state.templates++;
            return { rows: [[...query.split(' returning ')[1].matchAll(/"(\w+)"/g)].map(match => row[match[1]] ?? null)] };
        }
        if (query.startsWith('insert into "research_milestone_template_requirements"')) { state.requirements++; return { rows: [] }; }
        if (query.startsWith('insert into "activity_logs"')) {
            if (state.failAudit) throw Error('synthetic audit failure');
            state.audit.push({ id: 1, description: params[2] }); return { rows: [] };
        }
        throw Error('Unexpected query in creation double');
    }, { schema });
    db.transaction = async operation => {
        const before = structuredClone({ templates: state.templates, requirements: state.requirements, audit: state.audit });
        try { return await operation(db); }
        catch (error) { Object.assign(state, before); state.rollbacks++; throw error; }
    };
    const repository = load('lib/repositories/research-milestone-template.repository.ts', {
        '@/db/schema': schema, './research-supervision.repository': { lockCurrentMainAdviser: async () => { state.locks++; return true; } },
    }).createResearchMilestoneTemplateRepository(db);
    const apply = () => repository.withOwner(5, async scope => {
        if (await scope.importAlreadyProcessed(requestId)) return false;
        const saved = await scope.create({ name: row.name, schoolYear: row.school_year, requirements: [{ title: 'Imported', description: '', completionCriteria: '', verificationType: 'manual', displaySequence: 0, baselineDueDate: '2026-12-10' }] });
        await scope.log('Research Milestone Template Created', saved.id, `import request ${requestId}; synthetic`);
        return true;
    });
    assert.equal(await apply(), true); assert.equal(await apply(), false);
    assert.equal(state.templates, 1); assert.equal(state.requirements, 1); assert.equal(state.audit.length, 1);
    state.audit = []; state.failAudit = true;
    await assert.rejects(apply()); assert.equal(state.templates, 1); assert.equal(state.requirements, 1); assert.equal(state.audit.length, 0);
    assert.equal(state.rollbacks, 1); assert.equal(state.locks, 3);
});

test('Excel-first controls expose direct metadata preview and preserve existing requirement editing', async () => {
    const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
    const { api } = fixture(), content = await bytes();
    let dialog, index = 0;
    const values = [new File([content], 'synthetic.xlsx'), null, 'select', false, false, '', 'Synthetic template', '2026-2027'];
    const hooks = { ...React, useId: () => 'fixture', useRef: () => ({ current: null }), useEffect() {}, useState: initial => {
        const position = index++;
        if (values[position] === undefined) values[position] = typeof initial === 'function' ? initial() : initial;
        return [values[position], value => { values[position] = typeof value === 'function' ? value(values[position]) : value; }];
    } };
    const Dialog = props => { dialog = props; return React.createElement('section', null, props.children); };
    const Import = load('components/dashboard/research-tracker-import.tsx', {
        react: hooks, './research-dialog': { default: Dialog }, './research-tracker.module.css': { default: {} }, './research-tracker-import.module.css': { default: {} },
        '@/lib/actions/research-tracker-import.actions': { previewTrackerImportAction: form => {
            assert.equal(form.get('mode'), 'create'); assert.equal(form.has('templateId'), false); return api.preview(form);
        } },
    }).default;
    let html = renderToStaticMarkup(React.createElement(Import, { onClose() {}, onSaved() {} }));
    assert.match(html, /Template name/); assert.match(html, /School year/); assert.match(html, /Workbook help/);
    assert.equal(dialog.submitLabel, 'Preview workbook'); assert.equal((await dialog.action()).success, true);
    index = 0; html = renderToStaticMarkup(React.createElement(Import, { onClose() {}, onSaved() {} }));
    assert.match(html, /Review requirements/); assert.match(html, /Synthetic requirement/);
    const row = { id: 1, name: 'Draft', schoolYear: '2026-2027', lifecycleState: 'Draft', revision: 0, requirements: [] };
    values.splice(0, values.length, { rows: [row], selected: row, activationReady: false }, '', 1, 1, 0, false, 'update', null);
    index = 0;
    const Templates = load('components/dashboard/research-tracker-templates.tsx', {
        react: hooks, './research-dialog': { default: Dialog }, './research-tracker.module.css': { default: {} }, './research-tracker-import.module.css': { default: {} },
        './reload-control': { default: () => null }, './navigation-icon': { default: () => null },
        './research-tracker-import': { default: () => null, TrackerWorkbookDownload: () => React.createElement('button', null, 'Download Excel template') },
        '@/lib/actions/research-milestone-template.action': {},
    }).default;
    html = renderToStaticMarkup(React.createElement(Templates));
    assert.match(html, />Import Excel</); assert.match(html, /Download Excel template/); assert.equal(dialog.title, 'Edit draft template');
    assert(!html.includes('Create draft template')); assert(!html.includes('>Add requirement<'));
});
