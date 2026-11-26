import "server-only";
import { createHash } from "node:crypto";
import type { z } from "zod";
import { getCurrentAccount } from "@/lib/auth/current-account";
import { consumeAuthBuckets } from "@/lib/repositories/auth-rate-limit.repository";
import { persistGroupMessage, readGroupMessageUpdates, readMessageConversation, readMessageConversations,
    readOlderGroupMessages, readRecentGroupMessages, readGroupMessageUnreadSummary, acknowledgeGroupMessages } from "@/lib/repositories/group-message.repository";
import { messageConversationSchema, messageConversationsSchema, messageOlderSchema, messageRecentSchema,
    messageUpdatesSchema, sendGroupMessageSchema, messageUnreadSummarySchema, acknowledgeGroupMessagesSchema } from "@/lib/validations/group-message";
import type { GroupMessage, MessagingFailure, MessagingResult, MessageUnreadSummary, MessageReadAcknowledgment } from "@/types/group-message";

const denied: MessagingFailure = { success: false, kind: "denied", message: "This conversation is not available to your account." };
const invalid: MessagingFailure = { success: false, kind: "invalid", message: "Check the message, group and pagination values." };
const unavailable: MessagingFailure = { success: false, kind: "unavailable", message: "Messages could not be loaded. Clear private results and refresh when access is restored." };

async function read<I, O>(schema: z.ZodType<I>, input: unknown, operation: (actor: { userId: number; roleId: number }, input: I) => Promise<O | null>): Promise<MessagingResult<O>> {
    const parsed = schema.safeParse(input);
    if (!parsed.success) return invalid;
    try {
        const actor = await getCurrentAccount();
        if (!actor) return denied;
        const data = await operation(actor, parsed.data);
        return data === null ? denied : { success: true, data };
    } catch { return unavailable; }
}
export async function listMessageConversations(input: unknown) {
    return read(messageConversationsSchema, input, (actor, data) => readMessageConversations(actor, data.limit, data.offset));
}
export async function getMessageConversation(input: unknown) {
    return read(messageConversationSchema, input, (actor, data) => readMessageConversation(actor, data.groupId));
}
export async function getRecentGroupMessages(input: unknown) {
    return read(messageRecentSchema, input, (actor, data) => readRecentGroupMessages(actor, data.groupId, data.limit));
}
export async function getOlderGroupMessages(input: unknown) {
    return read(messageOlderSchema, input, (actor, data) => readOlderGroupMessages(actor, data.groupId, data.limit, data.before));
}
export async function getGroupMessageUpdates(input: unknown) {
    return read(messageUpdatesSchema, input, (actor, data) => readGroupMessageUpdates(actor, data.groupId, data.limit, data.cursor.afterId));
}

// Best-effort process-local duplicate/in-flight protection, never content deduplication.
// No private text is cached. No cross-process/durable exactly-once guarantee.
const attempts = new Map<string, number>();
const inFlight = new Set<number>();
const retryWindow = 10 * 60 * 1000;
export const MESSAGE_SEND_LIMIT = 120; // Existing DB-clock 15-minute bucket; all groups per account.

export async function sendGroupMessage(input: unknown): Promise<MessagingResult<GroupMessage>> {
    const parsed = sendGroupMessageSchema.safeParse(input);
    if (!parsed.success) return invalid;
    const actor = await getCurrentAccount();
    if (!actor) return denied;
    const now = Date.now();
    for (const [key, expires] of attempts) if (expires <= now) attempts.delete(key);
    const key = `${actor.userId}:${parsed.data.requestId.toLowerCase()}`;
    if (attempts.has(key)) return { success: false, kind: "duplicate", message: "This send was already attempted. Reconcile message history before sending again." };
    if (inFlight.has(actor.userId) || attempts.size >= 2048) return { success: false, kind: "busy", message: "A send is still being processed. Wait and refresh before retrying." };
    attempts.set(key, now + retryWindow);
    inFlight.add(actor.userId);
    try {
        const result = await persistGroupMessage(actor, parsed.data.groupId, parsed.data.content, async () => {
            const digest = createHash("sha256").update(`thesishs-group-message-send-v1:${actor.userId}`).digest("hex");
            // Reuse atomic, database-clock counters. No auth-config bypass, new table,
            // external service, client identity, or message content in the bucket.
            return consumeAuthBuckets({ keyDigest: digest, limit: MESSAGE_SEND_LIMIT }, []);
        });
        if (!result || result.kind === "denied") return denied;
        if (result.kind === "invalid") return invalid;
        if (result.kind === "limited") return { success: false, kind: "limited", message: "Message limit reached. Wait up to 15 minutes before sending again." };
        return { success: true, data: result.message };
    } catch {
        // A failed COMMIT acknowledgement can follow a successful commit. Do not
        // claim rejection or automatically retry an insert with an uncertain result.
        return { success: false, kind: "unconfirmed", message: "The send could not be confirmed. Refresh and reconcile history before deciding whether to send again." };
    } finally { inFlight.delete(actor.userId); }
}

export async function getGroupMessageUnreadSummary(input: unknown): Promise<MessagingResult<MessageUnreadSummary>> {
    return read(messageUnreadSummarySchema, input, actor => readGroupMessageUnreadSummary(actor));
}
export async function acknowledgeGroupMessageRead(input: unknown): Promise<MessagingResult<MessageReadAcknowledgment>> {
    const result = await read(acknowledgeGroupMessagesSchema, input, (actor, data) => acknowledgeGroupMessages(actor, data.groupId, data.messageId));
    if (!result.success) return result;
    return result.data.kind === "invalid" ? invalid : { success: true as const, data: { groupId: result.data.groupId, lastReadMessageId: result.data.lastReadMessageId } };
}
