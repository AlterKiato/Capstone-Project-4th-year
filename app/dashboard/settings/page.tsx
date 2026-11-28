import DashboardHeader from "@/components/dashboard/dashboard-header";
import LogoutButton from "@/components/auth/logout-button";
import ThemePreferences from "@/components/theme-preferences";
import { getDashboardAccount } from "@/lib/services/dashboard-account.service";
import { getRoleName, ROLE_IDS } from "@/lib/auth/roles";
import styles from "./settings.module.css";
import Link from "next/link";
import AppInstallation from "@/components/dashboard/app-installation";
import ResearchPushEnrollment from "@/components/dashboard/research-push-enrollment";
import SidebarPreferences from "@/components/dashboard/sidebar-preferences";
import { getGoogleConnectionStatus } from "@/lib/services/google-auth.service";
import { GoogleConnectedAccount } from "@/components/auth/google-controls";
import { googleFeedback } from "@/lib/auth/google-feedback";
import googleStyles from "@/components/auth/google-controls.module.css";
import StudentAcademicInformation from "@/components/dashboard/student-academic-information";
import { getOwnAcademicAffiliationAction } from "@/lib/actions/academic-section.actions";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const account = await getDashboardAccount();
    if (!account) return null; // The authenticated layout supplies the existing safe error state.
    if (!Object.values(ROLE_IDS).some(role => role === account.roleId)) {
        return <main className="dashboard-page"><h1>Settings unavailable</h1><p role="alert">Your account role does not support Settings.</p></main>;
    }

    const google = [1, 2, 3].includes(account.roleId) ? await getGoogleConnectionStatus() : null;
    const googleResult = (await searchParams).google;
    const feedback = googleFeedback(googleResult, "settings");
    const academic = account.roleId === ROLE_IDS.STUDENT
        ? await getOwnAcademicAffiliationAction()
        : null;
    const displayName = account.displayName?.trim() || "";
    const accountInitials = displayName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => Array.from(part)[0])
        .join("")
        .toUpperCase() || "?";
    return <main className="dashboard-page">
        <DashboardHeader title="Settings" description="View your account details and manage your application preferences." />
        {feedback && <p className={`form-message${googleResult === "linked" ? ` ${googleStyles.successMessage}` : ""}`} role="status">{feedback.includes("\n") ? <><strong>{feedback.split("\n")[0]}</strong><br />{feedback.split("\n")[1]}</> : feedback}</p>}
        <div className={styles.sections} data-role={account.roleId}>
            <div className={styles.primary}>
                <section className={`dashboard-panel ${styles.accountPanel}`} aria-labelledby="account-heading">
                    <h2 id="account-heading">Account Information</h2>
                    <div className={styles.profile}>
                        <span className={styles.avatar} aria-hidden="true">{accountInitials}</span>
                        <dl className={styles.account}>
                            <div><dt>Name</dt><dd>{displayName || "Not provided"}</dd></div>
                            <div><dt>Email</dt><dd>{account.email}</dd></div>
                            <div><dt>Role</dt><dd>{getRoleName(account.roleId)}</dd></div>
                        </dl>
                    </div>
                    {account.roleId === ROLE_IDS.STUDENT && <div className={styles.verificationAction}>
                        <div>
                            <h3>Email verification</h3>
                            <p className="form-help">Review your email-verification status and available steps.</p>
                        </div>
                        <Link className={styles.verificationLink} href="/dashboard/student/verify-email">Review verification</Link>
                    </div>}
                </section>
                {account.roleId === ROLE_IDS.STUDENT && <section className={`dashboard-panel ${styles.academicPanel}`} aria-labelledby="academic-heading">
                    <h2 id="academic-heading">Academic Information</h2>
                    {academic?.success && academic.data
                        ? <StudentAcademicInformation
                            affiliation={academic.data.affiliation}
                            options={academic.data.options} />
                        : <p role="alert" className="form-message">{
                            academic && "message" in academic
                                ? academic.message
                                : "Academic information is unavailable for this account."
                        }</p>}
                </section>}
                {google && <GoogleConnectedAccount key={`${google.linked}`} {...google} />}
                {(account.roleId === ROLE_IDS.STUDENT || account.roleId === ROLE_IDS.ADVISER) && <ResearchPushEnrollment />}
                <section className={`dashboard-panel ${styles.signOut}`} aria-labelledby="sign-out-heading">
                    <h2 id="sign-out-heading">Sign Out</h2>
                    <p className="form-help">End your session on this browser and return to Login.</p>
                    <LogoutButton />
                </section>
            </div>
            <div className={styles.secondary}>
                <section className={`dashboard-panel ${styles.appearance}`} aria-labelledby="appearance-heading">
                    <h2 id="appearance-heading">Appearance</h2>
                    <p className={`form-help ${styles.appearanceHelp}`}>Choose a theme for this browser. System follows your device appearance.</p>
                    <ThemePreferences />
                </section>
                <SidebarPreferences />
                <AppInstallation />
                <section className={`dashboard-panel ${styles.about}`} aria-labelledby="about-heading">
                    <h2 id="about-heading">About ThesiSHS AI</h2>
                    <p>A research management system for Senior High School students, advisers, and school administrators, supporting research submissions, revisions, adviser feedback, and access to approved studies.</p>
                </section>
            </div>
        </div>
    </main>;
}
