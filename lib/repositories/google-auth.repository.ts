import "server-only";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, googleAuthAttempts as attempts, activityLogs } from "@/db/schema";
import { isStudentVerificationPending } from "@/lib/auth/student-verification";
import { GOOGLE_ATTEMPT_SECONDS } from "@/lib/auth/google-config";
import { logGoogleFailure } from "@/lib/auth/google-diagnostics";
import type { AuthTokenPayload } from "@/types/auth";

type Account = typeof users.$inferSelect;
export type GoogleAttempt = typeof attempts.$inferSelect;
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
const accountColumns = { id: users.id, roleId: users.roleId, isActive: users.isActive, email: users.email,
    password: users.password, googleSubject: users.googleSubject, updatedAt: users.updatedAt,
    emailVerifiedAt: users.emailVerifiedAt, emailVerificationRequired: users.emailVerificationRequired };
type GoogleAccount = Pick<Account, keyof typeof accountColumns>;
function eligible(account: GoogleAccount | undefined): account is GoogleAccount {
    return Boolean(account?.isActive && [1, 2, 3].includes(account.roleId) && !isStudentVerificationPending(account));
}
async function clock(tx: Transaction) {
    const [row] = await tx.execute<{ now: string | Date }>(sql`select clock_timestamp() as "now"`);
    const now = new Date(row.now);
    if (!Number.isFinite(now.getTime())) throw new Error("Google authentication unavailable.");
    return now;
}
async function cleanup(tx: Transaction) {
    await tx.execute(sql`delete from ${attempts} where state_digest in (
        select state_digest from ${attempts} where expires_at <= clock_timestamp()
        order by expires_at, state_digest limit 32 for update skip locked
    )`);
}
async function prepare(tx: Transaction) {
    await tx.execute(sql`set local lock_timeout = '3s'`);
    await tx.execute(sql`set local statement_timeout = '5s'`);
}
export async function readGoogleConnection(userId: number) {
    const [row] = await db.select({ linked: sql<boolean>`${users.googleSubject} is not null` }).from(users).where(eq(users.id, userId));
    return row?.linked ?? null;
}
export async function createGoogleAttempt(input: Pick<GoogleAttempt, "stateDigest" | "browserDigest" | "protectedContext"> &
    { link?: { userId: number; roleId: number; sessionDigest: string; passwordHash: string; confirmedAt: Date; accountUpdatedAt: Date } }) {
    return db.transaction(async tx => {
        await prepare(tx);
        // Consistent ordering: account first, then attempts. No network/bcrypt under locks.
        if (input.link) {
            const [account] = await tx.select(accountColumns).from(users).where(eq(users.id, input.link.userId)).for("update");
            if (!eligible(account) || account.roleId !== input.link.roleId || account.password !== input.link.passwordHash ||
                account.updatedAt.getTime() !== input.link.accountUpdatedAt.getTime() || account.googleSubject !== null) return false;
            await tx.delete(attempts).where(eq(attempts.userId, account.id));
        }
        await cleanup(tx);
        const now = await clock(tx);
        if (input.link && (input.link.confirmedAt > now || now.getTime() - input.link.confirmedAt.getTime() >= 300000)) return false;
        await tx.insert(attempts).values({ stateDigest: input.stateDigest, browserDigest: input.browserDigest,
            protectedContext: input.protectedContext, purpose: input.link ? "link" : "login",
            userId: input.link?.userId, roleId: input.link?.roleId, sessionDigest: input.link?.sessionDigest, accountUpdatedAt: input.link?.accountUpdatedAt,
            passwordConfirmedAt: input.link?.confirmedAt, createdAt: now,
            expiresAt: new Date(now.getTime() + GOOGLE_ATTEMPT_SECONDS * 1000) });
        return true;
    });
}
/** Atomically claim before any provider call. Even failed/cancelled responses cannot replay. */
export async function consumeGoogleAttempt(stateDigest: string, browserDigest: string) {
    return db.transaction(async tx => {
        await prepare(tx);
        await cleanup(tx);
        const [row] = await tx.update(attempts).set({ consumedAt: sql`clock_timestamp()` })
            .where(and(eq(attempts.stateDigest, stateDigest), eq(attempts.browserDigest, browserDigest),
                isNull(attempts.consumedAt), gt(attempts.expiresAt, sql`clock_timestamp()`))).returning();
        return row ?? null;
    });
}
export async function discardGoogleAttempt(stateDigest: string, browserDigest: string) {
    await db.delete(attempts).where(and(eq(attempts.stateDigest, stateDigest), eq(attempts.browserDigest, browserDigest)));
}
/** Identity change and audit share a transaction; session issuance runs while authority is locked. */
export async function finishGoogleAttempt(input: { attempt: GoogleAttempt; subject: string; email?: string;
    current: AuthTokenPayload | null; sessionDigest: string | null }, issueSession: (payload: AuthTokenPayload, tx: Transaction) => Promise<void>) {
    return db.transaction(async tx => {
        await prepare(tx);
        const link = input.attempt.purpose === "link";
        const [account] = await tx.select(accountColumns).from(users)
            .where(link ? eq(users.id, input.attempt.userId!) : eq(users.googleSubject, input.subject)).for("update");
        if (!eligible(account)) {
            logGoogleFailure("account_revalidation", "account_ineligible");
            return false;
        }
        const [attempt] = await tx.select().from(attempts).where(eq(attempts.stateDigest, input.attempt.stateDigest)).for("update");
        const now = await clock(tx);
        if (!attempt || attempt.browserDigest !== input.attempt.browserDigest || !attempt.consumedAt ||
            attempt.expiresAt <= now || attempt.createdAt > now || attempt.purpose !== input.attempt.purpose) {
            logGoogleFailure("account_revalidation", "attempt_invalid");
            return false;
        }
        if (link) {
            if (!input.current || input.current.userId !== account.id || input.current.roleId !== account.roleId ||
                attempt.userId !== account.id || attempt.roleId !== account.roleId || !input.sessionDigest ||
                attempt.accountUpdatedAt?.getTime() !== account.updatedAt.getTime() ||
                input.sessionDigest !== attempt.sessionDigest || !attempt.passwordConfirmedAt ||
                attempt.passwordConfirmedAt > now || now.getTime() - attempt.passwordConfirmedAt.getTime() >= 300000 ||
                account.googleSubject !== null || !input.email) {
                logGoogleFailure("account_revalidation", "link_binding_invalid");
                return false;
            }
            if (input.email.trim().toLowerCase() !== account.email.trim().toLowerCase()) {
                logGoogleFailure("account_revalidation", "email_mismatch");
                return "email_mismatch" as const;
            }
            // Unique subject constraint arbitrates different-account concurrent linking.
            await tx.update(users).set({ googleSubject: input.subject }).where(eq(users.id, account.id));
        } else {
            if (input.current || account.googleSubject !== input.subject) {
                logGoogleFailure("account_revalidation", "login_binding_invalid");
                return false;
            }
        }
        await tx.delete(attempts).where(eq(attempts.stateDigest, attempt.stateDigest));
        await tx.insert(activityLogs).values({ userId: account.id, action: link ? "Google Account Linked" : "Google Sign-In",
            description: `User ${account.id}; Google ${link ? "linked" : "sign-in"}.` });
        if (!link) await issueSession({ userId: account.id, roleId: account.roleId, email: account.email }, tx);
        return true;
    });
}
export async function unlinkGoogleAccount(input: { userId: number; roleId: number; passwordHash: string; confirmedAt: Date; accountUpdatedAt: Date }) {
    return db.transaction(async tx => {
        await prepare(tx);
        const [account] = await tx.select(accountColumns).from(users).where(eq(users.id, input.userId)).for("update");
        const now = await clock(tx);
        if (!eligible(account) || account.roleId !== input.roleId || account.password !== input.passwordHash ||
            account.updatedAt.getTime() !== input.accountUpdatedAt.getTime() || input.confirmedAt > now ||
            now.getTime() - input.confirmedAt.getTime() >= 300000) return false;
        // Includes already-claimed callbacks in flight. Their final lookup must still find the attempt.
        await tx.delete(attempts).where(eq(attempts.userId, account.id));
        await cleanup(tx);
        if (account.googleSubject !== null) {
            await tx.update(users).set({ googleSubject: null }).where(eq(users.id, account.id));
            await tx.insert(activityLogs).values({ userId: account.id, action: "Google Account Unlinked",
                description: `User ${account.id}; Google unlinked.` });
        }
        return true;
    });
}
