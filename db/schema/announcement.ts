import { sql } from "drizzle-orm";
import { pgTable, serial, integer, varchar, text, timestamp, uuid, check, index, uniqueIndex } from "drizzle-orm/pg-core";
import { researchGroups } from "./research-group";
import { users } from "./users";
import { role } from "./role";
import { academicSections } from "./academic-section";

export const announcements = pgTable("announcements", {
    id: serial("id").primaryKey(),
    authorId: integer("author_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    requestId: uuid("request_id").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    message: text("message").notNull(),
    audienceMode: varchar("audience_mode", { length: 10 }).notNull(),
    schoolYear: varchar("school_year", { length: 20 }),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    revision: integer("revision").notNull().default(0),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
}, t => [
    uniqueIndex("announcements_request_unique").on(t.authorId, t.requestId),
    index("announcements_feed_idx").on(t.publishedAt, t.id).where(sql`${t.archivedAt} is null`),
    check("announcements_content_check", sql`char_length(btrim(${t.title})) between 1 and 200 and char_length(btrim(${t.message})) between 1 and 10000`),
    check("announcements_revision_check", sql`${t.revision} >= 0`),
    check("announcements_audience_check", sql`(${t.audienceMode} in ('everyone','roles','groups') and ${t.schoolYear} is null) or (${t.audienceMode} in ('strands','sections') and ${t.schoolYear} is not null)`),
]);

// Strand values are frozen criteria drawn from the existing catalog, not a second catalog.
export const announcementTargets = pgTable("announcement_targets", {
    id: serial("id").primaryKey(),
    announcementId: integer("announcement_id").notNull().references(() => announcements.id, { onDelete: "restrict" }),
    roleId: integer("role_id").references(() => role.id, { onDelete: "restrict" }),
    sectionId: integer("section_id").references(() => academicSections.id, { onDelete: "restrict" }),
    strand: varchar("strand", { length: 50 }),
    groupId: integer("group_id").references(() => researchGroups.id, { onDelete: "restrict" }),
}, t => [
    check("announcement_target_shape_check", sql`num_nonnulls(${t.roleId}, ${t.sectionId}, ${t.strand}, ${t.groupId}) = 1`),
    uniqueIndex("announcement_target_role_unique").on(t.announcementId, t.roleId),
    uniqueIndex("announcement_target_section_unique").on(t.announcementId, t.sectionId),
    uniqueIndex("announcement_target_strand_unique").on(t.announcementId, t.strand),
    uniqueIndex("announcement_target_group_unique").on(t.announcementId, t.groupId),
    index("announcement_target_group_idx").on(t.groupId),
    index("announcement_target_role_idx").on(t.roleId),
    index("announcement_target_section_idx").on(t.sectionId),
]);
