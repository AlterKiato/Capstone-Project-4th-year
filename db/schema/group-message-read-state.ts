import { sql } from "drizzle-orm";
import { pgTable, integer, timestamp, primaryKey, foreignKey, index, check } from "drizzle-orm/pg-core";
import { users } from "./users";
import { researchGroups } from "./research-group";
import { groupMessages } from "./group-message";

export const groupMessageReadStates = pgTable("group_message_read_states", {
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    groupId: integer("group_id").notNull().references(() => researchGroups.id, { onDelete: "cascade" }),
    // NULL represents the position before the first message, including empty groups.
    lastReadMessageId: integer("last_read_message_id"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().default(sql`clock_timestamp()`),
}, table => [
    primaryKey({ columns: [table.userId, table.groupId] }),
    foreignKey({ name: "group_message_read_states_position_fk", columns: [table.groupId, table.lastReadMessageId],
        foreignColumns: [groupMessages.groupId, groupMessages.id] }).onDelete("cascade"),
    check("group_message_read_states_position_check", sql`${table.lastReadMessageId} is null or ${table.lastReadMessageId} > 0`),
    index("group_message_read_states_group_idx").on(table.groupId),
]);
