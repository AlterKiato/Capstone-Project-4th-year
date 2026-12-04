import "server-only";
import { createHash } from "node:crypto";
import { databaseConfiguration } from "@/lib/db/config";

// Exact 0000–0033 manifest. Reviewed additive Notes/response/archive changes do not
// change template activation semantics. This remains development-only and opt-in.
// This is separate from the historical RT-C 30/31-entry operator contracts.
const LOCAL_LEDGER_SHA256 = "4a25c4dc5f75d8162ca3cc24f0b3aaeada4c5d21db473f64fe370007ae9d3568";
type Environment = Record<string, string | undefined>;

export function localTrackerActivationConfigured(env: Environment) {
    try {
        if (env.THESISHS_LOCAL_TRACKER_ACTIVATION !== "true" || env.NODE_ENV !== "development" ||
            Object.keys(env).some(key => (key === "VERCEL" || key.startsWith("VERCEL_")) && env[key] !== undefined)) return false;
        const config = databaseConfiguration(env);
        return config.environment === "development" && config.purpose === "runtime" && config.mode === "direct" &&
            ["localhost", "127.0.0.1", "[::1]", "::1"].includes(config.endpoint.host) &&
            config.endpoint.port === 5432 && config.endpoint.database === "thesishs_ai" && config.endpoint.user === "postgres";
    } catch { return false; }
}

export function localTrackerActivationIdentityMatches(identity: Record<string, unknown> | undefined, ledger: readonly Record<string, unknown>[]) {
    if (!identity || identity.database !== "thesishs_ai" || identity.address !== "::1" || identity.port !== 5432 ||
        identity.oid !== "16387" || identity.cluster !== "7652422818440234372" || identity.username !== "postgres" ||
        identity.login !== "postgres" || identity.owner !== "postgres" || identity.superuser !== true || ledger.length !== 34) return false;
    if (ledger.some((row, index) => !Number.isSafeInteger(row.id) || Number(row.id) <= 0 ||
        index > 0 && Number(row.id) <= Number(ledger[index - 1].id) ||
        typeof row.hash !== "string" || !/^[a-f0-9]{64}$/.test(row.hash) ||
        typeof row.created_at !== "string" || !/^[0-9]+$/.test(row.created_at))) return false;
    const manifest = ledger.map(row => ({ hash: row.hash, createdAt: row.created_at }));
    return createHash("sha256").update(JSON.stringify(manifest)).digest("hex") === LOCAL_LEDGER_SHA256;
}
