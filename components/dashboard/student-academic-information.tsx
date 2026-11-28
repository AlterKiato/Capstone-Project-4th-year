"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { selectOwnAcademicSectionAction } from "@/lib/actions/academic-section.actions";
import styles from "./student-academic-information.module.css";

type AcademicSection = {
    id: number;
    strand: string;
    section: string;
    schoolYear: string;
    isActive: boolean;
};

export default function StudentAcademicInformation({
    affiliation,
    options,
}: {
    affiliation: AcademicSection | null;
    options: AcademicSection[];
}) {
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    const [schoolYear, setSchoolYear] = useState("");
    const [strand, setStrand] = useState("");
    const [sectionId, setSectionId] = useState("");
    const [message, setMessage] = useState<{ success: boolean; text: string } | null>(null);

    const schoolYears = useMemo(
        () => [...new Set(options.map(option => option.schoolYear))].sort(),
        [options]
    );
    const strands = useMemo(
        () => [...new Set(options
            .filter(option => !schoolYear || option.schoolYear === schoolYear)
            .map(option => option.strand))].sort((a, b) => a.localeCompare(b)),
        [options, schoolYear]
    );
    const sections = useMemo(
        () => options
            .filter(option => (!schoolYear || option.schoolYear === schoolYear)
                && (!strand || option.strand === strand))
            .sort((a, b) => a.section.localeCompare(b.section) || a.id - b.id),
        [options, schoolYear, strand]
    );

    if (affiliation) {
        return <>
            <dl className={styles.affiliation}>
                <div><dt>School Year</dt><dd>{affiliation.schoolYear}</dd></div>
                <div><dt>Strand</dt><dd>{affiliation.strand}</dd></div>
                <div><dt>Section</dt><dd>{affiliation.section}</dd></div>
            </dl>
            {!affiliation.isActive && <p role="status" className={`research-notice ${styles.inactiveNotice}`}>
                This academic section is currently inactive.
            </p>}
            <p className="form-help">Contact an Administrator if these academic details need correction. Academic affiliation is an informational selection, not a verified enrollment or institutional confirmation.</p>
        </>;
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setMessage(null);
        const id = Number(sectionId);
        if (!Number.isInteger(id) || id <= 0) {
            setMessage({ success: false, text: "Choose a school year, strand and section." });
            return;
        }

        startTransition(async () => {
            try {
                const result = await selectOwnAcademicSectionAction({ sectionId: id });
                setMessage({ success: result.success, text: result.message });
                if (result.success) {
                    router.refresh();
                }
            } catch {
                setMessage({
                    success: false,
                    text: "The academic update could not be confirmed. Refresh and verify before retrying.",
                });
            }
        });
    }

    return <>
        <p className={styles.unassignedState}>No academic section is assigned to this account.</p>
        <p className={`form-help ${styles.unassignedHelp}`}>Choose an available section to record an academic affiliation. This selection is not verified enrollment or institutional confirmation.</p>
        {options.length === 0
            ? <p className="form-help" role="status">No active academic sections are available. Check again later or contact an Administrator for assistance.</p>
            : <form className={`dashboard-form ${styles.form}`} onSubmit={submit} aria-busy={pending} aria-describedby="academic-selection-message">
                <div className={styles.fields}>
                    <div>
                        <label htmlFor="academic-school-year">School Year</label>
                        <select
                            id="academic-school-year"
                            name="schoolYear"
                            required
                            value={schoolYear}
                            disabled={pending}
                            onChange={event => {
                                setSchoolYear(event.target.value);
                                setStrand("");
                                setSectionId("");
                                setMessage(null);
                            }}>
                            <option value="" disabled>Select a school year</option>
                            {schoolYears.map(value => <option key={value} value={value}>{value}</option>)}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="academic-strand">Strand</label>
                        <select
                            id="academic-strand"
                            name="strand"
                            required
                            value={strand}
                            disabled={pending || !schoolYear}
                            onChange={event => {
                                setStrand(event.target.value);
                                setSectionId("");
                                setMessage(null);
                            }}>
                            <option value="" disabled>{schoolYear ? "Select a strand" : "Select a school year first"}</option>
                            {strands.map(value => <option key={value} value={value}>{value}</option>)}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="academic-section">Section</label>
                        <select
                            id="academic-section"
                            name="sectionId"
                            required
                            value={sectionId}
                            disabled={pending || !strand}
                            onChange={event => {
                                setSectionId(event.target.value);
                                setMessage(null);
                            }}>
                            <option value="" disabled>{strand ? "Select a section" : "Select a strand first"}</option>
                            {sections.map(option => <option key={option.id} value={String(option.id)}>{option.section}</option>)}
                        </select>
                    </div>
                </div>
                <div className={styles.formFooter}>
                    <p
                        id="academic-selection-message"
                        role={message ? (message.success ? "status" : "alert") : undefined}
                        aria-live="polite"
                        aria-atomic="true"
                        className={message ? (message.success ? styles.successMessage : "form-message") : "form-help"}>
                        {message?.text ?? "Future corrections require Administrator assistance."}
                    </p>
                    <div className={styles.formAction}>
                        <button type="submit" disabled={pending || !sectionId}>{
                            pending ? "Saving…" : "Save Academic Information"
                        }</button>
                    </div>
                </div>
            </form>}
    </>;
}
