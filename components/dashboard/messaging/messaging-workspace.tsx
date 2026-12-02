"use client";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useMessaging } from "./messaging-context";
import { UnreadBadge, unreadLabel } from "./unread-indicators";
import styles from "./messaging.module.css";
import DashboardHeader from "../dashboard-header";
import NavigationIcon from "../navigation-icon";

const subscribe = (notify: () => void) => { const media = matchMedia("(max-width: 767px)"); media.addEventListener("change", notify); return () => media.removeEventListener("change", notify); };
const useMessagingMobile = () => useSyncExternalStore(subscribe, () => matchMedia("(max-width: 767px)").matches, () => false);
const time = (value: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }).format(new Date(value));
const date = (value: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();

export default function MessagingWorkspace() {
    const { client, view, roleId, base, setPageConversationVisible } = useMessaging();
    const params = useSearchParams(), mobile = useMessagingMobile();
    const raw = params.get("group"), group = raw && /^[1-9]\d{0,9}$/.test(raw) && Number(raw) <= 2147483647 ? Number(raw) : null;
    useEffect(() => { if (group !== null) client.select(group); }, [client, group]);
    useEffect(() => { setPageConversationVisible(roleId === 3 || !mobile || group !== null); }, [setPageConversationVisible, roleId, mobile, group]);
    const showChat = roleId === 3 || group !== null;
    return <main className={styles.page} aria-label="Messages workspace">
        <DashboardHeader title="Messages" description="Coordinate research work with your group." />
        <div className={styles.workspace} data-adviser={roleId === 2} data-chat={showChat}>
            {roleId === 2 && <aside className={styles.conversations} aria-label="Research group conversations"><h2>Conversations</h2><ConversationList /></aside>}
            <section className={styles.active} aria-label="Active conversation">
                {roleId === 3 && <div className={styles.studentHeading}><h2>Research group</h2><GroupSelector navigate /></div>}
                {roleId === 2 && <Link className={styles.back} href={base} prefetch={false} scroll={false}>← All conversations</Link>}
                <Conversation key={view.selected ?? "empty"} />
            </section>
        </div>
    </main>;
}

function ConversationList() {
    const { client, view, base } = useMessaging();
    const [search, setSearch] = useState("");
    const unread = (id: number) => view.unread?.groups.find(g => g.groupId === id)?.unreadCount ?? 0;
    const groups = view.conversations.filter(row => row.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
    return <><label className={styles.search}> <span className={styles.srOnly}>Search loaded research groups</span>
        <input name="conversation-search" autoComplete="off" type="search" placeholder="Search groups…" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <div className={styles.list} role="region" aria-label="Loaded research group conversations" tabIndex={0}>
            {groups.map(row => <Link key={row.groupId} className={styles.row} data-unread={unread(row.groupId) > 0} href={`${base}?group=${row.groupId}`} prefetch={false} scroll={false}
                onNavigate={() => client.select(row.groupId)} aria-label={unread(row.groupId) ? `${row.name}, ${unreadLabel(unread(row.groupId))}` : row.name} aria-current={view.selected === row.groupId ? "true" : undefined}>
                <span className={styles.avatar} aria-hidden="true">{initials(row.name)}</span><span className={styles.rowText}><strong>{row.name}</strong>
                    <span>{row.latestMessage?.preview ?? "No messages yet."}</span></span>
                <UnreadBadge count={unread(row.groupId)} />
                {row.latestMessage && <time dateTime={row.latestMessage.createdAt} title={`${date(row.latestMessage.createdAt)}, ${time(row.latestMessage.createdAt)} · Asia/Manila`}>{time(row.latestMessage.createdAt)}</time>}
            </Link>)}
            {!groups.length && <p className={styles.state}>{view.phase === "loading" ? "Loading conversations…" : view.listError || (search ? "No matching groups." : "No group assigned.")}</p>}
            {view.nextOffset !== null && <button className={styles.textButton} onClick={() => void client.moreConversations()}>Load more groups</button>}
            {view.listError && <p role="status" className={styles.state}>{view.listError}</p>}
        </div></>;
}

export function GroupSelector({ navigate = false }: { navigate?: boolean }) {
    const { client, view, base } = useMessaging(), router = useRouter();
    const [search, setSearch] = useState("");
    const unread = (id: number) => view.unread?.groups.find(g => g.groupId === id)?.unreadCount ?? 0;
    if (view.conversations.length < 2 && view.nextOffset === null) return null;
    const groups = view.conversations.filter(row => row.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
    return <div className={styles.selector}>
        <label><span className={styles.srOnly}>Search loaded groups</span><input name="quick-group-search" autoComplete="off" type="search" placeholder="Find a group…" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <label><span className={styles.srOnly}>Research group</span><select name="research-group" value={view.selected ?? ""} onChange={event => {
            client.select(Number(event.target.value)); if (navigate) router.push(`${base}?group=${event.target.value}`, { scroll: false });
        }}>
            <option value="" disabled>Select a group</option>{groups.map(row => <option key={row.groupId} value={row.groupId} data-unread={unread(row.groupId) > 0} aria-label={unread(row.groupId) ? `${row.name}, ${unreadLabel(unread(row.groupId))}` : row.name}>{row.name}{unread(row.groupId) ? ` (${unread(row.groupId) > 9 ? "9+" : unread(row.groupId)} unread)` : ""}</option>)}
        </select></label>
        <UnreadBadge count={view.selected ? unread(view.selected) : 0} />
        {view.nextOffset !== null && <button className={styles.textButton} onClick={() => void client.moreConversations()}>More groups</button>}
    </div>;
}

export function Conversation() {
    const { client, view, userId, roleId } = useMessaging();
    const scroller = useRef<HTMLDivElement>(null), input = useRef<HTMLTextAreaElement>(null);
    const latest = useRef<HTMLDivElement>(null);
    const following = useRef(true), anchor = useRef<{ top: number; height: number } | null>(null);
    const [atBottom, setAtBottom] = useState(true);
    useLayoutEffect(() => {
        const element = scroller.current;
        if (!element) return;
        if (anchor.current) { element.scrollTop = anchor.current.top + element.scrollHeight - anchor.current.height; anchor.current = null; }
        else if (following.current) element.scrollTop = element.scrollHeight;
    }, [view.messages, view.phase]);
    useLayoutEffect(() => {
        const element = input.current;
        if (element) { element.style.height = "auto"; element.style.height = `${Math.min(element.scrollHeight, 120)}px`; }
    }, [view.draft]);
    useEffect(() => {
        const element = scroller.current, end = latest.current;
        if (!element || !end || view.ackBoundary === null || view.selected === null || view.loadingOlder || view.phase !== "ready") return;
        const groupId = view.selected, boundary = view.ackBoundary;
        let frame = 0;
        const check = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const box = element.getBoundingClientRect(), tail = end.getBoundingClientRect();
                const viewport = window.visualViewport;
                if (document.visibilityState === "hidden" || !element.getClientRects().length || element.closest('[aria-hidden="true"], [inert]') ||
                    document.querySelector('dialog[open], [aria-modal="true"]') || !following.current) return;
                if (box.height > 0 && tail.top >= Math.max(box.top, viewport?.offsetTop ?? 0) &&
                    tail.bottom <= Math.min(box.bottom, (viewport?.height ?? innerHeight) + (viewport?.offsetTop ?? 0)) + 1)
                    void client.acknowledgeDisplayed(groupId, boundary);
            });
        };
        check(); element.addEventListener("scroll", check); window.addEventListener("resize", check);
        return () => { cancelAnimationFrame(frame); element.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
    }, [client, view.selected, view.ackBoundary, view.phase, view.loadingOlder, view.messages, atBottom]);
    async function older() {
        const element = scroller.current;
        following.current = false; setAtBottom(false);
        if (element) anchor.current = { top: element.scrollTop, height: element.scrollHeight };
        await client.loadOlder();
        if (anchor.current && element) { element.scrollTop = anchor.current.top + element.scrollHeight - anchor.current.height; anchor.current = null; }
    }
    const conversation = view.conversation;
    const ready = view.phase === "ready" && conversation !== null;
    return <div className={styles.chat}>
        <header className={styles.chatHeader}><span className={styles.avatar} aria-hidden="true">{initials(conversation?.name ?? "Group")}</span>
            <div><h2>{conversation?.name ?? (view.selected ? "Group conversation" : "Messages")}</h2>{conversation && <p>{conversation.strand} · {conversation.section}</p>}</div>
            <details className={styles.help}><summary aria-label="About this conversation">?</summary><p>Shared with your authorized group participants and Advisers. Times are in Asia/Manila. Messages are plain text.</p></details>
        </header>
        <div ref={scroller} className={styles.history} tabIndex={0} aria-label="Message history" onScroll={event => {
            const element = event.currentTarget; following.current = element.scrollHeight - element.scrollTop - element.clientHeight < 80; setAtBottom(following.current);
        }}>
            {!ready ? <p className={styles.state} role="status">{view.phase === "loading" ? "Loading messages…" : view.phase === "denied" ? "Conversation unavailable." : view.phase === "error" ? "Messages are unavailable. Reconnecting…" : view.selected === null ? (view.conversations.length ? "Select a conversation." : "No group assigned.") : "Loading messages…"}</p>
                : <>{view.hasOlder && <button className={styles.earlier} disabled={view.loadingOlder} onClick={() => void older()}>{view.loadingOlder ? "Loading…" : "Load earlier messages"}</button>}
                    {!view.messages.length && <p className={styles.state}>No messages yet.</p>}
                    <ol className={styles.messages}>{view.messages.map((message, index) => {
                        const previous = view.messages[index - 1], newDate = !previous || date(previous.createdAt) !== date(message.createdAt);
                        const grouped = previous?.senderId === message.senderId && !newDate;
                        return <li key={message.id}>
                            {newDate && <p className={styles.date}>{date(message.createdAt)}</p>}
                            <div className={styles.message} data-own={message.senderId === userId} data-grouped={grouped}>
                                {!grouped && <span className={styles.sender}>{message.senderId === userId ? "You" : message.senderName}</span>}
                                <div className={styles.bubble}>{message.content}</div>
                                <time dateTime={message.createdAt}>{time(message.createdAt)}</time>
                            </div>
                        </li>;
                    })}</ol><div ref={latest} aria-hidden="true" style={{ height: 1 }} /></>}
        </div>
        {view.selected !== null && (view.phase === "error" || view.phase === "denied") && <button className={styles.textButton} onClick={() => client.retry()}>Retry</button>}
        {!atBottom && ready && <button className={styles.jump} onClick={() => { following.current = true; setAtBottom(true); if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight; }}>Jump to latest ↓</button>}
        <p className={styles.srOnly} role="status" aria-live="polite">{ready ? `${view.messages.length} messages loaded.` : ""}</p>
        {view.notice && <p className={styles.notice} role="status">{view.notice}</p>}
        {view.uncertain && <button className={styles.textButton} onClick={() => client.acknowledgeUncertain()}>I checked history — allow another send</button>}
        {ready && !conversation.canSend ? <div className={styles.readOnly}>Read-only access. <details><summary>Why?</summary><p>{conversation.sendDeniedReason}</p></details>
            {roleId === 3 && <Link href="/dashboard/student/group" prefetch={false}>My Group</Link>}</div> :
            <form className={styles.composer} onSubmit={event => { event.preventDefault(); void client.send(); }}>
                <label className={styles.composeLabel}><span className={styles.srOnly}>Message</span><textarea ref={input} name="message" autoComplete="off" placeholder="Write a message…" rows={1}
                    value={view.draft} disabled={!ready || !conversation?.canSend} onChange={event => client.draft(event.target.value)}
                    onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229 && matchMedia("(min-width: 768px) and (pointer: fine)").matches) {
                        event.preventDefault(); void client.send();
                    } }} /></label>
                <button type="submit" disabled={!ready || !conversation?.canSend || view.sending || view.uncertain} aria-label="Send message" title="Send"><NavigationIcon name="send" size={18} /></button>
            </form>}
    </div>;
}
