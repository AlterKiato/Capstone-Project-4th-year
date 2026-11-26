"use server";

import { getGroupMessageUpdates, getMessageConversation, getOlderGroupMessages, getRecentGroupMessages,
    listMessageConversations, sendGroupMessage, getGroupMessageUnreadSummary, acknowledgeGroupMessageRead } from "@/lib/services/group-message.service";

// Services authenticate, strictly validate and reauthorize each request. No cache
// revalidation is needed: neither private messages nor authorization are cached.
export async function listMessageConversationsAction(input: unknown) { return listMessageConversations(input); }
export async function getMessageConversationAction(input: unknown) { return getMessageConversation(input); }
export async function getRecentGroupMessagesAction(input: unknown) { return getRecentGroupMessages(input); }
export async function getOlderGroupMessagesAction(input: unknown) { return getOlderGroupMessages(input); }
export async function getGroupMessageUpdatesAction(input: unknown) { return getGroupMessageUpdates(input); }
export async function sendGroupMessageAction(input: unknown) { return sendGroupMessage(input); }

export async function getGroupMessageUnreadSummaryAction(input: unknown) { return getGroupMessageUnreadSummary(input); }
export async function acknowledgeGroupMessageReadAction(input: unknown) { return acknowledgeGroupMessageRead(input); }
