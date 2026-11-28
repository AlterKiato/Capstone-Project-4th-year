"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeUserRoleAction, changeUserStatusAction, changeUserInstitutionAction } from "@/lib/actions/user.action";
import ResearchDialog from "./research-dialog";
import AdminAccountCreation from "./admin-account-creation";
import { EligibilityDialog } from "./ai-governance-dialogs";
import { setStudentAcademicAffiliationAction } from "@/lib/actions/academic-section.actions";
import { academicSectionLabel, type AcademicSectionChoice } from "./admin-academic-sections";
import styles from "./admin-users.module.css";
import shared from "./student-ui.module.css";
import NavigationIcon from "./navigation-icon";

export type DirectoryUser = { id: number; firstName: string; lastName: string; email: string; roleId: number; isActive: boolean; createdAt: string; emailVerification: "Verified" | "Unverified" | "Not applicable";
    institutionConfirmedAt: string | null; institutionConfirmedBy: number | null; institutionConfirmedByName: string | null;
    academicAffiliation: AcademicSectionChoice | null };
const roles = [[1, "Admin"], [2, "Adviser"], [3, "Student"], [4, "Panel"]] as const;
const roleName = (id: number) => roles.find(role => role[0] === id)?.[1] ?? "Unknown role";
const name = (user: DirectoryUser) => `${user.firstName} ${user.lastName}`.trim() || "Unnamed user";
const normalize = (value: string) => value.trim().replace(/\s+/g, " ").toLocaleLowerCase();

export default function AdminUsers({ users, actorId, sections }: { users: DirectoryUser[]; actorId: number; sections: AcademicSectionChoice[] | null }) {
    const router = useRouter();
    const [refreshing, startRefresh] = useTransition();
    const refresh = () => startRefresh(() => router.refresh());
    const [search, setSearch] = useState("");
    const [role, setRole] = useState("");
    const [status, setStatus] = useState("");
    const [institution, setInstitution] = useState("");
    const [schoolYear, setSchoolYear] = useState("");
    const [strand, setStrand] = useState("");
    const [section, setSection] = useState("");
    const [affiliation, setAffiliation] = useState("");
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [notice, setNotice] = useState("");
    const [modal, setModal] = useState<{ kind: "create" } | { kind: "manage" | "eligibility"; id: number; created?: boolean } | null>(null);
    const opener = useRef<HTMLElement | null>(null);
    const selected = modal && "id" in modal ? users.find(user => user.id === modal.id) : undefined;
    const academicOptions = users.filter(user => user.roleId === 3).flatMap(user => user.academicAffiliation ? [user.academicAffiliation] : []);
    const options = (field: "schoolYear" | "strand" | "section") => [...new Set(academicOptions.map(item => item[field]))].sort((a, b) => a.localeCompare(b));
    const filtered = users.filter(user => (!role || user.roleId === Number(role)) && (!status || user.isActive === (status === "active")) &&
        (!institution || (user.roleId === 3 && (user.institutionConfirmedAt !== null) === (institution === "confirmed"))) &&
        (!affiliation || (user.roleId === 3 && Boolean(user.academicAffiliation) === (affiliation === "provided"))) &&
        (!schoolYear || (user.roleId === 3 && user.academicAffiliation?.schoolYear === schoolYear)) &&
        (!strand || (user.roleId === 3 && user.academicAffiliation?.strand === strand)) &&
        (!section || (user.roleId === 3 && user.academicAffiliation?.section === section)) &&
        [name(user), user.email].some(value => normalize(value).includes(normalize(search))));
    const totalPages = filtered.length ? Math.ceil(filtered.length / pageSize) : 0;
    const currentPage = totalPages ? Math.min(page, totalPages) : 1;
    const rangeStart = filtered.length ? (currentPage - 1) * pageSize + 1 : 0;
    const rangeEnd = filtered.length ? Math.min(currentPage * pageSize, filtered.length) : 0;
    const pagedUsers = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    const advancedCount = [status, institution, schoolYear, strand, section, affiliation].filter(Boolean).length;
    function clearFilters() {
        setSearch("");
        setRole("");
        setStatus("");
        setInstitution("");
        setSchoolYear("");
        setStrand("");
        setSection("");
        setAffiliation("");
        resetPage();
    }
    function resetPage() { setPage(1); }
    function close() { setModal(null); requestAnimationFrame(() => { if (opener.current?.isConnected) opener.current.focus(); else document.getElementById("new-account")?.focus(); }); }
    return <>
        <div className={styles.toolbar}><button id="new-account" className="action-with-icon" disabled={refreshing} onClick={event => { opener.current = event.currentTarget; setModal({ kind: "create" }); }}><NavigationIcon name="users" size={18} />New Account</button></div>
        <p role="status" className={notice || refreshing ? `research-notice ${!refreshing && notice ? styles.successNotice : ""}` : undefined}>{refreshing ? "Updating registered users…" : notice}</p>
        <section className={`dashboard-panel ${styles.directory}`} aria-labelledby="users-heading" aria-busy={refreshing}>
            <h2 id="users-heading">Registered Users</h2>
            <div className={styles.filterToolbar}>
                <label className={styles.searchField}>Search accounts<input type="search" placeholder="Name or email" value={search} onChange={event => { setSearch(event.target.value); resetPage(); }} /></label>
                <label className={styles.roleField}>Role<select value={role} onChange={event => { setRole(event.target.value); resetPage(); }}><option value="">All roles</option>{roles.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
                <button type="button" className={`${shared.toggle} action-with-icon`} aria-expanded={filtersOpen} aria-controls="advanced-account-filters" onClick={() => setFiltersOpen(open => !open)}><NavigationIcon name="filter" size={18} />Filters{advancedCount ? ` (${advancedCount})` : ""}</button>
                {(Boolean(search || role || advancedCount)) && <button type="button" className={shared.toggle} onClick={clearFilters}>Clear filters</button>}
            </div>
            <div id="advanced-account-filters" className={styles.advancedFilters} hidden={!filtersOpen}>
                <label>Status<select value={status} onChange={event => { setStatus(event.target.value); resetPage(); }}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
                <label>Institutional confirmation<select value={institution} onChange={event => { setInstitution(event.target.value); resetPage(); }}><option value="">All statuses</option><option value="confirmed">Confirmed Students</option><option value="unconfirmed">Unconfirmed Students</option></select></label>
                <label>School year<select value={schoolYear} onChange={event => { setSchoolYear(event.target.value); resetPage(); }}><option value="">All school years</option>{options("schoolYear").map(value => <option key={value}>{value}</option>)}</select></label>
                <label>Strand<select value={strand} onChange={event => { setStrand(event.target.value); resetPage(); }}><option value="">All strands</option>{options("strand").map(value => <option key={value}>{value}</option>)}</select></label>
                <label>Section<select value={section} onChange={event => { setSection(event.target.value); resetPage(); }}><option value="">All sections</option>{options("section").map(value => <option key={value}>{value}</option>)}</select></label>
                <label>Academic affiliation<select value={affiliation} onChange={event => { setAffiliation(event.target.value); resetPage(); }}><option value="">All affiliations</option><option value="provided">Provided (Students)</option><option value="missing">Not provided (Students)</option></select></label>
            </div>
            {!filtersOpen && advancedCount > 0 && <p className={styles.activeFilterSummary} role="status">{advancedCount} advanced {advancedCount === 1 ? "filter" : "filters"} active</p>}
            <p role="status" aria-atomic="true" className="form-help">{filtered.length ? `${rangeStart}-${rangeEnd} of ${filtered.length} filtered users (${users.length} total).` : `0 of ${users.length} users.`}</p>
            {!users.length ? <p className={styles.empty}>No registered users.</p> : !filtered.length ? <p className={styles.empty}>No users match your search and filters. Try another name or email, or clear the filters.</p> : <>
                <table className={styles.accountTable}>
                    <thead><tr><th scope="col">Account</th><th scope="col">Role / Status</th><th scope="col">Academic Information</th><th scope="col">Verification</th><th scope="col">Action</th></tr></thead>
                    <tbody>{pagedUsers.map(user => {
                        const initials = `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.trim().toUpperCase() || "AU";
                        return <tr key={user.id}>
                            <td data-label="Account"><div className={styles.accountCell}><span className={styles.avatar} aria-hidden="true">{initials}</span><div className={styles.identity}><strong>{name(user)}</strong><span className={styles.email}>{user.email}</span></div></div></td>
                            <td data-label="Role / Status"><div className={styles.statusStack}><strong>{roleName(user.roleId)}</strong><span className={`${styles.statusIndicator} ${user.isActive ? styles.statusActive : styles.statusInactive}`}><span aria-hidden="true" />{user.isActive ? "Active" : "Inactive"}</span></div></td>
                            <td data-label="Academic Information">{user.roleId === 3 ? user.academicAffiliation ? <div className={styles.academicSummary}><span>{user.academicAffiliation.strand}</span><span>{user.academicAffiliation.section} · {user.academicAffiliation.schoolYear}</span>{!user.academicAffiliation.isActive && <span className={styles.statusWarning}>Inactive section</span>}</div> : <span className={styles.neutralStatus}>Not provided</span> : <span className={styles.neutralStatus}>Not applicable</span>}</td>
                            <td data-label="Verification"><div className={styles.verificationStack}>
                                {user.roleId === 3 ? <><span className={`${styles.statusIndicator} ${user.emailVerification === "Verified" ? styles.statusActive : styles.statusWarning}`}><span aria-hidden="true" />Email {user.emailVerification === "Verified" ? "Verified" : "Unverified"}</span><span className={`${styles.statusIndicator} ${user.institutionConfirmedAt ? styles.statusActive : styles.statusWarning}`}><span aria-hidden="true" />Institution {user.institutionConfirmedAt ? "Confirmed" : "Unconfirmed"}</span></> : <><span className={`${styles.statusIndicator} ${user.emailVerification === "Verified" ? styles.statusActive : styles.statusInactive}`}><span aria-hidden="true" />Email {user.emailVerification === "Verified" ? "Verified" : "N/A"}</span><span className={styles.neutralStatus}>Institution N/A</span></>}
                            </div></td>
                            <td data-label="Action"><button id={`manage-user-${user.id}`} className={shared.toggle} disabled={refreshing} aria-label={`Manage account: ${name(user)} (${user.email})`} title={`Manage account: ${name(user)}`} onClick={event => { opener.current = event.currentTarget; setModal({ kind: "manage", id: user.id }); }}><NavigationIcon name="settings" size={18} /></button></td>
                        </tr>;
                    })}</tbody>
                </table>
                <ul className={styles.compactAccountList} aria-label="Registered users">{pagedUsers.map(user => {
                    const initials = `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.trim().toUpperCase() || "AU";
                    return <li key={user.id} className={styles.compactAccountRow}>
                        <div className={styles.accountCell}><span className={styles.avatar} aria-hidden="true">{initials}</span><div className={styles.identity}><strong>{name(user)}</strong><span className={styles.email}>{user.email}</span></div></div>
                        <dl className={styles.compactDetails}>
                            <div><dt>Role / Status</dt><dd><strong>{roleName(user.roleId)}</strong> · {user.isActive ? "Active" : "Inactive"}</dd></div>
                            <div><dt>Academic</dt><dd>{user.roleId === 3 ? user.academicAffiliation ? `${user.academicAffiliation.strand} · ${user.academicAffiliation.section} · ${user.academicAffiliation.schoolYear}${user.academicAffiliation.isActive ? "" : " · Inactive section"}` : "Not provided" : "Not applicable"}</dd></div>
                            <div><dt>Verification</dt><dd>{user.roleId === 3 ? `Email ${user.emailVerification === "Verified" ? "Verified" : "Unverified"} · Institution ${user.institutionConfirmedAt ? "Confirmed" : "Unconfirmed"}` : `Email ${user.emailVerification === "Verified" ? "Verified" : "N/A"} · Institution N/A`}</dd></div>
                        </dl>
                        <button id={`manage-user-mobile-${user.id}`} className={shared.toggle} disabled={refreshing} aria-label={`Manage account: ${name(user)} (${user.email})`} title={`Manage account: ${name(user)}`} onClick={event => { opener.current = event.currentTarget; setModal({ kind: "manage", id: user.id }); }}><NavigationIcon name="settings" size={18} /></button>
                    </li>;
                })}</ul>
            </>}
            {filtered.length > 0 && <nav className={styles.pagination} aria-label="User directory pages">
                <label>Users per page
                    <select value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); resetPage(); }} aria-label="Users per page">
                        {[10, 25, 50].map(size => <option key={size} value={size}>{size}</option>)}
                    </select>
                </label>
                <p className={styles.pageStatus}>Page {currentPage} of {totalPages}</p>
                <div className={styles.pageActions}>
                    <button type="button" className={shared.toggle} disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
                    <button type="button" className={shared.toggle} disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</button>
                </div>
            </nav>}
        </section>
        {modal?.kind === "create" && <AdminAccountCreation onClose={close} onCreated={id => { setModal({ kind: "eligibility", id, created: true }); setNotice("Account created. AI eligibility is Pending Verification."); refresh(); }} />}
        {modal?.kind === "manage" && selected && <ManageUser key={selected.id} user={selected} sections={sections} self={selected.id === actorId} onClose={close} onEligibility={() => setModal({ kind: "eligibility", id: selected.id })} onUpdated={message => { close(); setNotice(message); refresh(); }} onRefresh={() => { close(); refresh(); }} />}
        {modal?.kind === "eligibility" && <EligibilityDialog key={modal.id} userId={modal.id} userName={selected ? name(selected) : undefined} initiallyOpen onClose={close} />}
    </>;
}

function ManageUser({ user, sections, self, onClose, onEligibility, onUpdated, onRefresh }: { user: DirectoryUser; sections: AcademicSectionChoice[] | null; self: boolean; onClose: () => void; onEligibility: () => void; onUpdated: (message: string) => void; onRefresh: () => void }) {
    const [role, setRole] = useState(user.roleId);
    const [confirmation, setConfirmation] = useState<"role" | "status" | "institution" | "academic" | null>(null);
    const [tab, setTab] = useState<"account" | "academic" | "verification">("account");
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const [schoolYear, setSchoolYear] = useState(user.academicAffiliation?.schoolYear ?? "");
    const [strand, setStrand] = useState(user.academicAffiliation?.strand ?? "");
    const [academicSection, setAcademicSection] = useState(String(user.academicAffiliation?.id ?? ""));
    const [mutationPending, setMutationPending] = useState(false);
    const [uncertain, setUncertain] = useState(false);
    const resultMessage = useRef("");
    const confirmRef = useRef<HTMLParagraphElement>(null);
    const activeSections = sections?.filter(section => section.isActive) ?? [];
    const schoolYears = [...new Set(sections?.map(section => section.schoolYear) ?? [])].sort((a, b) => a.localeCompare(b));
    const strands = [...new Set((sections ?? []).filter(section => section.schoolYear === schoolYear).map(section => section.strand))].sort((a, b) => a.localeCompare(b));
    const availableSections = (sections ?? []).filter(section => section.schoolYear === schoolYear && section.strand === strand);
    const academicChoice = availableSections.find(section => section.id === Number(academicSection));
    const existingInactive = user.academicAffiliation && !user.academicAffiliation.isActive ? user.academicAffiliation : null;
    const unchangedAcademic = academicSection === String(user.academicAffiliation?.id ?? "");
    const incompleteAcademic = !schoolYear || !strand || !academicSection;
    const tabs: readonly ("account" | "academic" | "verification")[] = role === 3 ? ["account", "academic", "verification"] : ["account", "verification"];
    const tabIndex = tabs.indexOf(tab);
    function confirm(kind: "role" | "status" | "institution" | "academic") { setConfirmation(kind); requestAnimationFrame(() => confirmRef.current?.focus()); }
    function resetDependentSelections(nextSchoolYear: string) { setSchoolYear(nextSchoolYear); setStrand(""); setAcademicSection(""); }
    function resetSection(nextStrand: string) { setStrand(nextStrand); setAcademicSection(""); }
    function switchTab(nextTab: "account" | "academic" | "verification") { setConfirmation(null); setTab(nextTab); }
    function moveTab(direction: "previous" | "next" | "first" | "last") {
        const current = Math.max(0, tabIndex);
        const next = direction === "first" ? 0 : direction === "last" ? tabs.length - 1 : direction === "next" ? (current + 1) % tabs.length : (current - 1 + tabs.length) % tabs.length;
        switchTab(tabs[next]);
        requestAnimationFrame(() => tabRefs.current[next]?.focus());
    }
    return <ResearchDialog title="Manage Account"
        submitLabel={confirmation === "academic" ? academicSection ? "Confirm academic assignment" : "Clear affiliation" : confirmation === "institution" ? user.institutionConfirmedAt ? "Revoke confirmation" : "Confirm affiliation" : confirmation === "role" ? "Confirm role change" : confirmation === "status" ? "Confirm status change" : "Select an action"}
        initialFocus="first" showCancel={false} submitDisabled={!confirmation || self || uncertain || mutationPending} busy={mutationPending} onClose={onClose}
        action={async () => {
            if (!confirmation || self || uncertain) return { success: false, message: "Select an account action first." };
            try {
                setMutationPending(true);
                if (confirmation === "academic" && (role !== 3 || sections === null || (academicSection !== "" && (!academicChoice || !academicChoice.isActive)))) return { success: false, message: "Choose an active academic section or clear the affiliation." };
                const result = confirmation === "academic" ? await setStudentAcademicAffiliationAction({ userId: user.id, sectionId: academicSection ? Number(academicSection) : null }) : confirmation === "institution" ? await changeUserInstitutionAction(user.id, !user.institutionConfirmedAt) : confirmation === "role" ? await changeUserRoleAction(user.id, role) : await changeUserStatusAction(user.id, !user.isActive);
                if ("uncertain" in result && result.uncertain) setUncertain(true);
                resultMessage.current = result.message;
                return result;
            } catch { setUncertain(true); return { success: false, message: "The account update could not be confirmed. Refresh and verify the account before retrying." }; }
            finally { setMutationPending(false); }
        }} onSuccess={() => onUpdated(resultMessage.current)}>
        <div className={styles.manageIdentity}><strong>{name(user)}</strong><span>{user.email}</span><span className="form-help">Created <time dateTime={user.createdAt}>{new Date(user.createdAt).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Manila" })}</time></span></div>
        <div role="tablist" aria-label="Manage account sections" className={`${shared.researchTabs} ${styles.manageTabs}`}>
            {tabs.map((choice, index) => <button key={choice} ref={element => { tabRefs.current[index] = element; }} type="button" role="tab"
                id={`manage-${user.id}-${choice}-tab`} aria-controls={`manage-${user.id}-${choice}-panel`} aria-selected={tab === choice}
                tabIndex={tab === choice ? 0 : -1} disabled={mutationPending} onClick={() => switchTab(choice)}
                onKeyDown={event => {
                    if (event.key === "ArrowRight") { event.preventDefault(); moveTab("next"); }
                    else if (event.key === "ArrowLeft") { event.preventDefault(); moveTab("previous"); }
                    else if (event.key === "Home") { event.preventDefault(); moveTab("first"); }
                    else if (event.key === "End") { event.preventDefault(); moveTab("last"); }
                }}>{choice === "account" ? "Account" : choice === "academic" ? "Academic" : "Verification"}</button>)}
        </div>
        {uncertain ? <div className={styles.confirmationPanel} role="alert"><p>Further changes are paused until you refresh and verify this account.</p><button type="button" className={shared.toggle} onClick={onRefresh}>Refresh directory</button></div>
        : confirmation ? <div className={styles.confirmationPanel}>
            <p ref={confirmRef} tabIndex={-1} className={styles.confirmationLabel}>{confirmation === "academic" ? academicSection ? "Confirm academic assignment" : "Confirm affiliation clearing" : confirmation === "institution" ? user.institutionConfirmedAt ? "Confirm institutional confirmation revocation" : "Confirm institutional affiliation" : confirmation === "role" ? "Confirm role change" : "Confirm account status change"}</p>
            <p className={styles.confirmation}>{confirmation === "academic" ? academicSection ? <>Assign <strong>{academicChoice ? academicSectionLabel(academicChoice) : "the selected section"}</strong> to <strong>{name(user)}</strong>?</> : <>Clear the academic affiliation for <strong>{name(user)}</strong>? The Student can select an initial section again.</> : confirmation === "institution" ? <>{user.institutionConfirmedAt ? "Revoke institutional confirmation for" : "Confirm CASAP institutional affiliation for"} <strong>{name(user)}</strong>? Account access stays the same.</> : confirmation === "role" ? <>Change <strong>{name(user)} ({user.email})</strong> from {roleName(user.roleId)} to <strong>{roleName(role)}</strong>?{user.roleId === 3 && role !== 3 && user.academicAffiliation && " Academic affiliation will be cleared."}</> : <>{user.isActive ? "Deactivate" : "Activate"} <strong>{name(user)} ({user.email})</strong>?</>}</p>
            <button type="button" className={shared.toggle} onClick={() => setConfirmation(null)}>Cancel and return</button>
        </div> : <>
            <div role="tabpanel" id={`manage-${user.id}-account-panel`} aria-labelledby={`manage-${user.id}-account-tab`} hidden={tab !== "account"} className={styles.managePanel}>
                {tab === "account" && <>
                    {self && <p className="form-help">You cannot change your own role or account status.</p>}
                    <div className={styles.manageSection}>
                        <h3>Role</h3>
                        <p className="form-help">Current role: {roleName(user.roleId)} · Account status: {user.isActive ? "Active" : "Inactive"}</p>
                        <label>New role<select aria-label="New role" value={role} disabled={self} onChange={event => { const nextRole = Number(event.target.value); setRole(nextRole); if (nextRole !== 3) setTab("account"); }}>{roles.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
                        <button type="button" className={shared.toggle} disabled={self || role === user.roleId} onClick={() => confirm("role")}>Review role change</button>
                    </div>
                    <div className={styles.manageSection}>
                        <h3>Account status</h3>
                        <p className="form-help">{user.isActive ? "The account is currently active." : "The account is currently inactive."}</p>
                        <button type="button" className={user.isActive ? styles.destructive : shared.toggle} disabled={self} onClick={() => confirm("status")}>{user.isActive ? "Deactivate account" : "Activate account"}</button>
                    </div>
                    {[1, 2].includes(user.roleId) && <button type="button" className={shared.toggle} onClick={onEligibility}>AI eligibility</button>}
                </>}
            </div>
            {role === 3 && <div role="tabpanel" id={`manage-${user.id}-academic-panel`} aria-labelledby={`manage-${user.id}-academic-tab`} hidden={tab !== "academic"} className={styles.managePanel}>
                {tab === "academic" && <div className={styles.manageSection}>
                    <h3>Academic affiliation</h3>
                    {user.academicAffiliation ? <div className={styles.currentAffiliation}><strong>Current</strong><span>{academicSectionLabel(user.academicAffiliation)}</span>{!user.academicAffiliation.isActive && <span className={styles.statusWarning}>Inactive section</span>}</div> : <p className="form-help">Not provided. The Student may choose an initial affiliation after assignment controls are available.</p>}
                    {sections === null ? <><p role="alert" className="form-message">Academic section options could not be retrieved.</p><button type="button" className={shared.toggle} onClick={onRefresh}>Refresh directory</button></> : <>
                        <div className={styles.academicSelectors}>
                            <label>School year<select value={schoolYear} onChange={event => resetDependentSelections(event.target.value)}><option value="">Select school year</option>{schoolYears.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                            <label>Strand<select value={strand} disabled={!schoolYear} onChange={event => resetSection(event.target.value)}><option value="">Select strand</option>{strands.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                            <label>Section<select value={academicSection} disabled={!schoolYear || !strand} onChange={event => setAcademicSection(event.target.value)}><option value="">Select section</option>{existingInactive && existingInactive.schoolYear === schoolYear && existingInactive.strand === strand && <option value={existingInactive.id} disabled>{existingInactive.section} (current, inactive)</option>}{availableSections.filter(section => section.isActive).map(section => <option key={section.id} value={section.id}>{section.section}</option>)}</select></label>
                        </div>
                        <p className="form-help">Only active sections are offered for new assignments. Clearing is separate from institutional confirmation and research permissions.</p>
                        <div className={styles.actionRow}>
                            <button type="button" className={shared.primary} disabled={!schoolYear || !strand || !academicSection || unchangedAcademic || incompleteAcademic || !academicChoice?.isActive} onClick={() => confirm("academic")}>Review assignment</button>
                            <button type="button" className={styles.destructive} disabled={!user.academicAffiliation} onClick={() => { setAcademicSection(""); confirm("academic"); }}>Clear affiliation</button>
                        </div>
                        <p className="form-help">Clearing permits the Student to select an initial affiliation again.</p>
                        {!activeSections.length && <p className="form-help">No active sections are available. Reactivate or add a section in Academic Sections before assignment.</p>}
                    </>}
                </div>}
            </div>}
            <div role="tabpanel" id={`manage-${user.id}-verification-panel`} aria-labelledby={`manage-${user.id}-verification-tab`} hidden={tab !== "verification"} className={styles.managePanel}>
                {tab === "verification" && <div className={styles.manageSection}>
                    <h3>Verification</h3>
                    <div className={styles.verificationDetail}><span>Email</span><strong>{user.emailVerification === "Verified" ? "Verified" : user.emailVerification === "Unverified" ? "Unverified" : "Not applicable"}</strong></div>
                    {role === 3 ? <>
                        <div className={styles.verificationDetail}><span>Institutional confirmation</span><strong>{user.institutionConfirmedAt ? "Confirmed" : "Unconfirmed"}</strong></div>
                        {user.institutionConfirmedAt && <p className="form-help">Confirmed <time dateTime={user.institutionConfirmedAt}>{new Date(user.institutionConfirmedAt).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" })}</time> by {user.institutionConfirmedByName || `Admin #${user.institutionConfirmedBy}`}.</p>}
                        <p className="form-help">Institutional confirmation is informational for administration. It is separate from academic affiliation and does not change account access or research permissions.</p>
                        <button type="button" className={user.institutionConfirmedAt ? styles.destructive : shared.toggle} onClick={() => confirm("institution")}>{user.institutionConfirmedAt ? "Revoke confirmation" : "Confirm affiliation"}</button>
                    </> : <p className="form-help">Institutional confirmation is only applicable to Student accounts.</p>}
                </div>}
            </div>
        </>}
    </ResearchDialog>;
}
