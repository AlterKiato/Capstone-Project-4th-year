import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth/session";
import LoginForm from "@/components/auth/login-form";
import Link from "next/link";
import { googleAuthConfiguration } from "@/lib/auth/google-config";
import { GoogleLogin } from "@/components/auth/google-controls";
import { googleFeedback } from "@/lib/auth/google-feedback";
import { headers } from "next/headers";
import { localDeveloperAccessEnabled, localDeveloperRequestAllowed } from "@/lib/auth/local-developer-access";
import { demoStudentAccounts } from "@/lib/auth/demo-student-accounts";

/**
 * Login page.
 *
 * Redirects authenticated users to the dashboard.
 */
export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    // Check whether the visitor already has a valid session.
    const session = await getSession();

    // Logged-in users should not access the login page.
    if (session) {
        redirect("/dashboard");
    }

    const feedback = googleFeedback((await searchParams).google);
    const developerAccess = localDeveloperAccessEnabled(process.env) &&
        localDeveloperRequestAllowed((await headers()).get("host"));
    // No developer UI/action reference is rendered in Preview or Production.
    const DeveloperAccess = developerAccess ? (await import("@/components/auth/local-developer-access")).default : null;

    return (
        <>
            <main className="auth-page">
                <h1>Welcome back</h1>
                <p className="dashboard-welcome">Sign in to your research workspace.</p>
                <LoginForm demoStudentsEnabled={!!demoStudentAccounts(process.env, (await headers()).get("host"))} />
                {googleAuthConfiguration() && <GoogleLogin />}
                {feedback && <p className="form-message" role="status">{feedback}</p>}
                <p className="auth-switch">Need a Student account? <Link href="/register">Create an account</Link></p>
            </main>
            {DeveloperAccess && <DeveloperAccess />}
        </>
    );
}
