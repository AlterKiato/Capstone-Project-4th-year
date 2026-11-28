import type { AcademicSectionInput } from "@/lib/validations/academic-section";

export const ACADEMIC_IMPORT_MAX_BYTES = 1_048_576;
export const ACADEMIC_IMPORT_MAX_ROWS = 200;
export type AcademicImportRow = {
    rowNumber: number;
    schoolYear: string | null;
    strand: string | null;
    section: string | null;
    classification: "ready" | "duplicate" | "invalid";
    message: string;
};
export type ParsedAcademicRow = AcademicImportRow & { input?: AcademicSectionInput };
export type AcademicImportPreview = {
    totalRows: number;
    readyCount: number;
    duplicateCount: number;
    invalidCount: number;
    rows: AcademicImportRow[];
    canConfirm: boolean;
    confirmationToken: string | null;
};
export type AcademicImportFailure = { success: false; kind: "denied" | "invalid" | "fresh-preview-required" | "unavailable" | "uncertain"; message: string };
export type AcademicImportPreviewResult = { success: true; preview: AcademicImportPreview } | AcademicImportFailure;
export type AcademicImportConfirmResult = {
    success: true;
    kind: "imported" | "no-new-sections";
    totalRows: number;
    insertedCount: number;
    duplicateCount: number;
    message: string;
} | AcademicImportFailure;
