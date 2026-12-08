import "server-only";
import { z } from "zod";
const branchHost = "thesishs-ai-git-feature-development-thesi-shs-ai.vercel.app";

// Trusted operator certification of the CSV accounts, never a client assertion or
// institutional eligibility record. Payloads remain bundled fictional fixtures.
const demoApprovalSchema = z.strictObject({
    adultSyntheticAccountsConfirmed: z.literal(true),
    startsAt: z.iso.datetime(), expiresAt: z.iso.datetime(),
    syntheticSubmissionIds: z.array(z.number().int().positive().max(2147483647)).min(1).max(64)
        .refine(ids => new Set(ids).size === ids.length),
}).refine(value => {
    const duration = Date.parse(value.expiresAt) - Date.parse(value.startsAt);
    return duration > 0 && duration <= 86400000;
});

// Distinct synthetic demonstration; institutional consent/eligibility are never satisfied here.
// Identity comes from trusted Vercel runtime metadata, never headers or a user-entered manifest.
export function getDeveloperEvaluationConfiguration() {
    const env = process.env;
    if (env.GROQ_DEMO_ENABLED !== "1" || env.NODE_ENV !== "production" || env.VERCEL !== "1" || env.CI ||
        env.VERCEL_ENV !== "preview" || env.VERCEL_TARGET_ENV !== "preview" ||
        env.VERCEL_GIT_PROVIDER !== "github" || env.VERCEL_GIT_REPO_OWNER?.toLowerCase() !== "alterkiato" ||
        env.VERCEL_GIT_REPO_SLUG?.toLowerCase() !== "capstone-project-4th-year" ||
        env.VERCEL_GIT_COMMIT_REF !== "feature/development" || env.VERCEL_BRANCH_URL !== branchHost ||
        !/^prj_[A-Za-z0-9]+$/.test(env.VERCEL_PROJECT_ID ?? "") ||
        !/^dpl_[A-Za-z0-9]+$/.test(env.VERCEL_DEPLOYMENT_ID ?? "") ||
        !/^[a-f0-9]{40}$/.test(env.VERCEL_GIT_COMMIT_SHA ?? "")) return null;
    const raw = env.GROQ_DEMO_ALLOWED_USER_IDS;
    if (!raw || raw.length > 256) return null;
    const entries = raw.split(",").map(value => value.trim());
    if (entries.length > 16 || entries.some(value => !/^[1-9]\d*$/.test(value) || Number(value) > 2147483647)) return null;
    const allowedUserIds = entries.map(Number);
    if (new Set(allowedUserIds).size !== allowedUserIds.length) return null;
    const approvalText = env.GROQ_DEMO_APPROVAL_JSON;
    if (!approvalText || approvalText.length > 4096) return null;
    let approval;
    try { approval = demoApprovalSchema.safeParse(JSON.parse(approvalText)); }
    catch { return null; }
    const now = Date.now();
    if (!approval.success || !Number.isFinite(now) || now < Date.parse(approval.data.startsAt) ||
        now >= Date.parse(approval.data.expiresAt)) return null;
    return { origin: `https://${branchHost}`, allowedUserIds, approval: approval.data,
        identity: { projectId: env.VERCEL_PROJECT_ID, deploymentId: env.VERCEL_DEPLOYMENT_ID, commitSha: env.VERCEL_GIT_COMMIT_SHA } };
}
