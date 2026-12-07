import { requireRole } from "@/lib/auth/authorization";
import { ROLE_IDS } from "@/lib/auth/roles";
import { studentWorkspaceRepository } from "@/lib/repositories/student-workspace.repository";
import { readGroupMainAdviserName } from "@/lib/repositories/group-leadership.repository";
import GroupPermissions from "@/components/dashboard/group-permissions";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import AcademicIllustration from "@/components/dashboard/academic-illustration";
import illusStyles from "@/components/dashboard/academic-illustration.module.css";

export default async function MyGroupPage() {
    const session = await requireRole([ROLE_IDS.STUDENT]);
    const groups = await studentWorkspaceRepository.groups(session.userId);
    const main = groups.length ? await readGroupMainAdviserName() : null;
    return <main className="dashboard-page"><DashboardHeader title="My Group" email={session.email} description="View your research group, leadership and delegated permissions." />
        {!groups.length ? <section className="dashboard-panel"><div className={illusStyles.decorativeRow}><div><h2>No assigned group</h2><p>The Main Adviser manages group assignment. Your group will appear here once assigned.</p></div><AcademicIllustration variant="archive-seal" className={illusStyles.decorativeSlot} /></div></section> : <>
            {groups.map(group => <GroupPermissions key={group.id} groupId={group.id} mainAdviser={main ?? "Not configured"} />)}
        </>}
    </main>;
}
