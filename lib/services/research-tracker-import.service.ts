import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";
import { getCurrentMainAdviser } from "@/lib/auth/main-adviser";
import { ROLE_IDS } from "@/lib/auth/roles";
import { readResearchMilestoneTemplates, replaceDraftFromWorkbook, createDraftFromWorkbook } from "./research-milestone-template.service";
import { milestoneTemplateMetadataSchema } from "@/lib/validations/research-milestone-template";
import { AcademicWorkbookError } from "@/lib/academic-section-import/workbook";
import { createTrackerWorkbook, parseTrackerWorkbook } from "@/lib/research-tracker-import/workbook";
import { TRACKER_IMPORT_MAX_BYTES, type TrackerPreviewResult, type TrackerImportResult } from "@/lib/research-tracker-import/types";

const audience = "research-tracker-draft-import";
const hash = z.string().regex(/^[a-f0-9]{64}$/);
const identity = z.union([
    milestoneTemplateMetadataSchema.extend({ mode: z.literal("create"), requestId: z.uuid(), sha256: hash }).strip(),
    z.object({ mode: z.literal("replace").default("replace"), templateId: z.number().int().positive().max(2147483647), revision: z.number().int().nonnegative(),
        schoolYear: z.string(), existingCount: z.number().int().min(0).max(1000), replacement: z.boolean(), sha256: hash }),
]);
const denied = { success: false as const, message: "Excel import requires the current active Main Research Adviser. Replacement requires a Draft template." };
const fresh = { success: false as const, message: "The workbook, target or preview changed or expired. Reload the Draft and preview the workbook again." };
function key() { if (!process.env.JWT_SECRET) throw new Error("Import signing unavailable"); return new TextEncoder().encode(process.env.JWT_SECRET); }
const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
async function selected(form: FormData) {
    if (!(form instanceof FormData)) throw new AcademicWorkbookError("Choose one .xlsx workbook.");
    const files = form.getAll("file"), file = files[0], ids = form.getAll("templateId");
    if (files.length !== 1 || !(file instanceof File) || !/\.xlsx$/i.test(file.name) || !file.size || file.size > TRACKER_IMPORT_MAX_BYTES)
        throw new AcademicWorkbookError("Choose one nonempty .xlsx workbook no larger than 1 MiB.");
    const modes = form.getAll("mode");
    if (modes.length > 1 || modes.length === 1 && !["create", "replace"].includes(String(modes[0])))
        throw new AcademicWorkbookError("Choose a new template import or an existing Draft replacement.");
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length !== file.size || bytes.length > TRACKER_IMPORT_MAX_BYTES) throw new AcademicWorkbookError("Invalid workbook size.");
    if (form.get("mode") === "create") {
        if (ids.length || form.getAll("name").length !== 1 || form.getAll("schoolYear").length !== 1)
            throw new AcademicWorkbookError("Enter one template name and school year for the new import.");
        const metadata = milestoneTemplateMetadataSchema.safeParse({ name: form.get("name"), schoolYear: form.get("schoolYear") });
        if (!metadata.success) throw new AcademicWorkbookError("Enter a template name (1–200 characters) and consecutive school year in YYYY-YYYY format.");
        return { bytes, target: { mode: "create" as const, ...metadata.data } };
    }
    if (ids.length !== 1 || typeof ids[0] !== "string" || !/^[1-9][0-9]{0,9}$/.test(ids[0]) || Number(ids[0]) > 2147483647)
        throw new AcademicWorkbookError("Select a Draft template in the system.");
    return { bytes, target: { mode: "replace" as const, templateId: Number(ids[0]) } };
}
export function createTrackerImportService(templates = { read: readResearchMilestoneTemplates, replace: replaceDraftFromWorkbook, create: createDraftFromWorkbook }, account = getCurrentMainAdviser) {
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
                const { bytes, target } = await selected(form), rows = await parseTrackerWorkbook(bytes);
                let binding: z.infer<typeof identity>, name: string;
                if (target.mode === "create") {
                    binding = { ...target, requestId: randomUUID(), sha256: digest(bytes) };
                    name = target.name;
                } else {
                    const result = await templates.read({ templateId: target.templateId }), row = result.success ? result.data.selected : null;
                    if (!row || row.id !== target.templateId || row.lifecycleState !== "Draft") return denied;
                    binding = { mode: "replace", templateId: row.id, revision: row.revision, schoolYear: row.schoolYear,
                        existingCount: row.requirements.length, replacement: row.requirements.length > 0, sha256: digest(bytes) };
                    name = row.name;
                }
                const current = await account();
                if (!current || current.userId !== actor.userId || current.roleId !== ROLE_IDS.ADVISER) return denied;
                const confirmationToken = rows.every(r => r.requirement && !r.errors.length) ? await new SignJWT(binding)
                    .setProtectedHeader({ alg: "HS256", typ: audience }).setSubject(String(actor.userId)).setAudience(audience).setIssuedAt().setExpirationTime("15m").sign(key()) : null;
                return { success: true, preview: { ...binding, name, existingCount: binding.mode === "create" ? 0 : binding.existingCount,
                    replacement: binding.mode === "replace" && binding.replacement, importedCount: rows.length,
                    rows: rows.map(({ rowNumber, values, errors }) => ({ rowNumber, values, errors })), confirmationToken } };
            } catch (error) { return { success: false, message: error instanceof AcademicWorkbookError ? error.message : "Preview is unavailable. Reload and try a fresh preview." }; }
        },
        async confirm(form: FormData): Promise<TrackerImportResult> {
            try {
                const actor = await account(); if (!actor || actor.roleId !== ROLE_IDS.ADVISER) return denied;
                const { bytes, target } = await selected(form), tokens = form.getAll("confirmationToken"), token = tokens[0];
                if (tokens.length !== 1 || typeof token !== "string" || token.length > 4096) return fresh;
                let binding: z.infer<typeof identity>;
                try {
                    const { payload, protectedHeader } = await jwtVerify(token, key(), { algorithms: ["HS256"], audience, subject: String(actor.userId), requiredClaims: ["iat", "exp"] });
                    if (protectedHeader.typ !== audience) return fresh;
                    binding = identity.parse(payload);
                } catch { return fresh; }
                if (binding.sha256 !== digest(bytes) || binding.mode !== target.mode ||
                    binding.mode === "create" && (target.mode !== "create" || binding.name !== target.name || binding.schoolYear !== target.schoolYear) ||
                    binding.mode === "replace" && (target.mode !== "replace" || binding.templateId !== target.templateId)) return fresh;
                if (form.getAll("confirmImport").length !== 1 || form.get("confirmImport") !== "on" ||
                    binding.mode === "replace" && binding.replacement && (form.getAll("confirmReplacement").length !== 1 || form.get("confirmReplacement") !== "on"))
                    return { success: false, message: "Explicitly confirm this import and, when applicable, replacement of all existing Draft requirements." };
                const rows = await parseTrackerWorkbook(bytes);
                if (!rows.length || rows.some(row => !row.requirement || row.errors.length)) return { success: false, message: "Correct every invalid row and preview again." };
                const requirements = rows.map(row => row.requirement!);
                return binding.mode === "create"
                    ? await templates.create({ ...binding, actorId: actor.userId, requirements })
                    : await templates.replace({ ...binding, actorId: actor.userId, requirements });
            } catch (error) { return { success: false, message: error instanceof AcademicWorkbookError ? error.message : "The import could not be confirmed. Reload and inspect the Draft before deliberately retrying.", uncertain: !(error instanceof AcademicWorkbookError) }; }
        },
    };
}
const service = createTrackerImportService();
export const downloadTrackerWorkbook = service.download;
export const previewTrackerImport = service.preview;
export const confirmTrackerImport = service.confirm;
