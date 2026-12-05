import { databaseConfiguration } from "@/lib/db/config";

type Environment = Record<string, string | undefined>;
const loopback = (host: string) => ["localhost", "127.0.0.1", "[::1]"].includes(host);

/** Password-free access is restricted to a local dev process and local runtime database. */
export function localDeveloperAccessEnabled(env: Environment) {
    if (env.NODE_ENV !== "development" || Object.keys(env).some(key =>
        (key === "VERCEL" || key.startsWith("VERCEL_")) && env[key] !== undefined)) return false;
    try {
        const config = databaseConfiguration(env);
        return config.environment === "development" && config.purpose === "runtime" &&
            loopback(config.endpoint.host);
    } catch { return false; }
}

export function localDeveloperRequestAllowed(host: string | null, origin?: string | null) {
    try {
        if (!host || !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host)) return false;
        if (origin === undefined) return true; // Rendering; mutations must supply an Origin.
        if (!origin) return false;
        const url = new URL(origin);
        return ["http:", "https:"].includes(url.protocol) && url.host === host &&
            loopback(url.hostname) && url.origin === origin;
    } catch { return false; }
}
