import "server-only";
import JSZip from "jszip";
import { SaxesParser } from "saxes";
import { AcademicWorkbookError, inspectXlsxArchive } from "@/lib/academic-section-import/workbook";

const spreadsheet = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const relationships = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

// ExcelJS 4.4 compares qualified element names, rather than namespace URIs.
// Normalize only after the original ZIP/XML security inspection. Never strip
// formulas, rich values or unsupported features to make a workbook pass.
export async function normalizeTrackerWorkbook(bytes: Buffer, structure: string) {
    inspectXlsxArchive(bytes, structure);
    const archive = await JSZip.loadAsync(bytes);
    let changed = false;
    for (const name of ["xl/workbook.xml", "xl/worksheets/sheet1.xml", "xl/styles.xml", "xl/sharedStrings.xml"]) {
        const part = archive.file(name);
        if (!part) continue;
        const xml = await part.async("string"), output: string[] = [], names: string[] = [];
        let prefixed = false;
        const parser = new SaxesParser({ xmlns: true });
        parser.on("opentag", tag => {
            if (!names.length && tag.uri !== spreadsheet)
                throw new AcademicWorkbookError("Use a standard XLSX workbook with the supported SpreadsheetML namespace.");
            const main = tag.uri === spreadsheet, normalizedName = main ? tag.local : tag.name;
            prefixed ||= main && Boolean(tag.prefix);
            const attributes = Object.values(tag.attributes).filter(attr => !(main && attr.name === "xmlns"));
            const serialized = attributes.map(attr => {
                if (attr.uri === relationships) {
                    prefixed ||= attr.prefix !== "r";
                    return ` r:${attr.local}="${escape(attr.value)}"`;
                }
                return ` ${attr.name}="${escape(attr.value)}"`;
            });
            // Each normalized element declares its namespace, so nested default
            // namespace changes cannot alter the meaning of an original tag.
            if (main) serialized.push(` xmlns="${spreadsheet}"`);
            if (attributes.some(attr => attr.uri === relationships) && !attributes.some(attr => attr.name === "xmlns:r"))
                serialized.push(` xmlns:r="${relationships}"`);
            if (attributes.some(attr => attr.uri === relationships) && attributes.some(attr => attr.name === "xmlns:r" && attr.value !== relationships))
                throw new AcademicWorkbookError("The workbook uses an unsupported relationship namespace. Re-save it as standard XLSX.");
            output.push(`<${normalizedName}${serialized.join("")}>`);
            names.push(normalizedName);
        });
        parser.on("closetag", () => { output.push(`</${names.pop()}>`); });
        parser.on("text", text => { output.push(escape(text)); });
        parser.on("cdata", text => { output.push(escape(text)); });
        try { parser.write(xml).close(); }
        catch (error) {
            if (error instanceof AcademicWorkbookError) throw error;
            throw new AcademicWorkbookError("Workbook XML is invalid. Re-save a standard .xlsx copy using the downloaded template.");
        }
        if (prefixed) { archive.file(name, output.join(""), { createFolders: false }); changed = true; }
    }
    if (!changed) return bytes;
    const normalized = await archive.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
    // Retain all archive, expansion, feature and XML limits after normalization.
    inspectXlsxArchive(normalized, structure);
    return normalized;
}
