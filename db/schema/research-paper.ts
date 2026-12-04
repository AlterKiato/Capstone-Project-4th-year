import {
    pgTable,
    serial,
    varchar,
    text,
    integer,
    timestamp, unique, check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

import { researchGroups } from "./research-group";
import { researchMilestoneTemplates } from "./research-milestone-template";

export const researchPapers = pgTable("research_papers", {
    id: serial("id").primaryKey(),
    
    groupId: integer("group_id")
        .references(() => researchGroups.id)
        .notNull(),

    title: varchar("title", { length: 200 }).notNull(),

    abstract: text("abstract").notNull(),

    category: varchar("category", { length: 100 }),

    keywords: text("keywords"),

    status: varchar("status", { length: 20 }).default("Draft").notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),

    milestoneTemplateId: integer("milestone_template_id").references(() => researchMilestoneTemplates.id, { onDelete: "restrict" }),
    milestoneTemplateAssignedAt: timestamp("milestone_template_assigned_at", { withTimezone: true }),
    milestoneTemplateRevision: integer("milestone_template_revision"),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, table => [
    unique("research_papers_id_template_unique").on(table.id, table.milestoneTemplateId),
    check("research_papers_template_assignment_check", sql`(${table.milestoneTemplateId} is null
        and ${table.milestoneTemplateAssignedAt} is null and ${table.milestoneTemplateRevision} is null)
        or (${table.milestoneTemplateId} is not null and ${table.milestoneTemplateAssignedAt} is not null
        and ${table.milestoneTemplateRevision} is not null and ${table.milestoneTemplateRevision} >= 0)`),
]);
