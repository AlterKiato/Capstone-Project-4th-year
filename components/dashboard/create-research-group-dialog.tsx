"use client";

import { useState } from "react";
import { createResearchGroupAction } from "@/lib/actions/research-group.action";
import { createResearchGroupSchema } from "@/lib/validations/research-group";
import ResearchDialog from "./research-dialog";
import styles from "./adviser-groups.module.css";

const fields = [
    { key: "groupName", label: "Group name", max: 100, placeholder: "e.g. STEM Research Group 1" },
    { key: "strand", label: "Strand", max: 50, placeholder: "e.g. STEM" },
    { key: "section", label: "Section", max: 50, placeholder: "e.g. A" },
    { key: "schoolYear", label: "School year", max: 20, placeholder: "e.g. 2026-2027" },
] as const;
type Field = typeof fields[number]["key"];

export default function CreateResearchGroupDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
    const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
    return <ResearchDialog title="Create research group" className={styles.createDialog} submitLabel="+ Create group"
        showCancel cancelFirst initialFocus="first" onClose={onClose} onSuccess={onCreated} action={async form => {
            const parsed = createResearchGroupSchema.safeParse(Object.fromEntries(fields.map(field => [field.key, form.get(field.key)])));
            if (!parsed.success) {
                const next: Partial<Record<Field, string>> = {};
                for (const issue of parsed.error.issues) {
                    const key = issue.path[0] as Field;
                    if (!next[key]) next[key] = issue.message;
                }
                setErrors(next);
                requestAnimationFrame(() => document.getElementById(`new-${fields.find(field => next[field.key])?.key}`)?.focus());
                return { success: false, message: "" };
            }
            setErrors({});
            return createResearchGroupAction(form);
        }}>
        <div className={styles.createFields}>
            <p className={styles.createDescription}>Create the group with its academic details, then add students and appoint a Group Leader from Manage Group.</p>
            {fields.map(field => <div key={field.key} className={field.key === "groupName" || field.key === "schoolYear" ? styles.fullField : undefined}>
                <label htmlFor={`new-${field.key}`}>{field.label}</label>
                <input id={`new-${field.key}`} name={field.key} required maxLength={field.max} placeholder={field.placeholder}
                    aria-invalid={Boolean(errors[field.key])} aria-describedby={errors[field.key] ? `new-${field.key}-error` : undefined}
                    onInvalid={event => { const message = event.currentTarget.validationMessage; setErrors(current => ({ ...current, [field.key]: message })); }}
                    onChange={() => setErrors(current => ({ ...current, [field.key]: undefined }))} />
                {errors[field.key] && <p id={`new-${field.key}-error`} role="alert" className={styles.fieldError}>{errors[field.key]}</p>}
            </div>)}
        </div>
    </ResearchDialog>;
}
