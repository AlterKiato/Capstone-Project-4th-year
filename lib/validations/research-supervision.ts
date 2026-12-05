import { z } from "zod";

export const designateMainAdviserSchema = z.object({
    mainAdviserId: z.number().int().positive().max(2147483647),
    expectedRevision: z.number().int().min(0).max(2147483646),
    confirmed: z.literal(true),
}).strict();

export const designateResearchAdviserSchema = z.object({
    position: z.union([z.literal(1), z.literal(2)]),
    adviserId: z.number().int().positive().max(2147483647).nullable(),
    expectedRevision: z.number().int().min(0).max(2147483646),
    confirmed: z.literal(true),
}).strict();

export const assignResearchAdviserSchema = z.object({
    groupId: z.number().int().positive().max(2147483647),
    designationId: z.number().int().positive().max(2147483647).nullable(),
    expectedRevision: z.number().int().min(0).max(2147483646),
    confirmed: z.literal(true),
}).strict();

export const bulkAssignResearchAdviserSchema = z.object({
    groups: z.array(z.object({ groupId: z.number().int().positive().max(2147483647), expectedRevision: z.number().int().min(0).max(2147483646) }).strict())
        .min(1).max(200).refine(groups => new Set(groups.map(g => g.groupId)).size === groups.length),
    designationId: z.number().int().positive().max(2147483647).nullable(), confirmed: z.literal(true),
}).strict();
