import { sql } from "drizzle-orm";
import { pgTable, serial, integer, varchar, date, numeric, text, boolean, timestamp, unique, foreignKey, check } from "drizzle-orm/pg-core";
import { researchPapers } from "./research-paper";
import { submissions } from "./submission";
import { users } from "./users";

// Official external outcomes, independent from internal rubric/feedback tables.
export const academicEvaluationResults = pgTable("academic_evaluation_results", {
    id: serial("id").primaryKey(),
    paperId: integer("paper_id").notNull().references(() => researchPapers.id, { onDelete: "restrict" }),
    submissionId: integer("submission_id").notNull(),
    version: integer("version").notNull(),
    kind: varchar("kind", { length: 24 }).notNull(),
    evaluationDate: date("evaluation_date").notNull(),
    score: numeric("score", { precision: 5, scale: 2 }),
    recommendation: varchar("recommendation", { length: 40 }).notNull(),
    remarks: text("remarks").notNull(),
    requiresRedefense: boolean("requires_redefense").notNull(),
    recordedBy: integer("recorded_by").notNull().references(() => users.id, { onDelete: "restrict" }),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [
    unique("academic_result_project_version_unique").on(t.paperId, t.version),
    foreignKey({ name: "academic_result_submission_project_fk", columns: [t.submissionId, t.paperId], foreignColumns: [submissions.id, submissions.paperId] }).onDelete("restrict"),
    check("academic_result_version_kind_check", sql`${t.version} > 0 and ((${t.version} = 1 and ${t.kind} = 'initial') or (${t.version} > 1 and ${t.kind} in ('score_completion','reassessment','subsequent_defense')))`),
    check("academic_result_score_check", sql`${t.score} is null or ${t.score} between 0 and 100`),
    check("academic_result_completion_check", sql`${t.kind} <> 'score_completion' or ${t.score} is not null`),
    check("academic_result_recommendation_check", sql`${t.recommendation} in ('Approved','Approved with Minor Revisions','Approved with Major Revisions','For Re-defense')`),
    check("academic_result_remarks_check", sql`char_length(btrim(${t.remarks})) between 1 and 4000 and ${t.remarks} ~ '[^[:space:]]'`),
    check("academic_result_redefense_check", sql`${t.recommendation} <> 'For Re-defense' or ${t.requiresRedefense} = true`),
]);
