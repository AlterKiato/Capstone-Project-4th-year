import { sql } from "drizzle-orm";
import { pgTable, serial, integer, text, timestamp, check, index, unique } from "drizzle-orm/pg-core";
import { researchGroups } from "./research-group";
import { users } from "./users";

// One shared group history. Membership/delegation changes do not delete messages.
export const groupMessages = pgTable("group_messages", {
    id: serial("id").primaryKey(),
    groupId: integer("group_id").notNull().references(() => researchGroups.id, { onDelete: "restrict" }),
    senderId: integer("sender_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
    check("group_messages_content_check", sql`char_length(${table.content}) between 1 and 2000 and ${table.content} ~ '[^[:space:]]'`),
    unique("group_messages_group_id_id_unique").on(table.groupId, table.id),
    index("group_messages_group_created_id_idx").on(table.groupId, table.createdAt, table.id),
]);
