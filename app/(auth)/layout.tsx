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
                    <div className={styles.backdrop} aria-hidden="true" />
                    <div className={styles.panelContent}>
                        <nav className={styles.navigation} aria-label="Authentication navigation">
                            <Link href="/" className={styles.home}>Back to home</Link>
                            <ThemeSelector />
                        </nav>
                        <div className={styles.identity}>
                            <Link href="/" className={styles.brand} aria-label="ThesiSHS AI home">
                                <BrandIdentity />
                            </Link>
                            <div className={styles.introduction}>
                                <p className={styles.eyebrow}>SENIOR HIGH SCHOOL RESEARCH</p>
                                <h2>From the first idea to the final manuscript.</h2>
                                <p>A dedicated research workspace for the CASAP academic community.</p>
                            </div>
                        </div>
                        <div className={styles.panelFooter}>
                            <p className={styles.affiliation}>For CASAP Rodriguez Campus</p>
                            <p className={styles.photoCredit}>Illustrative library, not a CASAP facility. Photo by <a href="https://unsplash.com/photos/library-tables-and-chairs-7o7DqXJArf4">Tuyen Vo on Unsplash</a>.</p>
                        </div>
                    </div>
                </aside>
                <div className={styles.formPanel}>{children}</div>
            </div>
        </div>
    );
}
