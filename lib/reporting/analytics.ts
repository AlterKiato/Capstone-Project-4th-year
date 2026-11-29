import { milestoneCompleted } from "@/lib/research-progress";

export type AffiliationCount = {
    sectionId: number | null; schoolYear: string | null; strand: string | null; section: string | null; count: number;
};
export type ChartCount = { id: string; label: string; value: number };
export type StudentAffiliation = { total: number; strands: ChartCount[]; sections: ChartCount[] };
export function projectStudentAffiliation(rows: AffiliationCount[]): StudentAffiliation {
    const strands = new Map<string, ChartCount>();
    const sections = rows.map(row => {
        const id = row.sectionId === null ? "unassigned" : `section-${row.sectionId}`;
        const strandId = row.sectionId === null ? "unassigned" : `strand-${row.strand}`;
        const strand = strands.get(strandId) ?? { id: strandId, label: row.strand ?? "Unassigned", value: 0 };
        strand.value += Number(row.count);
        strands.set(strandId, strand);
        return { id, label: row.sectionId === null ? "Unassigned" : `${row.schoolYear} · ${row.strand} · ${row.section}`, value: Number(row.count) };
    });
    if (!strands.has("unassigned")) strands.set("unassigned", { id: "unassigned", label: "Unassigned", value: 0 });
    if (!sections.some(row => row.id === "unassigned")) sections.push({ id: "unassigned", label: "Unassigned", value: 0 });
    const order = (a: ChartCount, b: ChartCount) => a.label.localeCompare(b.label, "en-PH") || a.id.localeCompare(b.id);
    return { total: sections.reduce((sum, row) => sum + row.value, 0), strands: [...strands.values()].sort(order), sections: sections.sort(order) };
}

export type MilestoneProgress = {
    configured: number; verified: number; notYetVerified: number; papersWithMilestones: number; papersWithoutMilestones: number;
};
export type MilestoneBucket = { hasVerifier: boolean; hasVerification: boolean; hasSubmission: boolean; count: number };
export function summarizeMilestoneBuckets(buckets: MilestoneBucket[], papers: number, configuredPapers: number): MilestoneProgress {
    let configured = 0, verified = 0;
    for (const bucket of buckets) {
        configured += Number(bucket.count);
        // The grouped presence flags retain the existing completion rule without returning identities or evidence.
        if (milestoneCompleted({ verifiedBy: bucket.hasVerifier ? 1 : null,
            verifiedAt: bucket.hasVerification ? "present" : null, submissionId: bucket.hasSubmission ? 1 : null })) verified += Number(bucket.count);
    }
    return { configured, verified, notYetVerified: configured - verified,
        papersWithMilestones: configuredPapers, papersWithoutMilestones: papers - configuredPapers };
}
