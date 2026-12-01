import { downloadTrackerWorkbook } from "@/lib/services/research-tracker-import.service";
export const runtime = "nodejs";
export async function GET() {
    const result = await downloadTrackerWorkbook();
    const headers = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie", "X-Content-Type-Options": "nosniff" };
    if (!result.success) return Response.json(result, { status: 403, headers });
    return new Response(new Uint8Array(result.bytes), { headers: { ...headers,
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="Research_Tracker_Template.xlsx"',
    } });
}
