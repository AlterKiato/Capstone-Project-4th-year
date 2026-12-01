import "server-only";
import { createHash } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";
import { getCurrentMainAdviser } from "@/lib/auth/main-adviser";
import { ROLE_IDS } from "@/lib/auth/roles";
import { readResearchMilestoneTemplates, replaceDraftFromWorkbook } from "./research-milestone-template.service";
import { AcademicWorkbookError } from "@/lib/academic-section-import/workbook";
import { createTrackerWorkbook, parseTrackerWorkbook } from "@/lib/research-tracker-import/workbook";
import { TRACKER_IMPORT_MAX_BYTES, type TrackerPreviewResult, type TrackerImportResult } from "@/lib/research-tracker-import/types";

const audience = "research-tracker-draft-import";
const identity = z.object({ templateId: z.number().int().positive().max(2147483647), revision: z.number().int().nonnegative(),
    schoolYear: z.string(), existingCount: z.number().int().min(0).max(1000), replacement: z.boolean(), sha256: z.string().regex(/^[a-f0-9]{64}$/) });
const denied = { success: false as const, message: "Excel import requires the current active Main Research Adviser and a Draft template." };
const fresh = { success: false as const, message: "The workbook, target or preview changed or expired. Reload the Draft and preview the workbook again." };
function key() { if (!process.env.JWT_SECRET) throw new Error("Import signing unavailable"); return new TextEncoder().encode(process.env.JWT_SECRET); }
const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
async function selected(form: FormData) {
    if (!(form instanceof FormData)) throw new AcademicWorkbookError("Choose one .xlsx workbook.");
    const files = form.getAll("file"), file = files[0], ids = form.getAll("templateId");
    if (files.length !== 1 || !(file instanceof File) || !/\.xlsx$/i.test(file.name) || !file.size || file.size > TRACKER_IMPORT_MAX_BYTES)
        throw new AcademicWorkbookError("Choose one nonempty .xlsx workbook no larger than 1 MiB.");
    if (ids.length !== 1 || typeof ids[0] !== "string" || !/^[1-9][0-9]{0,9}$/.test(ids[0]) || Number(ids[0]) > 2147483647)
        throw new AcademicWorkbookError("Select a Draft template in the system.");
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length !== file.size || bytes.length > TRACKER_IMPORT_MAX_BYTES) throw new AcademicWorkbookError("Invalid workbook size.");
    return { bytes, templateId: Number(ids[0]) };
}
export function createTrackerImportService(templates = { read: readResearchMilestoneTemplates, replace: replaceDraftFromWorkbook }, account = getCurrentMainAdviser) {
    return {
        async download() {
            try {
                const actor = await account(); if (!actor || actor.roleId !== ROLE_IDS.ADVISER) return denied;
                const bytes = await createTrackerWorkbook(), current = await account();
                if (!current || current.userId !== actor.userId || current.roleId !== ROLE_IDS.ADVISER) return denied;
                return { success: true as const, bytes };
            } catch { return { success: false as const, message: "Workbook download is unavailable. Try again." }; }
        },
        async preview(form: FormData): Promise<TrackerPreviewResult> {
            try {
                const actor = await account(); if (!actor || actor.roleId !== ROLE_IDS.ADVISER) return denied;
                const { bytes, templateId } = await selected(form), rows = await parseTrackerWorkbook(bytes);
                const target = await templates.read({ templateId }), row = target.success ? target.data.selected : null;
                const current = await account();
                if (!current || current.userId !== actor.userId || current.roleId !== ROLE_IDS.ADVISER || !row || row.id !== templateId || row.lifecycleState !== "Draft") return denied;
                const binding = { templateId, revision: row.revision, schoolYear: row.schoolYear, existingCount: row.requirements.length,
                    replacement: row.requirements.length > 0, sha256: digest(bytes) };
                const confirmationToken = rows.every(r => r.requirement && !r.errors.length) ? await new SignJWT(binding)
                    .setProtectedHeader({ alg: "HS256", typ: audience }).setSubject(String(actor.userId)).setAudience(audience).setIssuedAt().setExpirationTime("15m").sign(key()) : null;
                return { success: true, preview: { ...binding, name: row.name, importedCount: rows.length, rows: rows.map(({ rowNumber, values, errors }) => ({ rowNumber, values, errors })), confirmationToken } };
            } catch (error) { return { success: false, message: error instanceof AcademicWorkbookError ? error.message : "Preview is unavailable. Reload and try a fresh preview." }; }
        },
        async confirm(form: FormData): Promise<TrackerImportResult> {
            try {
                const actor = await account(); if (!actor || actor.roleId !== ROLE_IDS.ADVISER) return denied;
                const { bytes, templateId } = await selected(form), tokens = form.getAll("confirmationToken"), token = tokens[0];
                if (tokens.length !== 1 || typeof token !== "string" || token.length > 4096) return fresh;
                let binding: z.infer<typeof identity>;
                try {
                    const { payload, protectedHeader } = await jwtVerify(token, key(), { algorithms: ["HS256"], audience, subject: String(actor.userId), requiredClaims: ["iat", "exp"] });
                    if (protectedHeader.typ !== audience) return fresh;
                    binding = identity.parse(payload);
                } catch { return fresh; }
                if (binding.templateId !== templateId || binding.sha256 !== digest(bytes)) return fresh;
                if (form.getAll("confirmImport").length !== 1 || form.get("confirmImport") !== "on" ||
                    binding.replacement && (form.getAll("confirmReplacement").length !== 1 || form.get("confirmReplacement") !== "on"))
                    return { success: false, message: "Explicitly confirm this import and, when applicable, replacement of all existing Draft requirements." };
                const rows = await parseTrackerWorkbook(bytes);
                if (!rows.length || rows.some(row => !row.requirement || row.errors.length)) return { success: false, message: "Correct every invalid row and preview again." };
                return await templates.replace({ ...binding, actorId: actor.userId, requirements: rows.map(row => row.requirement!) });
            } catch (error) { return { success: false, message: error instanceof AcademicWorkbookError ? error.message : "The import could not be confirmed. Reload and inspect the Draft before deliberately retrying.", uncertain: !(error instanceof AcademicWorkbookError) }; }
        },
    };
}
const service = createTrackerImportService();
export const downloadTrackerWorkbook = service.download;
export const previewTrackerImport = service.preview;
export const confirmTrackerImport = service.confirm;
