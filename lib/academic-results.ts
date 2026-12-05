import { z } from "zod";

export const academicRecommendations = ["Approved", "Approved with Minor Revisions", "Approved with Major Revisions", "For Re-defense"] as const;
export const academicResultKinds = {
    initial: "Initial official result",
    score_completion: "Complete pending score",
    reassessment: "Official reassessment / correction",
    subsequent_defense: "Subsequent actual defense",
} as const;
const id = z.number().int().positive().max(2147483647);
export const academicResultProjectSchema = id;
export const academicResultSchema = z.object({
    paperId: id, submissionId: id, expectedVersion: z.number().int().min(0).max(2147483646),
    kind: z.enum(["initial", "score_completion", "reassessment", "subsequent_defense"]),
    evaluationDate: z.iso.date(),
    score: z.number().min(0).max(100).refine(value => Math.abs(value * 100 - Math.round(value * 100)) < 1e-7, "Use at most two decimal places.").nullable(),
    recommendation: z.enum(academicRecommendations), remarks: z.string().trim().min(1).max(4000),
}).strict();
export type AcademicResultInput = z.infer<typeof academicResultSchema>;
export type AcademicResult = Omit<AcademicResultInput, "expectedVersion"> & {
    id: number; version: number; requiresRedefense: boolean; recordedBy: number; recorder: string; recordedAt: string;
};
export type AcademicResultsView = {
    paperId: number; title: string; archived: boolean;
    submissions: { id: number; version: string }[]; results: AcademicResult[]; current: AcademicResult | null;
};
export class AcademicResultConflict extends Error {}

/** Caller holds current Main authority and the project's common submission lock. */
export function academicResultTransition(current: AcademicResult | null, input: AcademicResultInput) {
    if (input.expectedVersion !== (current?.version ?? 0)) throw new AcademicResultConflict("The current result changed. Reload its history before recording another outcome.");
    if ((!current) !== (input.kind === "initial")) throw new AcademicResultConflict("Choose the operation appropriate to the current result.");
    if (current && input.kind !== "subsequent_defense") {
        if (input.submissionId !== current.submissionId || input.evaluationDate !== current.evaluationDate)
            throw new AcademicResultConflict("Score completion and reassessment retain the evaluated submission and defense date. Record a subsequent actual defense separately.");
        if (input.kind === "score_completion" && (current.score !== null || input.score === null || input.recommendation !== current.recommendation))
            throw new AcademicResultConflict("Score completion supplies a pending score without changing the official recommendation.");
    }
    if (current && input.kind === "subsequent_defense" && input.evaluationDate < current.evaluationDate)
        throw new AcademicResultConflict("A subsequent defense cannot precede the current defense date.");
    return { version: (current?.version ?? 0) + 1,
        requiresRedefense: input.recommendation === "For Re-defense" || Boolean(current?.requiresRedefense && input.kind !== "subsequent_defense") };
}
