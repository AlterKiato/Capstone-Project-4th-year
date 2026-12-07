import styles from "./academic-illustration.module.css";

export type AcademicIllustrationVariant = "manuscript-folio" | "milestone-compass" | "archive-seal";

/** Restrained decorative academic SVG linework. Always aria-hidden and non-interactive. */
export default function AcademicIllustration({
    variant,
    className,
}: {
    variant: AcademicIllustrationVariant;
    className?: string;
}) {
    return (
        <span className={`${styles.illustration} ${className ?? ""}`} aria-hidden="true">
            {variant === "manuscript-folio" && (
                <svg viewBox="0 0 120 92" width="120" height="92" focusable="false">
                    <path d="M18 18h34c5 0 8 3 8 8v50c-4-3-8-4-14-4H18V18Z" />
                    <path d="M102 18H68c-5 0-8 3-8 8v50c4-3 8-4 14-4h28V18Z" />
                    <path d="M28 32h20M28 42h22M28 52h16M70 32h22M70 42h18" />
                    <path d="M74 18v22l5-4 5 4V18" className={styles.accent} />
                    <path d="M90 66l16-16 4 4-16 16-6 2 2-6Z" />
                </svg>
            )}
            {variant === "milestone-compass" && (
                <svg viewBox="0 0 120 92" width="120" height="92" focusable="false">
                    <circle cx="52" cy="46" r="28" />
                    <circle cx="52" cy="46" r="20" className={styles.subtle} />
                    <path d="M52 14v8M52 70v8M20 46h8M76 46h8" />
                    <path d="M44 54l6-16 16-6-6 16-16 6Z" className={styles.accent} />
                    <path d="M88 30l5 5 11-11M88 50h18M88 64h14" />
                </svg>
            )}
            {variant === "archive-seal" && (
                <svg viewBox="0 0 120 92" width="120" height="92" focusable="false">
                    <rect x="20" y="24" width="52" height="14" rx="3" />
                    <rect x="26" y="42" width="52" height="14" rx="3" />
                    <rect x="18" y="60" width="54" height="14" rx="3" />
                    <path d="M32 31h20M38 49h24M30 67h22" />
                    <circle cx="94" cy="46" r="14" className={styles.accent} />
                    <path d="M94 37v18M85 46h18" className={styles.subtle} />
                </svg>
            )}
        </span>
    );
}
