import { z } from "zod";

const id = z.number().int().positive().max(2147483647);
const revision = z.number().int().nonnegative().max(2147483646);
const schoolYear = z.string().trim().length(9).regex(/^[1-9][0-9]{3}-[1-9][0-9]{3}$/)
    .refine(value => Number(value.slice(5)) === Number(value.slice(0, 4)) + 1, "Enter consecutive school years.");

export const milestoneTemplateRequirementSchema = z.object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(2000).default(""),
    completionCriteria: z.string().trim().max(2000).default(""),
    verificationType: z.enum(["manual", "manuscript"]),
    displaySequence: z.number().int().min(0).max(999),
    baselineDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
        const date = new Date(`${value}T00:00:00Z`);
        return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value && value >= "1900-01-01";
    }, "Enter a valid deadline."),
}).strict();

export const milestoneTemplateMetadataSchema = z.object({
    name: z.string().trim().min(1).max(200),
    schoolYear,
}).strict();
export const milestoneTemplateDraftSchema = milestoneTemplateMetadataSchema.extend({
    requirements: z.array(milestoneTemplateRequirementSchema).max(1000),
}).strict();
const milestoneTemplateEditSchema = milestoneTemplateMetadataSchema.extend({
    requirements: z.array(milestoneTemplateRequirementSchema.extend({ id })).max(1000),
}).strict();

export const milestoneTemplateMutationSchema = z.discriminatedUnion("operation", [
    z.object({ operation: z.literal("update"), templateId: id, expectedRevision: revision, draft: milestoneTemplateEditSchema }).strict(),
    z.object({ operation: z.literal("activate"), templateId: id, expectedRevision: revision }).strict(),
    z.object({ operation: z.literal("revise"), templateId: id, expectedRevision: revision }).strict(),
    z.object({ operation: z.literal("delete"), templateId: id, expectedRevision: revision }).strict(),
]);
