import { z } from "zod";

const id = z.number().int().positive().max(2147483647);
export const MESSAGE_PAGE_SIZE = 30;
const limit = z.number().int().min(1).max(50).default(MESSAGE_PAGE_SIZE);

// PostgreSQL cursors retain all six fractional digits. Date is used only to validate
// the calendar portion, never to normalize or compare the actual cursor boundary.
const timestamp = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/).refine(value => {
    const milliseconds = value.slice(0, 23) + "Z";
    const parsed = new Date(milliseconds);
    return !value.startsWith("0000-") && Number.isFinite(parsed.getTime()) && parsed.toISOString() === milliseconds;
});
export const messageHistoryCursorSchema = z.strictObject({ groupId: id, id, createdAt: timestamp });
export const messageUpdatesCursorSchema = z.strictObject({ groupId: id, afterId: z.number().int().min(0).max(2147483647) });
export const messageConversationSchema = z.strictObject({ groupId: id });
export const messageRecentSchema = z.strictObject({ groupId: id, limit });
export const messageOlderSchema = z.strictObject({ groupId: id, before: messageHistoryCursorSchema, limit })
    .refine(value => value.groupId === value.before.groupId);
export const messageUpdatesSchema = z.strictObject({ groupId: id, cursor: messageUpdatesCursorSchema, limit })
    .refine(value => value.groupId === value.cursor.groupId);
export const messageConversationsSchema = z.strictObject({ limit, offset: z.number().int().min(0).max(100000).default(0) });
export const messageUnreadSummarySchema = z.strictObject({});
export const acknowledgeGroupMessagesSchema = z.strictObject({ groupId: id, messageId: z.number().int().min(0).max(2147483647) });

export const sendGroupMessageSchema = z.strictObject({ groupId: id, requestId: z.uuid(),
    content: z.string().max(4000).refine(text => {
        // JS length counts UTF-16 units; PostgreSQL char_length counts code points.
        // Reject malformed UTF-16/NUL/control characters before the PG encoder.
        const size = Array.from(text).length;
        return size >= 1 && size <= 2000 && /\S/u.test(text) && text.isWellFormed() &&
            !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text);
    }, "Enter 1 to 2,000 nonblank plain-text characters.") });

export type MessageHistoryCursor = z.infer<typeof messageHistoryCursorSchema>;
export type MessageUpdatesCursor = z.infer<typeof messageUpdatesCursorSchema>;
