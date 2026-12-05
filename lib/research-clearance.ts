import { z } from "zod";
const id = z.number().int().positive().max(2147483647);
export const clearanceGrantSchema = z.object({
    paperId: id, submissionId: id, academicResultId: id, expectedLatestId: id.nullable(),
    externalConfirmed: z.literal(true), physicalConfirmed: z.literal(true),
    remarks: z.string().trim().min(1).max(4000),
}).strict();
export type ClearanceGrantInput = z.infer<typeof clearanceGrantSchema>;
export type ResearchClearance = {
    id: number; paperId: number; submissionId: number; academicResultId: number;
    externalConfirmed: boolean; physicalConfirmed: boolean; remarks: string;
    clearedBy: number; adviser: string; clearedAt: string; invalidatedAt: string | null; invalidationReason: string | null;
};
