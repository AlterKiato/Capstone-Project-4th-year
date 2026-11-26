/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test'), assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto'), Module = require('node:module');
const v = require('../lib/validations/group-message.ts');
const { managedGroupAuthority } = require('../lib/auth/group-permissions.ts');

test('strict text validation uses Unicode code points and preserves meaningful whitespace', () => {
    const input = content => ({ groupId: 1, requestId: randomUUID(), content });
    for (const content of ['hello', '  first\n  second  ', '😀'.repeat(2000), '<script>plain text</script>'])
        assert.equal(v.sendGroupMessageSchema.parse(input(content)).content, content);
    for (const content of ['', ' \t\r\n', '\u00a0', '😀'.repeat(2001), 'a'.repeat(2001), '\u0000', '\ud800', '\u0007x'])
        assert.equal(v.sendGroupMessageSchema.safeParse(input(content)).success, false);
    for (const extra of [{ senderId: 2 }, { roleId: 2 }, { createdAt: '2026-01-01' }, { canSend: true }])
        assert.equal(v.sendGroupMessageSchema.safeParse({ ...input('hello'), ...extra }).success, false);
});
test('paging is bounded, defaults to 30, and cannot cross conversation cursors', () => {
    assert.equal(v.messageRecentSchema.parse({ groupId: 1 }).limit, 30);
    for (const limit of [0, -1, 51, 1.5, '30']) assert.equal(v.messageRecentSchema.safeParse({ groupId: 1, limit }).success, false);
    for (const groupId of [0, -1, '1', 2147483648]) assert.equal(v.messageRecentSchema.safeParse({ groupId }).success, false);
    assert.equal(v.messageUpdatesSchema.safeParse({ groupId: 1, cursor: { groupId: 2, afterId: 0 } }).success, false);
    assert.equal(v.messageOlderSchema.safeParse({ groupId: 1, before: { groupId: 2, id: 1, createdAt: '2026-11-24T00:00:00.123456Z' } }).success, false);
});
test('history cursor retains microseconds and rejects invalid dates and alternative representations', () => {
    const cursor = { groupId: 1, id: 5, createdAt: '2026-11-24T00:00:00.123456Z' };
    assert.deepEqual(v.messageHistoryCursorSchema.parse(cursor), cursor);
    for (const createdAt of ['0000-01-01T00:00:00.123456Z', '2026-02-30T00:00:00.123456Z', '2026-11-24T24:00:00.123456Z', '2026-11-24T00:00:00.123Z',
        '2026-11-24T00:00:00.123456+00:00', '2026-11-24T00:00:00.1234567Z'])
        assert.equal(v.messageHistoryCursorSchema.safeParse({ ...cursor, createdAt }).success, false);
});
test('messaging reuses independent WP2-A leader/delegation/vacancy interpretation', () => {
    const group = { status: 'active', permissionMode: 'leader_managed', leaderMemberId: 1 };
    const members = [{ id: 1, userId: 3 }, { id: 2, userId: 4, canSendMessages: true, canManageTasks: false }, { id: 3, userId: 5 }];
    const accounts = [3, 4, 5].map(id => ({ id, roleId: 3, isActive: true }));
    assert.equal(managedGroupAuthority(3, group, members, accounts).canSendMessages, true);
    const delegated = managedGroupAuthority(4, group, members, accounts);
    assert.equal(delegated.canSendMessages, true); assert.equal(delegated.canManageTasks, false);
    assert.equal(managedGroupAuthority(5, group, members, accounts).canSendMessages, false);
    for (const change of [{ leaderMemberId: null }, { permissionMode: 'legacy' }, { status: 'archived' }])
        assert.equal(managedGroupAuthority(4, { ...group, ...change }, members, accounts).canSendMessages, false);
    assert.equal(members[1].canSendMessages, true);
});

test('actions/services validate and authenticate; duplicate, busy, uncertain and rate-limit results are safe', async () => {
    const original = Module._load; let actor = { userId: 3, roleId: 3 }, calls = 0, consume = 0, mode = 'saved', gate, entered;
    const message = { id: 1, groupId: 1, senderId: 3, senderName: 'Synthetic', content: 'hello', createdAt: '2026-11-24T00:00:00.123456Z' };
    const repository = {
        readMessageConversation: async () => { calls++; return mode === 'denied' ? null : { groupId: 1 }; },
        persistGroupMessage: async (who, groupId, content, admit) => {
            calls++; assert.equal(who.userId, 3); assert.equal(groupId, 1); assert.equal(content, 'hello');
            if (mode === 'denied') return null;
            if (mode === 'hold') { entered(); await gate; }
            if (mode === 'uncertain') throw Error('private SQL/connection data must not escape');
            if (!await admit()) return { kind: 'limited' };
            return { kind: 'saved', message };
        },
    };
    Module._load = function(id, ...args) {
        if (id === 'server-only') return {};
        if (id === '@/lib/auth/current-account') return { getCurrentAccount: async () => actor };
        if (id === '@/lib/repositories/group-message.repository') return repository;
        if (id === '@/lib/repositories/auth-rate-limit.repository') return { consumeAuthBuckets: async bucket => {
            consume++; assert.match(bucket.keyDigest, /^[a-f0-9]{64}$/); assert.equal(bucket.limit, 120); return mode !== 'limited';
        } };
        return original.call(this, id, ...args);
    };
    try {
        const service = require('../lib/services/group-message.service.ts');
        const actions = require('../lib/actions/group-message.action.ts');
        const input = () => ({ groupId: 1, requestId: randomUUID(), content: 'hello' });
        assert.equal((await actions.getMessageConversationAction({ groupId: '1' })).kind, 'invalid'); assert.equal(calls, 0);
        actor = null; assert.equal((await actions.getMessageConversationAction({ groupId: 1 })).kind, 'denied'); assert.equal(calls, 0);
        actor = { userId: 3, roleId: 3 };
        const first = input(); assert.deepEqual((await actions.sendGroupMessageAction(first)).data, message);
        assert.equal((await service.sendGroupMessage(first)).kind, 'duplicate'); assert.equal(consume, 1);
        // Same text with a new intentional request is allowed.
        assert.equal((await service.sendGroupMessage(input())).success, true); assert.equal(consume, 2);
        mode = 'hold'; let release;
        const blocked = new Promise(r => { entered = r; }); const waiting = new Promise(r => { release = r; }); gate = waiting;
        const pending = service.sendGroupMessage(input()); await blocked;
        assert.equal((await service.sendGroupMessage(input())).kind, 'busy'); release(); assert.equal((await pending).success, true);
        mode = 'uncertain'; const uncertain = input(); const result = await service.sendGroupMessage(uncertain);
        assert.equal(result.kind, 'unconfirmed'); assert.ok(!JSON.stringify(result).includes('private SQL'));
        assert.equal((await service.sendGroupMessage(uncertain)).kind, 'duplicate');
        mode = 'limited'; assert.equal((await service.sendGroupMessage(input())).kind, 'limited');
        mode = 'denied'; assert.equal((await actions.getMessageConversationAction({ groupId: 1 })).kind, 'denied');
        assert.equal((await service.sendGroupMessage(input())).kind, 'denied');
    } finally { Module._load = original; }
});
