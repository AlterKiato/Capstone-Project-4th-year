"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { PlatformRoute } from "./platform-availability";
import { desktopToolsAvailable, mobileRouteAvailable } from "@/lib/pwa/feature-availability";
import BrandIdentity from "@/components/brand-identity";
import { usePathname } from "next/navigation";
import { mobileNavigation, withAdviserReports, type DashboardLink } from "@/lib/constants/dashboard-navigation";
import DashboardNavigation from "./dashboard-navigation";
import DashboardBottomNavigation from "./dashboard-bottom-navigation";
import DashboardDesktopNavbar from "./dashboard-desktop-navbar";
import NavigationIcon from "./navigation-icon";
import NotificationBell from "./notification-bell";
import AutomaticPageRefresh from "./automatic-page-refresh";
import ThemeSelector from "@/components/theme-selector";
import LogoutButton from "@/components/auth/logout-button";
import Sheet from "@/components/ui/sheet";
import { useDisplayMode, usePwaPlatform } from "@/lib/pwa/use-display-mode";
import { navigationProfile, selectSidebarMode, useSidebarPreference } from "@/lib/pwa/navigation-preferences";
import styles from "./dashboard-shell.module.css";
import { useDashboardIdentity } from "./dashboard-header";
import { ROLE_IDS, getRoleName } from "@/lib/auth/roles";

function AccountFooter() {
    const { displayName, roleId } = useDashboardIdentity();
    const name = displayName || "Account", role = getRoleName(roleId) ?? "Account";
    const words = displayName.trim().split(/\s+/).filter(Boolean);
    const initials = words.length ? [words[0], ...(words.length > 1 ? [words[words.length - 1]] : [])].map(word => Array.from(word)[0]).join("").toLocaleUpperCase() : "?";
    return <div className={styles.footer}>
        <div className={styles.account} role="group" aria-label={`${name}, ${role}`} title={`${name} · ${role}`}>
            <span className={styles.avatar} aria-hidden="true">{initials}</span>
            <div className={styles.accountDetails}><strong>{name}</strong><span>{role}</span></div>
        </div>
        <LogoutButton className={styles.logout} icon={<NavigationIcon name="logout" />} labelClassName={styles.label} />
    </div>;
}

export default function DashboardShell({ links: initialLinks, canViewAdviserReports = false, children }: { links: DashboardLink[]; canViewAdviserReports?: boolean; children: React.ReactNode }) {
    const { roleId } = useDashboardIdentity();
    const student = roleId === ROLE_IDS.STUDENT;
    const admin = roleId === ROLE_IDS.ADMIN;
    const mainAdviser = roleId === ROLE_IDS.ADVISER && canViewAdviserReports;
    const inset = student || admin || mainAdviser;
    const allLinks = withAdviserReports(initialLinks, roleId, canViewAdviserReports);
    const displayMode = useDisplayMode();
    const platform = usePwaPlatform();
    const desktopTools = desktopToolsAvailable(roleId, platform);
    const links = allLinks.filter(link => desktopTools || mobileRouteAvailable(roleId, link.href));
    const { primary, secondary } = mobileNavigation(links);
    const profile = navigationProfile(displayMode, platform, primary.length > 0);
    const navbar = admin || roleId === ROLE_IDS.ADVISER;
    const preferenceProfile = profile === "desktop" ? "desktop" : "browser";
    const savedMode = useSidebarPreference(preferenceProfile, student ? "compact" : "expanded");
    const pathname = usePathname(), messagesRoute = /^\/dashboard\/(student|adviser)\/messages$/.test(pathname);
    const wideContent = /^\/dashboard\/(?:admin\/(?:users|groups|repository|reports|activity-logs)|adviser\/(?:groups|tracker|submissions|evaluation-criteria|reports|messages))(?:\/|$)/.test(pathname);
    const portalLabel = `${getRoleName(roleId) ?? "Research"} portal`;
    const [temporary, setTemporary] = useState({ path: pathname, expanded: false });
    // Reset the route-only override on navigation, including browser Back/Forward.
    if (temporary.path !== pathname) setTemporary({ path: pathname, expanded: false });
    const mode = messagesRoute ? temporary.path === pathname && temporary.expanded ? "expanded" : "compact" : savedMode;
    const [open, setOpen] = useState(false);
    const menu = useRef<HTMLButtonElement>(null);
    const content = useRef<HTMLDivElement>(null);
    const lastTrigger = useRef<HTMLButtonElement>(null);
    const navigating = useRef(false);
    const sidebar = useRef<HTMLElement>(null);
    const railLabel = useRef<HTMLSpanElement>(null);

    // Reuse the native top-layer popover mechanism used by ContextHelp. A visual
    // duplicate supplements existing accessible names without changing link semantics.
    function showRailLabel(target: EventTarget | null) {
        const note = railLabel.current;
        if (!note || !inset || mode !== "compact" || !(target instanceof Element)) return;
        const control = target.closest<HTMLElement>("a, button");
        if (!control || !sidebar.current?.contains(control) || !sidebar.current.getClientRects().length) return;
        const label = control.getAttribute("aria-label") || control.title;
        if (!label || typeof note.showPopover !== "function") return;
        const rect = control.getBoundingClientRect();
        note.textContent = label;
        note.style.left = `${rect.right + 8}px`;
        note.style.top = `${Math.max(8, Math.min(rect.top, window.innerHeight - 80))}px`;
        note.showPopover();
    }

    useEffect(() => {
        const note = railLabel.current;
        if (!inset || !note) return;
        const hide = () => { if (note.matches(":popover-open")) note.hidePopover(); };
        let dismissal: ReturnType<typeof setTimeout> | undefined;
        const outside = (event: Event) => {
            clearTimeout(dismissal);
            if (event.target instanceof Node && !sidebar.current?.contains(event.target) && !note.contains(event.target)) {
                // Allow the pointer to cross the small gap into the hoverable label.
                if (event.type === "pointerover") dismissal = setTimeout(hide, 150);
                else hide();
            }
        };
        const escape = (event: KeyboardEvent) => { if (event.key === "Escape") hide(); };
        document.addEventListener("pointerover", outside);
        document.addEventListener("focusin", outside);
        document.addEventListener("keydown", escape);
        window.addEventListener("scroll", hide, true);
        window.addEventListener("resize", hide);
        return () => {
            clearTimeout(dismissal);
            hide();
            document.removeEventListener("pointerover", outside);
            document.removeEventListener("focusin", outside);
            document.removeEventListener("keydown", escape);
            window.removeEventListener("scroll", hide, true);
            window.removeEventListener("resize", hide);
        };
    }, [inset, mode, pathname]);

    function openDrawer(event: MouseEvent<HTMLButtonElement>) {
        lastTrigger.current = event.currentTarget;
        navigating.current = false;
        setOpen(true);
    }
    function closeAfterNavigation() {
        // Next Link calls this only after the document-capture draft guard accepts.
        navigating.current = true;
        setOpen(false);
    }

    useEffect(() => {
        const wide = typeof window.matchMedia === "function" ? window.matchMedia("(min-width: 1024px)") : null;
        const onChange = () => setOpen(false);
        const modern = typeof wide?.addEventListener === "function" && typeof wide.removeEventListener === "function";
        const legacy = typeof wide?.addListener === "function" && typeof wide.removeListener === "function";
        if (modern) wide.addEventListener("change", onChange);
        else if (legacy) wide.addListener(onChange);
        return () => {
            if (modern) wide.removeEventListener("change", onChange);
            else if (legacy) wide.removeListener(onChange);
        };
    }, []);

    return <div className={styles.shell} data-shell-variant={student ? "student-inset" : admin ? "admin-inset" : mainAdviser ? "main-inset" : undefined} data-desktop-navigation={navbar ? "navbar" : undefined} data-wide-content={wideContent || undefined} data-overview={student && pathname === "/dashboard/student" || undefined} data-display-mode={displayMode} data-navigation-profile={profile} data-sidebar-mode={mode} data-messaging-route={messagesRoute}>
        <AutomaticPageRefresh />
        {navbar && profile !== "mobile" ? <DashboardDesktopNavbar links={links} mainAdviser={mainAdviser} /> : null}
        <aside ref={sidebar} className={styles.sidebar} aria-label="Workspace sidebar" onMouseOver={event => showRailLabel(event.target)} onFocus={event => showRailLabel(event.target)}>
            <div className={styles.sidebarHeader}>
                <span className={styles.brand} aria-label={`ThesiSHS AI, ${portalLabel}`}><BrandIdentity subtitle={portalLabel} /></span>
                <button className={styles.desktopToggle} type="button" aria-label={mode === "compact" ? "Expand sidebar" : "Collapse sidebar"} title={mode === "compact" ? "Expand sidebar" : "Collapse sidebar"}
                    aria-expanded={mode !== "compact"} aria-controls="desktop-navigation" onClick={() => messagesRoute
                        ? setTemporary({ path: pathname, expanded: mode === "compact" })
                        : selectSidebarMode(preferenceProfile, mode === "compact" ? "expanded" : "compact")}>
                    <NavigationIcon name={student ? (mode === "compact" ? "expand" : "collapse") : (mode === "compact" ? "menu" : "collapse")} />
                </button>
            </div>
            <div id="desktop-navigation" className={styles.navigation}><DashboardNavigation links={links} /></div>
            <AccountFooter />
        </aside>
        <div ref={content} tabIndex={-1} className={styles.content} id="workspace-content">
            <div className={styles.menuRow}>
                <button ref={menu} className={styles.mobileToggle} type="button" aria-label="Open navigation menu" title="Open navigation menu" aria-haspopup="dialog" aria-expanded={open} onClick={openDrawer}>
                    <NavigationIcon name="menu" />
                </button>
                <span className={styles.menuBrand} aria-label={`ThesiSHS AI, ${portalLabel}`}><BrandIdentity subtitle={portalLabel} /></span>
                <div className={styles.menuControls}>
                    <NotificationBell />
                    <ThemeSelector />
                </div>
            </div>
            {!desktopTools && <p className="form-help">Advanced tools are available on desktop.</p>}
            <PlatformRoute href={/^\/dashboard\/adviser\/submissions\/[^/]+$/.test(pathname) ? "/dashboard/adviser/submissions" : pathname}>{children}</PlatformRoute>
        </div>
        {profile === "mobile" ? <DashboardBottomNavigation primary={primary} secondary={secondary} open={open} onMore={openDrawer} /> : null}
        {inset && <span ref={railLabel} popover="manual" aria-hidden="true" className={styles.railLabel} />}
        <Sheet open={open} onOpenChange={setOpen} onCloseAutoFocus={event => {
            event.preventDefault();
            const trigger = lastTrigger.current;
            const target = navigating.current ? content.current : trigger?.isConnected && trigger.getClientRects().length ? trigger
                : menu.current?.getClientRects().length ? menu.current : content.current;
            target?.focus({ preventScroll: true });
            navigating.current = false;
        }}>
            <p className={styles.drawerPortal}>{portalLabel}</p>
            <div className={styles.navigation}><DashboardNavigation links={profile === "mobile" ? secondary : links} onNavigate={closeAfterNavigation} /></div>
            <AccountFooter />
        </Sheet>
    </div>;
}
