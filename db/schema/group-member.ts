import {
    pgTable,
    serial,
    integer,
    timestamp,
    boolean,
    unique,
    type AnyPgColumn,
} from "drizzle-orm/pg-core";

import { users } from "./users";
import { researchGroups } from "./research-group";

export const groupMembers = pgTable("group_members", {
    id: serial("id").primaryKey(),
    
    groupId: integer("group_id")
        .notNull()
        .references((): AnyPgColumn => researchGroups.id),

    userId: integer("user_id")
        .notNull()
        .references(() => users.id),

    joinedAt: timestamp("joined_at").defaultNow().notNull(),

    canManageTasks: boolean("can_manage_tasks").notNull().default(false),
    canSubmitPdfs: boolean("can_submit_pdfs").notNull().default(false),
    canSendMessages: boolean("can_send_messages").notNull().default(false),
}, table => [
    // id is already unique: this composite key supports the same-group leader FK
    // without imposing a new uniqueness requirement on historical group/user pairs.
    unique("group_members_group_id_id_unique").on(table.groupId, table.id),
]);
