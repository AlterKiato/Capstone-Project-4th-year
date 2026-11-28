import { z } from "zod";

export function normalizeAcademicLabel(value: string) {
    return value.replace(/[\u0009-\u000d\u0020\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+/g, " ").replace(/^ | $/g, "");
}
const label = z.string().max(1000).transform(normalizeAcademicLabel).pipe(z.string().min(1).max(50));
export const academicIdSchema = z.number().int().positive().max(2147483647);
export const academicSectionSchema = z.strictObject({
    strand: label,
    section: label,
    schoolYear: z.string().length(9).regex(/^[1-9][0-9]{3}-[1-9][0-9]{3}$/).refine(value => Number(value.slice(5)) === Number(value.slice(0, 4)) + 1,
        "Use consecutive years in YYYY-YYYY format."),
});
export const academicCorrectionSchema = academicSectionSchema.extend({
    id: academicIdSchema,
    correctionReason: z.string().trim().min(1).max(300),
});
export const academicStatusSchema = z.strictObject({ id: academicIdSchema, isActive: z.boolean() });
export const studentAcademicSelectionSchema = z.strictObject({ sectionId: academicIdSchema });
export const adminAcademicAssignmentSchema = z.strictObject({ userId: academicIdSchema, sectionId: academicIdSchema.nullable() });
export type AcademicSectionInput = z.infer<typeof academicSectionSchema>;
export type AcademicCorrectionInput = z.infer<typeof academicCorrectionSchema>;
