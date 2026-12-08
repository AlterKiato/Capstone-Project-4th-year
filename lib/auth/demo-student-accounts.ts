import "server-only";

import { createHash } from "node:crypto";
import { z } from "zod";

export const DEMO_STUDENT_EXPIRES_AT = Date.parse("2026-12-09T12:00:00Z");
const demoHost = "thesishs-ai-git-feature-development-thesi-shs-ai.vercel.app";
const names = [
    "Joshua Ramos", "Nathan Torres", "Adrian Castillo", "Paolo Mercado",
    "Christian Tolentino", "Francis Domingo", "Carlo Rivera", "Daniel Garcia", "Rafael Dela Cruz",
] as const;
// Pins the nine CSV email identities without storing email credentials in source.
const emailRosterDigest = "d1bededaaf670eb40b0ffbb8fa019d02628e077a1e929972b9c4c68366e55977";
const schema = z.array(z.object({
    name: z.enum(names),
    email: z.email().endsWith("@demo.example.invalid"),
    password: z.string().min(1).max(100),
}).strict()).length(names.length);

/** Runtime only; fail closed on every missing, malformed, wrong-target or expired value. */
export function demoStudentAccounts(env: NodeJS.ProcessEnv, host: string | null, now = Date.now()) {
    if (env.THESISHS_DEMO_STUDENT_ENABLED !== "true" ||
        env.VERCEL_ENV !== "preview" ||
        (env.VERCEL_TARGET_ENV !== undefined && env.VERCEL_TARGET_ENV !== "preview") ||
        env.VERCEL_GIT_COMMIT_REF !== "feature/development" || host !== demoHost ||
        !Number.isFinite(now) || now >= DEMO_STUDENT_EXPIRES_AT) return null;
    const raw = env.THESISHS_DEMO_STUDENT_ACCOUNTS;
    if (!raw || raw.length > 8192) return null;
    try {
        const parsed = schema.safeParse(JSON.parse(raw));
        if (!parsed.success) return null;
        const accounts = names.map(name => parsed.data.find(account => account.name === name));
        if (accounts.some(account => !account)) return null;
        const complete = accounts as z.infer<typeof schema>;
        const digest = createHash("sha256").update(complete.map(account => account.email).join("\n")).digest("hex");
        return digest === emailRosterDigest ? complete : null;
    } catch { return null; } // Never log configuration or Zod input/errors containing credentials.
}
