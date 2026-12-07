import { z } from "zod";
const id = z.number().int().positive().max(2147483647);
const revision = z.number().int().nonnegative().max(2147483646);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value >= "1900-01-01";
}, "Enter a valid deadline.");
const text = z.string().trim().min(1).max(2000);
const fields = { title: z.string().trim().min(1).max(200), description: z.string().trim().max(2000).default(""),
    completionCriteria: z.string().trim().max(2000).default(""), verificationType: z.enum(["manual", "manuscript"]).default("manuscript"),
    displaySequence: z.number().int().min(0).max(999).nullable().default(null) };
export const progressPaperSchema = z.object({ paperId: id }).strict();
const existing = { paperId: id, milestoneId: id, expectedRevision: revision };
export const progressMutationSchema = z.discriminatedUnion("operation", [
    z.object({ operation: z.literal("create"), paperId: id, ...fields, dueDate: date }).strict(),
    z.object({ operation: z.literal("edit"), ...existing, ...fields }).strict(),
    z.object({ operation: z.literal("extend"), ...existing, dueDate: date, reason: text }).strict(),
    z.object({ operation: z.literal("link"), ...existing, submissionId: id, confirmReplacement: z.boolean().default(false) }).strict(),
    z.object({ operation: z.literal("verify"), ...existing }).strict(),
    z.object({ operation: z.literal("request"), ...existing, notes: text }).strict(),
    z.object({ operation: z.literal("verify-manual"), ...existing, verificationNotes: text }).strict(),
    z.object({ operation: z.literal("return"), ...existing, attemptId: id, expectedAttemptRevision: revision, reason: text }).strict(),
]);
export type ProgressMutation = z.infer<typeof progressMutationSchema>;
export const trackerQuerySchema = z.object({ page: z.number().int().min(1).max(10000).default(1),
    schoolYear: z.string().trim().max(20).default(""), strand: z.string().trim().max(50).default(""), section: z.string().trim().max(50).default(""),
    archived: z.boolean().default(false), view: z.enum(["overview", "queue"]).default("overview"),
    sortBy: z.enum(["paper", "verified", "overdue", "awaiting"]).optional(), sortDirection: z.enum(["asc", "desc"]).default("asc"),
    includeCohortOptions: z.boolean().default(false) }).strict();
