import "server-only";
import { getSession, createSession, deleteSession } from "@/lib/auth/session";
import { deletePendingVerification } from "@/lib/auth/pending-verification";
import { comparePassword } from "@/lib/auth/hash";
import { findUserById } from "@/lib/repositories/user.repository";
import { allowAuthAttempt } from "./auth-rate-limit.service";
import { googleAuthConfiguration } from "@/lib/auth/google-config";
import { logGoogleFailure, type GoogleDiagnosticStage } from "@/lib/auth/google-diagnostics";
import { googleAuthorizationUrl, exchangeGoogleIdentity } from "@/lib/auth/google-provider";
import { googleDigest, googleRandom, googlePasswordSchema, googleBrowserBinding, googleSessionBinding,
    setGoogleBrowser, clearGoogleBrowser, sameOriginGoogleAction, protectGoogleContext, openGoogleContext, googleCallbackParameters } from "@/lib/auth/google-flow";
import { createGoogleAttempt, consumeGoogleAttempt, discardGoogleAttempt, finishGoogleAttempt,
    readGoogleConnection, unlinkGoogleAccount, type GoogleAttempt } from "@/lib/repositories/google-auth.repository";

export type GoogleActionResult = { success: boolean; message: string };
const failure = (): GoogleActionResult => ({ success: false, message: "Google account request could not be completed. Try again or use your password." });
const eligibleRole = (role: number) => [1, 2, 3].includes(role);

export async function getGoogleConnectionStatus() {
    try {
        const account = await getSession();
        if (!account || !eligibleRole(account.roleId)) return null;
        const linked = await readGoogleConnection(account.userId);
        const current = await getSession();
        return current?.userId === account.userId && current.roleId === account.roleId && linked !== null
            ? { linked, available: googleAuthConfiguration() !== null } : { linked: null, available: false };
    } catch { return { linked: null, available: false }; }
}
async function confirmPassword(password: unknown) {
    const session = await getSession();
    if (!session || !eligibleRole(session.roleId) || !googlePasswordSchema.safeParse(password).success ||
        !await allowAuthAttempt("googleAccount", String(session.userId))) return null;
    const sessionDigest = await googleSessionBinding();
    const account = await findUserById(session.userId);
    if (!sessionDigest || !account?.isActive || account.roleId !== session.roleId || !await comparePassword(password as string, account.password)) return null;
    const confirmedAt = new Date();
    const current = await getSession();
    if (current?.userId !== session.userId || current.roleId !== session.roleId || await googleSessionBinding() !== sessionDigest) return null;
    return { userId: session.userId, roleId: session.roleId, sessionDigest, passwordHash: account.password, confirmedAt, accountUpdatedAt: account.updatedAt };
}
export async function beginGoogleAuthentication(purpose: "login" | "link", password?: unknown): Promise<GoogleActionResult & { destination?: string }> {
    let created: { stateDigest: string; browserDigest: string } | undefined;
    try {
        const settings = googleAuthConfiguration();
        if (!settings || !await sameOriginGoogleAction(new URL(settings.redirectUri).origin) || !await allowAuthAttempt("googleStart")) return failure();
        const current = await getSession();
        if (purpose === "login" && current) return failure();
        const link = purpose === "link" ? await confirmPassword(password) : undefined;
        if (purpose === "link" && !link) return failure();
        const state = googleRandom(), nonce = googleRandom(), verifier = googleRandom(), browser = googleRandom();
        const destination = await googleAuthorizationUrl(settings, { state, nonce, verifier });
        const row = { stateDigest: googleDigest(state), browserDigest: googleDigest(browser), protectedContext: await protectGoogleContext({ nonce, verifier }) };
        if (!await createGoogleAttempt({ ...row, link: link || undefined })) return failure();
        created = row;
        await setGoogleBrowser(browser);
        return { success: true, message: "Continue with Google.", destination };
    } catch {
        if (created) { try { await discardGoogleAttempt(created.stateDigest, created.browserDigest); } catch { /* bounded by expiry */ } }
        return failure();
    }
}
export async function disconnectGoogle(password: unknown): Promise<GoogleActionResult> {
    try {
        // Remains available with provider/configuration disabled. No external request.
        if (!await sameOriginGoogleAction()) return failure();
        const confirmed = await confirmPassword(password);
        if (!confirmed || !await unlinkGoogleAccount(confirmed)) return failure();
        await clearGoogleBrowser();
        return { success: true, message: "Google disconnected. You can still sign in with your password." };
    } catch { return { success: false, message: "The disconnect could not be confirmed. Refresh Settings before retrying. Password login remains available." }; }
}
export async function completeGoogleAuthentication(requestUrl: string): Promise<string> {
    let attempt: GoogleAttempt | null = null;
    let sessionTouched = false;
    let stage: GoogleDiagnosticStage = "callback";
    try {
        const settings = googleAuthConfiguration();
        if (!settings || !await allowAuthAttempt("googleCallback")) return "/login?google=failed";
        const received = new URL(requestUrl), trusted = new URL(settings.redirectUri);
        if (received.origin !== trusted.origin || received.pathname !== trusted.pathname || received.hash || received.search.length > 8192) return "/login?google=failed";
        const parameters = googleCallbackParameters(received.searchParams), binding = await googleBrowserBinding();
        if (!parameters || !binding) return "/login?google=failed";
        stage = "attempt_consumption";
        attempt = await consumeGoogleAttempt(googleDigest(parameters.state), binding);
        if (!attempt) return "/login?google=failed";
        const target = attempt.purpose === "link" ? "/dashboard/settings" : "/login";
        stage = "session_revalidation";
        const current = await getSession(), sessionDigest = await googleSessionBinding();
        if (attempt.purpose === "login" ? current !== null : !current || current.userId !== attempt.userId ||
            current.roleId !== attempt.roleId || sessionDigest !== attempt.sessionDigest) {
            logGoogleFailure(stage, "rejected");
            return `${target}?google=failed`;
        }
        if (parameters.failed) return `${target}?google=${parameters.cancelled ? "cancelled" : "failed"}`;
        stage = "context_decryption";
        const context = await openGoogleContext(attempt.protectedContext);
        trusted.search = received.search;
        stage = "token_exchange";
        const identity = await exchangeGoogleIdentity(settings, trusted, { ...context, state: parameters.state });
        stage = "post_exchange_rate_limit";
        if (!await allowAuthAttempt("googleAccount", googleDigest(identity.subject))) {
            logGoogleFailure(stage, "limited_or_unavailable");
            return `${target}?google=failed`;
        }
        stage = "session_revalidation";
        const latest = await getSession();
        stage = "persistence";
        const completed = await finishGoogleAttempt({ attempt, ...identity, current: latest, sessionDigest: await googleSessionBinding() }, async (payload, tx) => {
            sessionTouched = true;
            await createSession(payload, tx);
            await deletePendingVerification();
        });
        if (completed === "email_mismatch") return "/dashboard/settings?google=email_mismatch";
        if (!completed) return `${target}?google=failed`;
        return attempt.purpose === "link" ? "/dashboard/settings?google=linked" : "/dashboard";
    } catch (error) {
        // Provider failures already include their precise stage and observed HTTP status.
        if (stage !== "token_exchange") logGoogleFailure(stage, "exception", { error });
        // Do not deliver a cookie when session issuance or transaction acknowledgement failed.
        if (sessionTouched) { try { await deleteSession(); } catch { /* response remains a failure */ } }
        return attempt?.purpose === "link" ? "/dashboard/settings?google=failed" : "/login?google=failed";
    } finally {
        if (attempt) { try { await discardGoogleAttempt(attempt.stateDigest, attempt.browserDigest); } catch { /* expires within five minutes */ } }
        await clearGoogleBrowser();
    }
}
