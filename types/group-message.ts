import type { MessageHistoryCursor, MessageUpdatesCursor } from "@/lib/validations/group-message";

export type GroupMessage = {
    id: number; groupId: number; senderId: number; senderName: string; content: string;
    /** UTC with six fractional digits. No historical sender-role claim is made. */
    createdAt: string;
};
export type MessageConversation = {
    groupId: number; name: string; strand: string; section: string;
    canRead: true; canSend: boolean; sendDeniedReason: string | null;
};
export type MessagePreview = Omit<GroupMessage, "content"> & { preview: string };
export type MessageConversationSummary = MessageConversation & { latestMessage: MessagePreview | null };
export type MessageHistory = {
    conversation: MessageConversation; messages: GroupMessage[];
    olderCursor: MessageHistoryCursor | null; hasOlder: boolean;
};
export type MessageRecent = MessageHistory & { updatesCursor: MessageUpdatesCursor };
export type MessageUpdates = {
    conversation: MessageConversation; messages: GroupMessage[];
    cursor: MessageUpdatesCursor; hasMore: boolean;
};
export type MessagingFailure = { success: false; kind: "invalid" | "denied" | "unavailable" | "unconfirmed" | "duplicate" | "busy" | "limited"; message: string };
export type MessagingResult<T> = { success: true; data: T } | MessagingFailure;
export type MessageUnreadSummary = { groups: { groupId: number; unreadCount: number }[]; totalUnread: number };
export type MessageReadAcknowledgment = { groupId: number; lastReadMessageId: number };
