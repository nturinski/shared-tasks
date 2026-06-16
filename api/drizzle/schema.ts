import { sqliteTable, text, integer, real, primaryKey } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const activities = sqliteTable("activities", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  notes: text("notes"),
  date: text("date"),
  location: text("location"),
  latitude: real("latitude"),
  longitude: real("longitude"),
  rating: integer("rating"),
  windowStart: text("window_start"),
  windowEnd: text("window_end"),
  createdBy: text("created_by"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  completedBy: text("completed_by"),
  completedAt: text("completed_at"),
  deletedAt: text("deleted_at"),
});

export const activityAttachments = sqliteTable("activity_attachments", {
  id: text("id").primaryKey(),
  activityId: text("activity_id").notNull(),
  dataUrl: text("data_url").notNull(),
  name: text("name"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(),
  isOutdoor: integer("is_outdoor", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const activityCategories = sqliteTable(
  "activity_categories",
  {
    activityId: text("activity_id").notNull(),
    categoryId: text("category_id").notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.activityId, table.categoryId] }),
  })
);

export const suggestions = sqliteTable("suggestions", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  notes: text("notes"),
  location: text("location"),
  suggestedDate: text("suggested_date"),
  windowStart: text("window_start"),
  windowEnd: text("window_end"),
  reason: text("reason").notNull().default(""),
  categories: text("categories").notNull().default("[]"),
  status: text("status").notNull().default("pending"),
  viewedAt: text("viewed_at"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const appSettings = sqliteTable("app_settings", {
  id: text("id").primaryKey(),
  calendarFeedToken: text("calendar_feed_token").notNull(),
});
