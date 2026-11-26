/* eslint-disable @typescript-eslint/no-require-imports */
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {getTableConfig,PgDialect}=require('drizzle-orm/pg-core'),{sql}=require('drizzle-orm');
const schema=require('../db/schema/index.ts'),v=require('../lib/validations/group-message.ts');
const operator=require('../scripts/migrate-local-message-read-states.cjs');
test('0026 is one pinned additive step and preserves the complete historical schema/source prefixes',()=>{
    assert.equal(operator.pending().length,27);
    const migration=fs.readFileSync('db/migrations/0026_group_message_read_states.sql','utf8');
    assert.doesNotMatch(migration,/^\s*(?:DELETE|DROP|TRUNCATE|UPDATE|CREATE TRIGGER)\b/im);
    assert(migration.indexOf('LOCK TABLE')<migration.indexOf('INSERT INTO'));
    assert(migration.indexOf('UNIQUE("group_id","id")')<migration.indexOf('REFERENCES "public"."group_messages"'));
});
test('read position has composite recipient identity, same-group nullable cursor and disposable cascading metadata',()=>{
    const c=getTableConfig(schema.groupMessageReadStates);
    assert.deepEqual(c.columns.map(c=>c.name),['user_id','group_id','last_read_message_id','updated_at']);
    assert.deepEqual(c.primaryKeys[0].columns.map(c=>c.name),['user_id','group_id']);
    assert.equal(c.columns[2].notNull,false);assert(c.foreignKeys.every(f=>f.onDelete==='cascade'));
    const cursor=c.foreignKeys.find(f=>f.getName()==='group_message_read_states_position_fk').reference();
    assert.deepEqual(cursor.columns.map(c=>c.name),['group_id','last_read_message_id']);
    assert.deepEqual(cursor.foreignColumns.map(c=>c.name),['group_id','id']);
    assert.equal(getTableConfig(schema.groupMessages).uniqueConstraints.length,1);
});
test('summary and acknowledgment reject supplied reader identities and unsafe/unbounded positions',()=>{
    assert(v.messageUnreadSummarySchema.safeParse({}).success);
    for(const input of [{userId:1},{groupId:1},{roleId:2}])assert(!v.messageUnreadSummarySchema.safeParse(input).success);
    for(const messageId of [0,1,2147483647])assert(v.acknowledgeGroupMessagesSchema.safeParse({groupId:1,messageId}).success);
    for(const messageId of [-1,1.5,'1',2147483648,null])assert(!v.acknowledgeGroupMessagesSchema.safeParse({groupId:1,messageId}).success);
    assert(!v.acknowledgeGroupMessagesSchema.safeParse({groupId:1,messageId:1,userId:2}).success);
});
test('rollout and runtime share the B2 reading predicate rather than sending/delegation rules',()=>{
    const {groupMessageReadingAccess}=require('../lib/repositories/group-message-access.ts');
    const q=new PgDialect().sqlToQuery(groupMessageReadingAccess(sql`recipient.id`));assert.deepEqual(q.params,[]);
    assert.match(q.sql,/reader\.role_id = 3/);assert.match(q.sql,/reader\.role_id = 2/);
    assert.match(q.sql,/email_verified_at/);assert.doesNotMatch(q.sql,/leader_member_id|can_send_messages/);
    assert(fs.readFileSync('db/migrations/0026_group_message_read_states.sql','utf8').includes(q.sql));
});
