import Link from "next/link";
import { workspaceHref } from "@/lib/workspace/workspace-view";
import NavigationIcon from "./navigation-icon";
import styles from "./student-project-links.module.css";

export default function StudentProjectLinks({ paperId, current, archived = false }: { paperId?: number; archived?: boolean; current: "submissions" | "tracker" | "workspace" }) {
    const links = [
        { key: "submissions", label: "Submissions", name: "Research Submissions", icon: "document", href: `/dashboard/student/submissions?project=${paperId}` },
        { key: "tracker", label: "Tracker", name: "Research Tracker", icon: "checklist", href: `/dashboard/student/tracker?paper=${paperId}` },
        { key: "workspace", label: "Workspace", name: "Group Workspace", icon: "workspace", href: workspaceHref(paperId ?? null, "tasks") },
    ] as const;
    return <nav aria-label="Selected research project" className={styles.shortcuts}>
        {paperId && links.filter(link => link.key !== current && !(archived && link.key === "tracker")).map(link => <Link key={link.key} className={styles.link} href={link.href} aria-label={link.name} title={link.name}>
            <NavigationIcon name={link.icon} size={16} /><span>{link.label}</span>
        </Link>)}
        {current === "submissions" && <Link className={styles.link} href="/dashboard/student/workspace?tab=projects" title="Archive or restore group research">
            <NavigationIcon name="archive" size={16} /><span>Manage projects</span>
        </Link>}
    </nav>;
}
