import "server-only";
import { z } from "zod";

export const GOOGLE_CALLBACK_PATH = "/api/auth/google/callback";
export const GOOGLE_ATTEMPT_SECONDS = 300;
const localHost = (host: string) => ["localhost", "127.0.0.1", "[::1]"].includes(host);
const settings = z.object({
    clientId: z.string().regex(/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/).max(255),
    clientSecret: z.string().min(16).max(512).regex(/^[A-Za-z0-9_-]+$/),
    redirectUri: z.url().max(2048),
});

/** Lazy and non-throwing: unavailable Google must not affect existing authentication. */
export function googleAuthConfiguration() {
    if (process.env.THESISHS_GOOGLE_AUTH_ENABLED !== "enabled") return null;
    const parsed = settings.safeParse({ clientId: process.env.THESISHS_GOOGLE_CLIENT_ID,
        clientSecret: process.env.THESISHS_GOOGLE_CLIENT_SECRET, redirectUri: process.env.THESISHS_GOOGLE_REDIRECT_URI });
    if (!parsed.success) return null;
    const uri = new URL(parsed.data.redirectUri);
    if (uri.username || uri.password || uri.search || uri.hash || uri.pathname !== GOOGLE_CALLBACK_PATH ||
        (uri.protocol !== "https:" && !(uri.protocol === "http:" && localHost(uri.hostname) && process.env.NODE_ENV === "development" && !process.env.VERCEL))) return null;
    // Production also requires Vercel's production runtime; the explicit opt-in above still applies.
    if (process.env.VERCEL_ENV === "production" &&
        (process.env.VERCEL !== "1" || process.env.NODE_ENV !== "production")) return null;
    const key = process.env.JWT_SECRET;
    if (!key || Buffer.byteLength(key) < 32 || key.trim() !== key) return null;
    return parsed.data;
}
export type GoogleAuthConfiguration = NonNullable<ReturnType<typeof googleAuthConfiguration>>;
