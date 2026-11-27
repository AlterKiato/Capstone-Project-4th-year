import { sql } from "drizzle-orm";
import { pgTable, varchar, integer, timestamp, check, index } from "drizzle-orm/pg-core";
import { users } from "./users";

export const googleAuthAttempts = pgTable("google_auth_attempts", {
    stateDigest: varchar("state_digest", { length: 64 }).primaryKey(),
    browserDigest: varchar("browser_digest", { length: 64 }).notNull(),
    purpose: varchar("purpose", { length: 8 }).notNull(),
    userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
    roleId: integer("role_id"),
    accountUpdatedAt: timestamp("account_updated_at"),
    sessionDigest: varchar("session_digest", { length: 64 }),
    // Authenticated encryption; contains only nonce and PKCE verifier, never provider tokens.
    protectedContext: varchar("protected_context", { length: 2048 }).notNull(),
    passwordConfirmedAt: timestamp("password_confirmed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
}, table => [
    index("google_auth_attempt_expiry_idx").on(table.expiresAt),
    index("google_auth_attempt_user_idx").on(table.userId),
    check("google_auth_attempt_digest_check", sql`${table.stateDigest} ~ '^[a-f0-9]{64}$' and ${table.browserDigest} ~ '^[a-f0-9]{64}$'`),
    check("google_auth_attempt_scope_check", sql`(
        (${table.purpose} = 'login' and ${table.userId} is null and ${table.roleId} is null and ${table.accountUpdatedAt} is null and ${table.sessionDigest} is null and ${table.passwordConfirmedAt} is null)
        or (${table.purpose} = 'link' and ${table.userId} is not null and ${table.roleId} in (1,2,3)
            and ${table.accountUpdatedAt} is not null and ${table.sessionDigest} ~ '^[a-f0-9]{64}$' and ${table.passwordConfirmedAt} is not null)
    ) is true`),
    check("google_auth_attempt_time_check", sql`${table.expiresAt} = ${table.createdAt} + interval '5 minutes'
        and (${table.passwordConfirmedAt} is null or (${table.passwordConfirmedAt} <= ${table.createdAt}
            and ${table.passwordConfirmedAt} > ${table.createdAt} - interval '5 minutes'))
        and (${table.consumedAt} is null or (${table.consumedAt} >= ${table.createdAt} and ${table.consumedAt} < ${table.expiresAt}))`),
]);
