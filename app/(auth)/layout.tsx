import type { ReactNode } from "react";
import Link from "next/link";

import BrandIdentity from "@/components/brand-identity";
import ThemeSelector from "@/components/theme-selector";
import styles from "./auth-layout.module.css";

export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <div className={styles.shell}>
            <div className={styles.frame}>
                <aside className={styles.branding} aria-label="About ThesiSHS AI">
                    <nav className={styles.navigation} aria-label="Authentication navigation">
                        <Link href="/" className={styles.home}>Back to home</Link>
                        <ThemeSelector />
                    </nav>
                    <div className={styles.identity}>
                        <Link href="/" className={styles.brand} aria-label="ThesiSHS AI home">
                            <BrandIdentity />
                        </Link>
                        <div className={styles.introduction}>
                            <h2>Your research workspace</h2>
                            <p>Manage research submissions, adviser feedback and version history in one workspace.</p>
                        </div>
                    </div>
                    <p className={styles.affiliation}>For CASAP Rodriguez Campus</p>
                </aside>
                <div className={styles.formPanel}>{children}</div>
            </div>
        </div>
    );
}
