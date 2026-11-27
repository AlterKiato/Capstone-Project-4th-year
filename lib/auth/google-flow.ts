import "server-only";
import { createHash, hkdfSync, randomBytes } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { GOOGLE_ATTEMPT_SECONDS } from "./google-config";

export const GOOGLE_BROWSER_COOKIE = "thesishs_google_browser";
export const googleRandomSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const googlePasswordSchema = z.string().min(8).max(100);
export const googleSubjectSchema = z.string().min(1).max(255).regex(/^[\x21-\x7e]+$/);
export const googleDigest = (value: string) => createHash("sha256").update(value).digest("hex");
export const googleRandom = () => randomBytes(32).toString("base64url");
const contextSchema = z.strictObject({ nonce: googleRandomSchema, verifier: googleRandomSchema });
const purpose = "thesishs-google-attempt-v1";
function contextKey() {
    const secret = process.env.JWT_SECRET;
    if (!secret || Buffer.byteLength(secret) < 32) throw new Error("Google unavailable.");
    return new Uint8Array(hkdfSync("sha256", secret, purpose, "temporary-context", 32));
}
export async function protectGoogleContext(value: z.infer<typeof contextSchema>) {
    return new EncryptJWT(contextSchema.parse(value)).setProtectedHeader({ alg: "dir", enc: "A256GCM", typ: purpose })
        .setIssuer(purpose).setAudience(purpose).setIssuedAt().setExpirationTime(`${GOOGLE_ATTEMPT_SECONDS}s`).encrypt(contextKey());
}
export async function openGoogleContext(value: string) {
    const { payload, protectedHeader } = await jwtDecrypt(value, contextKey(), {
        issuer: purpose, audience: purpose, keyManagementAlgorithms: ["dir"], contentEncryptionAlgorithms: ["A256GCM"],
        requiredClaims: ["iat", "exp"], maxTokenAge: `${GOOGLE_ATTEMPT_SECONDS}s`,
    });
    if (protectedHeader.typ !== purpose) throw new Error("Google unavailable.");
    return contextSchema.parse({ nonce: payload.nonce, verifier: payload.verifier });
}
export async function googleBrowserBinding() {
    const value = (await cookies()).get(GOOGLE_BROWSER_COOKIE)?.value;
    return googleRandomSchema.safeParse(value).success ? googleDigest(value!) : null;
}
export async function setGoogleBrowser(value: string) {
    (await cookies()).set(GOOGLE_BROWSER_COOKIE, value, { httpOnly: true, secure: process.env.NODE_ENV === "production",
        sameSite: "lax", path: "/api/auth/google", maxAge: GOOGLE_ATTEMPT_SECONDS });
}
export async function clearGoogleBrowser() {
    (await cookies()).set(GOOGLE_BROWSER_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production",
        sameSite: "lax", path: "/api/auth/google", maxAge: 0 });
}
/** A digest only; this credential never enters database storage or UI props. */
export async function googleSessionBinding() {
    const token = (await cookies()).get("thesishs_session")?.value;
    return token ? googleDigest(token) : null;
}
/** Server Actions already check Origin; explicit validation also rejects missing origins. */
export async function sameOriginGoogleAction(expectedOrigin?: string) {
    const incoming = await headers();
    const origin = incoming.get("origin"), host = incoming.get("host");
    if (!origin || !host) return false;
    try {
        const url = new URL(origin);
        return url.origin === origin && url.host === host && ["https:", "http:"].includes(url.protocol) &&
            (!expectedOrigin || origin === expectedOrigin);
    } catch { return false; }
}
/** Accept only one code OR provider error and one state; ignore no arbitrary redirects. */
export function googleCallbackParameters(parameters: URLSearchParams) {
    const allowed = new Set(["state", "code", "error", "error_description", "error_uri", "scope", "authuser", "prompt", "hd", "iss"]);
    for (const key of parameters.keys()) if (!allowed.has(key) || parameters.getAll(key).length !== 1 || parameters.get(key)!.length > 2048) return null;
    const state = parameters.get("state");
    if (!googleRandomSchema.safeParse(state).success || Boolean(parameters.get("code")) === Boolean(parameters.get("error"))) return null;
    if (parameters.has("error") && !/^[a-z_]{1,100}$/.test(parameters.get("error")!)) return null;
    return { state: state!, cancelled: parameters.get("error") === "access_denied", failed: parameters.has("error") };
}
