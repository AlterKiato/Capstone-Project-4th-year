/* eslint-disable @typescript-eslint/no-require-imports */
// Offline only: scripted Drizzle responses; never imports runtime configuration or connects.
// node --import tsx --test --test-concurrency=1 tests/wp4g-academic-foundation.unit.cjs
const assert = require('node:assert/strict');
const { test, beforeEach, afterEach } = require('node:test');
const Module = require('node:module');
const fs = require('node:fs');
const { drizzle } = require('drizzle-orm/pg-proxy');
let session, pending, queries, transactions;
const db = drizzle(async (query, params) => {
    queries.push({ query, params });
    const response = pending.shift();
    assert.ok(response, `Unexpected query: ${query}`);
    assert.match(query, response.pattern);
    if (response.error) throw response.error;
    return { rows: response.rows ?? [] };
});
db.transaction = async work => { transactions++; return work(db); };
const originalLoad = Module._load;
Module._load = function(id, ...args) {
    if (id === 'server-only') return {};
    if (id === '@/lib/db') return { db };
    if (id === '@/lib/auth/session') return { getSession: async () => session };
    if (id === './group-message-read-state.repository') return { reconcileAccountMessageReaders: async () => {} };
    return originalLoad.call(this, id, ...args);
};
const validation = require('../lib/validations/academic-section.ts');
const service = require('../lib/services/academic-section.service.ts');
const repository = require('../lib/repositories/academic-section.repository.ts');
const userRepository = require('../lib/repositories/user.repository.ts');
const adviserRepository = require('../lib/repositories/adviser-groups.repository.ts');
const audit = require('../lib/validations/admin-activity.ts');
const admin = [1, 1, true, null, false, null];
const student = (section = null, role = 3, active = true, verificationRequired = false) => [7, role, active, section, verificationRequired, null];
const accountLock = rows => ({ pattern: /from "users".*order by "users"\."id" asc for update$/, rows });
const sectionRow = (year = '2026-2027') => [9, 'Example Strand', 'Example Section', year, true, '2026-11-28 00:00:00', '2026-11-28 00:00:00'];
beforeEach(() => { session = { userId: 7, roleId: 3 }; pending = []; queries = []; transactions = 0; });
afterEach(() => { assert.equal(pending.length, 0, 'All expected queries were used'); });

test('labels normalize Unicode/ASCII whitespace; blank, long and malformed school years fail', () => {
    const input = { strand: ' \tExample\u00a0\u2003Strand\n', section: '\u3000Section\r A ', schoolYear: '2026-2027' };
    assert.deepEqual(validation.academicSectionSchema.parse(input), { strand: 'Example Strand', section: 'Section A', schoolYear: '2026-2027' });
    for (const strand of ['', ' \t\n\u0085\u00a0\u3000', 'x'.repeat(51)])
        assert.equal(validation.academicSectionSchema.safeParse({ ...input, strand }).success, false);
    for (const schoolYear of ['2026-2028', '2027-2026', '2026/2027', '26-27', '2026-2027\n', ' 2026-2027', '9999-10000', '0000-0001'])
        assert.equal(validation.academicSectionSchema.safeParse({ ...input, schoolYear }).success, false);
});

test('Student cannot supply a target/role, clear affiliation, or reach Admin operations', async () => {
    for (const input of [{ sectionId: 9, userId: 8 }, { sectionId: 9, roleId: 1 }, { sectionId: null }])
        assert.equal((await service.selectOwnAcademicSection(input)).success, false);
    assert.equal((await service.createAcademicSection({ strand: 'A', section: 'B', schoolYear: '2026-2027' })).success, false);
    assert.equal((await service.getAcademicSectionDirectory()).success, false);
    session = null;
    assert.equal((await service.selectOwnAcademicSection({ sectionId: 9 })).success, false);
    assert.equal(queries.length, 0);
});

test('self-selection uses session account and locks it before active section; audit shares transaction', async () => {
    pending = [accountLock([student()]), { pattern: /from "academic_sections".*for share$/, rows: [[true]] },
        { pattern: /^update "users" set "academic_section_id"/ }, { pattern: /^insert into "activity_logs"/ }];
    assert.equal((await service.selectOwnAcademicSection({ sectionId: 9 })).success, true);
    assert.equal(transactions, 1);
    assert.deepEqual(queries[0].params, [7]);
    assert.ok(queries[2].params.includes(7));
    assert.ok(queries[3].params.includes('Student 7; academic section none -> 9; source self.'));
});

test('an established affiliation cannot be overwritten by another self-selection', async () => {
    pending = [accountLock([student(8)])];
    assert.equal((await service.selectOwnAcademicSection({ sectionId: 9 })).success, false);
    assert.equal(queries.length, 1);
});

test('transaction rechecks current role, status and pending verification', async () => {
    for (const account of [student(null, 2), student(null, 3, false), student(null, 3, true, true)]) {
        pending = [accountLock([account])];
        assert.equal((await service.selectOwnAcademicSection({ sectionId: 9 })).success, false);
    }
    assert.equal(queries.some(q => q.query.startsWith('update')), false);
});

test('missing/inactive section rejects a new assignment before writing', async () => {
    for (const rows of [[], [[false]]]) {
        pending = [accountLock([student()]), { pattern: /from "academic_sections".*for share$/, rows }];
        assert.equal((await service.selectOwnAcademicSection({ sectionId: 9 })).success, false);
    }
    assert.equal(queries.some(q => q.query.startsWith('update')), false);
});

test('Admin clear permits later initial selection, and replacing an affiliation checks active section', async () => {
    session = { userId: 1, roleId: 1 };
    pending = [accountLock([admin, student(8)]), { pattern: /^update "users"/ }, { pattern: /^insert into "activity_logs"/ }];
    assert.equal((await service.setStudentAcademicAffiliation({ userId: 7, sectionId: null })).success, true);
    assert.ok(queries[2].params.includes('Student 7; academic section 8 -> none; source admin.'));
    session = { userId: 7, roleId: 3 };
    pending = [accountLock([student()]), { pattern: /from "academic_sections".*for share$/, rows: [[true]] },
        { pattern: /^update "users"/ }, { pattern: /^insert into "activity_logs"/ }];
    assert.equal((await service.selectOwnAcademicSection({ sectionId: 9 })).success, true);
    session = { userId: 1, roleId: 1 };
    pending = [accountLock([admin, student(9)]), { pattern: /from "academic_sections".*for share$/, rows: [[true]] },
        { pattern: /^update "users"/ }, { pattern: /^insert into "activity_logs"/ }];
    assert.equal((await service.setStudentAcademicAffiliation({ userId: 7, sectionId: 10 })).success, true);
});

test('Admin assignment rechecks actor and target role under account locks', async () => {
    session = { userId: 1, roleId: 1 };
    pending = [accountLock([[1, 2, true, null, false, null], student()])];
    assert.equal((await service.setStudentAcademicAffiliation({ userId: 7, sectionId: 9 })).success, false);
    pending = [accountLock([admin, student(null, 2)])];
    assert.equal((await service.setStudentAcademicAffiliation({ userId: 7, sectionId: 9 })).success, false);
});

test('deactivation takes section UPDATE lock and never clears existing user references', async () => {
    pending = [accountLock([admin]), { pattern: /from "academic_sections".*for update$/, rows: [sectionRow()] },
        { pattern: /^update "academic_sections"/ }, { pattern: /^insert into "activity_logs"/ }];
    assert.equal((await repository.setAcademicSectionActive(1, 9, false)).kind, 'saved');
    assert.equal(queries.some(q => q.query.startsWith('update "users"')), false);
    assert.ok(queries[3].params.includes('Academic section 9; active true -> false.'));
});

test('referenced section cannot change year; label corrections record before/after evidence atomically', async () => {
    const input = { id: 9, strand: 'Correct Strand', section: 'Correct Section', schoolYear: '2027-2028', correctionReason: 'Genuine label error' };
    pending = [accountLock([admin]), { pattern: /from "academic_sections".*for update$/, rows: [sectionRow()] },
        { pattern: /from "users".*"academic_section_id"/, rows: [[7]] }];
    assert.equal((await repository.correctAcademicSection(1, input)).kind, 'cohort-protected');
    pending = [accountLock([admin]), { pattern: /from "academic_sections".*for update$/, rows: [sectionRow()] },
        { pattern: /from "users".*"academic_section_id"/, rows: [[7]] },
        { pattern: /^update "academic_sections"/ }, { pattern: /^insert into "activity_logs"/ }, { pattern: /^insert into "activity_logs"/ }];
    assert.equal((await repository.correctAcademicSection(1, { ...input, schoolYear: '2026-2027' })).kind, 'saved');
    const evidence = JSON.parse(queries.at(-1).params.find(value => typeof value === 'string' && value.startsWith('{')));
    assert.equal(evidence.previous.strand, 'Example Strand');
    assert.equal(evidence.next.strand, 'Correct Strand');
    assert.equal(evidence.reason, input.correctionReason);
});

test('audit failure rejects the transaction callback instead of returning mutation success', async () => {
    pending = [accountLock([student()]), { pattern: /from "academic_sections".*for share$/, rows: [[true]] },
        { pattern: /^update "users"/ }, { pattern: /^insert into "activity_logs"/, error: Error('SYNTHETIC audit failure') }];
    await assert.rejects(repository.assignAcademicAffiliation(7, 9, { mode: 'self' }),
        error => error.cause?.message === 'SYNTHETIC audit failure');
});

test('own projection retains inactive affiliation and offers active options only while unassigned', async () => {
    const inactive = sectionRow(); inactive[4] = false;
    pending = [{ pattern: /from "users".*for share$/, rows: [student(9)] },
        { pattern: /from "academic_sections"/, rows: [inactive] }];
    const assigned = await repository.readOwnAcademicAffiliation(7);
    assert.equal(assigned.affiliation.isActive, false);
    assert.deepEqual(assigned.options, []);
    pending = [{ pattern: /from "users".*for share$/, rows: [student()] },
        { pattern: /from "academic_sections".*where "academic_sections"\."is_active" = \$/, rows: [sectionRow()] }];
    const unassigned = await repository.readOwnAcademicAffiliation(7);
    assert.equal(unassigned.affiliation, null);
    assert.equal(unassigned.options.length, 1);
    assert.equal(queries.at(-1).params[0], true);
});

test('Admin section directory rechecks authority; Main selection uses joined affiliation and institutional predicate', async () => {
    pending = [{ pattern: /from "users".*for share$/, rows: [student()] }];
    assert.equal(await repository.readAcademicSectionsForAdmin(7), null);
    pending = [{ pattern: /from "users".*for share$/, rows: [admin] },
        { pattern: /from "academic_sections".*order by/, rows: [sectionRow()] }];
    assert.equal((await repository.readAcademicSectionsForAdmin(1)).length, 1);
    pending = [{ pattern: /left join "academic_sections".*exists \(select 1 from "main_adviser_designation"/ }];
    assert.deepEqual(await adviserRepository.readEligibleGroupStudents(2, 4), []);
    assert.ok(queries.at(-1).params.includes(4));
});

test('role-change clears affiliation and audits within existing transaction; status update preserves it', async () => {
    const locks = [{ pattern: /from "users".*for update$/, rows: [[1, 1, true, null], [7, 3, true, 9]] },
        { pattern: /from "main_adviser_designation".*for update$/, rows: [[2]] }];
    pending = [...locks, { pattern: /^update "users"/, rows: [[7, 'Example', 'Student']] }, { pattern: /^insert into "activity_logs"/ }];
    assert.equal((await userRepository.updateManagedUserForAdmin(1, 7, { roleId: 2 })).kind, 'updated');
    assert.match(queries[2].query, /"academic_section_id" = \$/);
    assert.ok(queries[3].params.includes('Student 7; academic section 9 -> none; source role-change.'));
    queries = [];
    pending = [...locks, { pattern: /^update "users"/, rows: [[7, 'Example', 'Student']] }];
    assert.equal((await userRepository.updateManagedUserForAdmin(1, 7, { isActive: false })).kind, 'updated');
    assert.doesNotMatch(queries[2].query, /"academic_section_id" =/);
});

test('history/export allows reviewed ID-only metadata; correction free text stays withheld', () => {
    assert.equal(audit.activityCategory('Student Academic Affiliation Changed'), 'users');
    assert.equal(audit.activityCategory('Academic Section Correction Evidence'), 'users');
    const text = 'Student 7; academic section 9 -> none; source role-change.';
    assert.equal(audit.safeActivityDescription('Student Academic Affiliation Changed', text), text);
    assert.equal(audit.safeActivityDescription('Academic Section Correction Evidence', '{"reason":"PRIVATE_TEXT"}'), null);
    assert.equal(audit.safeActivityDescription('Academic Section Created', 'Academic section 9; created. PRIVATE_TEXT'), null);
    assert.deepEqual(audit.ACTIVITY_EXPORT_LIMITS, { pdf: 500, xlsx: 5000 });
});

test('migration history is additive and matches intended schema only (source inspection)', () => {
    const previous = JSON.parse(fs.readFileSync('db/migrations/meta/0028_snapshot.json', 'utf8'));
    const next = JSON.parse(fs.readFileSync('db/migrations/meta/0029_snapshot.json', 'utf8'));
    assert.equal(next.prevId, previous.id);
    const unchanged = Object.keys(previous.tables).filter(name => name !== 'public.users');
    for (const name of unchanged) assert.deepEqual(next.tables[name], previous.tables[name]);
    const userBefore = structuredClone(previous.tables['public.users']);
    const userAfter = structuredClone(next.tables['public.users']);
    delete userAfter.columns.academic_section_id;
    delete userAfter.indexes.users_academic_section_idx;
    delete userAfter.foreignKeys.users_academic_section_id_academic_sections_id_fk;
    delete userAfter.checkConstraints.users_academic_section_student_check;
    assert.deepEqual(userAfter, userBefore);
    assert.equal(Object.keys(next.tables).length, Object.keys(previous.tables).length + 1);
    const sql = fs.readFileSync('db/migrations/0029_academic_sections.sql', 'utf8');
    assert.match(sql, /ON DELETE restrict/);
    assert.match(sql, /"role_id" = 3/);
    assert.match(sql, /USING btree \("school_year",lower\("strand"\),lower\("section"\)\)/);
    assert.doesNotMatch(sql, /DROP |DELETE FROM|UPDATE "users"|GRANT |ENABLE ROW LEVEL|DISABLE ROW LEVEL/);
    assert.equal(JSON.parse(fs.readFileSync('db/migrations/meta/_journal.json', 'utf8')).entries.length, 30);
});
