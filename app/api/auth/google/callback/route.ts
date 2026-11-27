import { completeGoogleAuthentication } from "@/lib/services/google-auth.service";

export const runtime = "nodejs";
export async function GET(request: Request) {
    const destination = await completeGoogleAuthentication(request.url);
    // All service destinations are fixed internal paths. Never redirect using provider input.
    return new Response(null, { status: 303, headers: { Location: destination,
        "Cache-Control": "private, no-store, max-age=0", "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow, noarchive", Vary: "Cookie" } });
}
