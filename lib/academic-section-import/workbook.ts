import "server-only";
import ExcelJS from "exceljs";
// Already installed dependencies of ExcelJS 4.4; no package/lockfile additions.
import { SaxesParser } from "saxes";
import { inflateRawSync } from "node:zlib";
import { TextDecoder } from "node:util";
import { academicSectionSchema, normalizeAcademicLabel } from "@/lib/validations/academic-section";
import { ACADEMIC_IMPORT_MAX_BYTES, ACADEMIC_IMPORT_MAX_ROWS, type ParsedAcademicRow } from "./types";

const headers = ["School Year", "Strand", "Section"];
const malformed = "The workbook is malformed or uses an unsupported XLSX format. Save it as a standard .xlsx workbook and try again.";
const unsupportedArchive = "The workbook uses unsupported ZIP features or encryption. Save it as a standard .xlsx workbook.";
const unsupportedContent = "The workbook contains unsupported content. Remove external links, macros, named ranges, merged cells and advanced worksheet features.";
const worksheetRequired = "Use exactly one visible worksheet named Academic Sections.";
export class AcademicWorkbookError extends Error {}
function requireWorkbook(condition: unknown, message = malformed): asserts condition {
    if (!condition) throw new AcademicWorkbookError(message);
}

function inspectLocalExtra(bytes: Buffer, start: number, length: number) {
    if (!length) return;
    // OPC growth-hint padding (PKWARE APPNOTE 4.6.10) does not affect names or sizes.
    // Support only this observed Excel field, not arbitrary extra-field semantics.
    requireWorkbook(length >= 8 && bytes.readUInt16LE(start) === 0xa220 &&
        bytes.readUInt16LE(start + 2) === length - 4 && bytes.readUInt16LE(start + 4) === 0xa028, unsupportedArchive);
    requireWorkbook(bytes.subarray(start + 8, start + length).every(byte => byte === 0));
}

/** Strict ZIP envelope validation before ExcelJS/JSZip can expand anything.
 * Validate local/central agreement, contiguous entries, CRC and actual expansion;
 * reject ZIP64, encryption, duplicate/ambiguous paths and unsupported package parts.
 * All XML is parsed with bounded depth/events/dimensions before ExcelJS allocates rows.
 */
export function inspectXlsxArchive(bytes: Buffer, worksheetMessage = worksheetRequired) {
    const allowed = /^(?:\[Content_Types\]\.xml|_rels\/\.rels|docProps\/(?:core|app)\.xml|xl\/(?:workbook|styles|sharedStrings)\.xml|xl\/_rels\/workbook\.xml\.rels|xl\/theme\/theme1\.xml|xl\/worksheets\/sheet1\.xml)$/;
    const end = bytes.length - 22;
    requireWorkbook(end >= 0 && bytes.readUInt32LE(end) === 0x06054b50);
    requireWorkbook(bytes.readUInt16LE(end + 20) === 0 && bytes.readUInt16LE(end + 4) === 0 && bytes.readUInt16LE(end + 6) === 0);
    const count = bytes.readUInt16LE(end + 10);
    const centralSize = bytes.readUInt32LE(end + 12);
    const centralStart = bytes.readUInt32LE(end + 16);
    requireWorkbook(count <= 32, "Workbook archive entry count exceeds the supported limit.");
    requireWorkbook(count > 0 && count === bytes.readUInt16LE(end + 8) && centralStart + centralSize === end);
    const names = new Set<string>();
    let cursor = centralStart, localEnd = 0, expanded = 0, events = 0, cells = 0, rows = 0, strings = 0;
    for (let index = 0; index < count; index++) {
        requireWorkbook(cursor + 46 <= end && bytes.readUInt32LE(cursor) === 0x02014b50);
        const flags = bytes.readUInt16LE(cursor + 8), method = bytes.readUInt16LE(cursor + 10);
        const crc = bytes.readUInt32LE(cursor + 16), compressed = bytes.readUInt32LE(cursor + 20), size = bytes.readUInt32LE(cursor + 24);
        const nameLength = bytes.readUInt16LE(cursor + 28), extra = bytes.readUInt16LE(cursor + 30), comment = bytes.readUInt16LE(cursor + 32);
        const offset = bytes.readUInt32LE(cursor + 42);
        requireWorkbook(cursor + 46 + nameLength + extra + comment <= end);
        requireWorkbook(extra === 0 && comment === 0 && bytes.readUInt16LE(cursor + 34) === 0, unsupportedArchive);
        const nameBytes = bytes.subarray(cursor + 46, cursor + 46 + nameLength);
        const name = nameBytes.toString("utf8");
        if (/^xl\/worksheets\/sheet[0-9]+\.xml$/.test(name)) requireWorkbook(name === "xl/worksheets/sheet1.xml", worksheetMessage);
        requireWorkbook(!names.has(name));
        requireWorkbook(allowed.test(name) || /^(?:_rels|docProps|xl|xl\/_rels|xl\/theme|xl\/worksheets)\/$/.test(name), unsupportedContent);
        names.add(name);
        // DEFLATE bits 1/2 are compression hints; bit 11 is UTF-8. All other flags
        // (including encryption and data descriptors) remain unsupported.
        requireWorkbook((method === 0 || method === 8) && (flags & ~(method === 8 ? 0x806 : 0x800)) === 0, unsupportedArchive);
        requireWorkbook(offset === localEnd);
        requireWorkbook(offset + 30 <= centralStart && bytes.readUInt32LE(offset) === 0x04034b50);
        const localName = bytes.readUInt16LE(offset + 26), localExtra = bytes.readUInt16LE(offset + 28);
        const start = offset + 30 + localName + localExtra;
        requireWorkbook(start <= centralStart && localName === nameLength && bytes.subarray(offset + 30, offset + 30 + localName).equals(nameBytes));
        inspectLocalExtra(bytes, offset + 30 + localName, localExtra);
        requireWorkbook(bytes.readUInt16LE(offset + 6) === flags && bytes.readUInt16LE(offset + 8) === method && bytes.readUInt32LE(offset + 14) === crc && bytes.readUInt32LE(offset + 18) === compressed && bytes.readUInt32LE(offset + 22) === size);
        requireWorkbook(start + compressed <= centralStart && size <= 2_097_152 && expanded + size <= 4_194_304, "Workbook expanded content exceeds the supported limit.");
        const packed = bytes.subarray(start, start + compressed);
        const content = method === 0 ? packed : inflateRawSync(packed, { maxOutputLength: Math.min(2_097_152, 4_194_304 - expanded) });
        requireWorkbook(content.length === size && crc32(content) === crc);
        expanded += content.length;
        localEnd = start + compressed;
        cursor += 46 + nameLength + extra + comment;
        if (name.endsWith("/")) { requireWorkbook(size === 0); continue; }
        const xml = new TextDecoder("utf-8", { fatal: true }).decode(content);
        requireWorkbook(!/<!DOCTYPE|<!ENTITY/i.test(xml), unsupportedContent);
        let depth = 0, currentRow = "", sheetCount = 0;
        const rowReferences = new Set<string>(), cellReferences = new Set<string>();
        const address = (value: string) => /^[A-P][1-9][0-9]{0,3}$/.test(value) && Number(value.slice(1)) <= 1000;
        const parser = new SaxesParser({ xmlns: true });
        parser.on("opentag", tag => {
            requireWorkbook(++events <= 30_000 && ++depth <= 32, "Workbook parsing limits exceeded.");
            // ExcelJS reads unqualified attributes; never validate a prefixed lookalike instead.
            const attr = (key: string) => tag.attributes[key]?.value;
            if (tag.local === "Relationship") requireWorkbook(attr("TargetMode") !== "External" && !/^[a-z]+:|^\/\//i.test(attr("Target") ?? ""), unsupportedContent);
            // Named ranges and data validation can expand into huge cell collections in ExcelJS.
            if (name === "xl/workbook.xml") requireWorkbook(tag.local !== "definedName", unsupportedContent);
            if (name === "xl/workbook.xml" && tag.local === "sheet") {
                requireWorkbook(++sheetCount === 1 && [undefined, "visible"].includes(attr("state")), worksheetMessage);
                requireWorkbook(Number(attr("sheetId")) >= 1 && Number(attr("sheetId")) <= 1000, "Workbook sheet dimensions exceed the supported limit.");
            }
            if (name === "xl/worksheets/sheet1.xml") {
                requireWorkbook(!["dataValidation", "conditionalFormatting", "extLst"].includes(tag.local), unsupportedContent);
                if (tag.local === "row") {
                    currentRow = attr("r") ?? "";
                    requireWorkbook(++rows <= 1000 && /^[1-9][0-9]{0,3}$/.test(currentRow) && Number(currentRow) <= 1000 && !rowReferences.has(currentRow), "Workbook row dimensions exceed the supported limit.");
                    rowReferences.add(currentRow);
                }
                if (tag.local === "c") {
                    const reference = attr("r") ?? "";
                    requireWorkbook(++cells <= 3000 && address(reference) && reference.slice(1) === currentRow && !cellReferences.has(reference), "Workbook cell dimensions exceed the supported limit.");
                    cellReferences.add(reference);
                }
                if (tag.local === "dimension") {
                    const range = (attr("ref") ?? "").split(":");
                    requireWorkbook(range.length <= 2 && range.every(address), "Workbook dimensions exceed the supported limit.");
                }
                if (tag.local === "col") requireWorkbook(Number.isInteger(Number(attr("min"))) && Number(attr("min")) >= 1 && Number(attr("max")) >= Number(attr("min")) && Number.isInteger(Number(attr("max"))) && Number(attr("max")) <= 16, "Workbook column dimensions exceed the supported limit.");
                requireWorkbook(!["mergeCell", "hyperlink", "oleObject"].includes(tag.local), unsupportedContent);
            }
            if (name === "xl/sharedStrings.xml" && tag.local === "si") requireWorkbook(++strings <= 3000, "Workbook shared strings exceed the supported limit.");
        });
        parser.on("closetag", tag => { depth--; if (tag.local === "row") currentRow = ""; });
        parser.on("text", value => { requireWorkbook(value.length <= 16_384, "Workbook cell text exceeds the supported limit."); });
        parser.write(xml).close();
    }
    requireWorkbook(cursor === end && localEnd === centralStart);
    for (const name of ["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels", "xl/worksheets/sheet1.xml"]) requireWorkbook(names.has(name));
}

// ZIP CRC32, bounded above by the expanded-content limit.
function crc32(bytes: Buffer) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

export async function createAcademicSectionTemplate() {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Academic Sections");
    sheet.addRow(headers);
    sheet.columns = [{ width: 20 }, { width: 24 }, { width: 28 }];
    sheet.getColumn(1).numFmt = "@";
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).height = 22;
    return Buffer.from(await workbook.xlsx.writeBuffer());
}

export async function parseAcademicWorkbook(bytes: Buffer): Promise<ParsedAcademicRow[]> {
    requireWorkbook(bytes.length > 0 && bytes.length <= ACADEMIC_IMPORT_MAX_BYTES, "Choose an XLSX file no larger than 1 MiB (1,048,576 bytes).");
    try {
        inspectXlsxArchive(bytes);
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(bytes as unknown as ExcelJS.Buffer);
        requireWorkbook(workbook.worksheets.length === 1 && workbook.worksheets[0].name === "Academic Sections", worksheetRequired);
        const sheet = workbook.worksheets[0];
        headers.forEach((header, index) => requireWorkbook(sheet.getCell(1, index + 1).value === header, "Row 1 must contain exactly School Year, Strand, Section, in that order."));
        const rows: ParsedAcademicRow[] = [];
        sheet.eachRow(row => {
            row.eachCell((cell, column) => { if (column > 3) requireWorkbook(cell.value === null || cell.value === "", "Only School Year, Strand and Section may contain values. Remove data from additional columns."); });
            if (row.number === 1) return;
            const values = [1, 2, 3].map(column => row.getCell(column).value);
            if (values.every(value => value === null || (typeof value === "string" && !normalizeAcademicLabel(value)))) return;
            requireWorkbook(rows.length < ACADEMIC_IMPORT_MAX_ROWS, "Use at most 200 nonblank data rows.");
            const safe = values.map(value => typeof value === "string" ? value.slice(0, 1000) : null);
            const parsed = values.every(value => typeof value === "string") ? academicSectionSchema.safeParse({ schoolYear: values[0], strand: values[1], section: values[2] }) : null;
            const input = parsed?.success ? parsed.data : undefined;
            const problems = values.flatMap((value, index) => typeof value !== "string"
                ? [`${headers[index]} must be plain text; formulas, numbers and rich values are unsupported.`] : []);
            if (parsed && !parsed.success) {
                if (parsed.error.issues.some(issue => issue.path[0] === "schoolYear")) problems.push("School Year must use consecutive YYYY-YYYY years.");
                if (parsed.error.issues.some(issue => issue.path[0] === "strand")) problems.push("Strand must contain 1–50 characters after whitespace normalization.");
                if (parsed.error.issues.some(issue => issue.path[0] === "section")) problems.push("Section must contain 1–50 characters after whitespace normalization.");
            }
            rows.push({ rowNumber: row.number, schoolYear: safe[0], strand: safe[1], section: safe[2],
                classification: input ? "ready" : "invalid", input,
                message: input ? "Ready to import." : problems.join(" ") });
        });
        return rows;
    } catch (error) {
        if (error instanceof AcademicWorkbookError) throw error;
        if (error && typeof error === "object" && "code" in error && error.code === "ERR_BUFFER_TOO_LARGE")
            throw new AcademicWorkbookError("Workbook expanded content exceeds the supported limit.");
        throw new AcademicWorkbookError(malformed);
    }
}
