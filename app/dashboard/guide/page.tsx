import Link from "next/link";
import { requireRole } from "@/lib/auth/authorization";
import { ROLE_IDS } from "@/lib/auth/roles";
import { getGuideQuestions } from "@/lib/services/chatbot-guide.service";
import ChatbotGuide from "./ChatbotGuide";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import AcademicIllustration from "@/components/dashboard/academic-illustration";
import illusStyles from "@/components/dashboard/academic-illustration.module.css";

export default async function GuidePage() {
    const session = await requireRole([ROLE_IDS.ADMIN, ROLE_IDS.ADVISER, ROLE_IDS.STUDENT]);
    const result = await getGuideQuestions();
    return (
        <main className="dashboard-page guide-page">
            {session.roleId !== ROLE_IDS.ADMIN ? <div className={illusStyles.decorativeRow}>
                <DashboardHeader title="System Guide" email={session.email} description="Find answers and learn how to use your research workspace." />
                <AcademicIllustration variant="manuscript-folio" className={illusStyles.decorativeSlot} />
            </div> : <DashboardHeader title="System Guide" email={session.email} description="Find answers and learn how to use your research workspace." />}
            {result.success ? <ChatbotGuide questions={result.questions} /> : <p role="status">{result.message}</p>}
            <p><Link className="context-back" href="/dashboard"><span aria-hidden="true">←</span>Back to Dashboard</Link></p>
        </main>
    );
}
