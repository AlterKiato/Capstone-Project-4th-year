import { ACADEMIC_IMPORT_MAX_BYTES, ACADEMIC_IMPORT_MAX_ROWS } from "@/lib/academic-section-import/types";
import type { z } from "zod";
import type { milestoneTemplateRequirementSchema } from "@/lib/validations/research-milestone-template";

export const TRACKER_IMPORT_MAX_BYTES = ACADEMIC_IMPORT_MAX_BYTES;
export const TRACKER_IMPORT_MAX_ROWS = Math.min(ACADEMIC_IMPORT_MAX_ROWS, 1000);
export type ImportedRequirement = z.infer<typeof milestoneTemplateRequirementSchema>;
export type TrackerImportRow = { rowNumber: number; values: string[]; errors: string[] };
export type ParsedTrackerRow = TrackerImportRow & { requirement?: ImportedRequirement };
export type TrackerImportPreview = {
    mode: "create" | "replace"; templateId?: number; name: string; schoolYear: string; revision?: number;
    existingCount: number; importedCount: number; replacement: boolean;
    rows: TrackerImportRow[]; confirmationToken: string | null;
};
export type TrackerImportResult = { success: true; message: string; templateId?: number } | { success: false; message: string; uncertain?: boolean };
export type TrackerPreviewResult = { success: true; preview: TrackerImportPreview } | { success: false; message: string };
