"use client";

import { useActionState } from "react";
import { localDeveloperLoginAction } from "@/lib/actions/local-developer-access.action";
import styles from "./local-developer-access.module.css";

export default function LocalDeveloperAccess() {
    const [state, action, pending] = useActionState(localDeveloperLoginAction, { message: "" });
    return (
        <form action={action} className={styles.access} data-local-developer-access aria-label="Local developer sign-in" aria-busy={pending}>
            <p className={styles.label}>Local development</p>
            <div className={styles.buttons}>
                <button type="submit" name="account" value="admin" disabled={pending}>Admin</button>
                <button type="submit" name="account" value="mra" disabled={pending} title="Main Research Adviser">MRA</button>
            </div>
            <p className={styles.message} role="status" aria-live="polite">{pending ? "Signing in…" : state.message}</p>
        </form>
    );
}
