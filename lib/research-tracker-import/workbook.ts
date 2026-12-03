import "server-only";
import ExcelJS from "exceljs";
import { AcademicWorkbookError } from "@/lib/academic-section-import/workbook";
import { normalizeTrackerWorkbook } from "./normalize";
import { milestoneTemplateRequirementSchema } from "@/lib/validations/research-milestone-template";
import { TRACKER_IMPORT_MAX_BYTES, TRACKER_IMPORT_MAX_ROWS, type ParsedTrackerRow } from "./types";

export const TRACKER_IMPORT_HEADERS = ["Sequence", "Milestone Title", "Description", "Completion Criteria", "Verification Type", "Deadline"];
const structure = "Use one visible worksheet named Research Tracker and the six original headers in order.";
function requireWorkbook(value: unknown, message: string): asserts value { if (!value) throw new AcademicWorkbookError(message); }
export async function createTrackerWorkbook() {
    const book = new ExcelJS.Workbook(), sheet = book.addWorksheet("Research Tracker");
    sheet.addRow(TRACKER_IMPORT_HEADERS);
    sheet.columns = [12, 40, 50, 50, 22, 18].map(width => ({ width }));
    for (const column of [2, 3, 4, 5, 6]) sheet.getColumn(column).numFmt = "@";
    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: "frozen", ySplit: 1 }];
    // Deliberately no prefilled requirements or validations: the reused safe parser
    // rejects worksheet dataValidation collections before ExcelJS allocation.
    return Buffer.from(await book.xlsx.writeBuffer());
}
function deadline(value: ExcelJS.CellValue) {
    if (typeof value === "string") return value.trim();
    // ExcelJS applies the workbook's 1904 epoch. Read UTC components, never local
    // time. Exclude times and the ambiguous early-1900 Excel leap-day interval.
    if (value instanceof Date && Number.isFinite(value.getTime()) && value.toISOString() >= "1900-03-01" &&
        value.getUTCHours() === 0 && value.getUTCMinutes() === 0 && value.getUTCSeconds() === 0 && value.getUTCMilliseconds() === 0)
        return value.toISOString().slice(0, 10);
    return undefined;
}
export async function parseTrackerWorkbook(bytes: Buffer): Promise<ParsedTrackerRow[]> {
    requireWorkbook(bytes.length > 0 && bytes.length <= TRACKER_IMPORT_MAX_BYTES, "Choose a nonempty .xlsx workbook no larger than 1 MiB.");
    try {
        const normalized = await normalizeTrackerWorkbook(bytes, structure);
        const book = new ExcelJS.Workbook();
        await book.xlsx.load(normalized as unknown as ExcelJS.Buffer);
        requireWorkbook(book.worksheets.length === 1 && book.worksheets[0].name === "Research Tracker", structure);
        const sheet = book.worksheets[0], rows: ParsedTrackerRow[] = [], sequences = new Map<number, number>();
        TRACKER_IMPORT_HEADERS.forEach((header, index) => requireWorkbook(sheet.getCell(1, index + 1).value === header, structure));
        sheet.eachRow(row => {
            row.eachCell((cell, column) => requireWorkbook(column <= 6 || cell.value === null || cell.value === "", "Remove values outside the six template columns."));
            if (row.number === 1) return;
            const values = [1, 2, 3, 4, 5, 6].map(column => row.getCell(column).value);
            if (values.every(value => value === null || typeof value === "string" && !value.trim())) return;
            requireWorkbook(rows.length < TRACKER_IMPORT_MAX_ROWS, `Use at most ${TRACKER_IMPORT_MAX_ROWS} populated requirement rows.`);
            const errors: string[] = [];
            const text = (index: number, optional = false) => {
                const value = values[index];
                if (typeof value === "string") return value;
                if (optional && value === null) return "";
                errors.push(`${TRACKER_IMPORT_HEADERS[index]} must be plain text; formulas and rich values are unsupported.`);
                return undefined;
            };
            const sequence = typeof values[0] === "number" ? values[0] : typeof values[0] === "string" && /^(0|[1-9][0-9]{0,2})$/.test(values[0].trim()) ? Number(values[0].trim()) : undefined;
            const type = text(4)?.trim().toLowerCase();
            const parsed = milestoneTemplateRequirementSchema.safeParse({ displaySequence: sequence, title: text(1), description: text(2, true),
                completionCriteria: text(3, true), verificationType: type, baselineDueDate: deadline(values[5]) });
            const labels: Record<string, string> = { title: "Milestone Title", description: "Description", completionCriteria: "Completion Criteria",
                verificationType: "Verification Type", displaySequence: "Sequence", baselineDueDate: "Deadline" };
            if (!parsed.success) for (const issue of parsed.error.issues) errors.push(`${labels[String(issue.path[0])] ?? "Requirement"}: ${issue.message}`);
            if (parsed.success) {
                const first = sequences.get(parsed.data.displaySequence);
                if (first !== undefined) errors.push(`Sequence duplicates row ${first}. Use unique sequences.`);
                else sequences.set(parsed.data.displaySequence, row.number);
            }
            rows.push({ rowNumber: row.number, values: values.map((value, index) => value === null ? "" : typeof value === "string" || typeof value === "number" ? String(value)
                : value instanceof Date ? deadline(value) ?? "[Unsupported date/time]" : `[Unsupported ${TRACKER_IMPORT_HEADERS[index]} value]`), errors,
                ...(parsed.success && !errors.length ? { requirement: parsed.data } : {}) });
        });
        requireWorkbook(rows.length > 0, "Add at least one requirement. An empty workbook cannot erase a Draft.");
        return rows;
    } catch (error) {
        if (error instanceof AcademicWorkbookError) throw error;
        throw new AcademicWorkbookError("The workbook is malformed or unsupported. Save it as a standard .xlsx workbook using the downloaded template.");
    }
}
