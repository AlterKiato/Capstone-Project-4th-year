import DashboardHeader from "@/components/dashboard/dashboard-header";
import AdminUsers from "@/components/dashboard/admin-users";
import AdminMainAdviser from "@/components/dashboard/admin-main-adviser";
import AdminUserManagement from "@/components/dashboard/admin-user-management";
import AdminAcademicSections from "@/components/dashboard/admin-academic-sections";
import { getAcademicSectionDirectory } from "@/lib/services/academic-section.service";
import { requireRole } from "@/lib/auth/authorization";
import { ROLE_IDS } from "@/lib/auth/roles";
import { getUsers } from "@/lib/services/user.service";
import { getMainAdviserConfiguration } from "@/lib/services/research-supervision.service";
import styles from "@/components/dashboard/admin-users.module.css";

export default async function AdminUsersPage() {
    const session = await requireRole([ROLE_IDS.ADMIN]);
    const [result, designation, academic] = await Promise.all([getUsers(), getMainAdviserConfiguration(), getAcademicSectionDirectory()]);
    const sections = academic.success ? academic.data.map(({ id, schoolYear, strand, section, isActive }) => ({ id, schoolYear, strand, section, isActive })) : null;
    return <main className={`dashboard-page admin-surface ${styles.page}`}>
        <DashboardHeader title="User Management" email={session.email} description="Assign adviser positions, manage account access, and maintain academic sections." />
        <AdminUserManagement sections={<AdminAcademicSections sections={sections} error={"message" in academic ? academic.message : undefined} />} accounts={<>
        {designation.success && designation.data
            ? <AdminMainAdviser key={designation.data.revision} configuration={designation.data} />
            : <section className={`dashboard-panel ${styles.directory} ${styles.designation}`} aria-labelledby="adviser-designations-heading"><h2 id="adviser-designations-heading">Adviser designations</h2><p role="alert" className="form-message">{designation.message}</p></section>}
        {result.success && result.data
            ? <AdminUsers users={result.data.map(user => ({ id: user.id, firstName: user.firstName, lastName: user.lastName, email: user.email, roleId: user.roleId, isActive: user.isActive, createdAt: user.createdAt.toISOString(), emailVerification: user.roleId !== ROLE_IDS.STUDENT ? "Not applicable" : user.emailVerifiedAt !== null ? "Verified" : "Unverified",
                institutionConfirmedAt: user.roleId === ROLE_IDS.STUDENT ? user.institutionConfirmedAt?.toISOString() ?? null : null,
                institutionConfirmedBy: user.roleId === ROLE_IDS.STUDENT ? user.institutionConfirmedBy : null,
                institutionConfirmedByName: user.roleId === ROLE_IDS.STUDENT ? user.institutionConfirmedByName : null,
                academicAffiliation: user.roleId === ROLE_IDS.STUDENT ? user.academicAffiliation : null }))} actorId={session.userId} sections={sections} />
            : <p className="form-message" role="alert">{result.message}</p>}
        </>} />
    </main>;
}
