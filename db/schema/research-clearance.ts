import { sql } from "drizzle-orm";
import { pgTable, serial, integer, boolean, text, timestamp, check, foreignKey, uniqueIndex } from "drizzle-orm/pg-core";
import { researchPapers } from "./research-paper";
import { submissions } from "./submission";
import { academicEvaluationResults } from "./academic-evaluation-result";
import { users } from "./users";

export const researchClearances = pgTable("research_clearances", {
    id: serial("id").primaryKey(),
    paperId: integer("paper_id").notNull().references(() => researchPapers.id, { onDelete: "restrict" }),
    submissionId: integer("submission_id").notNull(),
    academicResultId: integer("academic_result_id").notNull().references(() => academicEvaluationResults.id, { onDelete: "restrict" }),
    externalConfirmed: boolean("external_confirmed").notNull(),
    physicalConfirmed: boolean("physical_confirmed").notNull(),
    remarks: text("remarks").notNull(),
    clearedBy: integer("cleared_by").notNull().references(() => users.id, { onDelete: "restrict" }),
    clearedAt: timestamp("cleared_at", { withTimezone: true }).notNull().defaultNow(),
    invalidatedAt: timestamp("invalidated_at", { withTimezone: true }),
    invalidationReason: text("invalidation_reason"),
}, t => [
    foreignKey({ name: "clearance_submission_project_fk", columns: [t.submissionId, t.paperId], foreignColumns: [submissions.id, submissions.paperId] }).onDelete("restrict"),
    uniqueIndex("clearance_one_valid_project_idx").on(t.paperId).where(sql`${t.invalidatedAt} is null`),
    check("clearance_confirmations_check", sql`${t.externalConfirmed} and ${t.physicalConfirmed}`),
    check("clearance_remarks_check", sql`char_length(btrim(${t.remarks})) between 1 and 4000 and ${t.remarks} ~ '[^[:space:]]'`),
    check("clearance_invalidation_check", sql`(${t.invalidatedAt} is null and ${t.invalidationReason} is null) or (${t.invalidatedAt} is not null and ${t.invalidationReason} is not null and char_length(btrim(${t.invalidationReason})) between 1 and 200)`),
]);
