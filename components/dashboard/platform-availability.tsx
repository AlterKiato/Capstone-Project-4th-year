"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ComponentProps, ReactNode } from "react";
import { useDashboardIdentity } from "./dashboard-header";
import { usePwaPlatform } from "@/lib/pwa/use-display-mode";
import { desktopToolsAvailable, mobileRouteAvailable } from "@/lib/pwa/feature-availability";
import { dashboardDestination } from "@/lib/constants/dashboard-navigation";
export function useDesktopTools() {
    const { roleId } = useDashboardIdentity();
    return desktopToolsAvailable(roleId, usePwaPlatform());
}
export function AvailabilityLink(props: ComponentProps<typeof Link>) {
    const { roleId } = useDashboardIdentity();
    const desktop = useDesktopTools();
    return desktop || mobileRouteAvailable(roleId, String(props.href)) ? <Link {...props} /> : null;
}
export function DesktopFallback() {
    const { roleId } = useDashboardIdentity();
    return <main className="dashboard-page"><section className="dashboard-panel">
        <h1>Desktop workspace required</h1>
        <p>This feature is designed for a larger screen. Please open ThesiSHS AI on your computer to continue.</p>
        <Link href={dashboardDestination(roleId) ?? "/dashboard"}>Return to Dashboard</Link>
    </section></main>;
}
export function DesktopWorkspace({ children }: { children: ReactNode }) { return useDesktopTools() ? children : <DesktopFallback />; }
export function PlatformRoute({ href, children }: { href: string; children: ReactNode }) {
    const { roleId } = useDashboardIdentity();
    const platform = usePwaPlatform();
    const search = useSearchParams();
    // The same server snapshot and initial hydration omit advanced workspaces.
    return desktopToolsAvailable(roleId, platform) || mobileRouteAvailable(roleId, `${href}?${search}`) ? children : <DesktopFallback />;
}
