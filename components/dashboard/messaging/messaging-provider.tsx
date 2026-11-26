"use client";
import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { MessagingClient, ownMessagingClient, type MessagingView } from "@/lib/messaging/messaging-client";
import { listMessageConversationsAction, getMessageConversationAction, getRecentGroupMessagesAction,
    getOlderGroupMessagesAction, getGroupMessageUpdatesAction, sendGroupMessageAction, getGroupMessageUnreadSummaryAction, acknowledgeGroupMessageReadAction } from "@/lib/actions/group-message.action";
import { FloatingPanelsProvider, useFloatingPanels } from "../floating-panels";
import { UnreadContext, UnreadAnnouncement } from "./unread-indicators";
import MessagingShortcut from "./messaging-shortcut";

const Context = createContext<{ client: MessagingClient; view: MessagingView; userId: number; roleId: number; base: string;
    setPageConversationVisible(value: boolean): void } | null>(null);
export function useMessaging() { const context = useContext(Context); if (!context) throw Error("Messaging workspace unavailable."); return context; }
export function DashboardMessaging({ userId, roleId, expiresAt, children }: { userId: number; roleId: number; expiresAt: number; children: React.ReactNode }) {
    return <FloatingPanelsProvider><MessagingProvider key={`${userId}:${roleId}:${expiresAt}`} userId={userId} roleId={roleId} expiresAt={expiresAt}>{children}</MessagingProvider></FloatingPanelsProvider>;
}
function MessagingProvider({ userId, roleId, expiresAt, children }: { userId: number; roleId: number; expiresAt: number; children: React.ReactNode }) {
    const pathname = usePathname(), panels = useFloatingPanels();
    const base = `/dashboard/${roleId === 3 ? "student" : "adviser"}/messages`, onPage = pathname === base;
    const [pageConversationVisible, setPageConversationVisible] = useState(roleId === 3);
    const [client] = useState(() => new MessagingClient(userId, expiresAt, {
        list: listMessageConversationsAction, details: getMessageConversationAction, recent: getRecentGroupMessagesAction,
        older: getOlderGroupMessagesAction, updates: getGroupMessageUpdatesAction, send: sendGroupMessageAction, unread: getGroupMessageUnreadSummaryAction, acknowledge: acknowledgeGroupMessageReadAction,
    }, { now: Date.now, schedule: (work, delay) => setTimeout(work, delay), cancel: timer => clearTimeout(timer), requestId: () => crypto.randomUUID() }));
    const view = useSyncExternalStore(client.subscribe, client.snapshot, client.snapshot);
    const quick = !onPage && panels?.visible("messages");
    const obscured = Boolean(panels && !panels.wide && panels.visible("assistant"));
    useEffect(() => {
        client.mount(); const release = ownMessagingClient(client);
        const expire = setTimeout(() => client.dispose(), Math.max(0, expiresAt - Date.now()));
        return () => { clearTimeout(expire); release(); client.dispose(); };
    }, [client, expiresAt]);
    useEffect(() => {
        const update = () => client.setActivity((onPage && !obscured) || Boolean(quick), Boolean(quick) || (pageConversationVisible && !obscured), document.visibilityState !== "hidden");
        update(); document.addEventListener("visibilitychange", update);
        return () => { document.removeEventListener("visibilitychange", update); client.setActivity(false, false, false); };
    }, [client, onPage, quick, pageConversationVisible, obscured]);
    useEffect(() => { if (onPage) panels?.close("messages"); }, [onPage, panels]);
    useEffect(() => {
        const viewport = window.visualViewport, root = document.documentElement;
        const resize = () => {
            root.style.setProperty("--messaging-visible-height", `${viewport?.height ?? window.innerHeight}px`);
            root.style.setProperty("--messaging-keyboard-offset", `${Math.max(0, window.innerHeight - (viewport?.height ?? window.innerHeight) - (viewport?.offsetTop ?? 0))}px`);
        };
        resize(); viewport?.addEventListener("resize", resize); viewport?.addEventListener("scroll", resize); window.addEventListener("resize", resize);
        return () => { viewport?.removeEventListener("resize", resize); viewport?.removeEventListener("scroll", resize); window.removeEventListener("resize", resize);
            root.style.removeProperty("--messaging-visible-height"); root.style.removeProperty("--messaging-keyboard-offset"); };
    }, []);
    useEffect(() => {
        const warn = (event: BeforeUnloadEvent) => { if (client.hasDrafts()) { event.preventDefault(); event.returnValue = ""; } };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [client]);
    const context = useMemo(() => ({ client, view, userId, roleId, base, setPageConversationVisible }), [client, view, userId, roleId, base]);
    return <Context.Provider value={context}><UnreadContext.Provider value={view.unread}><UnreadAnnouncement />{children}{!onPage && <MessagingShortcut />}</UnreadContext.Provider></Context.Provider>;
}
