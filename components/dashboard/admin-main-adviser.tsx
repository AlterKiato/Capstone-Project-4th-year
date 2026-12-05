"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { designateMainAdviserAction } from "@/lib/actions/research-supervision.action";
import type { MainAdviserChoice, MainAdviserConfiguration } from "@/types/research-supervision";
import ResearchDialog from "./research-dialog";
import NavigationIcon from "./navigation-icon";
import styles from "./admin-users.module.css";
import { AdminResearchAdvisers } from "./research-adviser-controls";

const label = (adviser: MainAdviserChoice) => `${adviser.firstName} ${adviser.lastName} (${adviser.email})`;

export default function AdminMainAdviser({ configuration }: { configuration: MainAdviserConfiguration }) {
    const router = useRouter();
    const [refreshing, startRefresh] = useTransition();
    const [selectedId, setSelectedId] = useState("");
    const [confirmation, setConfirmation] = useState<{ target: MainAdviserChoice; current: MainAdviserConfiguration["current"]; revision: number } | null>(null);
    const [requiresRefresh, setRequiresRefresh] = useState(false);
    const [notice, setNotice] = useState("");
    const trigger = useRef<HTMLButtonElement>(null);
    const selected = configuration.eligibleAdvisers.find(adviser => adviser.id === Number(selectedId));
    function close() { setConfirmation(null); requestAnimationFrame(() => trigger.current?.focus()); }
    function refresh() { close(); setRequiresRefresh(false); setSelectedId(""); startRefresh(() => router.refresh()); }
    return <section className={`dashboard-panel ${styles.directory} ${styles.designation}`} aria-labelledby="adviser-designations-heading" aria-busy={refreshing}>
        <h2 id="adviser-designations-heading">Adviser designations</h2>
        <div className={styles.designationGrid}>
            <section className={styles.mainDesignation} aria-labelledby="main-adviser-heading">
                <div className={styles.mainDesignationHeader}>
                    <h3 id="main-adviser-heading">Main Research Adviser</h3>
                    <span className={styles.designationState} data-state={!configuration.current ? "vacant" : configuration.current.eligible ? "designated" : "needs-replacement"}>
                        {!configuration.current ? "Vacant" : configuration.current.eligible ? "Designated" : "Needs replacement"}
                    </span>
                </div>
                <div className={styles.designationContent}>
                    <div className={styles.designationIdentity}>
                        <span className={styles.designationAvatar} aria-hidden="true"><NavigationIcon name="users" size={22} /></span>
                        <div className={styles.designationPerson}><span>Current designation</span>{configuration.current ? <><strong>{configuration.current.firstName} {configuration.current.lastName}</strong><span>{configuration.current.email}</span></> : <p>Select an active Adviser to fill this position.</p>}</div>
                    </div>
                    <div className={styles.designationControls}>
                        <label>Eligible Adviser<select value={selectedId} disabled={refreshing || requiresRefresh || !configuration.eligibleAdvisers.length} onChange={event => setSelectedId(event.target.value)}>
                            <option value="">Choose Adviser</option>
                            {configuration.eligibleAdvisers.filter(a => !configuration.researchAdvisers.some(ra => ra.id === a.id)).map(adviser => <option key={adviser.id} value={adviser.id}>{label(adviser)}</option>)}
                        </select></label>
                        <button ref={trigger} disabled={refreshing || requiresRefresh || !selected || selected.id === configuration.current?.id} onClick={() => {
                            if (!selected) return;
                            setConfirmation({ target: selected, current: configuration.current, revision: configuration.revision });
                        }}>{configuration.current ? "Review replacement" : "Review designation"}<NavigationIcon name="arrow-right" size={16} /></button>
                    </div>
                </div>
                {configuration.current && !configuration.current.eligible && <p role="alert" className="form-message">The designated account is no longer an active Adviser. Select an eligible replacement.</p>}
                {!configuration.eligibleAdvisers.length && <p className="form-help">No active Adviser accounts are available. Create or activate an Adviser account first.</p>}
                <p role="status" className={notice || refreshing ? "research-notice" : undefined}>{refreshing ? "Updating Main Research Adviser…" : notice}</p>
                {requiresRefresh && !confirmation && <button type="button" onClick={refresh}>Refresh designation</button>}
                {confirmation && <ResearchDialog title={confirmation.current ? "Replace Main Research Adviser" : "Designate Main Research Adviser"}
                    submitLabel={confirmation.current ? "Confirm replacement" : "Confirm designation"} showCancel submitDisabled={requiresRefresh} onClose={close}
                    action={async () => {
                        try {
                            const result = await designateMainAdviserAction({ mainAdviserId: confirmation.target.id, expectedRevision: confirmation.revision, confirmed: true });
                            if (!result.success && result.kind !== "validation") setRequiresRefresh(true);
                            if (result.success) setNotice(result.message);
                            return result;
                        } catch {
                            setRequiresRefresh(true);
                            return { success: false, message: "The designation could not be confirmed. Refresh and verify the current Main Research Adviser before retrying." };
                        }
                    }} onSuccess={refresh}>
                    <div className={styles.confirmation}>
                        <p>Current: {confirmation.current ? label(confirmation.current) : "Vacant"}</p>
                        <p>New designation: <strong>{label(confirmation.target)}</strong>?</p>
                    </div>
                    <p className="form-help">Previous research group associations and recorded feedback stay unchanged.</p>
                    {requiresRefresh && <><p role="alert">Further changes are paused until you refresh and verify the current designation.</p><button type="button" onClick={refresh}>Refresh designation</button></>}
                </ResearchDialog>}
            </section>
            <AdminResearchAdvisers configuration={configuration} />
        </div>
    </section>;
}
