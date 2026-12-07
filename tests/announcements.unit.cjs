/* eslint-disable @typescript-eslint/no-require-imports */
// Offline Drizzle SQL doubles only; never loads runtime database configuration.
const assert = require('node:assert/strict');
const { test, beforeEach, afterEach } = require('node:test');
const Module = require('node:module');
const fs = require('node:fs');
const { drizzle } = require('drizzle-orm/pg-proxy');
let pending, queries, session, rolledBack;
const db = drizzle(async (query, params) => {
    queries.push({ query, params });
    const next = pending.shift();
    assert.ok(next, `Unexpected SQL: ${query}`);
    assert.match(query, next.pattern);
    if (next.error) throw new Error('Synthetic failure');
    return { rows: next.rows ?? [] };
});
db.transaction = async work => { try { return await work(db); } catch (error) { rolledBack = true; throw error; } };
const originalLoad = Module._load;
Module._load = function (id, ...args) {
    if (id === 'server-only') return {};
    if (id === '@/lib/db') return { db };
    if (id === '@/lib/auth/session') return { getSession: async () => session };
    return originalLoad.call(this, id, ...args);
};
const validation = require('../lib/validations/announcement.ts');
const service = require('../lib/services/announcement.service.ts');
const repository = require('../lib/repositories/announcement.repository.ts');
const requestId = '11111111-1111-4111-8111-111111111111';
const input = audience => ({ title: 'Notice', message: 'First paragraph\n\nSecond paragraph', requestId, audience });
const record = (author = 7, archived = null, revision = 0) => [9, author, requestId, 'Notice', 'Message', 'everyone', null, '2026-12-02T00:00:00Z', '2026-12-02T00:00:00Z', revision, archived];
function actor(role = 1, main = false, active = true) {
    pending.push({ pattern: /from "users".*for share$/, rows: [[7, role, active, false, null]] },
        { pattern: /from "main_adviser_designation".*for share$/, rows: [[main ? 7 : 8]] });
    if (role === 2 && !main) pending.push({ pattern: /from "research_adviser_designations".*for share$/, rows: [] });
    session.roleId = role;
}
beforeEach(() => { pending = []; queries = []; session = { userId: 7, roleId: 1 }; rolledBack = false; });
afterEach(() => assert.equal(pending.length, 0));

test('current Admin/Main permission and own-authorship management matrix', () => {
    for (const roleId of [1, 2, 3, 4]) for (const isMain of [true, false]) {
        const actor = { id: 7, roleId, isMain };
        assert.equal(service.canPublishAnnouncement(actor), roleId === 1 || roleId === 2 && isMain);
        assert.equal(service.canManageAnnouncement(actor, 8), roleId === 1);
        assert.equal(service.canManageAnnouncement(actor, 7), roleId === 1 || roleId === 2 && isMain);
    }
});
test('bounded plain text, strict audience and immutable edit payloads', () => {
    const audit = require('../lib/validations/admin-activity.ts');
    assert.equal(audit.safeActivityDescription('Announcement Published', 'Announcement 9; published.'), 'Announcement 9; published.');
    for (const audience of [{ mode: 'everyone', roleIds: [3] }, { mode: 'roles', roleIds: [] }, { mode: 'roles', roleIds: [3, 3] }, { mode: 'roles', roleIds: [5] }, { mode: 'sections', schoolYear: '2026-2028', sectionIds: [1] }])
        assert.equal(validation.publishAnnouncementSchema.safeParse(input(audience)).success, false);
    assert.equal(validation.publishAnnouncementSchema.safeParse({ ...input({ mode: 'everyone' }), title: '  ' }).success, false);
    assert.equal(validation.publishAnnouncementSchema.safeParse({ ...input({ mode: 'everyone' }), message: 'a'.repeat(10001) }).success, false);
    assert.equal(validation.editAnnouncementSchema.safeParse({ id: 9, revision: 0, title: 'x', message: 'y', audience: { mode: 'everyone' } }).success, false);
    assert.match(validation.publishAnnouncementSchema.parse(input({ mode: 'everyone' })).message, /\n\n/);
});
test('inactive accounts, Co-Advisers and Students cannot publish', async () => {
    for (const [role, active] of [[1, false], [2, true], [3, true], [4, true]]) {
        actor(role, false, active);
        assert.equal((await service.mutateAnnouncement('publish', input({ mode: 'everyone' }))).success, false);
    }
    assert.equal(queries.length, 9);
    assert(queries.every(({ query }) => query.startsWith('select ')), 'Denied actors never reach a write');
});
test('publish, generic recipient notification INSERT SELECT and audit share transaction', async () => {
    actor();
    pending.push({ pattern: /^insert into "announcements".*on conflict.*do nothing returning/, rows: [record()] },
        { pattern: /^insert into "notifications".*select.*on conflict.*do nothing/s },
        { pattern: /^insert into "activity_logs"/ });
    assert.equal((await service.mutateAnnouncement('publish', input({ mode: 'everyone' }))).success, true);
    const notification = queries[3];
    assert.match(notification.query, /"users"\."is_active" =/);
    assert.match(notification.query, /"users"\."id" <>/);
    assert.match(notification.query, /email_verification_required/);
    assert.ok(!notification.params.includes('Notice'));
    assert.match(notification.query, /announcement_id.*user_id.*do nothing/s);
});
test('same publication request produces no duplicate notifications or audit', async () => {
    actor(); pending.push({ pattern: /^insert into "announcements".*on conflict.*do nothing returning/, rows: [] });
    assert.equal((await service.mutateAnnouncement('publish', input({ mode: 'everyone' }))).success, true);
    assert.equal(queries.length, 3);
});
test('invalid or cross-year section and unknown strand are rejected before insert', async () => {
    for (const audience of [{ mode: 'sections', schoolYear: '2026-2027', sectionIds: [10] }, { mode: 'strands', schoolYear: '2026-2027', strands: ['Unknown'] }]) {
        actor(); pending.push({ pattern: /from "academic_sections".*for share$/, rows: [[10, '2025-2026', 'STEM', 'A']] });
        assert.equal((await service.mutateAnnouncement('publish', input(audience))).success, false);
    }
});
test('valid academic criteria persist before recipient lookup', async () => {
    actor(2, true);
    pending.push({ pattern: /from "academic_sections".*for share$/, rows: [[10, '2026-2027', 'STEM', 'A']] },
        { pattern: /^insert into "announcements"/, rows: [record()] }, { pattern: /^insert into "announcement_targets"/ },
        { pattern: /^insert into "notifications"/ }, { pattern: /^insert into "activity_logs"/ });
    assert.equal((await service.mutateAnnouncement('publish', input({ mode: 'strands', schoolYear: '2026-2027', strands: ['STEM'] }))).success, true);
});
test('notification persistence failure aborts publication transaction and does not write audit', async () => {
    actor(); pending.push({ pattern: /^insert into "announcements"/, rows: [record()] }, { pattern: /^insert into "notifications"/, error: true });
    assert.equal((await service.mutateAnnouncement('publish', input({ mode: 'everyone' }))).success, false);
    assert.equal(rolledBack, true);
    assert.ok(!queries.some(item => item.query.startsWith('insert into "activity_logs"')));
});
test('Admin edits another publisher without changing authorship, audience or publication time', async () => {
    actor(); pending.push({ pattern: /from "announcements"(?!.*for update)/, rows: [record(8)] },
        { pattern: /from "announcements".*for update$/, rows: [record(8)] },
        { pattern: /^update "announcements"/ }, { pattern: /^insert into "activity_logs"/ });
    assert.equal((await service.mutateAnnouncement('edit', { id: 9, revision: 0, title: 'Edited', message: 'Changed' })).success, true);
    const update = queries.find(({ query }) => query.startsWith('update "announcements"')).query;
    assert.match(update, /"revision" =/);
    assert.doesNotMatch(update, /set.*(?:author_id|audience_mode|school_year|published_at)/);
    assert.ok(!queries.some(item => item.query.startsWith('insert into "notifications"')));
});
test('Main cannot manage another author; archived and stale content cannot mutate', async () => {
    for (const [role, main, row] of [[2, true, record(8)], [1, false, record(7, '2026-12-02T01:00:00Z')], [1, false, record(7, null, 1)]]) {
        actor(role, main); pending.push({ pattern: /from "announcements"(?!.*for update)/, rows: [row] });
        if (role === 1) pending.push({ pattern: /from "announcements".*for update$/, rows: [row] });
        assert.equal((await service.mutateAnnouncement('archive', { id: 9, revision: 0 })).success, false);
    }
});
test('archive updates lifecycle and audit only, never notifications', async () => {
    actor(); pending.push({ pattern: /from "announcements"(?!.*for update)/, rows: [record()] },
        { pattern: /from "announcements".*for update$/, rows: [record()] },
        { pattern: /^update "announcements" set "updated_at".*"archived_at"/ }, { pattern: /^insert into "activity_logs"/ });
    assert.equal((await service.mutateAnnouncement('archive', { id: 9, revision: 0 })).success, true);
});
test('recipient list/direct/widget reuse role, Student-only academic and affiliation predicate', async () => {
    for (const options of [{}, { id: 9 }, { latest: true }]) {
        actor(3); pending.push({ pattern: /from "announcements".*"archived_at" is null.*exists/, rows: [] });
        const result = await service.readAnnouncements(options.id ? { id: options.id } : {}, options.latest ?? false);
        assert.equal(result.success, true);
        const query = queries.at(-1).query;
        assert.match(query, /t.role_id = "users"\."role_id"/);
        assert.match(query, /"users"\."role_id" = 3 and exists/);
        assert.match(query, /s.id = "users"\."academic_section_id"/);
        assert.match(query, /s.school_year = "announcements"\."school_year"/);
        assert.match(query, /t.section_id = s.id/);
        assert.match(query, /lower\(t.strand\) = lower\(s.strand\)/);
        assert.equal(result.data.records.length, 0);
    }
});
test('nonpublisher cannot request archived management history', async () => {
    actor(3); assert.equal((await service.readAnnouncements({ archived: true })).success, false);
});
test('offline migration metadata is additive, chained and schema-consistent', () => {
    const journal = JSON.parse(fs.readFileSync('db/migrations/meta/_journal.json'));
    assert.equal(journal.entries[31].idx, 31);
    assert.equal(journal.entries[31].tag, '0031_institutional_announcements');
    const previous = JSON.parse(fs.readFileSync('db/migrations/meta/0030_snapshot.json'));
    const next = JSON.parse(fs.readFileSync('db/migrations/meta/0031_snapshot.json'));
    assert.equal(next.prevId, previous.id);
    assert.equal(Object.keys(next.tables).length, Object.keys(previous.tables).length + 2);
    for (const [name, table] of Object.entries(previous.tables)) {
        if (name !== 'public.notifications') assert.deepEqual(next.tables[name], table);
    }
    const migration = fs.readFileSync('db/migrations/0031_institutional_announcements.sql', 'utf8');
    assert.doesNotMatch(migration, /(?:^|;)\s*(?:DROP|DELETE|TRUNCATE)\s/im);
    assert.match(migration, /notification_announcement_recipient_unique/);
    assert.match(migration, /announcements_request_unique/);
    assert.ok(repository.announcementEligibility);
});
