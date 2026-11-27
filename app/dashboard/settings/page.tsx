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

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const account = await getDashboardAccount();
    if (!account) return null; // The authenticated layout supplies the existing safe error state.
    if (!Object.values(ROLE_IDS).some(role => role === account.roleId)) {
        return <main className="dashboard-page"><h1>Settings unavailable</h1><p role="alert">Your account role does not support Settings.</p></main>;
    }

    const google = [1, 2, 3].includes(account.roleId) ? await getGoogleConnectionStatus() : null;
    const googleResult = (await searchParams).google;
    const feedback = googleFeedback(googleResult, "settings");
    return <main className="dashboard-page">
        <DashboardHeader title="Settings" email={account.email} />
        <p className="dashboard-context">View your account details and manage your application preferences.</p>
        {feedback && <p className={`form-message${googleResult === "linked" ? ` ${googleStyles.successMessage}` : ""}`} role="status">{feedback.includes("\n") ? <><strong>{feedback.split("\n")[0]}</strong><br />{feedback.split("\n")[1]}</> : feedback}</p>}
        <div className={styles.sections}>
            <section className="dashboard-panel" aria-labelledby="account-heading">
                <h2 id="account-heading">Account Information</h2>
                <dl className={styles.account}>
                    <div><dt>Name</dt><dd>Not provided</dd></div>
                    <div><dt>Email</dt><dd>{account.email}</dd></div>
                    <div><dt>Role</dt><dd>{getRoleName(account.roleId)}</dd></div>
                </dl>
                {account.roleId === ROLE_IDS.STUDENT && <p><Link className="context-detail" href="/dashboard/student/verify-email">Email verification</Link></p>}
            </section>
            {google && <GoogleConnectedAccount key={`${google.linked}`} {...google} />}
            <section className="dashboard-panel" aria-labelledby="appearance-heading">
                <h2 id="appearance-heading">Appearance</h2>
                <p className="form-help">Choose a theme for this browser. System follows your device appearance.</p>
                <ThemePreferences />
            </section>
            <SidebarPreferences />
            <AppInstallation />
            {(account.roleId === ROLE_IDS.STUDENT || account.roleId === ROLE_IDS.ADVISER) && <ResearchPushEnrollment />}
            <section className="dashboard-panel" aria-labelledby="about-heading">
                <h2 id="about-heading">About ThesiSHS AI</h2>
                <p>A research management system for Senior High School students, advisers, and school administrators, supporting research submissions, revisions, adviser feedback, and access to approved studies.</p>
            </section>
            <section className="dashboard-panel" aria-labelledby="sign-out-heading">
                <h2 id="sign-out-heading">Sign Out</h2>
                <p className="form-help">End your session on this browser and return to Login.</p>
                <LogoutButton />
            </section>
        </div>
    </main>;
}
