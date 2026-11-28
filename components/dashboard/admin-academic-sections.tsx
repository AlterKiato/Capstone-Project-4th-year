"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createAcademicSectionAction, correctAcademicSectionAction, setAcademicSectionActiveAction } from "@/lib/actions/academic-section.actions";
import { academicSectionSchema, academicCorrectionSchema } from "@/lib/validations/academic-section";
import ResearchDialog from "./research-dialog";
import AcademicSectionBulkImport from "./academic-section-bulk-import";
import shared from "./student-ui.module.css";
import styles from "./admin-users.module.css";

export type AcademicSectionChoice = { id: number; schoolYear: string; strand: string; section: string; isActive: boolean };
export const academicSectionLabel = (section: AcademicSectionChoice) => `${section.schoolYear} · ${section.strand} · ${section.section}`;

export function formatSchoolYearInput(value: string) {
    const digits = value.replace(/[^0-9]/g, "").slice(0, 8);
    return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
}

export function getSchoolYearValidationMessage(value: string) {
    if (!value) return "Enter a school year.";
    if (!/^[1-9][0-9]{3}-[1-9][0-9]{3}$/.test(value))
        return "Use YYYY-YYYY format with four-digit years.";
    if (Number(value.slice(5)) !== Number(value.slice(0, 4)) + 1)
        return "The second year must be one year after the first.";
    return "";
}

export default function AdminAcademicSections({ sections, error }: { sections: AcademicSectionChoice[] | null; error?: string }) {
    const router = useRouter();
    const [refreshing, startRefresh] = useTransition();
    const refresh = () => startRefresh(() => router.refresh());
    const [modal, setModal] = useState<{ kind: "create" } | { kind: "correct" | "status"; id: number } | null>(null);
    const [bulkImportOpen, setBulkImportOpen] = useState(false);
    const [notice, setNotice] = useState("");
    const [schoolYear, setSchoolYear] = useState("");
    const [schoolYearTouched, setSchoolYearTouched] = useState(false);
    const [schoolYearRejection, setSchoolYearRejection] = useState("");
    const selected = modal && "id" in modal ? sections?.find(section => section.id === modal.id) : undefined;
    const schoolYearError = getSchoolYearValidationMessage(schoolYear);
    const schoolYearFeedback = schoolYearRejection || (schoolYearTouched ? schoolYearError : "");
    const openCreate = () => {
        setSchoolYear("");
        setSchoolYearTouched(false);
        setSchoolYearRejection("");
        setModal({ kind: "create" });
    };
    const openCorrect = (id: number) => {
        const section = sections?.find(item => item.id === id);
        setSchoolYear(section?.schoolYear ?? "");
        setSchoolYearTouched(false);
        setSchoolYearRejection("");
        setModal({ kind: "correct", id });
    };
    const changeSchoolYear = (input: HTMLInputElement) => {
        const cursor = input.selectionStart ?? input.value.length;
        const rawValue = input.value;
        if (/[A-Za-z]/.test(rawValue)) setSchoolYearRejection("Alphabetic characters are not allowed; enter digits only.");
        else setSchoolYearRejection("");
        setSchoolYearTouched(true);
        const formatted = formatSchoolYearInput(rawValue);
        setSchoolYear(formatted);
        const digitsBeforeCursor = rawValue.slice(0, cursor).replace(/[^0-9]/g, "").length;
        const nextCursor = digitsBeforeCursor === 0 ? 0 : digitsBeforeCursor <= 4 ? digitsBeforeCursor : Math.min(digitsBeforeCursor + 1, 9);
        requestAnimationFrame(() => input.setSelectionRange(nextCursor, nextCursor));
    };
    const resultMessage = useRef("");
    function saved() { setModal(null); setNotice(resultMessage.current); refresh(); }
    return <>
        <p role="status" className={notice || refreshing ? `research-notice ${!refreshing && notice ? styles.successNotice : ""}` : undefined}>{refreshing ? "Updating academic sections…" : notice}</p>
        <section className={`dashboard-panel ${styles.directory}`} aria-labelledby="academic-sections-heading" aria-busy={refreshing}>
            <div className={styles.toolbar}><h2 id="academic-sections-heading">Academic Sections</h2><div className={styles.sectionActions}>
                <button type="button" disabled={refreshing || sections === null} onClick={openCreate}>Add Section</button>
                <button type="button" className={shared.toggle} disabled={refreshing} aria-label="Bulk import academic sections" onClick={() => setBulkImportOpen(true)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                        <path d="M12 15V3m-4 4 4-4 4 4M5 13v6h14v-6" />
                    </svg>
                    <span>Bulk Import</span>
                </button>
            </div></div>
            <p className="form-help">Manage Grade 12 sections. Academic affiliation and research-group information are maintained separately.</p>
            {sections === null ? <><p role="alert" className="form-message">{error || "Academic sections could not be retrieved."}</p><button type="button" className={shared.toggle} disabled={refreshing} onClick={refresh}>Refresh sections</button></>
                : !sections.length ? <p className={styles.empty}>No academic sections have been added. Use Add Section to create the first section.</p>
                    : <ul className={styles.list}>{sections.map(section => <li key={section.id} className={styles.row}>
                        <div className={styles.identity}><h3>{section.strand} · {section.section}</h3><p className={styles.metadata}>School year: {section.schoolYear} · {section.isActive ? "Active" : "Inactive"}</p></div>
                        <div className={styles.actions}><button type="button" className={shared.toggle} disabled={refreshing} aria-label={`Correct ${academicSectionLabel(section)}`} onClick={() => openCorrect(section.id)}>Correct Information</button>
                            <button type="button" className={shared.toggle} disabled={refreshing} aria-label={`${section.isActive ? "Deactivate" : "Reactivate"} ${academicSectionLabel(section)}`} onClick={() => setModal({ kind: "status", id: section.id })}>{section.isActive ? "Deactivate" : "Reactivate"}</button></div>
                    </li>)}</ul>}
        </section>
        {(modal?.kind === "create" || (modal?.kind === "correct" && selected)) && <ResearchDialog
            key={modal.kind === "create" ? "new" : selected!.id} title={modal.kind === "create" ? "Add Section" : "Correct Section Information"}
            submitLabel={modal.kind === "create" ? "Add Section" : "Save Correction"} showCancel initialFocus="first" submitDisabled={Boolean(schoolYearError || schoolYearRejection)} onClose={() => setModal(null)} onSuccess={saved}
            action={async data => {
                const labels = { schoolYear: String(data.get("schoolYear") ?? ""), strand: String(data.get("strand") ?? ""), section: String(data.get("section") ?? "") };
                const input = modal.kind === "create" ? academicSectionSchema.safeParse(labels)
                    : academicCorrectionSchema.safeParse({ ...labels, id: selected!.id, correctionReason: String(data.get("correctionReason") ?? "") });
                if (!input.success) return { success: false, message: "Enter nonblank strand and section labels (up to 50 characters), consecutive school years in YYYY-YYYY format, and a correction reason when required." };
                const result = modal.kind === "create" ? await createAcademicSectionAction(input.data) : await correctAcademicSectionAction(input.data);
                resultMessage.current = result.message; return result;
            }}>
            <label>School year<input name="schoolYear" type="text" inputMode="numeric" autoComplete="off" required minLength={9} maxLength={9} pattern="[1-9][0-9]{3}-[1-9][0-9]{3}" placeholder="YYYY-YYYY" value={schoolYear} onChange={event => changeSchoolYear(event.currentTarget)} onPaste={event => {
                event.preventDefault();
                const pasted = event.clipboardData.getData("text");
                if (!/^[0-9-]+$/.test(pasted)) {
                    setSchoolYearTouched(true);
                    setSchoolYearRejection("Use digits and a hyphen only.");
                    return;
                }
                setSchoolYearTouched(true);
                setSchoolYearRejection("");
                const input = event.currentTarget;
                const start = input.selectionStart ?? schoolYear.length;
                const end = input.selectionEnd ?? start;
                setSchoolYear(formatSchoolYearInput(`${schoolYear.slice(0, start)}${pasted}${schoolYear.slice(end)}`));
            }} onBlur={() => setSchoolYearTouched(true)} aria-invalid={Boolean(schoolYearFeedback)} aria-describedby={`academic-year-help${schoolYearFeedback ? " academic-year-error" : ""}`} /></label>
            <p id="academic-year-help" className="form-help">Use YYYY-YYYY with consecutive years, for example 2026-2027.</p>
            {schoolYearFeedback && <p id="academic-year-error" role="alert" className="form-message">{schoolYearFeedback}</p>}
            <label>Strand<input name="strand" autoComplete="off" required maxLength={50} defaultValue={selected?.strand ?? ""} /></label>
            <label>Section<input name="section" autoComplete="off" required maxLength={50} defaultValue={selected?.section ?? ""} /></label>
            {modal.kind === "correct" && <><p className="form-help">Correct genuine label errors only. Create a new record for a new cohort; referenced sections cannot change school year.</p>
                <label>Correction reason<textarea name="correctionReason" autoComplete="off" required maxLength={300} rows={3} /></label></>}
        </ResearchDialog>}
        {modal?.kind === "status" && selected && <ResearchDialog title={selected.isActive ? "Deactivate Section" : "Reactivate Section"}
            submitLabel={selected.isActive ? "Deactivate Section" : "Reactivate Section"} initialFocus="cancel" showCancel onClose={() => setModal(null)} onSuccess={saved}
            action={async () => { const result = await setAcademicSectionActiveAction({ id: selected.id, isActive: !selected.isActive }); resultMessage.current = result.message; return result; }}>
            <p>{selected.isActive ? "Deactivate" : "Reactivate"} <strong>{academicSectionLabel(selected)}</strong>?</p>
            <p className="form-help">{selected.isActive ? "Existing Student affiliations will be retained. This section will be unavailable for new assignments until reactivated." : "This section will become available for new Student assignments."}</p>
        </ResearchDialog>}
        {bulkImportOpen && <AcademicSectionBulkImport onClose={() => setBulkImportOpen(false)} onRefresh={refresh} />}
    </>;
}
