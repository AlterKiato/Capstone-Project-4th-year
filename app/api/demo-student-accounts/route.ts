import { demoStudentAccounts, DEMO_STUDENT_EXPIRES_AT } from "@/lib/auth/demo-student-accounts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
    const now = Date.now();
    const url = new URL(request.url);
    const accounts = url.protocol === "https:" ? demoStudentAccounts(process.env, url.host, now) : null;
    return Response.json(accounts ? { accounts, remainingMs: DEMO_STUDENT_EXPIRES_AT - now } : { available: false }, {
        status: accounts ? 200 : 404,
        headers: {
            "Cache-Control": "private, no-store, max-age=0",
            "CDN-Cache-Control": "no-store",
            "Vercel-CDN-Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    });
}
