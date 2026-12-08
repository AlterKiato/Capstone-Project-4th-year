"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./demo-student-selector.module.css";

type Account = { name: string; email: string; password: string };

export default function DemoStudentSelector({ onUse, disabled }: {
    onUse: (account: Account) => void; disabled: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [selected, setSelected] = useState(0);
    const [reveal, setReveal] = useState(false);
    const [message, setMessage] = useState("");
    const [unavailable, setUnavailable] = useState(false);
    const deadline = useRef(0);
    const account = accounts[selected];

    useEffect(() => {
        if (!open) return;
        const controller = new AbortController();
        let timer: ReturnType<typeof setTimeout>;
        const started = Date.now();
        fetch("/api/demo-student-accounts", { cache: "no-store", signal: controller.signal })
            .then(async response => {
                if (!response.ok) throw new Error("Unavailable");
                const data = await response.json();
                if (controller.signal.aborted) return;
                deadline.current = started + data.remainingMs;
                if (deadline.current <= Date.now()) throw new Error("Expired");
                setAccounts(data.accounts);
                timer = setTimeout(() => { setAccounts([]); setUnavailable(true); }, deadline.current - Date.now());
            })
            .catch(() => { if (!controller.signal.aborted) setMessage("Demo accounts are unavailable. Please sign in normally."); });
        return () => { controller.abort(); clearTimeout(timer); };
    }, [open]);

    function available() {
        if (Date.now() < deadline.current) return true;
        setAccounts([]);
        setUnavailable(true);
        return false;
    }

    async function copy(value: string, label: string) {
        if (!available()) return;
        try {
            await navigator.clipboard.writeText(value);
            setMessage(`${label} copied.`);
        } catch { setMessage("Copy unavailable. Select and copy the field manually."); }
    }

    if (unavailable) return <p className="form-help" role="status">Demo account access has ended. Please sign in normally.</p>;

    return <div className={styles.selector}>
        <button type="button" className={styles.quiet} aria-expanded={open} aria-controls="demo-student-selector"
            onClick={() => { setOpen(!open); setAccounts([]); setSelected(0); setReveal(false); setMessage(""); }}>
            Demo Student Accounts
        </button>
        {open && <div id="demo-student-selector" className={styles.panel}>
            <p className="form-help">Shared fictional demonstration accounts. Activity is visible to other demo users. Available until December 9, 2026, 20:00 Manila.</p>
            {account ? <>
                <label htmlFor="demo-student">Student account</label>
                <select id="demo-student" value={selected} onChange={event => { setSelected(Number(event.target.value)); setReveal(false); setMessage(""); }}>
                    {accounts.map((item, index) => <option key={item.name} value={index}>{item.name}</option>)}
                </select>
                <label htmlFor="demo-email">Demo email</label>
                <input id="demo-email" value={account.email} readOnly autoComplete="off" />
                <button type="button" className={styles.quiet} onClick={() => copy(account.email, "Email")}>Copy email</button>
                <label htmlFor="demo-password">Demo password</label>
                <input id="demo-password" type={reveal ? "text" : "password"} value={account.password} readOnly autoComplete="off" />
                <div className={styles.actions}>
                    <button type="button" className={styles.quiet} aria-controls="demo-password" aria-pressed={reveal}
                        onClick={() => { if (available()) setReveal(!reveal); }}>{reveal ? "Hide password" : "Reveal password"}</button>
                    <button type="button" className={styles.quiet} onClick={() => copy(account.password, "Password")}>Copy password</button>
                </div>
                <button type="button" className={styles.use} disabled={disabled} onClick={() => {
                    if (available()) { onUse(account); setMessage("Account filled. Select Login when ready."); }
                }}>Use account</button>
            </> : !message && <p className="form-help" role="status">Loading demo accounts…</p>}
            <p className="form-help" role="status">{message}</p>
        </div>}
    </div>;
}
