import {
    pgTable,
    serial,
    integer,
    boolean,
    timestamp,
    unique, foreignKey,
} from "drizzle-orm/pg-core";

import { submissions } from "./submission";
import { researchPapers } from "./research-paper";

export const repositories = pgTable("repositories", {
    id: serial("id").primaryKey(),

    paperId: integer("paper_id")
        .references(() => researchPapers.id)
        .notNull(),
    
    isPublished: boolean("is_published")
        .default(false)
        .notNull(),
    
    publishedAt: timestamp("published_at"),
    submissionId: integer("submission_id"),

    downloadCount: integer("download_count")
        .default(0)
        .notNull(),
    
    viewCount: integer("view_count")
        .default(0)
        .notNull(),
}, (table) => ({
    submissionProjectFk: foreignKey({ name: "repository_submission_project_fk", columns: [table.submissionId, table.paperId], foreignColumns: [submissions.id, submissions.paperId] }).onDelete("restrict"),
    paperIdUnique: unique("repositories_paper_id_unique").on(table.paperId),
}));
