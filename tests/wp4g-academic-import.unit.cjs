/* eslint-disable @typescript-eslint/no-require-imports */
// Offline, scripted Drizzle/transaction tests only. No runtime config or database connection.
// node --import tsx --test --test-concurrency=1 tests/wp4g-academic-import.unit.cjs
const assert = require('node:assert/strict');
const { test, beforeEach, afterEach } = require('node:test');
const Module = require('node:module');
const ExcelJS = require('exceljs');
const JSZip = require('jszip');
const { SignJWT } = require('jose');
const { createHash } = require('node:crypto');
const { drizzle } = require('drizzle-orm/pg-proxy');
let session, pending, queries, committed, rolledBack;
const db = drizzle(async (query, params) => {
    queries.push({ query, params });
    const response = pending.shift();
    assert.ok(response, `Unexpected query: ${query}`);
    assert.match(query, response.pattern);
    if (response.after) response.after();
    if (response.error) throw response.error;
    return { rows: response.rows ?? [] };
});
db.transaction = async work => {
    try { const result = await work(db); committed++; return result; }
    catch (error) { rolledBack++; throw error; }
};
const originalLoad = Module._load;
Module._load = function(id, ...args) {
    if (id === 'server-only') return {};
    if (id === '@/lib/db') return { db };
    if (id === '@/lib/auth/session') return { getSession: async () => session };
    return originalLoad.call(this, id, ...args);
};
const workbook = require('../lib/academic-section-import/workbook.ts');
const service = require('../lib/services/academic-section-import.service.ts');
const actions = require('../lib/actions/academic-section-import.actions.ts');
const route = require('../app/api/admin/academic-sections/template/route.ts');
const audit = require('../lib/validations/admin-activity.ts');
const oldSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = 'synthetic-unit-import-key-never-used-outside-this-process';
const admin = [1, 1, true, null, false, null];
const actor = (rows = [admin]) => ({ pattern: /from "users".*for (share|update)$/, rows });
const match = (rowNumber, id = null, active = null, key = 'normalized-section') => [rowNumber, key, id, active];
const matches = rows => ({ pattern: /json_build_array.*left join "academic_sections".*lower\(/, rows });
const sectionInsert = rows => ({ pattern: /insert into "academic_sections".*on conflict do nothing returning "id"$/, rows });
const auditInsert = { pattern: /insert into "activity_logs"/ };
const valid = ['2026-2027', 'Example Strand', 'Section A'];
async function make(rows = [valid], change) {
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet('Academic Sections');
    sheet.addRow(['School Year', 'Strand', 'Section']);
    for (const row of rows) sheet.addRow(row);
    if (change) change(book, sheet);
    return Buffer.from(await book.xlsx.writeBuffer());
}
function form(bytes, token, name = 'sections.xlsx') {
    const input = new FormData();
    input.set('file', new File([bytes], name));
    if (token !== undefined) input.set('confirmationToken', token);
    return input;
}
async function tokenFor(bytes, subject = '1', expires = '15m') {
    return new SignJWT({ sha256: createHash('sha256').update(bytes).digest('hex') })
        .setProtectedHeader({ alg: 'HS256', typ: 'academic-section-import' }).setSubject(subject)
        .setAudience('academic-section-import').setIssuedAt().setExpirationTime(expires)
        .sign(new TextEncoder().encode(process.env.JWT_SECRET));
}
async function rewrite(bytes, change, options = {}) {
    const zip = await JSZip.loadAsync(bytes);
    await change(zip);
    return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', ...options });
}
// Synthetic ZIP metadata matching the inspected Excel-saved files; no owner data.
function withExcelZipMetadata(bytes, { flags = 6, padding = true } = {}) {
    const end = bytes.length - 22;
    const count = bytes.readUInt16LE(end + 10);
    let cursor = bytes.readUInt32LE(end + 16), offset = 0;
    const locals = [], central = [];
    for (let index = 0; index < count; index++) {
        const nameLength = bytes.readUInt16LE(cursor + 28);
        const centralLength = 46 + nameLength + bytes.readUInt16LE(cursor + 30) + bytes.readUInt16LE(cursor + 32);
        const entry = Buffer.from(bytes.subarray(cursor, cursor + centralLength));
        const previousOffset = entry.readUInt32LE(42);
        const localLength = 30 + bytes.readUInt16LE(previousOffset + 26) + bytes.readUInt16LE(previousOffset + 28);
        const local = Buffer.from(bytes.subarray(previousOffset, previousOffset + localLength));
        const method = entry.readUInt16LE(10);
        const nextFlags = method === 8 ? flags : flags & 0x800;
        entry.writeUInt16LE(nextFlags, 8);
        local.writeUInt16LE(nextFlags, 6);
        const extra = Buffer.alloc(padding ? 520 : 0);
        if (padding) { extra.writeUInt16LE(0xa220, 0); extra.writeUInt16LE(516, 2); extra.writeUInt16LE(0xa028, 4); extra.writeUInt16LE(512, 6); }
        local.writeUInt16LE(extra.length, 28);
        const compressed = bytes.subarray(previousOffset + localLength, previousOffset + localLength + entry.readUInt32LE(20));
        entry.writeUInt32LE(offset, 42);
        const part = Buffer.concat([local, extra, compressed]);
        locals.push(part); central.push(entry); offset += part.length; cursor += centralLength;
    }
    const directory = Buffer.concat(central), footer = Buffer.from(bytes.subarray(end));
    footer.writeUInt32LE(directory.length, 12); footer.writeUInt32LE(offset, 16);
    return Buffer.concat([...locals, directory, footer]);
}
beforeEach(() => { session = { userId: 1, roleId: 1 }; pending = []; queries = []; committed = 0; rolledBack = 0; });
afterEach(() => assert.equal(pending.length, 0, 'All expected queries were used'));
process.on('exit', () => { Module._load = originalLoad; if (oldSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = oldSecret; });

test('template has exact worksheet/headers, text year format, blank rows, and round-trips', async () => {
    const bytes = await workbook.createAcademicSectionTemplate();
    assert.deepEqual(await workbook.parseAcademicWorkbook(bytes), []);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(bytes);
    assert.equal(book.worksheets.length, 1);
    assert.equal(book.worksheets[0].name, 'Academic Sections');
    assert.deepEqual(book.worksheets[0].getRow(1).values.slice(1), ['School Year', 'Strand', 'Section']);
    assert.equal(book.worksheets[0].getColumn(1).numFmt, '@');
    assert.equal(book.worksheets[0].actualRowCount, 1);
});
test('template route is Admin-only and private/no-store with correct attachment headers', async () => {
    const result = await route.GET();
    assert.equal(result.status, 200);
    assert.match(result.headers.get('content-disposition'), /Academic_Sections_Template.xlsx/);
    assert.match(result.headers.get('cache-control'), /private, no-store/);
    assert.match(result.headers.get('content-type'), /spreadsheetml/);
    assert.deepEqual(await workbook.parseAcademicWorkbook(Buffer.from(await result.arrayBuffer())), []);
    session = null;
    assert.equal((await route.GET()).status, 403);
});
test('valid rows reuse academic normalization and keep original spreadsheet row numbers', async () => {
    const rows = await workbook.parseAcademicWorkbook(await make([[], valid, ['2027-2028', '  Strand\u00a0 A ', ' A ']]));
    assert.deepEqual(rows.map(row => row.rowNumber), [3, 4]);
    assert.deepEqual(rows[1].input, { schoolYear: '2027-2028', strand: 'Strand A', section: 'A' });
});
test('BI-01 accepts safe Excel DEFLATE flags and growth-hint padding independently and together', async () => {
    const bytes = await make();
    for (const flags of [0, 2, 4, 6, 0x800, 0x806]) {
        for (const padding of [false, true]) {
            const rows = await workbook.parseAcademicWorkbook(withExcelZipMetadata(bytes, { flags, padding }));
            assert.equal(rows.length, 1);
            assert.deepEqual(rows[0].input, { schoolYear: valid[0], strand: valid[1], section: valid[2] });
        }
    }
});
test('BI-01 corrected Excel-style workbook receives validation, duplicate classification and a fresh byte-bound token', async () => {
    const invalid = withExcelZipMetadata(await make([['2026-2028', 'Example Strand', 'Section A']]));
    pending.push(actor());
    const invalidPreview = await service.previewAcademicSectionImport(form(invalid));
    assert.equal(invalidPreview.preview.invalidCount, 1);
    assert.equal(invalidPreview.preview.confirmationToken, null);
    assert.match(invalidPreview.preview.rows[0].message, /consecutive/);
    const original = await make();
    pending.push(actor(), matches([match(2)]));
    const priorPreview = await service.previewAcademicSectionImport(form(original));
    const corrected = withExcelZipMetadata(original);
    assert.equal((await service.confirmAcademicSectionImport(form(corrected, priorPreview.preview.confirmationToken))).kind, 'fresh-preview-required');
    pending.push(actor(), matches([match(2)]));
    const correctedPreview = await service.previewAcademicSectionImport(form(corrected));
    assert.equal(correctedPreview.preview.readyCount, 1);
    assert.equal(correctedPreview.preview.rows[0].schoolYear, '2026-2027');
    assert.notEqual(correctedPreview.preview.confirmationToken, priorPreview.preview.confirmationToken);
    pending.push(actor(), matches([match(2, 9, false)]));
    assert.equal((await service.previewAcademicSectionImport(form(corrected))).preview.duplicateCount, 1);
    pending.push(actor(), matches([match(2)]), sectionInsert([[31]]), auditInsert);
    assert.equal((await service.confirmAcademicSectionImport(form(corrected, correctedPreview.preview.confirmationToken))).insertedCount, 1);
});
test('BI-01 support preserves encryption, descriptor, metadata, padding, filename and CRC checks', async () => {
    const bytes = await make();
    for (const flags of [1, 8, 0x10, 0x40, 0x1000, 0x2000])
        await assert.rejects(workbook.parseAcademicWorkbook(withExcelZipMetadata(bytes, { flags })), /unsupported ZIP features or encryption/);
    const excel = withExcelZipMetadata(bytes);
    const extraStart = 30 + excel.readUInt16LE(26);
    for (const corrupt of [
        b => b.writeUInt16LE(0x0001, extraStart), // ZIP64/unknown extra semantics stay forbidden.
        b => b.writeUInt16LE(0, extraStart + 4), // Incorrect growth-hint signature.
        b => b.writeUInt16LE(600, extraStart + 2), // Field length overrun.
        b => b.writeUInt16LE(3, 28), // Truncated growth-hint field.
        b => { b[extraStart + 8] = 1; }, // Non-padding payload.
        b => { b[30] ^= 1; }, // Local/central filename disagreement.
        b => b.writeUInt16LE(0, 6), // Local/central flag disagreement.
        b => { b[14] ^= 1; }, // Local/central CRC disagreement.
    ]) {
        const broken = Buffer.from(excel); corrupt(broken);
        await assert.rejects(workbook.parseAcademicWorkbook(broken), workbook.AcademicWorkbookError);
    }
    // Supported metadata does not exempt content or logical limits.
    await assert.rejects(workbook.parseAcademicWorkbook(withExcelZipMetadata(await make(Array(201).fill(valid)))), /200/);
    const formula = await workbook.parseAcademicWorkbook(withExcelZipMetadata(await make([['2026-2027', { formula: '"S"', result: 'S' }, 'A']])));
    assert.equal(formula[0].classification, 'invalid');
    const expanded = await rewrite(bytes, async zip => zip.file('xl/sharedStrings.xml', 'x'.repeat(2_097_153)));
    await assert.rejects(workbook.parseAcademicWorkbook(withExcelZipMetadata(expanded)), /expanded content/);
});
test('BI-03 distinguishes malformed, worksheet, header, content and resource failures without changing action shape', async () => {
    const cases = [
        [Buffer.from('not a workbook'), /malformed.*unsupported XLSX/],
        [await make([valid], (_, sheet) => { sheet.name = 'Other'; }), /exactly one visible worksheet named Academic Sections/],
        [await make([valid], book => book.addWorksheet('Other')), /exactly one visible worksheet named Academic Sections/],
        [await make([valid], (_, sheet) => { sheet.getCell('A1').value = 'Year'; }), /Row 1.*School Year, Strand, Section/],
        [await make([valid], (_, sheet) => { sheet.getCell('D2').value = 'extra'; }), /additional columns/],
        [await make([valid], (_, sheet) => sheet.mergeCells('B2:C2')), /unsupported content/],
        [Buffer.alloc(1_048_577), /1 MiB/],
        [await make(Array(201).fill(valid)), /200 nonblank/],
    ];
    for (const [bytes, message] of cases) {
        const result = await service.previewAcademicSectionImport(form(bytes));
        assert.deepEqual(Object.keys(result).sort(), ['kind', 'message', 'success']);
        assert.equal(result.kind, 'invalid');
        assert.match(result.message, message);
        assert.doesNotMatch(result.message, /node_modules|\\Users\\|<worksheet|SQL|stack/);
    }
});
test('incorrect headers, extra columns, worksheet name and extra worksheets are rejected', async () => {
    for (const change of [(_, s) => { s.getCell('A1').value = 'Year'; }, (_, s) => { s.getCell('D2').value = 'extra'; },
        (b) => b.addWorksheet('Other'), (_, s) => { s.name = 'Other'; }, (_, s) => s.mergeCells('B2:C2')]) {
        await assert.rejects(workbook.parseAcademicWorkbook(await make([valid], change)), workbook.AcademicWorkbookError);
    }
});
test('malformed, legacy/encrypted and renamed non-XLSX data are rejected safely', async () => {
    for (const bytes of [Buffer.from('not a zip'), Buffer.from([0xd0, 0xcf, 0x11, 0xe0]), Buffer.from('PK\u0003\u0004broken')]) {
        const result = await service.previewAcademicSectionImport(form(bytes));
        assert.equal(result.kind, 'invalid');
        assert.doesNotMatch(result.message, /stack|SELECT|node_modules/);
    }
    assert.equal((await service.previewAcademicSectionImport(form(await make(), undefined, 'sections.csv'))).kind, 'invalid');
});
test('actual file size is limited to 1 MiB and data rows to 200', async () => {
    assert.equal((await service.previewAcademicSectionImport(form(Buffer.alloc(1_048_577)))).kind, 'invalid');
    await assert.rejects(workbook.parseAcademicWorkbook(Buffer.alloc(1_048_577)), /1 MiB/);
    assert.equal((await workbook.parseAcademicWorkbook(await make(Array(200).fill(valid)))).length, 200);
    await assert.rejects(workbook.parseAcademicWorkbook(await make(Array(201).fill(valid))), /200/);
});
test('expanded archive size, XML depth, dimensions, cells and shared strings are bounded before ExcelJS', async () => {
    const bytes = await make();
    const cases = [
        async zip => zip.file('xl/sharedStrings.xml', '<sst>' + ' '.repeat(2_097_153) + '</sst>'),
        async zip => zip.file('xl/sharedStrings.xml', '<sst>' + '<si><t>x</t></si>'.repeat(3001) + '</sst>'),
        async zip => zip.file('xl/sharedStrings.xml', '<a>'.repeat(33) + '</a>'.repeat(33)),
        async zip => zip.file('xl/worksheets/sheet1.xml', '<worksheet><dimension ref="A1:XFD1048576"/></worksheet>'),
        async zip => zip.file('xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="2"><c r="A1048576"/></row></sheetData></worksheet>'),
        async zip => zip.file('xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="2">' + '<c r="A2"/>'.repeat(3001) + '</row></sheetData></worksheet>'),
        async zip => zip.file('xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="2"><c r="A2"/><c r="A2"/></row></sheetData></worksheet>'),
        async zip => zip.file('xl/worksheets/sheet1.xml', '<worksheet xmlns:x="urn:test"><sheetData><row x:r="2" r="1048576"/></sheetData></worksheet>'),
        async zip => zip.file('xl/worksheets/sheet1.xml', '<worksheet><cols><col min="-1000000000" max="3"/></cols></worksheet>'),
        async zip => zip.file('xl/worksheets/sheet1.xml', '<worksheet><dataValidations><dataValidation sqref="A1:XFD1048576"/></dataValidations></worksheet>'),
        async zip => zip.file('xl/workbook.xml', '<workbook><definedNames><definedName name="wide">Academic Sections!A1:XFD1048576</definedName></definedNames></workbook>'),
        async zip => zip.file('xl/sharedStrings.xml', '<!DOCTYPE sst [<!ENTITY x "x">]><sst/>'),
        async zip => zip.file('xl/_rels/workbook.xml.rels', '<Relationships><Relationship TargetMode="External" Target="https://example.invalid"/></Relationships>'),
        async zip => zip.file('xl/vbaProject.bin', 'unsupported'),
    ];
    for (const change of cases) await assert.rejects(workbook.parseAcademicWorkbook(await rewrite(bytes, change)), workbook.AcademicWorkbookError);
});
test('ZIP metadata/CRC corruption and streamed/unsupported ZIP layouts are rejected', async () => {
    const bytes = await make();
    const crc = Buffer.from(bytes); crc[14] ^= 1;
    await assert.rejects(workbook.parseAcademicWorkbook(crc), workbook.AcademicWorkbookError);
    const encrypted = Buffer.from(bytes); encrypted.writeUInt16LE(1, 6);
    await assert.rejects(workbook.parseAcademicWorkbook(encrypted), workbook.AcademicWorkbookError);
    await assert.rejects(workbook.parseAcademicWorkbook(await rewrite(bytes, async () => {}, { streamFiles: true })), workbook.AcademicWorkbookError);
});
test('actual bounded inflation rejects forged lengths and total expansion is bounded across entries', async () => {
    const bytes = await make();
    const forged = await rewrite(bytes, async zip => zip.file('xl/sharedStrings.xml', 'x'.repeat(2_097_153)));
    // Understate both central and local sizes so the actual inflate bound is exercised.
    let cursor = forged.readUInt32LE(forged.length - 6);
    while (forged.readUInt32LE(cursor) === 0x02014b50) {
        const length = forged.readUInt16LE(cursor + 28);
        const name = forged.subarray(cursor + 46, cursor + 46 + length).toString();
        if (name === 'xl/sharedStrings.xml') {
            const offset = forged.readUInt32LE(cursor + 42);
            forged.writeUInt32LE(1000, cursor + 24);
            forged.writeUInt32LE(1000, offset + 22);
            break;
        }
        cursor += 46 + length + forged.readUInt16LE(cursor + 30) + forged.readUInt16LE(cursor + 32);
    }
    assert.ok(forged.length < 1_048_576);
    await assert.rejects(workbook.parseAcademicWorkbook(forged), workbook.AcademicWorkbookError);
    const largeXML = '<a>' + ('<b>' + 'x'.repeat(10_000) + '</b>').repeat(150) + '</a>';
    const aggregate = await rewrite(bytes, async zip => {
        for (const name of ['docProps/core.xml', 'docProps/app.xml', 'xl/sharedStrings.xml']) zip.file(name, largeXML);
    });
    assert.ok(aggregate.length < 1_048_576);
    await assert.rejects(workbook.parseAcademicWorkbook(aggregate), /expanded content/);
});
test('invalid years, required values, lengths, numbers, dates, rich text and formulas are invalid rows', async () => {
    const badRows = [
        ['2026-2028', 'S', 'A'], ['26-27', 'S', 'A'], [' 2026-2027', 'S', 'A'],
        ['2026-2027', '', 'A'], ['2026-2027', 'x'.repeat(51), 'A'], ['2026-2027', 12, 'A'],
        ['2026-2027', new Date('2026-01-01'), 'A'], ['2026-2027', { richText: [{ text: 'S' }] }, 'A'],
        ['2026-2027', { formula: '"S"', result: 'S' }, 'A'],
        ['2026-2027', 'S', { sharedFormula: 'B10', result: 'S' }],
        ['2026-2027', { error: '#VALUE!' }, 'A'],
    ];
    const rows = await workbook.parseAcademicWorkbook(await make(badRows));
    assert.equal(rows.length, badRows.length);
    assert.ok(rows.every(row => row.classification === 'invalid' && row.input === undefined));
});
test('blank rows are ignored; partially populated rows remain invalid', async () => {
    const rows = await workbook.parseAcademicWorkbook(await make([[], [' ', '\t', ''], valid, ['', 'S', 'A']]));
    assert.deepEqual(rows.map(row => [row.rowNumber, row.classification]), [[4, 'ready'], [5, 'invalid']]);
});
test('preview classifies new, existing active/inactive and normalized within-file duplicates without writes', async () => {
    const bytes = await make([valid, ['2026-2027', 'example strand', ' SECTION A '], ['2026-2027', 'S', 'B'], ['2026-2027', 'S', 'C']]);
    pending.push(actor(), matches([match(2), match(3), match(4, 8, true), match(5, 9, false)]));
    const result = await actions.previewAcademicSectionImportAction(form(bytes));
    assert.equal(result.success, true);
    assert.deepEqual([result.preview.totalRows, result.preview.readyCount, result.preview.duplicateCount, result.preview.invalidCount], [4, 1, 3, 0]);
    assert.equal(result.preview.canConfirm, true);
    assert.equal(typeof result.preview.confirmationToken, 'string');
    assert.match(result.preview.rows[1].message, /earlier/);
    assert.match(result.preview.rows[2].message, /active/);
    assert.match(result.preview.rows[3].message, /inactive/);
    assert.ok(queries.every(q => !/insert|update |delete /i.test(q.query)));
    assert.equal(JSON.parse(JSON.stringify(result)).success, true);
});
test('invalid rows, empty workbook and duplicate-only previews cannot confirm', async () => {
    for (const [data, responses] of [
        [[['2026-2028', 'S', 'A']], []], [[], []], [[valid], [match(2, 9, false)]]
    ]) {
        pending.push(actor());
        if (responses.length) pending.push(matches(responses));
        const result = await service.previewAcademicSectionImport(form(await make(data)));
        assert.equal(result.preview.canConfirm, false);
        assert.equal(result.preview.confirmationToken, null);
    }
});
test('all operations reject anonymous and non-Admin accounts before parsing or repository access', async () => {
    for (const account of [null, { userId: 7, roleId: 2 }, { userId: 7, roleId: 3 }, { userId: 7, roleId: 4 }]) {
        session = account;
        assert.equal((await service.previewAcademicSectionImport(new FormData())).kind, 'denied');
        assert.equal((await service.confirmAcademicSectionImport(new FormData())).kind, 'denied');
        assert.equal((await service.downloadAcademicSectionTemplate()).kind, 'denied');
    }
    assert.equal(queries.length, 0);
});
test('preview repository denies revoked/inactive authority', async () => {
    pending.push(actor([[1, 1, false, null, false, null]]));
    assert.equal((await service.previewAcademicSectionImport(form(await make()))).kind, 'denied');
});
test('preview withholds rows when current authentication changes before delivery', async () => {
    pending.push(actor(), { ...matches([match(2)]), after: () => { session = { userId: 2, roleId: 1 }; } });
    assert.equal((await service.previewAcademicSectionImport(form(await make()))).kind, 'denied');
});
test('confirmation requires signed identity for same bytes, actor and unexpired preview', async () => {
    const bytes = await make();
    for (const token of [undefined, 'bad', await tokenFor(await make([['2027-2028', 'S', 'B']])), await tokenFor(bytes, '2'), await tokenFor(bytes, '1', '-1s')]) {
        assert.equal((await service.confirmAcademicSectionImport(form(bytes, token))).kind, 'fresh-preview-required');
    }
    assert.equal(queries.length, 0);
});
test('confirmation strictly reparses and rejects invalid rows even with a server-signed identity', async () => {
    const bytes = await make([valid, ['2026-2028', 'S', 'B']]);
    assert.equal((await service.confirmAcademicSectionImport(form(bytes, await tokenFor(bytes)))).kind, 'invalid');
    assert.equal(queries.length, 0);
});
test('confirmation uses actual returned inserts, skips concurrent duplicates and audits only inserted IDs in one mocked transaction', async () => {
    const bytes = await make([valid, ['2026-2027', 'example strand', 'section a'], ['2026-2027', 'S', 'B']]);
    pending.push(actor(), matches([match(2), match(3), match(4, null, null, 'other')]), sectionInsert([[31]]), auditInsert);
    const result = await actions.confirmAcademicSectionImportAction(form(bytes, await tokenFor(bytes)));
    assert.deepEqual([result.kind, result.insertedCount, result.duplicateCount], ['imported', 1, 2]);
    assert.equal(committed, 1);
    assert.equal(rolledBack, 0);
    assert.ok(queries[2].params.includes(true), 'new sections are active');
    assert.equal(queries[2].params.filter(v => v === 'Example Strand').length, 1, 'first within-file occurrence retained');
    assert.ok(queries[3].params.includes('Academic section 31; created.'));
    assert.equal(queries[3].params.filter(v => v === 'Academic Section Created').length, 1);
    assert.equal(audit.activityCategory('Academic Section Created'), 'users');
    assert.equal(audit.safeActivityDescription('Academic Section Created', 'Academic section 31; created.'), 'Academic section 31; created.');
});
test('all-ready rows becoming existing or concurrent duplicates produce no audit events', async () => {
    const bytes = await make();
    for (const existing of [true, false]) {
        pending.push(actor(), matches([match(2, existing ? 9 : null, existing ? false : null)]));
        if (!existing) pending.push(sectionInsert([]));
        const result = await service.confirmAcademicSectionImport(form(bytes, await tokenFor(bytes)));
        assert.deepEqual([result.kind, result.insertedCount, result.duplicateCount], ['no-new-sections', 0, 1]);
    }
    assert.ok(queries.every(q => !/insert into "activity_logs"/.test(q.query)));
});
test('confirmation rechecks actor under lock and makes no insertion after revocation', async () => {
    const bytes = await make();
    pending.push(actor([]));
    assert.equal((await service.confirmAcademicSectionImport(form(bytes, await tokenFor(bytes)))).kind, 'denied');
    assert.equal(queries.length, 1);
});
test('audit failure propagates through mocked rollback and returns uncertain-write recovery instructions', async () => {
    const bytes = await make();
    pending.push(actor(), matches([match(2)]), sectionInsert([[31]]), { ...auditInsert, error: new Error('private SQL details') });
    const result = await service.confirmAcademicSectionImport(form(bytes, await tokenFor(bytes)));
    assert.equal(result.kind, 'uncertain');
    assert.match(result.message, /Refresh.*Activity Log.*do not automatically resubmit/);
    assert.doesNotMatch(result.message, /private SQL details/);
    assert.equal(rolledBack, 1);
    assert.equal(committed, 0);
});
