"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import ResearchDialog from "./research-dialog";
import NavigationIcon from "./navigation-icon";
import { publishAnnouncementAction, editAnnouncementAction, archiveAnnouncementAction } from "@/lib/actions/announcement.actions";
import { ROLE_NAMES } from "@/lib/auth/roles";
import type { AnnouncementRecord } from "@/lib/services/announcement.service";
import type { AnnouncementAudience } from "@/lib/validations/announcement";
import styles from "./announcements.module.css";

type Section = { id: number; strand: string; section: string; schoolYear: string };
export default function AnnouncementControls({ record, catalog = [], variant = "standard" }: { record?: AnnouncementRecord; catalog?: Section[]; variant?: "standard" | "adviser" }) {
    const router = useRouter();
    const [dialog, setDialog] = useState<"create" | "edit" | "archive" | null>(null);
    const [mode, setMode] = useState<AnnouncementAudience["mode"]>("everyone");
    const [year, setYear] = useState("");
    const [selected, setSelected] = useState<string[]>([]);
    const [confirmed, setConfirmed] = useState(false);
    const requestId = useRef("");
    const [pending, startTransition] = useTransition();
    const cohort = catalog.filter(section => section.schoolYear === year);
    const options = mode === "roles" ? Object.entries(ROLE_NAMES).map(([value, label]) => ({ value, label }))
        : mode === "strands" ? [...new Set(cohort.map(section => section.strand))].map(value => ({ value, label: value }))
        : cohort.map(section => ({ value: String(section.id), label: `${section.strand} · ${section.section}` }));
    const summary = mode === "everyone" ? "Everyone" : `${year ? `${year}: ` : ""}${options.filter(option => selected.includes(option.value)).map(option => option.label).join(", ") || "No audience selected"}`;
    function open(kind: "create" | "edit" | "archive") {
        requestId.current = crypto.randomUUID(); setMode("everyone"); setYear(""); setSelected([]); setConfirmed(false); setDialog(kind);
    }
    return <div className={`${styles.actions} ${variant === "adviser" ? styles.adviserActions : ""}`}>
        {record ? <><button type="button" onClick={() => open("edit")}><NavigationIcon name="pencil" size={16} />Edit</button><button type="button" onClick={() => open("archive")}><NavigationIcon name="archive" size={16} />Archive</button></>
            : <button type="button" onClick={() => open("create")}><NavigationIcon name="send" size={16} />Create announcement</button>}
        {dialog && <ResearchDialog title={dialog === "create" ? "Publish announcement" : dialog === "edit" ? "Edit announcement" : "Archive announcement"}
            className={`${styles.editor} ${variant === "adviser" ? styles.adviserEditor : ""} ${dialog === "archive" ? styles.archiveEditor : ""}`}
            submitLabel={dialog === "create" ? "Publish now" : dialog === "edit" ? "Save changes" : "Archive announcement"}
            showCancel cancelFirst initialFocus={dialog === "archive" ? "cancel" : "first"} busy={pending}
            submitDisabled={dialog === "create" && (!confirmed || (mode !== "everyone" && !selected.length))}
            onClose={() => setDialog(null)} onSuccess={() => { setDialog(null); startTransition(() => router.refresh()); }}
            action={async form => {
                if (dialog === "archive" && record) return archiveAnnouncementAction({ id: record.id, revision: record.revision });
                const content = { title: String(form.get("title") ?? ""), message: String(form.get("message") ?? "") };
                if (dialog === "edit" && record) return editAnnouncementAction({ ...content, id: record.id, revision: record.revision });
                const audience: AnnouncementAudience = mode === "everyone" ? { mode } : mode === "roles" ? { mode, roleIds: selected.map(Number) as (1 | 2 | 3 | 4)[] }
                    : mode === "strands" ? { mode, schoolYear: year, strands: selected } : { mode, schoolYear: year, sectionIds: selected.map(Number) };
                return publishAnnouncementAction({ ...content, audience, requestId: requestId.current });
            }}>
            <div className={styles.editorBody}>
            {dialog === "archive" ? <div className={styles.archiveNotice}>{variant === "adviser" && <NavigationIcon name="archive" size={24} />}<p>Archive &ldquo;{record?.title}&rdquo;? It will leave recipient views. Archived history is read-only and cannot be restored.</p></div> : <>
                <section className={styles.contentFields} aria-label="Announcement content">
                {variant === "adviser" && <p className={styles.sectionIntro}>{dialog === "create" ? "Write an institutional update" : "Update your announcement"}<span>{dialog === "create" ? "Choose who receives it before publishing." : "Changes apply to the existing announcement."}</span></p>}
                <label>Title<input name="title" required maxLength={200} autoComplete="off" placeholder={variant === "adviser" ? "Give your update a clear title…" : undefined} defaultValue={record?.title} /></label>
                <label>Message<textarea name="message" required maxLength={10000} rows={7} autoComplete="off" placeholder={variant === "adviser" ? "Write your announcement…" : undefined} defaultValue={record?.message} /></label>
                <p className="form-help">Plain text only. Paragraph breaks are preserved.</p>
                </section>
                <section className={styles.audienceFields} aria-label="Announcement audience">
                {dialog === "edit" ? variant === "adviser" ? <div className={styles.audienceSummary}><span>Published audience</span><p>{record?.audience}</p><p className="form-help">Audience criteria are fixed. To change them, archive and publish a replacement.</p></div> : <p className="form-help">Audience: {record?.audience}. To change it, archive and publish a replacement.</p> : <>
                    <label>Audience<select value={mode} onChange={event => { setMode(event.target.value as AnnouncementAudience["mode"]); setSelected([]); setConfirmed(false); }}>
                        <option value="everyone">Everyone</option><option value="roles">Selected roles</option><option value="strands">Selected strands</option><option value="sections">Selected sections</option>
                    </select></label>
                    {(mode === "strands" || mode === "sections") && <label>School year<select required value={year} onChange={event => { setYear(event.target.value); setSelected([]); setConfirmed(false); }}><option value="">Choose school year</option>{[...new Set(catalog.map(section => section.schoolYear))].map(value => <option key={value}>{value}</option>)}</select></label>}
                    {mode !== "everyone" && <fieldset className={styles.choices}><legend>{mode === "roles" ? "Roles" : mode === "strands" ? "Strands" : "Academic sections"}</legend>
                        {options.length ? options.map(option => <label key={option.value}><input type="checkbox" checked={selected.includes(option.value)} onChange={event => {
                            setSelected(previous => event.target.checked ? [...previous, option.value] : previous.filter(value => value !== option.value)); setConfirmed(false);
                        }} />{option.label}</label>) : <p>No catalog values available for this selection.</p>}
                    </fieldset>}
                    {variant === "adviser" ? <div className={styles.audienceSummary}><span>Selected audience</span><p>{summary}</p></div> : <p className="form-help">Selected audience: {summary}</p>}
                    <label className={styles.confirm}><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />Publish immediately to this audience. Audience criteria cannot be edited afterward.</label>
                </>}
                </section>
            </>}
            </div>
        </ResearchDialog>}
    </div>;
}
