"use client";
import { useActionState, useId, useRef, useEffect, useState } from "react";
import { signInGoogleAction, connectGoogleAction, disconnectGoogleAction } from "@/lib/actions/google-auth.action";
import styles from "./google-controls.module.css";

const initial = { success: false, message: "" };
function GoogleMark() {
    return <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.03 46.98 31.9 46.98 24.55Z" />
        <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.77 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.85 23.85 0 0 0 0 24c0 3.87.94 7.53 2.56 10.78l7.97-6.19Z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
    </svg>;
}
export function GoogleLogin() {
    const [state, action, pending] = useActionState(signInGoogleAction, initial);
    const id = useId();
    return <form action={action} className={styles.login} aria-busy={pending} aria-describedby={id}>
        <button type="submit" disabled={pending} className={styles.google}><GoogleMark />{pending ? "Continuing to Google..." : "Sign in with Google"}</button>
        <p id={id} role="status" aria-live="polite" className={state.message ? "form-message" : undefined}>{state.message}</p>
    </form>;
}
export function GoogleConnectedAccount({ linked, available }: { linked: boolean | null; available: boolean }) {
    const [state, action, pending] = useActionState(linked ? disconnectGoogleAction : connectGoogleAction, initial);
    const [showPassword, setShowPassword] = useState(false);
    const id = useId(), field = useRef<HTMLInputElement>(null);
    useEffect(() => { if (state.success && field.current) field.current.value = ""; }, [state]);
    const connectionState = linked === null ? "unavailable" : linked ? "connected" : "disconnected";
    return <section className="dashboard-panel" aria-labelledby={`${id}-heading`}>
        <h2 id={`${id}-heading`}>Connected Accounts</h2>
        <p className={styles.connectionStatus} data-state={connectionState}>
            <span aria-hidden="true" />
            {linked === null ? "Google connection status unavailable" : linked ? "Google connected" : "Google not connected"}
        </p>
        <p className="form-help">Google is optional. Your existing password remains available for signing in.</p>
        {linked === null ? <p role="status">Connection status could not be checked. Refresh Settings to try again.</p> : linked || available ?
            <form action={action} className={`dashboard-form ${styles.account}`} aria-busy={pending} aria-describedby={`${id}-message`}>
                <label htmlFor={`${id}-password`}>Current password</label>
                <div className="auth-password-field">
                    <input ref={field} id={`${id}-password`} name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required minLength={8} maxLength={100} />
                    <button
                        type="button"
                        className={styles.passwordToggle}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-controls={`${id}-password`}
                        title={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword((visible) => !visible)}
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                            <circle cx="12" cy="12" r="3" />
                            {showPassword && <path d="m3 3 18 18" />}
                        </svg>
                    </button>
                </div>
                <p className="form-help">{linked ? "Disconnect Google from this account. Existing signed-in sessions remain active." : "Confirm your password, then select the Google account with the same email as this application account."}</p>
                <div className={styles.actionRow}>
                    <button type="submit" disabled={pending}>{pending ? "Processing…" : linked ? "Disconnect Google" : "Connect Google"}</button>
                </div>
                <p id={`${id}-message`} role="status" aria-live="polite" aria-atomic="true" className={state.message ? `form-message${state.success ? ` ${styles.successMessage}` : ""}` : undefined}>{state.message}</p>
            </form> : <p className="form-help">Connecting Google is currently unavailable.</p>}
    </section>;
}
