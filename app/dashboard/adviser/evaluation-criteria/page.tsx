import Link from "next/link";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import EvaluationTemplateManager from "@/components/dashboard/evaluation-template-manager";
import styles from "@/components/dashboard/adviser-submissions.module.css";
import evalStyles from "@/components/dashboard/evaluation-templates.module.css";
import { requireRole } from "@/lib/auth/authorization";
import { getCurrentReviewAdviser } from "@/lib/auth/research-adviser";
import { ROLE_IDS } from "@/lib/auth/roles";

export default async function EvaluationCriteriaPage() {
    const account = await requireRole([ROLE_IDS.ADVISER]);
    const main = await getCurrentReviewAdviser(account.userId);
    if (!main) return <main className={`dashboard-page ${styles.page}`}>
        <DashboardHeader title="Evaluation criteria" email={account.email} portalLabel="Adviser workspace" description="Current Adviser designation is required." />
        <section className="dashboard-panel">
            <p>Evaluation criteria assigned to you are available within authorized research submission reviews.</p>
            <p>Open an assigned submission to view and complete any available criteria.</p>
            <Link className="context-detail" href="/dashboard/adviser/submissions">View assigned submissions</Link>
        </section>
    </main>;
    const { listEvaluationTemplates } = await import("@/lib/services/evaluation-template.service");
    const initial = await listEvaluationTemplates({ includeArchived: true });
    return <main className={`dashboard-page ${styles.page} ${evalStyles.evaluationPage}`}>
        <DashboardHeader title="Evaluation criteria" email={main.email} portalLabel="Adviser workspace" description="Manage research evaluation criteria and templates." />
        <EvaluationTemplateManager initial={initial} />
    </main>;
}
