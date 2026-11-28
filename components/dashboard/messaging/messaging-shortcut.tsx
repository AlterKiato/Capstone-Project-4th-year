"use client";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { FloatingLauncher, floatingPanelClass, useFloatingPanels } from "../floating-panels";
import NavigationIcon from "../navigation-icon";
import { useMessaging } from "./messaging-context";
import { Conversation, GroupSelector } from "./messaging-workspace";
import { UnreadBadge, unreadLabel } from "./unread-indicators";
import styles from "./messaging.module.css";

export default function MessagingShortcut() {
    const panels = useFloatingPanels(), { base, view } = useMessaging();
    return <Dialog.Root open={panels?.visible("messages") ?? false} onOpenChange={open => open ? panels?.open("messages") : panels?.close("messages")} modal={false}>
        <FloatingLauncher panel="messages"><span className={styles.launcherWrap}><Dialog.Trigger asChild><button type="button" className={styles.launcher} aria-label={view.unread?.totalUnread ? `Open Messages, ${unreadLabel(view.unread.totalUnread)}` : "Open Messages"} title="Messages"><NavigationIcon name="messages" /></button></Dialog.Trigger><UnreadBadge count={view.unread?.totalUnread ?? 0} placement="launcher" /></span></FloatingLauncher>
        <Dialog.Portal><Dialog.Content className={styles.quick + " " + floatingPanelClass} data-floating-panel="messages" data-paired={panels?.paired} onInteractOutside={event => event.preventDefault()} onCloseAutoFocus={event => { if (panels?.foreground === "assistant") event.preventDefault(); }}>
            <header className={styles.quickHeader}><Dialog.Title>Messages</Dialog.Title><Link href={`${base}${view.selected ? `?group=${view.selected}` : ""}`} prefetch={false} aria-label="Open full conversation" title="Open full conversation"><NavigationIcon name="maximize" size={18} /></Link>
                <Dialog.Close asChild><button type="button" aria-label="Close Messages"><NavigationIcon name="close" size={18} /></button></Dialog.Close></header>
            <Dialog.Description className={styles.srOnly}>Shared research group messaging.</Dialog.Description>
            <GroupSelector /><Conversation key={view.selected ?? "empty"} />
        </Dialog.Content></Dialog.Portal>
    </Dialog.Root>;
}
