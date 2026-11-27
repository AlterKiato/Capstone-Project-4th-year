import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth/session";
import RegisterForm from "@/components/auth/register-form";
import Link from "next/link";
import styles from "./register.module.css";

/**
 * Registration page.
 *
 * Redirects authenticated users to the dashboard.
 */
export default async function RegisterPage() {
    // Check whether the visitor already has a valid session.
    const session = await getSession();

    // Logged-in users should not register another account.
    if (session) {
        redirect("/dashboard");
    }

    return (
        <main className={`auth-page ${styles.card}`}>
            <h1>Create your account</h1>
            <p className="dashboard-welcome">Register as a Student to join your research workspace.</p>
            <ol className={styles.progress} aria-label="Registration progress">
                <li aria-current="step"><span>1</span> Account details</li>
                <li><span>2</span> Verify email</li>
            </ol>
            <RegisterForm />
            <p className={styles.googleNote}>You can connect Google in Settings after registration and email verification.</p>
            <p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p>
        </main>
    );
}
