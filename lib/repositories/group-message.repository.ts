import { currentResearchAdviserPredicate } from "./research-adviser.repository";
import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { groupMembers, groupMessages, mainAdviserDesignation,
    researchGroups, users, researchAdviserDesignations, researchGroupAdviserAssignments } from "@/db/schema";
import { eligibleGroupStudent, managedGroupAuthority } from "@/lib/auth/group-permissions";
import { groupMessageReadingAccess } from "./group-message-access";
import type { MessagePreview, MessageConversation } from "@/types/group-message";
import type { MessageHistoryCursor } from "@/lib/validations/group-message";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Actor = { userId: number; roleId: number };
const accountProjection = { id: users.id, roleId: users.roleId, isActive: users.isActive,
    emailVerificationRequired: users.emailVerificationRequired, emailVerifiedAt: users.emailVerifiedAt };
const timestamp = sql<string>`to_char(${groupMessages.createdAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
const projection = { id: groupMessages.id, groupId: groupMessages.groupId, senderId: groupMessages.senderId,
    senderName: sql<string>`trim(${users.firstName} || ' ' || ${users.lastName})`, content: groupMessages.content, createdAt: timestamp };

/** Accounts ascending -> singleton -> groups ascending -> memberships -> assignments.
 * All application sends lock the group FOR UPDATE BEFORE allocating a message ID.
 * Reads hold SHARE on the same group until both rows and watermark are selected.
 * Account/leader hints are never used as authority and missing new hints fail closed.
 */
async function locked<T>(actor: Actor, groupId: number | null, limit: number, offset: number, sending: boolean,
    operation: (tx: Transaction, conversations: MessageConversation[]) => Promise<T>) {
    return db.transaction(async tx => {
        await tx.execute(sql`set local lock_timeout = '3s'`);
        await tx.execute(sql`set local statement_timeout = '5s'`);
        const candidates = groupId === null ? await tx.select({ id: researchGroups.id }).from(researchGroups)
            .where(and(eq(researchGroups.status, "active"), groupMessageReadingAccess(actor.userId)))
            .orderBy(sql`(select max(${groupMessages.createdAt}) from ${groupMessages} where ${groupMessages.groupId} = ${researchGroups.id}) desc nulls last`,
                sql`(select max(${groupMessages.id}) from ${groupMessages} where ${groupMessages.groupId} = ${researchGroups.id}) desc nulls last`, asc(researchGroups.id))
            .limit(limit + 1).offset(offset) : [{ id: groupId }];
        const ids = candidates.map(row => row.id);
        const hints = ids.length ? await tx.select({ userId: groupMembers.userId }).from(groupMembers).where(inArray(groupMembers.groupId, ids)) : [];
        const [mainHint] = await tx.select({ id: mainAdviserDesignation.mainAdviserId }).from(mainAdviserDesignation).where(eq(mainAdviserDesignation.id, 1));
        const accounts = await tx.select(accountProjection).from(users).where(inArray(users.id,
            [...new Set([actor.userId, ...hints.map(row => row.userId), ...(mainHint?.id ? [mainHint.id] : [])])]))
            .orderBy(asc(users.id)).for(sending ? "update" : "share");
        const account = accounts.find(row => row.id === actor.userId);
        if (!account?.isActive || account.roleId !== actor.roleId || ![2, 3].includes(account.roleId) ||
            (account.roleId === 3 && !eligibleGroupStudent(account))) return null;
        const [designation] = await tx.select({ id: mainAdviserDesignation.mainAdviserId }).from(mainAdviserDesignation)
            .where(eq(mainAdviserDesignation.id, 1)).for("share");
        if (!designation || designation.id !== mainHint?.id) return null;
        const main = accounts.find(row => row.id === designation.id);
        const mainEligible = Boolean(main?.isActive && main.roleId === 2);
        const [ra] = account.roleId === 2 && account.id !== main?.id ? await tx.select({ id: researchAdviserDesignations.id })
            .from(researchAdviserDesignations).where(and(eq(researchAdviserDesignations.adviserId, account.id),
                sql`${researchAdviserDesignations.revokedAt} is null`, currentResearchAdviserPredicate(account.id))).for("share") : [];
        const groups = ids.length ? await tx.select().from(researchGroups).where(inArray(researchGroups.id, ids))
            .orderBy(asc(researchGroups.id)).for(sending ? "update" : "share") : [];
        const members = ids.length ? await tx.select().from(groupMembers).where(inArray(groupMembers.groupId, ids))
            .orderBy(asc(groupMembers.id)).for("share") : [];
        if (members.some(row => !accounts.some(account => account.id === row.userId))) return null;
        const raGroups = ra && ids.length ? await tx.select({ groupId: researchGroupAdviserAssignments.groupId }).from(researchGroupAdviserAssignments)
            .where(and(eq(researchGroupAdviserAssignments.designationId, ra.id), inArray(researchGroupAdviserAssignments.groupId, ids),
                sql`${researchGroupAdviserAssignments.endedAt} is null`)).for("share") : [];
        const conversations: MessageConversation[] = [];
        for (const candidate of candidates) {
            const group = groups.find(row => row.id === candidate.id);
            if (!group || group.status !== "active" || !["legacy", "leader_managed"].includes(group.permissionMode)) continue;
            const ownMembers = members.filter(row => row.groupId === group.id);
            const adviser = account.roleId === 2 && ((mainEligible && main?.id === account.id) || raGroups.some(row => row.groupId === group.id));
            if (!adviser && !(account.roleId === 3 && ownMembers.some(row => row.userId === account.id))) continue;
            const authority = managedGroupAuthority(account.id, group, ownMembers, accounts);
            const canSend = adviser || authority.canSendMessages;
            conversations.push({ groupId: group.id, name: group.groupName, strand: group.strand, section: group.section, canRead: true, canSend,
                sendDeniedReason: canSend ? null : group.permissionMode === "legacy" ? "Student messaging is unavailable for Legacy groups."
                    : !authority.leaderPresent ? "Student sending is paused until an eligible Group Leader is appointed."
                        : "Only the Group Leader and messaging delegates may send." });
        }
        if (groupId !== null && !conversations.length) return null;
        // Existing RAE-01 assignments had no RA reader cursor. Reconstruct their assignment-time
        // baseline once; never silently reset an existing cursor or infer authority from metadata.
        if (ra && conversations.length) await tx.execute(sql`insert into group_message_read_states (user_id,group_id,last_read_message_id)
            select ${account.id}, ga.group_id, (select max(m.id) from group_messages m where m.group_id=ga.group_id and m.created_at<=ga.assigned_at)
            from research_group_adviser_assignments ga where ga.designation_id=${ra.id} and ga.ended_at is null
            and ${inArray(sql`ga.group_id`, conversations.map(c => c.groupId))} on conflict (user_id,group_id) do nothing`);
        return operation(tx, conversations);
    });
}

async function history(tx: Transaction, conversation: MessageConversation, limit: number, before?: MessageHistoryCursor) {
    const condition = before ? sql`(${groupMessages.createdAt}, ${groupMessages.id}) < (${before.createdAt}::timestamptz, ${before.id})` : undefined;
    const rows = await tx.select(projection).from(groupMessages).innerJoin(users, eq(users.id, groupMessages.senderId))
        .where(and(eq(groupMessages.groupId, conversation.groupId), condition)).orderBy(desc(groupMessages.createdAt), desc(groupMessages.id)).limit(limit + 1);
    const hasOlder = rows.length > limit, messages = rows.slice(0, limit).reverse(), first = messages[0];
    return { conversation, messages, hasOlder, olderCursor: hasOlder && first ? { groupId: conversation.groupId, id: first.id, createdAt: first.createdAt } : null };
}

export async function readMessageConversations(actor: Actor, limit: number, offset: number) {
    return locked(actor, null, limit, offset, false, async (tx, conversations) => {
        const page = conversations.slice(0, limit), ids = page.map(row => row.groupId);
        // One indexed lateral lookup per group, in one bounded database round trip.
        const latest = ids.length ? await tx.execute<{ groupId: number; message: MessagePreview | null }>(sql`
            select g.id as "groupId", m.message from research_groups g left join lateral (
                select json_build_object('id', m.id, 'groupId', m.group_id, 'senderId', m.sender_id,
                    'senderName', trim(u.first_name || ' ' || u.last_name), 'preview', left(m.content, 160),
                    'createdAt', to_char(m.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')) as message
                from group_messages m join users u on u.id=m.sender_id where m.group_id=g.id
                order by m.created_at desc, m.id desc limit 1
            ) m on true where ${inArray(sql`g.id`, ids)}`) : [];
        return { conversations: page.map(row => ({ ...row, latestMessage: latest.find(item => item.groupId === row.groupId)?.message ?? null })),
            nextOffset: conversations.length > limit && offset + limit <= 100000 ? offset + limit : null };
    });
}
export async function readMessageConversation(actor: Actor, groupId: number) {
    return locked(actor, groupId, 1, 0, false, async (_tx, conversations) => conversations[0]);
}
export async function readRecentGroupMessages(actor: Actor, groupId: number, limit: number) {
    return locked(actor, groupId, 1, 0, false, async (tx, conversations) => {
        const page = await history(tx, conversations[0], limit);
        const [watermark] = await tx.select({ id: sql<number>`coalesce(max(${groupMessages.id}), 0)::int` }).from(groupMessages).where(eq(groupMessages.groupId, groupId));
        return { ...page, updatesCursor: { groupId, afterId: watermark.id } };
    });
}
export async function readOlderGroupMessages(actor: Actor, groupId: number, limit: number, before: MessageHistoryCursor) {
    return locked(actor, groupId, 1, 0, false, (tx, conversations) => history(tx, conversations[0], limit, before));
}
export async function readGroupMessageUpdates(actor: Actor, groupId: number, limit: number, afterId: number) {
    return locked(actor, groupId, 1, 0, false, async (tx, conversations) => {
        const rows = await tx.select(projection).from(groupMessages).innerJoin(users, eq(users.id, groupMessages.senderId))
            .where(and(eq(groupMessages.groupId, groupId), sql`${groupMessages.id} > ${afterId}`)).orderBy(asc(groupMessages.id)).limit(limit + 1);
        const messages = rows.slice(0, limit);
        return { conversation: conversations[0], messages, hasMore: rows.length > limit,
            cursor: { groupId, afterId: messages.at(-1)?.id ?? afterId } };
    });
}

/** No raw insert export: revalidates live authority and holds it through COMMIT.
 * Admission runs only after authorization; it cannot change the sender or payload.
 */
export async function persistGroupMessage(actor: Actor, groupId: number, content: string, admit: () => Promise<boolean>) {
    return locked(actor, groupId, 1, 0, true, async (tx, conversations) => {
        if (!conversations[0].canSend) return { kind: "denied" } as const;
        if (!await admit()) return { kind: "limited" } as const;
        // Mirror the database whitespace contract under its actual locale.
        const [valid] = await tx.execute<{ valid: boolean }>(sql`select char_length(${content}::text) between 1 and 2000
            and ${content}::text ~ '[^[:space:]]' as valid`);
        if (!valid.valid) return { kind: "invalid" } as const;
        const [saved] = await tx.insert(groupMessages).values({ groupId, senderId: actor.userId, content }).returning({ id: groupMessages.id });
        if (!saved) throw new Error("Message persistence unconfirmed.");
        const [message] = await tx.select(projection).from(groupMessages).innerJoin(users, eq(users.id, groupMessages.senderId)).where(eq(groupMessages.id, saved.id));
        return { kind: "saved", message } as const;
    });
}

/** One bounded authorized snapshot and one set-based count query; no acknowledgment. */
export async function readGroupMessageUnreadSummary(actor: Actor) {
    return locked(actor, null, 500, 0, false, async (tx, conversations) => {
        if (conversations.length > 500) throw Error("Unread scope exceeds the supported bound.");
        if (!conversations.length) return { groups: [], totalUnread: 0 };
        const ids = conversations.map(c => c.groupId);
        const rows = await tx.execute<{ groupId: number; reader: number | null; unread: string }>(sql`
            select g.id as "groupId", rs.user_id as reader, count(m.id)::text as unread
            from research_groups g left join group_message_read_states rs on rs.group_id=g.id and rs.user_id=${actor.userId}
            left join group_messages m on m.group_id=g.id and m.id>coalesce(rs.last_read_message_id,0) and m.sender_id<>${actor.userId}
            where ${inArray(sql`g.id`, ids)} group by g.id,rs.user_id`);
        // A missing lifecycle baseline is an integrity failure, never a silent reset.
        if (rows.some(row => row.reader === null)) throw Error("Unread baseline unavailable.");
        const groups = rows.map(row => ({ groupId: row.groupId, unreadCount: Number(row.unread) }));
        const totalUnread = groups.reduce((total, row) => total + row.unreadCount, 0);
        if (!Number.isSafeInteger(totalUnread)) throw Error("Unread count unavailable.");
        return { groups, totalUnread };
    });
}

export async function acknowledgeGroupMessages(actor: Actor, groupId: number, messageId: number) {
    return locked(actor, groupId, 1, 0, false, async tx => {
        if (messageId > 0) {
            const [message] = await tx.select({ id: groupMessages.id }).from(groupMessages)
                .where(and(eq(groupMessages.id, messageId), eq(groupMessages.groupId, groupId)));
            if (!message) return { kind: "invalid" } as const;
        }
        const [position] = await tx.execute<{ lastReadMessageId: number }>(sql`
            update group_message_read_states set
                last_read_message_id=nullif(greatest(coalesce(last_read_message_id,0),${messageId}),0),
                updated_at=case when ${messageId}>coalesce(last_read_message_id,0) then clock_timestamp() else updated_at end
            where user_id=${actor.userId} and group_id=${groupId}
            returning coalesce(last_read_message_id,0) as "lastReadMessageId"`);
        if (!position) throw Error("Unread baseline unavailable.");
        return { kind: "acknowledged", groupId, lastReadMessageId: position.lastReadMessageId } as const;
    });
}
