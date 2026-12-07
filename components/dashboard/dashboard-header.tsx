"use client";

import { createContext, useContext, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import ThemeSelector from "@/components/theme-selector";
import NotificationBell from "./notification-bell";
import AcademicIllustration from "./academic-illustration";
import styles from "./dashboard-header.module.css";

const DashboardIdentity = createContext({ displayName: "", roleId: 0 });

export function useDashboardIdentity() {
    return useContext(DashboardIdentity);
}

export function DashboardIdentityProvider({ displayName, roleId, children }: { displayName: string; roleId: number; children: ReactNode }) {
    return <DashboardIdentity.Provider value={{ displayName, roleId }}>{children}</DashboardIdentity.Provider>;
}

export default function DashboardHeader({ title, description, portalLabel }: {
    title: string; description?: ReactNode; portalLabel?: string;
    // Retained for existing consumers; greetings use only the verified registered name.
    email?: string;
}) {
    const { displayName, roleId } = useDashboardIdentity();
    const pathname = usePathname();
    const hero = ["/dashboard/student", "/dashboard/adviser", "/dashboard/admin"].includes(pathname);
    const greeting = `${displayName ? `Welcome, ${displayName}` : "Welcome to your workspace"}${roleId === 3 || roleId === 1 || portalLabel?.toLowerCase().includes("main adviser") ? "" : "."}`;
    const heroLabel = portalLabel?.toLowerCase().includes("co-adviser")
        ? "Co-Adviser Dashboard"
        : portalLabel?.toLowerCase().includes("main adviser")
            ? "Main Adviser Dashboard"
            : roleId === 1
            ? "Admin Dashboard"
            : roleId === 2
                ? "Adviser Dashboard"
                : roleId === 3
                    ? "Student Dashboard"
                    : "Research Dashboard";
    return (
        <header className={styles.header} data-variant={hero ? "hero" : "standard"}>
            <div className={styles.details}>
                {hero
                    ? <><p className={styles.label}>{heroLabel}</p><h1 className={styles.greeting}>{greeting}</h1></>
                    : <h1>{title}</h1>}
                {description && <p className={styles.description}>{description}</p>}
            </div>
            <div className={styles.controls}>
                {hero && roleId === 3 && <AcademicIllustration variant="milestone-compass" className={styles.heroIllustration} />}
                <NotificationBell />
                <ThemeSelector />
            </div>
        </header>
    );
}
