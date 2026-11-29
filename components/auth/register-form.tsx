"use client";

import { useActionState, useRef, useState } from "react";
import { registerAction } from "@/lib/actions/auth.action";
import { PASSWORD_MIN_LENGTH, registerSchema } from "@/lib/validations/auth";
import type { RegistrationErrors, RegistrationField, RegistrationFormState } from "@/types/auth";
import styles from "./register-form.module.css";

const initialState: RegistrationFormState = { success: false, message: "" };

function VisibilityButton({ shown, onClick, field, label }: { shown: boolean; onClick: () => void; field: string; label: string }) {
    return <button type="button" className="auth-password-toggle" aria-label={`${shown ? "Hide" : "Show"} ${label}`}
        aria-controls={field} aria-pressed={shown} onClick={onClick}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {shown && <path d="m3 3 18 18" />}
        </svg>
    </button>;
}

export default function RegisterForm() {
    const [values, setValues] = useState({ firstName: "", lastName: "", email: "" });
    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [errors, setErrors] = useState<RegistrationErrors>({});
    const submitting = useRef(false);
    const form = useRef<HTMLFormElement>(null);
    const [state, action, pending] = useActionState(async (previous: RegistrationFormState, data: FormData) => {
        try {
            const result = await registerAction(previous, data);
            setErrors(result.fieldErrors ?? {});
            return result;
        } finally {
            submitting.current = false;
            setPassword("");
            setConfirmation("");
            setShowPassword(false);
            setShowConfirmation(false);
        }
    }, initialState);

    const longEnough = password.length >= PASSWORD_MIN_LENGTH;
    const inputProps = (name: RegistrationField) => ({
        "aria-invalid": Boolean(errors[name]),
        "aria-describedby": `${name}-error${name === "password" ? " password-help" : name === "confirmPassword" ? " confirm-help" : name === "email" ? " email-help" : ""}`,
        onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
            const value = event.target.value;
            if (name === "password") setPassword(value);
            else if (name === "confirmPassword") setConfirmation(value);
            else setValues(previous => ({ ...previous, [name]: value }));
            setErrors(previous => ({ ...previous, [name]: undefined }));
        },
    });
    const fieldError = (name: RegistrationField) => <p id={`${name}-error`} className={styles.error}>{errors[name]}</p>;

    return <form ref={form} action={action} className={`dashboard-form auth-form ${styles.form}`} noValidate aria-busy={pending}
        onSubmit={event => {
            if (submitting.current || pending) { event.preventDefault(); return; }
            const parsed = registerSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
            if (!parsed.success) {
                event.preventDefault();
                const next: RegistrationErrors = {};
                for (const issue of parsed.error.issues) {
                    const name = issue.path[0] as RegistrationField;
                    if (name && !next[name]) next[name] = issue.message;
                }
                setErrors(next);
                const first = Object.keys(next)[0];
                const control = form.current?.elements.namedItem(first);
                if (control instanceof HTMLInputElement) control.focus();
                return;
            }
            setErrors({});
            submitting.current = true;
        }}>
        <p className="form-help">All fields are required.</p>
        <div className={styles.names}>
            <div>
                <label htmlFor="firstName">First name</label>
                <input id="firstName" name="firstName" autoComplete="given-name" minLength={2} maxLength={100} required
                    value={values.firstName} readOnly={pending} {...inputProps("firstName")} />
                {fieldError("firstName")}
            </div>
            <div>
                <label htmlFor="lastName">Last name</label>
                <input id="lastName" name="lastName" autoComplete="family-name" minLength={2} maxLength={100} required
                    value={values.lastName} readOnly={pending} {...inputProps("lastName")} />
                {fieldError("lastName")}
            </div>
        </div>
        <div className={styles.fullWidth}>
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" spellCheck={false} autoCapitalize="none" required
                value={values.email} readOnly={pending} {...inputProps("email")} />
            <p id="email-help" className="form-help">We’ll send a six-digit code to verify your email.</p>
            {fieldError("email")}
        </div>
        <div>
            <label htmlFor="password">Password</label>
            <div className="auth-password-field">
                <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password"
                    spellCheck={false} autoCapitalize="none" minLength={PASSWORD_MIN_LENGTH} required value={password} readOnly={pending} {...inputProps("password")} />
                <VisibilityButton field="password" label="password" shown={showPassword} onClick={() => setShowPassword(value => !value)} />
            </div>
            <div id="password-help" className={styles.requirements}>
                <p data-met={longEnough}><span aria-hidden="true">{longEnough ? "✓" : "○"}</span> At least 8 characters</p>
                <p>For added strength, mix letters, numbers and symbols.</p>
            </div>
            {fieldError("password")}
        </div>
        <div>
            <label htmlFor="confirmPassword">Confirm password</label>
            <div className="auth-password-field">
                <input id="confirmPassword" name="confirmPassword" type={showConfirmation ? "text" : "password"} autoComplete="new-password"
                    spellCheck={false} autoCapitalize="none" required value={confirmation} readOnly={pending} {...inputProps("confirmPassword")} />
                <VisibilityButton field="confirmPassword" label="confirmation password" shown={showConfirmation} onClick={() => setShowConfirmation(value => !value)} />
            </div>
            <p id="confirm-help" className={confirmation && confirmation !== password ? styles.error : "form-help"} role="status" aria-live="polite">
                {confirmation ? confirmation === password ? "Passwords match" : "Passwords do not match" : ""}
            </p>
            {fieldError("confirmPassword")}
        </div>
        <p id="register-message" className={state.message ? styles.message : undefined} role="status" aria-live="polite" aria-atomic="true">{state.message}</p>
        <button type="submit" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
    </form>;
}
