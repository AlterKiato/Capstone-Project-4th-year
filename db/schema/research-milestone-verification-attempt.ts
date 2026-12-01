import { sql } from "drizzle-orm";
import { pgTable, serial, integer, varchar, text, timestamp, uniqueIndex, unique, index, check, type AnyPgColumn } from "drizzle-orm/pg-core";
import { users } from "./users";
import { researchMilestones } from "./research-milestone";

export const researchMilestoneVerificationAttempts = pgTable("research_milestone_verification_attempts", {
    id: serial("id").primaryKey(),
    milestoneId: integer("milestone_id").notNull().references((): AnyPgColumn => researchMilestones.id, { onDelete: "restrict" }),
    requestedBy: integer("requested_by").references(() => users.id, { onDelete: "restrict" }),
    state: varchar("state", { length: 20 }).notNull(),
    notes: text("notes").notNull(),
    verificationNotes: text("verification_notes"),
    returnReason: text("return_reason"),
    resolvedBy: integer("resolved_by").references(() => users.id, { onDelete: "restrict" }),
    requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    revision: integer("revision").notNull().default(0),
}, table => [
    unique("research_verification_attempts_id_milestone_unique").on(table.id, table.milestoneId),
    uniqueIndex("research_milestone_verification_attempts_one_pending_idx").on(table.milestoneId).where(sql`${table.state} = 'Pending'`),
    index("research_milestone_verification_attempts_milestone_idx").on(table.milestoneId, table.requestedAt, table.id),
    check("research_milestone_verification_attempts_state_check", sql`${table.state} in ('Pending', 'Returned', 'Resolved', 'Superseded')`),
    check("research_milestone_verification_attempts_notes_check", sql`char_length(${table.notes}) between 1 and 2000 and ${table.notes} ~ '[^[:space:]]'`),
    check("research_milestone_verification_attempts_revision_check", sql`${table.revision} >= 0`),
    check("research_milestone_verification_attempts_resolution_check", sql`(
        (${table.state} = 'Pending' and ${table.requestedBy} is not null
            and ${table.resolvedBy} is null and ${table.resolvedAt} is null)
        or (${table.state} in ('Returned', 'Superseded') and ${table.requestedBy} is not null
            and ${table.resolvedBy} is not null and ${table.resolvedAt} is not null)
        or (${table.state} = 'Resolved' and ${table.resolvedBy} is not null and ${table.resolvedAt} is not null)
    ) and (
        (${table.state} = 'Returned' and ${table.returnReason} is not null
            and char_length(${table.returnReason}) between 1 and 2000 and ${table.returnReason} ~ '[^[:space:]]')
        or (${table.state} <> 'Returned' and ${table.returnReason} is null)
    ) and (
        (${table.state} = 'Resolved' and ${table.verificationNotes} is not null
            and char_length(${table.verificationNotes}) between 1 and 2000 and ${table.verificationNotes} ~ '[^[:space:]]')
        or (${table.state} <> 'Resolved' and ${table.verificationNotes} is null)
    )`),
]);
