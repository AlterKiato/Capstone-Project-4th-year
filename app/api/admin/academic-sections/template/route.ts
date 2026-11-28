import { downloadAcademicSectionTemplate } from "@/lib/services/academic-section-import.service";

export const runtime = "nodejs";
export async function GET() {
    const result = await downloadAcademicSectionTemplate();
    const headers = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie", "X-Content-Type-Options": "nosniff" };
    if (!result.success) return Response.json(result, { status: result.kind === "denied" ? 403 : 503, headers });
    return new Response(new Uint8Array(result.bytes), { headers: { ...headers,
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="Academic_Sections_Template.xlsx"',
    } });
}
