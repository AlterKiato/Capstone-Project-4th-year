"use client";
import { createContext, useContext } from "react";
import type { MessageUnreadSummary } from "@/types/group-message";
import styles from "./unread-indicators.module.css";

export const UnreadContext = createContext<MessageUnreadSummary | null>(null);
export const useMessageUnread = () => useContext(UnreadContext);
export const unreadLabel = (count: number) => `${count} unread message${count === 1 ? "" : "s"}`;
export function UnreadBadge({ count, placement = "inline" }: { count: number; placement?: "inline" | "launcher" | "navigation" }) {
    return count > 0 ? <small role="img" className={styles.badge} data-unread-badge={placement} aria-label={unreadLabel(count)}>{count > 9 ? "9+" : count}</small> : null;
}
export function MessageNavigationBadge() {
    const unread = useMessageUnread();
    return <UnreadBadge count={unread?.totalUnread ?? 0} placement="navigation" />;
}
export function UnreadAnnouncement() {
    const unread = useMessageUnread();
    return <span className={styles.srOnly} role="status" aria-live="polite" aria-atomic="true">{unread ? unread.totalUnread ? unreadLabel(unread.totalUnread) : "No unread messages." : ""}</span>;
}
