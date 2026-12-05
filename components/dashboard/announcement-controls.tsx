"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import ResearchDialog from "./research-dialog";
import NavigationIcon from "./navigation-icon";
import { publishAnnouncementAction, editAnnouncementAction, archiveAnnouncementAction } from "@/lib/actions/announcement.actions";
import { ROLE_NAMES } from "@/lib/auth/roles";
import type { AnnouncementRecord } from "@/lib/services/announcement.service";
import type { AnnouncementAudience } from "@/lib/validations/announcement";
import { announcementTemplates, announcementTemplateNeedsConfirmation, type AnnouncementTemplate, type AnnouncementContent } from "@/lib/announcement-templates";
import styles from "./announcements.module.css";

type Section = { id: number; strand: string; section: string; schoolYear: string };
export default function AnnouncementControls({ record, catalog = [], groups = [], groupOnly = false, variant = "standard" }: { record?: AnnouncementRecord; catalog?: Section[]; groups?: { id: number; name: string }[]; groupOnly?: boolean; variant?: "standard" | "adviser" }) {
    const router = useRouter();
    const [dialog, setDialog] = useState<"create" | "edit" | "archive" | null>(null);
    const [mode, setMode] = useState<AnnouncementAudience["mode"]>(groupOnly ? "groups" : "everyone");
    const [year, setYear] = useState("");
    const [selected, setSelected] = useState<string[]>([]);
    const [confirmed, setConfirmed] = useState(false);
    const [content, setContent] = useState<AnnouncementContent>({ title: "", message: "" });
    const [template, setTemplate] = useState<AnnouncementTemplate>(announcementTemplates[0]);
    const [replacement, setReplacement] = useState<AnnouncementTemplate | null>(null);
    const templateSelect = useRef<HTMLSelectElement>(null);
    const requestId = useRef("");
    const [pending, startTransition] = useTransition();
    const wideCreation = variant === "adviser" && dialog === "create";
    const publicationConfirmation = <label className={wideCreation ? styles.publishConfirmation : styles.confirm}>
        <input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />
        <span>Publish immediately to this audience. Audience criteria cannot be edited afterward.</span>
    </label>;
    const cohort = catalog.filter(section => section.schoolYear === year);
    const options = mode === "roles" ? Object.entries(ROLE_NAMES).map(([value, label]) => ({ value, label }))
        : mode === "groups" ? groups.map(group => ({ value: String(group.id), label: `${group.name} (#${group.id})` }))
        : mode === "strands" ? [...new Set(cohort.map(section => section.strand))].map(value => ({ value, label: value }))
        : cohort.map(section => ({ value: String(section.id), label: `${section.strand} · ${section.section}` }));
    const summary = mode === "everyone" ? "Everyone" : `${year ? `${year}: ` : ""}${options.filter(option => selected.includes(option.value)).map(option => option.label).join(", ") || "No audience selected"}`;
    function open(kind: "create" | "edit" | "archive") {
        requestId.current = crypto.randomUUID(); setMode(groupOnly ? "groups" : "everyone"); setYear(""); setSelected([]); setConfirmed(false); setDialog(kind);
        setContent({ title: kind === "edit" ? record!.title : "", message: kind === "edit" ? record!.message : "" });
        setTemplate(announcementTemplates[0]); setReplacement(null);
    }
    function applyTemplate(next: AnnouncementTemplate) {
        setContent({ title: next.title, message: next.message }); setTemplate(next); setReplacement(null); setConfirmed(false);
        templateSelect.current?.focus({ preventScroll: true });
    }
    return <div className={`${styles.actions} ${variant === "adviser" ? styles.adviserActions : ""}`}>
        {record ? <><button type="button" onClick={() => open("edit")}><NavigationIcon name="pencil" size={16} />Edit</button><button type="button" onClick={() => open("archive")}><NavigationIcon name="archive" size={16} />Archive</button></>
            : <button type="button" disabled={groupOnly && !groups.length} onClick={() => open("create")}><NavigationIcon name="send" size={16} />Create announcement</button>}
        {dialog && <ResearchDialog title={dialog === "create" ? "Publish announcement" : dialog === "edit" ? "Edit announcement" : "Archive announcement"}
            className={`${styles.editor} ${variant === "adviser" ? styles.adviserEditor : ""} ${wideCreation ? styles.creationEditor : ""} ${dialog === "archive" ? styles.archiveEditor : ""}`}
            submitLabel={dialog === "create" ? "Publish now" : dialog === "edit" ? "Save changes" : "Archive announcement"}
            showCancel cancelFirst initialFocus={dialog === "archive" ? "cancel" : "first"} busy={pending}
            scrollContent={wideCreation} iconClose={wideCreation}
            footerControls={wideCreation ? publicationConfirmation : undefined}
            submitDisabled={dialog === "create" && (!!replacement || !confirmed || (mode !== "everyone" && !selected.length))}
            onClose={() => setDialog(null)} onSuccess={() => { setDialog(null); startTransition(() => router.refresh()); }}
            action={async form => {
                if (dialog === "archive" && record) return archiveAnnouncementAction({ id: record.id, revision: record.revision });
                const content = { title: String(form.get("title") ?? ""), message: String(form.get("message") ?? "") };
                if (dialog === "edit" && record) return editAnnouncementAction({ ...content, id: record.id, revision: record.revision });
                const audience: AnnouncementAudience = mode === "everyone" ? { mode } : mode === "roles" ? { mode, roleIds: selected.map(Number) as (1 | 2 | 3 | 4)[] }
                    : mode === "groups" ? { mode, groupIds: selected.map(Number) }
                    : mode === "strands" ? { mode, schoolYear: year, strands: selected } : { mode, schoolYear: year, sectionIds: selected.map(Number) };
                return publishAnnouncementAction({ ...content, audience, requestId: requestId.current });
            }}>
            <div className={styles.editorBody}>
            {dialog === "archive" ? <div className={styles.archiveNotice}>{variant === "adviser" && <NavigationIcon name="archive" size={24} />}<p>Archive &ldquo;{record?.title}&rdquo;? It will leave recipient views. Archived history is read-only and cannot be restored.</p></div> : <>
                <section className={styles.contentFields} aria-label="Announcement content">
                {variant === "adviser" && <p className={styles.sectionIntro}>{dialog === "create" ? "Announcement content" : "Update your announcement"}{dialog !== "create" && <span>Changes apply to the existing announcement.</span>}</p>}
                {dialog === "create" && <div className={styles.templateFields}>
                    <label>Writing template<select ref={templateSelect} value={template.id} onChange={event => {
                        const next = announcementTemplates.find(item => item.id === event.target.value);
                        if (!next || next.id === template.id) { setReplacement(null); return; }
                        if (announcementTemplateNeedsConfirmation(content, template)) setReplacement(next);
                        else applyTemplate(next);
                    }}>{announcementTemplates.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
                    <p className="form-help">Optional starting text. Replace bracketed details and edit before publishing.</p>
                    {replacement && <div className={styles.templateReplacement} role="status">
                        <p>Replace your title and message with {replacement.label}? Your current text will be replaced. The audience stays the same.</p>
                        <div className={styles.templateActions}>
                            <button type="button" onClick={() => applyTemplate(replacement)}>Replace content</button>
                            <button type="button" aria-label="Keep current announcement content" title="Keep current content" onClick={() => { setReplacement(null); templateSelect.current?.focus({ preventScroll: true }); }}><NavigationIcon name="close" size={16} /></button>
                        </div>
                    </div>}
                </div>}
                <label>Title<input name="title" required maxLength={200} autoComplete="off" placeholder={variant === "adviser" ? "Give your update a clear title…" : undefined} value={content.title} onChange={event => setContent(previous => ({ ...previous, title: event.target.value }))} /></label>
                <label>Message<textarea name="message" required maxLength={10000} rows={7} autoComplete="off" placeholder={variant === "adviser" ? "Write your announcement…" : undefined} value={content.message} onChange={event => setContent(previous => ({ ...previous, message: event.target.value }))} /></label>
                <p className="form-help">Plain text only. Paragraph breaks are preserved.</p>
                </section>
                <section className={styles.audienceFields} aria-label="Announcement audience">
                {wideCreation && <h3 className={styles.audienceHeading}>Recipients</h3>}
                {dialog === "edit" ? variant === "adviser" ? <div className={styles.audienceSummary}><span>Published audience</span><p>{record?.audience}</p><p className="form-help">Audience criteria are fixed. To change them, archive and publish a replacement.</p></div> : <p className="form-help">Audience: {record?.audience}. To change it, archive and publish a replacement.</p> : <>
                    <label>Audience<select value={mode} onChange={event => { setMode(event.target.value as AnnouncementAudience["mode"]); setSelected([]); setConfirmed(false); }}>
                        {!groupOnly && <><option value="everyone">Everyone</option><option value="roles">Selected roles</option><option value="strands">Selected strands</option><option value="sections">Selected sections</option></>}<option value="groups">Selected research groups</option>
                    </select></label>
                    <p className="form-help">{groupOnly ? "Publish to your currently assigned groups. An active assignment is required." : "Only the selected audience controls visibility. Select research groups to reach their eligible Student members."}</p>
                    {(mode === "strands" || mode === "sections") && <label>School year<select required value={year} onChange={event => { setYear(event.target.value); setSelected([]); setConfirmed(false); }}><option value="">Choose school year</option>{[...new Set(catalog.map(section => section.schoolYear))].map(value => <option key={value}>{value}</option>)}</select></label>}
                    {mode !== "everyone" && <fieldset className={styles.choices}><legend>{mode === "roles" ? "Roles" : mode === "strands" ? "Strands" : mode === "groups" ? "Research groups" : "Academic sections"}</legend>
                        {options.length ? options.map(option => <label key={option.value}><input type="checkbox" checked={selected.includes(option.value)} onChange={event => {
                            setSelected(previous => event.target.checked ? [...previous, option.value] : previous.filter(value => value !== option.value)); setConfirmed(false);
                        }} />{option.label}</label>) : <p>{!year && (mode === "strands" || mode === "sections") ? "Choose a school year to see available recipients." : mode === "groups" ? "No eligible research groups available." : "No catalog values available for this selection."}</p>}
                    </fieldset>}
                    {variant === "adviser" ? <div className={styles.audienceSummary}><span>Selected audience</span><p>{summary}</p></div> : <p className="form-help">Selected audience: {summary}</p>}
                    {!wideCreation && publicationConfirmation}
                </>}
                </section>
            </>}
            </div>
        </ResearchDialog>}
    </div>;
}
