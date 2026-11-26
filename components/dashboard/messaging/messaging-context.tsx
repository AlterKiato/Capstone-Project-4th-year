"use client";
import { createContext, useContext } from "react";
import type { MessagingClient, MessagingView } from "@/lib/messaging/messaging-client";

export const Context = createContext<{ client: MessagingClient; view: MessagingView; userId: number; roleId: number; base: string;
    setPageConversationVisible(value: boolean): void } | null>(null);
export function useMessaging() { const context = useContext(Context); if (!context) throw Error("Messaging workspace unavailable."); return context; }
