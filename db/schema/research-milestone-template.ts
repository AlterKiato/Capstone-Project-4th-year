import { sql } from "drizzle-orm";
import { pgTable, serial, varchar, text, integer, date, timestamp, unique, uniqueIndex, index, check } from "drizzle-orm/pg-core";
import { users } from "./users";
export const researchMilestoneTemplates = pgTable("research_milestone_templates", {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    schoolYear: varchar("school_year", { length: 20 }).notNull(),
    lifecycleState: varchar("lifecycle_state", { length: 20 }).notNull().default("Draft"),
    revision: integer("revision").notNull().default(0),
    activatedAt: timestamp("activated_at", { withTimezone: true }),
    activatedBy: integer("activated_by").references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
    uniqueIndex("research_milestone_templates_one_active_idx").on(table.lifecycleState).where(sql`${table.lifecycleState} = 'Active'`),
    index("research_milestone_templates_school_lifecycle_idx").on(table.schoolYear, table.lifecycleState, table.id),
    check("research_milestone_templates_name_check", sql`char_length(${table.name}) between 1 and 200 and ${table.name} ~ '[^[:space:]]'`),
    check("research_milestone_templates_school_year_check", sql`${table.schoolYear} ~ '^[1-9][0-9]{3}-[1-9][0-9]{3}$'
        and right(${table.schoolYear}, 4)::integer = left(${table.schoolYear}, 4)::integer + 1`),
    check("research_milestone_templates_lifecycle_check", sql`${table.lifecycleState} in ('Draft', 'Active', 'Historical')`),
    check("research_milestone_templates_revision_check", sql`${table.revision} >= 0`),
    check("research_milestone_templates_activation_check", sql`(${table.lifecycleState} = 'Draft' and ${table.activatedAt} is null and ${table.activatedBy} is null)
        or (${table.lifecycleState} in ('Active', 'Historical') and ${table.activatedAt} is not null and ${table.activatedBy} is not null)`),
]);

export const researchMilestoneTemplateRequirements = pgTable("research_milestone_template_requirements", {
    id: serial("id").primaryKey(),
    templateId: integer("template_id").notNull().references(() => researchMilestoneTemplates.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description").notNull().default(""),
    completionCriteria: text("completion_criteria").notNull().default(""),
    verificationType: varchar("verification_type", { length: 20 }).notNull(),
    displaySequence: integer("display_sequence").notNull(),
    baselineDueDate: date("baseline_due_date", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
    unique("research_template_requirements_id_template_unique").on(table.id, table.templateId),
    unique("research_milestone_template_requirements_template_sequence_unique").on(table.templateId, table.displaySequence),
    index("research_milestone_template_requirements_template_id_idx").on(table.templateId, table.displaySequence, table.id),
    check("research_milestone_template_requirements_title_check", sql`char_length(${table.title}) between 1 and 200 and ${table.title} ~ '[^[:space:]]'`),
    check("research_milestone_template_requirements_sequence_check", sql`${table.displaySequence} >= 0 and ${table.displaySequence} <= 999`),
    check("research_milestone_template_requirements_verification_check", sql`${table.verificationType} in ('manual', 'manuscript')`),
]);
