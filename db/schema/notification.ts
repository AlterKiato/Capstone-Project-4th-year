import {
    pgTable,
    serial,
    integer,
    varchar,
    text,
    timestamp,
    boolean,
    uniqueIndex,
} from "drizzle-orm/pg-core";

import { users } from "./users";
import { announcements } from "./announcement";

export const notifications = pgTable("notifications", {
    id: serial("id").primaryKey(),
    announcementId: integer("announcement_id").references(() => announcements.id, { onDelete: "restrict" }),

    userId: integer("user_id")
        .references(() => users.id)
        .notNull(),
    
    title: varchar("title", { length: 200 }).notNull(),

    message: text("message").notNull(),

    isRead: boolean("is_read")
        .default(false)
        .notNull(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
}, t => [uniqueIndex("notification_announcement_recipient_unique").on(t.announcementId, t.userId)]);
