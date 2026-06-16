import { createClient, type Client } from "@libsql/client";
import { v4 as uuidv4 } from "uuid";
import type { Activity, Attachment, Category, Suggestion, SuggestionStatus } from "@shared-tasks/shared";
import { distanceFromStartMiles } from "@shared-tasks/shared";
import type { IDatabaseService, ActivityHistoryItem } from "./interfaces/database.js";

const DEFAULT_CATEGORIES: { name: string; isOutdoor: boolean }[] = [
  { name: "Dining", isOutdoor: false },
  { name: "Outdoors", isOutdoor: true },
  { name: "Culture", isOutdoor: false },
  { name: "Social", isOutdoor: false },
  { name: "Fitness", isOutdoor: true },
  { name: "Travel", isOutdoor: true },
  { name: "Errand", isOutdoor: false },
  { name: "Entertainment", isOutdoor: false },
  { name: "Other", isOutdoor: false },
];

export class SqliteDatabaseService implements IDatabaseService {
  private client: Client;
  private initialized: Promise<void>;

  constructor(dbUrl: string) {
    this.client = createClient({
      url: dbUrl.startsWith("file:") ? dbUrl : `file:${dbUrl}`,
    });
    this.initialized = this.ensureSchema();
  }

  private async ensureSchema() {
    await this.client.executeMultiple(`
      CREATE TABLE IF NOT EXISTS activities (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        notes TEXT,
        date TEXT,
        location TEXT,
        rating INTEGER,
        window_start TEXT,
        window_end TEXT,
        created_by TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        completed INTEGER NOT NULL DEFAULT 0,
        completed_by TEXT,
        completed_at TEXT,
        deleted_at TEXT
      );
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        is_outdoor INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS activity_categories (
        activity_id TEXT NOT NULL,
        category_id TEXT NOT NULL,
        PRIMARY KEY (activity_id, category_id)
      );
      CREATE TABLE IF NOT EXISTS activity_attachments (
        id TEXT PRIMARY KEY,
        activity_id TEXT NOT NULL,
        data_url TEXT NOT NULL,
        name TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS suggestions (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        notes TEXT,
        location TEXT,
        suggested_date TEXT,
        window_start TEXT,
        window_end TEXT,
        reason TEXT NOT NULL DEFAULT '',
        categories TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'pending',
        viewed_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS app_settings (
        id TEXT PRIMARY KEY,
        calendar_feed_token TEXT NOT NULL
      );
    `);
    await this.migrateActivityColumns();
    await this.seedCategories();
  }

  // Adds columns introduced after the activities table may have first been
  // created, so pre-existing local databases pick up new fields without a wipe.
  private async migrateActivityColumns() {
    const result = await this.client.execute("PRAGMA table_info(activities)");
    const existing = new Set(result.rows.map((r) => String(r.name)));
    const columns: { name: string; ddl: string }[] = [
      { name: "location", ddl: "location TEXT" },
      { name: "latitude", ddl: "latitude REAL" },
      { name: "longitude", ddl: "longitude REAL" },
      { name: "rating", ddl: "rating INTEGER" },
      { name: "window_start", ddl: "window_start TEXT" },
      { name: "window_end", ddl: "window_end TEXT" },
    ];
    for (const col of columns) {
      if (!existing.has(col.name)) {
        await this.client.execute(`ALTER TABLE activities ADD COLUMN ${col.ddl}`);
      }
    }
  }

  private async seedCategories() {
    const result = await this.client.execute("SELECT COUNT(*) as count FROM categories");
    if (Number(result.rows[0].count) > 0) return;
    for (const cat of DEFAULT_CATEGORIES) {
      await this.client.execute({
        sql: "INSERT OR IGNORE INTO categories (id, name, is_outdoor) VALUES (?, ?, ?)",
        args: [uuidv4(), cat.name, cat.isOutdoor ? 1 : 0],
      });
    }
  }

  private async categoriesForActivities(ids: string[]): Promise<Map<string, string[]>> {
    const map = new Map<string, string[]>();
    if (ids.length === 0) return map;
    const placeholders = ids.map(() => "?").join(", ");
    const result = await this.client.execute({
      sql: `SELECT ac.activity_id AS activity_id, c.name AS name
            FROM activity_categories ac
            JOIN categories c ON c.id = ac.category_id
            WHERE ac.activity_id IN (${placeholders})
            ORDER BY c.name ASC`,
      args: ids,
    });
    for (const row of result.rows) {
      const aid = row.activity_id as string;
      const list = map.get(aid) ?? [];
      list.push(row.name as string);
      map.set(aid, list);
    }
    return map;
  }

  private async mapActivities(rows: Record<string, unknown>[]): Promise<Activity[]> {
    const ids = rows.map((r) => r.id as string);
    const catMap = await this.categoriesForActivities(ids);
    const attMap = await this.attachmentsForActivities(ids);
    return rows.map((row) =>
      this.mapRow(row, catMap.get(row.id as string) ?? [], attMap.get(row.id as string) ?? [])
    );
  }

  private async attachmentsForActivities(ids: string[]): Promise<Map<string, Attachment[]>> {
    const map = new Map<string, Attachment[]>();
    if (ids.length === 0) return map;
    const placeholders = ids.map(() => "?").join(", ");
    const result = await this.client.execute({
      sql: `SELECT id, activity_id, data_url, name, created_at
            FROM activity_attachments
            WHERE activity_id IN (${placeholders})
            ORDER BY created_at ASC`,
      args: ids,
    });
    for (const row of result.rows) {
      const aid = row.activity_id as string;
      const list = map.get(aid) ?? [];
      list.push({
        id: row.id as string,
        name: (row.name as string) ?? null,
        dataUrl: row.data_url as string,
        createdAt: row.created_at as string,
      });
      map.set(aid, list);
    }
    return map;
  }

  async getActivities(): Promise<Activity[]> {
    await this.initialized;
    const result = await this.client.execute(
      "SELECT * FROM activities WHERE deleted_at IS NULL ORDER BY created_at DESC"
    );
    return this.mapActivities(result.rows as unknown as Record<string, unknown>[]);
  }

  async getActivity(id: string): Promise<Activity | null> {
    await this.initialized;
    const result = await this.client.execute({
      sql: "SELECT * FROM activities WHERE id = ?",
      args: [id],
    });
    if (result.rows.length === 0) return null;
    const catMap = await this.categoriesForActivities([id]);
    const attMap = await this.attachmentsForActivities([id]);
    return this.mapRow(
      result.rows[0] as unknown as Record<string, unknown>,
      catMap.get(id) ?? [],
      attMap.get(id) ?? []
    );
  }

  async createActivity(data: {
    title: string;
    notes?: string | null;
    date?: string | null;
    location?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    windowStart?: string | null;
    windowEnd?: string | null;
    categories?: string[];
    attachments?: { dataUrl: string; name?: string | null }[];
    createdBy?: string | null;
  }): Promise<Activity> {
    await this.initialized;
    const id = uuidv4();
    const now = new Date().toISOString();
    await this.client.execute({
      sql: `INSERT INTO activities (id, title, notes, date, location, latitude, longitude, window_start, window_end, created_by, created_at, updated_at, completed)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      args: [
        id,
        data.title,
        data.notes ?? null,
        data.date ?? null,
        data.location ?? null,
        data.latitude ?? null,
        data.longitude ?? null,
        data.windowStart ?? null,
        data.windowEnd ?? null,
        data.createdBy ?? null,
        now,
        now,
      ],
    });
    if (data.categories && data.categories.length > 0) {
      await this.linkCategories(id, data.categories);
    }
    if (data.attachments && data.attachments.length > 0) {
      for (const att of data.attachments) {
        await this.insertAttachment(id, att);
      }
    }
    return (await this.getActivity(id))!;
  }

  async updateActivity(id: string, data: {
    title?: string;
    notes?: string | null;
    date?: string | null;
    location?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    windowStart?: string | null;
    windowEnd?: string | null;
  }): Promise<Activity | null> {
    await this.initialized;
    const existing = await this.getActivity(id);
    if (!existing || existing.deletedAt) return null;

    const sets: string[] = ["updated_at = ?"];
    const args: (string | number | null)[] = [new Date().toISOString()];

    if (data.title !== undefined) { sets.push("title = ?"); args.push(data.title); }
    if (data.notes !== undefined) { sets.push("notes = ?"); args.push(data.notes); }
    if (data.date !== undefined) { sets.push("date = ?"); args.push(data.date); }
    if (data.location !== undefined) { sets.push("location = ?"); args.push(data.location); }
    if (data.latitude !== undefined) { sets.push("latitude = ?"); args.push(data.latitude); }
    if (data.longitude !== undefined) { sets.push("longitude = ?"); args.push(data.longitude); }
    if (data.windowStart !== undefined) { sets.push("window_start = ?"); args.push(data.windowStart); }
    if (data.windowEnd !== undefined) { sets.push("window_end = ?"); args.push(data.windowEnd); }

    await this.client.execute({
      sql: `UPDATE activities SET ${sets.join(", ")} WHERE id = ?`,
      args: [...args, id],
    });
    return this.getActivity(id);
  }

  async deleteActivity(id: string): Promise<boolean> {
    await this.initialized;
    const existing = await this.getActivity(id);
    if (!existing) return false;
    await this.client.execute({
      sql: "UPDATE activities SET deleted_at = ? WHERE id = ?",
      args: [new Date().toISOString(), id],
    });
    return true;
  }

  async toggleActivity(id: string, completedBy?: string | null): Promise<Activity | null> {
    await this.initialized;
    const existing = await this.getActivity(id);
    if (!existing || existing.deletedAt) return null;

    const now = new Date().toISOString();
    if (existing.completed) {
      await this.client.execute({
        sql: "UPDATE activities SET completed = 0, completed_by = NULL, completed_at = NULL, updated_at = ? WHERE id = ?",
        args: [now, id],
      });
    } else {
      await this.client.execute({
        sql: "UPDATE activities SET completed = 1, completed_by = ?, completed_at = ?, updated_at = ? WHERE id = ?",
        args: [completedBy ?? null, now, now, id],
      });
    }
    return this.getActivity(id);
  }

  async rateActivity(id: string, rating: number): Promise<Activity | null> {
    await this.initialized;
    const existing = await this.getActivity(id);
    if (!existing || existing.deletedAt) return null;
    await this.client.execute({
      sql: "UPDATE activities SET rating = ?, updated_at = ? WHERE id = ?",
      args: [rating, new Date().toISOString(), id],
    });
    return this.getActivity(id);
  }

  async setActivityCategories(id: string, categoryNames: string[]): Promise<Activity | null> {
    await this.initialized;
    const existing = await this.getActivity(id);
    if (!existing || existing.deletedAt) return null;
    await this.client.execute({
      sql: "DELETE FROM activity_categories WHERE activity_id = ?",
      args: [id],
    });
    if (categoryNames.length > 0) {
      await this.linkCategories(id, categoryNames);
    }
    await this.client.execute({
      sql: "UPDATE activities SET updated_at = ? WHERE id = ?",
      args: [new Date().toISOString(), id],
    });
    return this.getActivity(id);
  }

  private async insertAttachment(
    activityId: string,
    att: { dataUrl: string; name?: string | null }
  ): Promise<void> {
    await this.client.execute({
      sql: "INSERT INTO activity_attachments (id, activity_id, data_url, name, created_at) VALUES (?, ?, ?, ?, ?)",
      args: [uuidv4(), activityId, att.dataUrl, att.name ?? null, new Date().toISOString()],
    });
  }

  async addAttachment(
    activityId: string,
    data: { dataUrl: string; name?: string | null }
  ): Promise<Activity | null> {
    await this.initialized;
    const existing = await this.getActivity(activityId);
    if (!existing || existing.deletedAt) return null;
    await this.insertAttachment(activityId, data);
    await this.client.execute({
      sql: "UPDATE activities SET updated_at = ? WHERE id = ?",
      args: [new Date().toISOString(), activityId],
    });
    return this.getActivity(activityId);
  }

  async deleteAttachment(activityId: string, attachmentId: string): Promise<Activity | null> {
    await this.initialized;
    const existing = await this.getActivity(activityId);
    if (!existing || existing.deletedAt) return null;
    await this.client.execute({
      sql: "DELETE FROM activity_attachments WHERE id = ? AND activity_id = ?",
      args: [attachmentId, activityId],
    });
    await this.client.execute({
      sql: "UPDATE activities SET updated_at = ? WHERE id = ?",
      args: [new Date().toISOString(), activityId],
    });
    return this.getActivity(activityId);
  }

  private async linkCategories(activityId: string, names: string[]): Promise<void> {
    for (const rawName of names) {
      const name = rawName.trim();
      if (!name) continue;
      const categoryId = await this.ensureCategory(name);
      await this.client.execute({
        sql: "INSERT OR IGNORE INTO activity_categories (activity_id, category_id) VALUES (?, ?)",
        args: [activityId, categoryId],
      });
    }
  }

  private async ensureCategory(name: string, isOutdoor = false): Promise<string> {
    const existing = await this.client.execute({
      sql: "SELECT id FROM categories WHERE name = ? COLLATE NOCASE",
      args: [name],
    });
    if (existing.rows.length > 0) return existing.rows[0].id as string;
    const id = uuidv4();
    await this.client.execute({
      sql: "INSERT INTO categories (id, name, is_outdoor) VALUES (?, ?, ?)",
      args: [id, name, isOutdoor ? 1 : 0],
    });
    return id;
  }

  async getCategories(): Promise<Category[]> {
    await this.initialized;
    const result = await this.client.execute("SELECT * FROM categories ORDER BY name ASC");
    return result.rows.map((row) => ({
      id: row.id as string,
      name: row.name as string,
      isOutdoor: Boolean(row.is_outdoor),
    }));
  }

  async createCategory(name: string, isOutdoor = false): Promise<Category> {
    await this.initialized;
    const id = await this.ensureCategory(name.trim(), isOutdoor);
    const result = await this.client.execute({
      sql: "SELECT * FROM categories WHERE id = ?",
      args: [id],
    });
    const row = result.rows[0];
    return {
      id: row.id as string,
      name: row.name as string,
      isOutdoor: Boolean(row.is_outdoor),
    };
  }

  async deleteCategory(id: string): Promise<boolean> {
    await this.initialized;
    const existing = await this.client.execute({
      sql: "SELECT id FROM categories WHERE id = ?",
      args: [id],
    });
    if (existing.rows.length === 0) return false;
    await this.client.execute({
      sql: "DELETE FROM activity_categories WHERE category_id = ?",
      args: [id],
    });
    await this.client.execute({
      sql: "DELETE FROM categories WHERE id = ?",
      args: [id],
    });
    return true;
  }

  async getCalendarFeedToken(): Promise<string> {
    await this.initialized;
    const result = await this.client.execute("SELECT * FROM app_settings LIMIT 1");
    if (result.rows.length > 0) return result.rows[0].calendar_feed_token as string;

    const token = process.env.CALENDAR_FEED_TOKEN || uuidv4();
    await this.client.execute({
      sql: "INSERT INTO app_settings (id, calendar_feed_token) VALUES (?, ?)",
      args: ["default", token],
    });
    return token;
  }

  async getDatedActivities(): Promise<Activity[]> {
    await this.initialized;
    const result = await this.client.execute(
      "SELECT * FROM activities WHERE deleted_at IS NULL AND date IS NOT NULL ORDER BY date ASC"
    );
    return this.mapActivities(result.rows as unknown as Record<string, unknown>[]);
  }

  async getActivityHistoryForAI(): Promise<ActivityHistoryItem[]> {
    await this.initialized;
    const result = await this.client.execute(
      "SELECT * FROM activities WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 100"
    );
    const rows = result.rows as unknown as Record<string, unknown>[];
    const catMap = await this.categoriesForActivities(rows.map((r) => r.id as string));
    return rows.map((row) => ({
      title: row.title as string,
      notes: (row.notes as string) ?? null,
      date: (row.date as string) ?? null,
      location: (row.location as string) ?? null,
      rating: row.rating != null ? Number(row.rating) : null,
      categories: catMap.get(row.id as string) ?? [],
      completed: Boolean(row.completed),
    }));
  }

  async getSuggestions(status?: SuggestionStatus): Promise<Suggestion[]> {
    await this.initialized;
    const result = status
      ? await this.client.execute({
          sql: "SELECT * FROM suggestions WHERE status = ? ORDER BY created_at DESC",
          args: [status],
        })
      : await this.client.execute("SELECT * FROM suggestions ORDER BY created_at DESC");
    return result.rows.map((row) => this.mapSuggestion(row as unknown as Record<string, unknown>));
  }

  async createSuggestion(data: {
    title: string;
    notes?: string | null;
    location?: string | null;
    suggestedDate?: string | null;
    windowStart?: string | null;
    windowEnd?: string | null;
    reason?: string;
    categories?: string[];
  }): Promise<Suggestion> {
    await this.initialized;
    const id = uuidv4();
    const now = new Date().toISOString();
    await this.client.execute({
      sql: `INSERT INTO suggestions (id, title, notes, location, suggested_date, window_start, window_end, reason, categories, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      args: [
        id,
        data.title,
        data.notes ?? null,
        data.location ?? null,
        data.suggestedDate ?? null,
        data.windowStart ?? null,
        data.windowEnd ?? null,
        data.reason ?? "",
        JSON.stringify(data.categories ?? []),
        now,
      ],
    });
    return (await this.getSuggestion(id))!;
  }

  async getSuggestion(id: string): Promise<Suggestion | null> {
    await this.initialized;
    const result = await this.client.execute({
      sql: "SELECT * FROM suggestions WHERE id = ?",
      args: [id],
    });
    if (result.rows.length === 0) return null;
    return this.mapSuggestion(result.rows[0] as unknown as Record<string, unknown>);
  }

  async updateSuggestionStatus(id: string, status: SuggestionStatus): Promise<Suggestion | null> {
    await this.initialized;
    const existing = await this.getSuggestion(id);
    if (!existing) return null;
    await this.client.execute({
      sql: "UPDATE suggestions SET status = ? WHERE id = ?",
      args: [status, id],
    });
    return this.getSuggestion(id);
  }

  async clearPendingSuggestions(): Promise<void> {
    await this.initialized;
    await this.client.execute("DELETE FROM suggestions WHERE status = 'pending'");
  }

  async markSuggestionsViewed(): Promise<void> {
    await this.initialized;
    await this.client.execute({
      sql: "UPDATE suggestions SET viewed_at = ? WHERE status = 'pending' AND viewed_at IS NULL",
      args: [new Date().toISOString()],
    });
  }

  async countUnviewedPending(): Promise<number> {
    await this.initialized;
    const result = await this.client.execute(
      "SELECT COUNT(*) as count FROM suggestions WHERE status = 'pending' AND viewed_at IS NULL"
    );
    return Number(result.rows[0].count);
  }

  private mapRow(row: Record<string, unknown>, categories: string[], attachments: Attachment[]): Activity {
    const latitude = row.latitude != null ? Number(row.latitude) : null;
    const longitude = row.longitude != null ? Number(row.longitude) : null;
    return {
      id: row.id as string,
      title: row.title as string,
      notes: (row.notes as string) ?? null,
      date: (row.date as string) ?? null,
      location: (row.location as string) ?? null,
      latitude,
      longitude,
      distanceMiles: distanceFromStartMiles(latitude, longitude),
      rating: row.rating != null ? Number(row.rating) : null,
      windowStart: (row.window_start as string) ?? null,
      windowEnd: (row.window_end as string) ?? null,
      categories,
      attachments,
      createdBy: (row.created_by as string) ?? null,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
      completed: Boolean(row.completed),
      completedBy: (row.completed_by as string) ?? null,
      completedAt: (row.completed_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
    };
  }

  private mapSuggestion(row: Record<string, unknown>): Suggestion {
    let categories: string[] = [];
    try {
      const parsed = JSON.parse((row.categories as string) ?? "[]");
      if (Array.isArray(parsed)) categories = parsed.map((c) => String(c));
    } catch {
      categories = [];
    }
    return {
      id: row.id as string,
      title: row.title as string,
      notes: (row.notes as string) ?? null,
      location: (row.location as string) ?? null,
      suggestedDate: (row.suggested_date as string) ?? null,
      windowStart: (row.window_start as string) ?? null,
      windowEnd: (row.window_end as string) ?? null,
      reason: (row.reason as string) ?? "",
      categories,
      status: (row.status as SuggestionStatus) ?? "pending",
      viewedAt: (row.viewed_at as string) ?? null,
      createdAt: row.created_at as string,
    };
  }
}
