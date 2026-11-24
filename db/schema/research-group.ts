import { sql } from "drizzle-orm";
import {
    pgTable,
    serial,
    varchar,
    integer,
    timestamp,
    check,
    foreignKey,
} from "drizzle-orm/pg-core";

import { users } from "./users";
import { groupMembers } from "./group-member";

export const researchGroups = pgTable("research_groups", {
    id: serial("id").primaryKey(),

    groupName: varchar("group_name", { length: 100 }).notNull(),

    strand: varchar("strand", { length: 50 }).notNull(),

    section: varchar("section", { length: 50 }).notNull(),

    schoolYear: varchar("school_year", { length: 20 }).notNull(),

    adviserId: integer("adviser_id")
        .notNull()
        .references(() => users.id),

    status: varchar("status", { length: 20 })
        .notNull()
        .default("active"),

    // Existing groups are classified as legacy by migration; new groups are managed.
    // These fields store policy only. Locked service enforcement is a later checkpoint.
    permissionMode: varchar("permission_mode", { length: 20 })
        .$type<"legacy" | "leader_managed">().notNull().default("leader_managed"),

    leaderMemberId: integer("leader_member_id"),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, table => [
    check("research_groups_permission_mode_check", sql`${table.permissionMode} in ('legacy', 'leader_managed')`),
    foreignKey({ name: "research_groups_leader_member_group_fk", columns: [table.id, table.leaderMemberId],
        foreignColumns: [groupMembers.groupId, groupMembers.id] }).onDelete("restrict"),
]);
