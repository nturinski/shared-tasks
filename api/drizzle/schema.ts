import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const activities = sqliteTable("activities", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  notes: text("notes"),
  date: text("date"),
  createdBy: text("created_by"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  completedBy: text("completed_by"),
  completedAt: text("completed_at"),
  deletedAt: text("deleted_at"),
});

export const appSettings = sqliteTable("app_settings", {
  id: text("id").primaryKey(),
  calendarFeedToken: text("calendar_feed_token").notNull(),
});
