"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import BrandIdentity from "@/components/brand-identity";
import LogoutButton from "@/components/auth/logout-button";
import ThemeSelector from "@/components/theme-selector";
import { EVALUATION_CRITERIA_HREF, isDashboardLinkActive, type DashboardLink } from "@/lib/constants/dashboard-navigation";
import { ROLE_IDS, getRoleName } from "@/lib/auth/roles";
import { useDashboardIdentity } from "./dashboard-header";
import { MessageNavigationBadge, unreadLabel, useMessageUnread } from "./messaging/unread-indicators";
import NavigationIcon from "./navigation-icon";
import NotificationBell from "./notification-bell";
import styles from "./dashboard-desktop-navbar.module.css";

type Disclosure = "more" | "account";

export default function DashboardDesktopNavbar({ links, mainAdviser }: { links: DashboardLink[]; mainAdviser: boolean }) {
    const { displayName, roleId } = useDashboardIdentity();
    const pathname = usePathname(), id = useId(), unread = useMessageUnread();
    const root = useRef<HTMLElement>(null);
    const more = useRef<HTMLButtonElement>(null), account = useRef<HTMLButtonElement>(null);
    const hoverClose = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hoverOpened = useRef(false);
    const [selection, setSelection] = useState<{ path: string; menu: Disclosure | null }>({ path: pathname, menu: null });
    // Browser Back/Forward must not resurrect a disclosure from an earlier route.
    if (selection.path !== pathname) setSelection({ path: pathname, menu: null });
    const open = selection.path === pathname ? selection.menu : null;
    const admin = roleId === ROLE_IDS.ADMIN;
    const adviser = roleId === ROLE_IDS.ADVISER;
    const priorities: DashboardLink["icon"][] = admin ? ["home", "users", "group", "document"]
        : ["home", "group", "document", mainAdviser ? "checklist" : "messages"];
    // Presentation priorities select the supplied objects; destinations remain canonical.
    const preferred = priorities.flatMap(icon => {
        const link = links.find(item => item.icon === icon && (icon !== "checklist" || item.href !== EVALUATION_CRITERIA_HREF));
        return link ? [link] : [];
    });
    const additional = (["messages", "report", "history", "checklist", "bell"] as const)
        .flatMap(icon => links.filter(link => link.icon === icon && !preferred.includes(link)));
    const communication = links.filter(link => link.icon === "messages" || link.icon === "bell");
    const adviserOrder = ["home", "group", "document", "tracker", "evaluation", "report", "book"];
    const primary = adviser ? adviserOrder.flatMap(key => links.filter(link => key === "tracker"
        ? link.icon === "checklist" && link.href !== EVALUATION_CRITERIA_HREF
        : key === "evaluation" ? link.href === EVALUATION_CRITERIA_HREF : link.icon === key))
        : admin ? ["home", "users", "group", "document", "report", "history", "book"].flatMap(icon => links.filter(link => link.icon === icon))
        : [...preferred, ...additional].slice(0, 7);
    const profileLinks = ["settings", "guide"].flatMap(icon => links.filter(link => link.icon === icon));
    const secondary = links.filter(link => !primary.includes(link) && !profileLinks.includes(link) && !communication.includes(link));
    const current = links.find(link => isDashboardLinkActive(pathname, link));
    const profileActive = current ? profileLinks.includes(current) : false;
    const activePriority = profileActive || (current && communication.includes(current)) ? undefined : current && primary.includes(current) ? primary.indexOf(current) + 1 : 0;
    const messagePriority = primary.findIndex(link => link.icon === "messages") + 1;
    const hasMessages = links.some(link => link.icon === "messages" && !communication.includes(link));
    const role = mainAdviser ? "Main Research Adviser" : getRoleName(roleId) ?? "Account";
    const name = displayName || "Account";
    const words = displayName.trim().split(/\s+/).filter(Boolean);
    const initials = words.length ? [words[0], ...(words.length > 1 ? [words[words.length - 1]] : [])].map(word => Array.from(word)[0]).join("").toLocaleUpperCase() : "?";

    function clearHoverClose() { if (hoverClose.current) clearTimeout(hoverClose.current); }
    function close() { clearHoverClose(); hoverOpened.current = false; setSelection({ path: pathname, menu: null }); }
    function toggle(menu: Disclosure) { clearHoverClose(); setSelection({ path: pathname, menu: open === menu ? null : menu }); }

    useEffect(() => () => { if (hoverClose.current) clearTimeout(hoverClose.current); }, []);

    useEffect(() => {
        if (!open) return;
        const trigger = open === "more" ? more.current : account.current;
        const container = trigger?.parentElement;
        const outside = (event: Event) => {
            if (event.target instanceof Node && !container?.contains(event.target)) setSelection({ path: pathname, menu: null });
        };
        const escape = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            setSelection({ path: pathname, menu: null });
            trigger?.focus();
        };
        const resize = () => {
            const restore = container?.contains(document.activeElement);
            setSelection({ path: pathname, menu: null });
            if (restore && root.current?.getClientRects().length) trigger?.focus();
        };
        document.addEventListener("pointerdown", outside);
        document.addEventListener("focusin", outside);
        container?.addEventListener("keydown", escape);
        window.addEventListener("resize", resize);
        return () => {
            document.removeEventListener("pointerdown", outside);
            document.removeEventListener("focusin", outside);
            container?.removeEventListener("keydown", escape);
            window.removeEventListener("resize", resize);
        };
    }, [open, pathname]);

    function destination(link: DashboardLink, className?: string, priority?: number, iconOnly = false) {
        const messages = link.icon === "messages";
        const compactLabels: Partial<Record<DashboardLink["icon"], string>> = { users: "Users", group: "Groups", document: admin ? "Publications" : "Submissions", checklist: link.href === EVALUATION_CRITERIA_HREF ? "Evaluation" : "Tracker", book: "Repository" };
        return <Link key={link.href} className={className} data-priority={priority} href={link.href} prefetch={false}
            title={iconOnly ? link.label : undefined}
            onNavigate={close} aria-current={isDashboardLinkActive(pathname, link) ? "page" : undefined}
            aria-label={messages && unread?.totalUnread ? `${link.label}, ${unreadLabel(unread.totalUnread)}` : link.label}>
            <NavigationIcon name={link.icon === "bell" ? "announcement" : link.icon} />{!iconOnly ? <span>{priority ? compactLabels[link.icon] ?? link.label : link.label}</span> : null}{messages ? <MessageNavigationBadge /> : null}
        </Link>;
    }

    return <header ref={root} className={styles.bar} data-desktop-navbar="" data-compact={admin || adviser || undefined}>
        <span className={styles.brand}><BrandIdentity subtitle={role === "Admin" ? "Administration" : "Research workspace"} /></span>
        <nav className={styles.navigation} aria-label="Desktop dashboard pages">
            {primary.map((link, index) => destination(link, styles.primary, index + 1))}
            <div className={`${styles.disclosure} ${styles.moreDisclosure}`} data-overflow={secondary.length ? "always" : primary.length} onPointerEnter={event => {
                if (event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
                clearHoverClose();
                if (open !== "more") {
                    hoverOpened.current = true;
                    setSelection({ path: pathname, menu: "more" });
                }
            }} onPointerLeave={event => {
                if (event.pointerType !== "mouse") return;
                clearHoverClose();
                const container = event.currentTarget;
                hoverClose.current = setTimeout(() => {
                    if (container.contains(document.activeElement)) return;
                    hoverOpened.current = false;
                    setSelection(current => current.path === pathname && current.menu === "more" ? { path: pathname, menu: null } : current);
                }, 200);
            }}>
                <button ref={more} className={`${styles.trigger} ${styles.more}`} type="button" aria-expanded={open === "more"} aria-controls={`${id}-more`}
                    data-active-priority={current ? activePriority : undefined} onClick={event => {
                        // The first mouse click keeps a hover-opened dropdown open.
                        if (event.detail > 0 && hoverOpened.current && open === "more") { hoverOpened.current = false; clearHoverClose(); }
                        else { hoverOpened.current = false; toggle("more"); }
                    }}>
                    More{hasMessages && unread?.totalUnread ? <span className={styles.moreUnread} data-priority={messagePriority}><MessageNavigationBadge /></span> : null}
                    <NavigationIcon name="chevron-down" />
                </button>
                <div id={`${id}-more`} className={styles.panel} hidden={open !== "more"}>
                    {primary.map((link, index) => destination(link, styles.overflowLink, index + 1))}
                    {secondary.map(link => destination(link))}
                </div>
            </div>
        </nav>
        <div className={styles.controls}>
            {communication.length ? <nav className={styles.communication} aria-label="Communication">{communication.map(link => destination(link, styles.iconLink, undefined, true))}</nav> : null}
            <ThemeSelector /><NotificationBell />
            <div className={styles.disclosure}>
                <button ref={account} className={`${styles.trigger} ${styles.accountTrigger}`} type="button" aria-label={`Account: ${name}, ${role}`}
                    data-active-priority={profileActive ? 0 : undefined}
                    title={`${name} · ${role}`} aria-expanded={open === "account"} aria-controls={`${id}-account`} onClick={() => toggle("account")}>
                    <span className={styles.avatar} aria-hidden="true">{initials}</span><NavigationIcon name="chevron-down" />
                </button>
                <div id={`${id}-account`} className={`${styles.panel} ${styles.accountPanel}`} hidden={open !== "account"}>
                    <div className={styles.identity}><strong>{name}</strong><span>{role}</span></div>
                    {profileLinks.map(link => destination(link))}
                    <LogoutButton className={styles.logout} icon={<NavigationIcon name="logout" />} />
                </div>
            </div>
        </div>
    </header>;
}
