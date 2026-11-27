import "server-only";
import path from "node:path";
import { REPORT_TIMEZONE, reportGenerationLabel } from "./admin-report";
import { ACTIVITY_CATEGORIES, formatActivityDescription, type AdminActivityRecord, type AdminActivityQuery } from "@/lib/validations/admin-activity";

export type ActivityLogExportReport = {
    reportType: "activity-log"; title: string; generatedAt: string;
    query: Pick<AdminActivityQuery, "q" | "category">; records: AdminActivityRecord[];
};
const columns = ["Event", "Actor (current account)", "Actor user ID", "Description", "Recorded timestamp"];
const notes = ["Actor names are current account information, not historical snapshots.",
    "Recorded timestamps have no timezone; historical timezone interpretation is unverified. History is incomplete and some descriptions are withheld."];
function metadata(report: ActivityLogExportReport) {
    return [
        ["Generated", `${reportGenerationLabel(report.generatedAt)} (${REPORT_TIMEZONE})`],
        ["Applied category", ACTIVITY_CATEGORIES.find(category => category.value === report.query.category)!.label],
        ["Applied search", report.query.q || "None"], ["Records", String(report.records.length)],
        ["Actor names", notes[0]], ["Recorded history", notes[1]],
    ];
}
function values(record: AdminActivityRecord) {
    return [record.action, record.actorName ?? "Account name unavailable", record.actorId,
        formatActivityDescription(record.action, record.description) ?? "Description unavailable.", record.recordedAt];
}

export async function renderActivityLogXlsx(report: ActivityLogExportReport): Promise<Uint8Array> {
    const { default: ExcelJS } = await import("exceljs");
    const book = new ExcelJS.Workbook();
    book.creator = "ThesiSHS AI"; book.created = new Date(report.generatedAt);
    const sheet = book.addWorksheet("Activity Logs");
    const widths = [34, 30, 18, 75, 30];
    sheet.columns = widths.map(width => ({ width }));
    sheet.addRow([report.title]); sheet.mergeCells("A1:E1"); sheet.getRow(1).font = { bold: true, size: 14 };
    for (const [label, value] of metadata(report)) {
        const row = sheet.addRow([`${label}: ${value}`]);
        sheet.mergeCells(row.number, 1, row.number, 5);
        row.height = Math.max(24, Math.ceil((label.length + value.length) / 120) * 16 + 8);
    }
    const header = sheet.addRow(columns);
    header.height = 32;
    header.eachCell(cell => {
        cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E293B" } };
    });
    for (const record of report.records) {
        // ExcelJS string values remain text, including leading '=', '+', '-' or '@'.
        // Never construct formula or hyperlink objects from event/account text.
        const cells = values(record).map(value => typeof value === "number" ? value : String(value));
        const row = sheet.addRow(cells);
        row.height = Math.max(32, ...cells.map((value, i) => Math.ceil(String(value).length / (widths[i] - 3)) * 16 + 8));
    }
    sheet.eachRow(row => { row.alignment = { vertical: "top", wrapText: true }; });
    sheet.views = [{ state: "frozen", ySplit: header.number }];
    sheet.autoFilter = { from: { row: header.number, column: 1 }, to: { row: sheet.rowCount, column: 5 } };
    sheet.pageSetup = { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0,
        printTitlesRow: `${header.number}:${header.number}` };
    return new Uint8Array(await book.xlsx.writeBuffer());
}

export async function renderActivityLogPdf(report: ActivityLogExportReport): Promise<Uint8Array> {
    const { default: PDFDocument } = await import("pdfkit");
    const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 40, bufferPages: true,
        info: { Title: report.title, Author: "ThesiSHS AI", CreationDate: new Date(report.generatedAt) } });
    const chunks: Buffer[] = [];
    const output = new Promise<Uint8Array>((resolve, reject) => {
        doc.on("data", chunk => chunks.push(Buffer.from(chunk)));
        doc.on("error", reject); doc.on("end", () => resolve(new Uint8Array(Buffer.concat(chunks))));
    });
    // Reuse Next.js's bundled Geist font; no additional font asset/dependency.
    doc.font(path.join(process.cwd(), "node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf"));
    const widths = [125, 120, 60, 300, doc.page.width - 80 - 605];
    const heading = () => { doc.fillColor("#111827").fontSize(16).text(report.title, 40, 40); doc.moveDown(.5); };
    const line = (cells: (string | number)[], header = false) => {
        doc.fontSize(9);
        const height = Math.max(...cells.map((value, i) => doc.heightOfString(String(value), { width: widths[i] - 12, lineGap: 1 }))) + 12;
        if (!header && doc.y + height > doc.page.height - 70) { doc.addPage(); heading(); line(columns, true); }
        const y = doc.y;
        if (header) doc.rect(40, y, doc.page.width - 80, height).fill("#1e293b");
        doc.fillColor(header ? "#ffffff" : "#111827");
        let x = 40;
        cells.forEach((value, i) => { doc.text(String(value), x + 6, y + 6, { width: widths[i] - 12, lineGap: 1 }); x += widths[i]; });
        doc.moveTo(40, y + height).lineTo(doc.page.width - 40, y + height).strokeColor("#d8d2c2").lineWidth(.5).stroke();
        doc.y = y + height; doc.x = 40;
    };
    heading();
    for (const [label, value] of metadata(report)) { doc.fontSize(9).text(`${label}: ${value}`, { width: doc.page.width - 80 }); doc.moveDown(.3); }
    doc.moveDown(.6); line(columns, true);
    for (const record of report.records) line(values(record));
    const pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i); doc.fontSize(8).fillColor("#333333")
            .text(`Page ${i + 1} of ${pages.count}`, 40, doc.page.height - 52, { width: doc.page.width - 80, align: "right", lineBreak: false });
    }
    doc.end(); return output;
}
