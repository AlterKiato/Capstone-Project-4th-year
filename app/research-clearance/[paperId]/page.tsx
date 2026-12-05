import Link from "next/link";
import { notFound } from "next/navigation";
import { readAcademicPresentation } from "@/lib/services/academic-presentation.service";
import ResearchClearanceForm from "@/components/dashboard/research-clearance-form";
import ClearancePrintButton from "@/components/dashboard/clearance-print-button";
import styles from "@/components/dashboard/research-clearance-form.module.css";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata = { title: "Research Clearance Form — ThesiSHS AI", robots: { index: false, follow: false } };
export default async function ResearchClearancePrintPage({ params }: { params: Promise<{ paperId: string }> }) {
    const raw = (await params).paperId;
    if (!/^[1-9][0-9]*$/.test(raw)) notFound();
    const data = await readAcademicPresentation(Number(raw));
    if (!data) notFound();
    return <main className={styles.page}>
        <nav className={styles.toolbar} aria-label="Clearance form actions"><Link href="/dashboard">Back to dashboard</Link><ClearancePrintButton /></nav>
        <ResearchClearanceForm data={data} />
    </main>;
}
