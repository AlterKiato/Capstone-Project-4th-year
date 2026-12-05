"use client";
import { useId, useRef, useState, type ReactNode } from "react";
import NavigationIcon from "./navigation-icon";
import styles from "./admin-users.module.css";

export default function AdminUserManagement({ accounts, sections }: { accounts: ReactNode; sections: ReactNode }) {
    const [tab, setTab] = useState(0);
    const tabs = useRef<(HTMLButtonElement | null)[]>([]);
    const id = useId();
    return <>
        <div role="tablist" aria-label="User Management views" className={styles.managementTabs}>
            {["Advisers & accounts", "Academic Sections"].map((label, index) => <button key={label} type="button" role="tab"
                ref={element => { tabs.current[index] = element; }} id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`}
                aria-selected={tab === index} tabIndex={tab === index ? 0 : -1} onClick={() => setTab(index)} onKeyDown={event => {
                    const next = event.key === "ArrowRight" || event.key === "ArrowLeft" ? 1 - index : event.key === "Home" ? 0 : event.key === "End" ? 1 : null;
                    if (next !== null) { event.preventDefault(); setTab(next); tabs.current[next]?.focus(); }
                }}><NavigationIcon name={index === 0 ? "users" : "book"} size={18} /><span>{label}</span></button>)}
        </div>
        {[accounts, sections].map((content, index) => <div key={index} role="tabpanel" id={`${id}-panel-${index}`}
            aria-labelledby={`${id}-tab-${index}`} hidden={tab !== index}>{content}</div>)}
    </>;
}
