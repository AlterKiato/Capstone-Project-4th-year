import { sql } from "drizzle-orm";
import { pgTable, serial, integer, varchar, text, date, timestamp, index, check, foreignKey, unique, type PgTableExtraConfigValue } from "drizzle-orm/pg-core";
import { researchPapers } from "./research-paper";
import { submissions } from "./submission";
import { users } from "./users";
import { researchMilestoneTemplateRequirements } from "./research-milestone-template";
import { researchMilestoneVerificationAttempts } from "./research-milestone-verification-attempt";

export const researchMilestones = pgTable("research_milestones", {
    id: serial("id").primaryKey(),
    paperId: integer("paper_id").notNull().references(() => researchPapers.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 200 }).notNull(),
    dueDate: date("due_date", { mode: "string" }).notNull(),
    submissionId: integer("submission_id"),
    verifiedBy: integer("verified_by").references(() => users.id, { onDelete: "restrict" }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    revision: integer("revision").notNull().default(0),
    verificationType: varchar("verification_type", { length: 20 }).notNull().default("manuscript"),
    description: text("description").notNull().default(""),
    completionCriteria: text("completion_criteria").notNull().default(""),
    displaySequence: integer("display_sequence"),
    templateId: integer("template_id"),
    templateRequirementId: integer("template_requirement_id").references(() => researchMilestoneTemplateRequirements.id, { onDelete: "restrict" }),
    baselineDueDate: date("baseline_due_date", { mode: "string" }),
    effectiveDueDate: date("effective_due_date", { mode: "string" }),
    extensionReason: text("extension_reason"),
    extendedBy: integer("extended_by").references(() => users.id, { onDelete: "restrict" }),
    extendedAt: timestamp("extended_at", { withTimezone: true }),
    currentManualAttemptId: integer("current_manual_attempt_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table): PgTableExtraConfigValue[] => [
    foreignKey({ name: "research_milestones_submission_paper_fk", columns: [table.submissionId, table.paperId], foreignColumns: [submissions.id, submissions.paperId] }).onDelete("restrict"),
    foreignKey({ name: "research_milestones_paper_template_fk", columns: [table.paperId, table.templateId], foreignColumns: [researchPapers.id, researchPapers.milestoneTemplateId] }).onDelete("restrict"),
    foreignKey({ name: "research_milestones_requirement_template_fk", columns: [table.templateRequirementId, table.templateId], foreignColumns: [researchMilestoneTemplateRequirements.id, researchMilestoneTemplateRequirements.templateId] }).onDelete("restrict"),
    foreignKey({ name: "research_milestones_current_manual_attempt_fk", columns: [table.currentManualAttemptId, table.id], foreignColumns: [researchMilestoneVerificationAttempts.id, researchMilestoneVerificationAttempts.milestoneId] }).onDelete("restrict"),
    unique("research_milestones_paper_template_requirement_unique").on(table.paperId, table.templateRequirementId),
    index("research_milestones_paper_due_id_idx").on(table.paperId, table.dueDate, table.id),
    check("research_milestones_title_check", sql`char_length(${table.title}) between 1 and 200 and ${table.title} ~ '[^[:space:]]'`),
    check("research_milestones_revision_check", sql`${table.revision} >= 0`),
    check("research_milestones_verification_check", sql`(
        (${table.verifiedBy} is null and ${table.verifiedAt} is null)
        or (${table.verifiedBy} is not null and ${table.verifiedAt} is not null)
    ) and (
        (${table.verificationType} = 'manuscript' and ${table.currentManualAttemptId} is null
            and (${table.verifiedBy} is null or ${table.submissionId} is not null))
        or (${table.verificationType} = 'manual' and ${table.submissionId} is null and (
            (${table.verifiedBy} is null and ${table.currentManualAttemptId} is null)
            or (${table.verifiedBy} is not null and ${table.currentManualAttemptId} is not null)
        ))
    )`),
    check("research_milestones_verification_type_check", sql`${table.verificationType} in ('manual', 'manuscript')`),
    check("research_milestones_template_snapshot_check", sql`(${table.templateId} is null and ${table.templateRequirementId} is null
        and (${table.displaySequence} is null or (${table.displaySequence} >= 0 and ${table.displaySequence} <= 999))
        and ((${table.baselineDueDate} is null and ${table.effectiveDueDate} is null)
            or (${table.baselineDueDate} is not null and ${table.effectiveDueDate} is not null)))
        or (${table.templateId} is not null and ${table.templateRequirementId} is not null and ${table.displaySequence} is not null
        and ${table.baselineDueDate} is not null and ${table.effectiveDueDate} is not null
        and ${table.displaySequence} >= 0 and ${table.displaySequence} <= 999)`),
    check("research_milestones_extension_check", sql`(${table.extensionReason} is null and ${table.extendedBy} is null and ${table.extendedAt} is null)
        or (${table.extensionReason} is not null and char_length(${table.extensionReason}) between 1 and 2000 and ${table.extendedBy} is not null and ${table.extendedAt} is not null)`),
]);
