import "server-only";
import { createHash } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { getSession } from "@/lib/auth/session";
import { ROLE_IDS } from "@/lib/auth/roles";
import * as repository from "@/lib/repositories/academic-section.repository";
import { AcademicWorkbookError, createAcademicSectionTemplate, parseAcademicWorkbook } from "@/lib/academic-section-import/workbook";
import { ACADEMIC_IMPORT_MAX_BYTES, type AcademicImportFailure, type AcademicImportPreviewResult,
    type AcademicImportConfirmResult, type ParsedAcademicRow } from "@/lib/academic-section-import/types";

const denied: AcademicImportFailure = { success: false, kind: "denied", message: "Academic section import requires an active Admin account." };
const freshPreview: AcademicImportFailure = { success: false, kind: "fresh-preview-required", message: "The workbook or preview identity changed or expired. Preview the selected workbook again." };
const unavailable: AcademicImportFailure = { success: false, kind: "unavailable", message: "Academic section import is unavailable. Try a fresh preview." };
const invalidRows: AcademicImportFailure = { success: false, kind: "invalid", message: "Correct every invalid row and preview the workbook again before importing." };
function signingKey() {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("Import signing unavailable");
    return new TextEncoder().encode(secret);
}
const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
function candidates(rows: ParsedAcademicRow[]) {
    return rows.flatMap(row => row.input ? [{ ...row.input, rowNumber: row.rowNumber }] : []);
}
async function selectedBytes(form: FormData) {
    if (!(form instanceof FormData)) throw new AcademicWorkbookError("Choose one XLSX workbook.");
    const files = form.getAll("file");
    const file = files[0];
    if (files.length !== 1 || !(file instanceof File) || !/\.xlsx$/i.test(file.name)) throw new AcademicWorkbookError("Choose one .xlsx workbook using the Academic Sections template.");
    if (!file.size || file.size > ACADEMIC_IMPORT_MAX_BYTES) throw new AcademicWorkbookError("Choose an XLSX file no larger than 1 MiB (1,048,576 bytes).");
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length !== file.size || bytes.length > ACADEMIC_IMPORT_MAX_BYTES) throw new AcademicWorkbookError("The workbook size is invalid.");
    return bytes;
}
function readFailure(error: unknown): AcademicImportFailure {
    return error instanceof AcademicWorkbookError ? { success: false, kind: "invalid", message: error.message } : unavailable;
}

export async function downloadAcademicSectionTemplate() {
    try {
        const actor = await getSession();
        if (!actor || actor.roleId !== ROLE_IDS.ADMIN) return denied;
        const bytes = await createAcademicSectionTemplate();
        const current = await getSession();
        if (!current || current.userId !== actor.userId || current.roleId !== ROLE_IDS.ADMIN) return denied;
        return { success: true as const, bytes };
    } catch { return unavailable; }
}

export async function previewAcademicSectionImport(form: FormData): Promise<AcademicImportPreviewResult> {
    try {
        const actor = await getSession();
        if (!actor || actor.roleId !== ROLE_IDS.ADMIN) return denied;
        const bytes = await selectedBytes(form);
        const parsed = await parseAcademicWorkbook(bytes);
        const matches = await repository.previewAcademicSectionImport(actor.userId, candidates(parsed));
        if (matches === null) return denied;
        const current = await getSession();
        if (!current || current.userId !== actor.userId || current.roleId !== ROLE_IDS.ADMIN) return denied;
        const byRow = new Map(matches.map(match => [match.rowNumber, match]));
        const seen = new Set<string>();
        const rows = parsed.map(({ input, ...row }) => {
            if (!input) return row;
            const match = byRow.get(row.rowNumber);
            if (!match) throw new Error("Import classification unavailable");
            if (match.existingId !== null) return { ...row, classification: "duplicate" as const,
                message: `Existing ${match.isActive ? "active" : "inactive"} section; will be skipped without changes.` };
            if (seen.has(match.normalizedKey)) return { ...row, classification: "duplicate" as const, message: "Duplicate of an earlier valid row; will be skipped." };
            seen.add(match.normalizedKey);
            return { ...row, schoolYear: input.schoolYear, strand: input.strand, section: input.section };
        });
        const readyCount = rows.filter(row => row.classification === "ready").length;
        const invalidCount = rows.filter(row => row.classification === "invalid").length;
        const canConfirm = invalidCount === 0 && readyCount > 0;
        const confirmationToken = canConfirm ? await new SignJWT({ sha256: digest(bytes) })
            .setProtectedHeader({ alg: "HS256", typ: "academic-section-import" })
            .setSubject(String(actor.userId)).setAudience("academic-section-import").setIssuedAt().setExpirationTime("15m").sign(signingKey()) : null;
        return { success: true, preview: { rows, totalRows: rows.length, readyCount, invalidCount,
            duplicateCount: rows.length - readyCount - invalidCount, canConfirm, confirmationToken } };
    } catch (error) { return readFailure(error); }
}

export async function confirmAcademicSectionImport(form: FormData): Promise<AcademicImportConfirmResult> {
    let writeStarted = false;
    try {
        const actor = await getSession();
        if (!actor || actor.roleId !== ROLE_IDS.ADMIN) return denied;
        const bytes = await selectedBytes(form);
        const token = form.get("confirmationToken");
        if (typeof token !== "string" || token.length > 2048) return freshPreview;
        try {
            const { payload } = await jwtVerify(token, signingKey(), { algorithms: ["HS256"], typ: "academic-section-import",
                audience: "academic-section-import", subject: String(actor.userId), requiredClaims: ["iat", "exp"], maxTokenAge: "15m" });
            if (payload.sha256 !== digest(bytes)) return freshPreview;
        } catch { return freshPreview; }
        const rows = await parseAcademicWorkbook(bytes);
        if (rows.some(row => row.classification === "invalid")) return invalidRows;
        if (!rows.length) return { success: false, kind: "invalid", message: "Add at least one section and preview again." };
        // The repository rechecks current authority and duplicates inside the write transaction.
        writeStarted = true;
        const insertedCount = await repository.importAcademicSections(actor.userId, candidates(rows));
        if (insertedCount === null) return denied;
        return { success: true, kind: insertedCount ? "imported" : "no-new-sections", totalRows: rows.length,
            insertedCount, duplicateCount: rows.length - insertedCount,
            message: insertedCount ? `${insertedCount} academic section(s) imported. Refresh the directory.` : "No new sections were inserted. All rows now match existing sections. Refresh the directory." };
    } catch (error) {
        if (writeStarted) return { success: false, kind: "uncertain", message: "The import outcome could not be confirmed. Refresh the directory and Activity Log before retrying; do not automatically resubmit." };
        return readFailure(error);
    }
}
