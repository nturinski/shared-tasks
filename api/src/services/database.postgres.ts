import { Pool } from "pg";
import { DefaultAzureCredential } from "@azure/identity";
import { v4 as uuidv4 } from "uuid";
import type { Activity, Attachment, Category, Suggestion, SuggestionStatus } from "@shared-tasks/shared";
import { distanceFromStartMiles } from "@shared-tasks/shared";
import type { IDatabaseService, ActivityHistoryItem } from "./interfaces/database.js";

// Microsoft Entra scope for Azure Database for PostgreSQL flexible server.
const AAD_SCOPE = "https://ossrdbms-aad.database.windows.net/.default";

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

/**
 * PostgreSQL implementation of IDatabaseService for Azure Database for
 * PostgreSQL flexible server using passwordless (Microsoft Entra) auth.
 *
 * The connection password is an Entra access token fetched per new pooled
 * connection via the function app's managed identity, so tokens rotate
 * automatically as connections are (re)established.
 */
export class PostgresDatabaseService implements IDatabaseService {
  private pool: Pool;
  private initialized: Promise<void>;

  constructor() {
    const host = process.env.PGHOST;
    const user = process.env.PGUSER;
    if (!host) throw new Error("PGHOST environment variable is required");
    if (!user) throw new Error("PGUSER environment variable is required");

    const credential = new DefaultAzureCredential();

    this.pool = new Pool({
      host,
      port: Number(process.env.PGPORT ?? 5432),
      database: process.env.PGDATABASE ?? "shared_tasks",
      user,
      // pg accepts an async function for password; it is evaluated for each
      // new connection, which keeps the short-lived Entra token fresh.
      password: async () => {
        const token = await credential.getToken(AAD_SCOPE);
        if (!token) {
          throw new Error("Failed to acquire Microsoft Entra access token for PostgreSQL");
        }
        return token.token;
      },
      ssl: { rejectUnauthorized: true },
      max: Number(process.env.PG_POOL_MAX ?? 5),
    });

    this.initialized = this.ensureSchema();
  }

  private async ensureSchema() {
    await this.pool.query(`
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
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        completed INTEGER NOT NULL DEFAULT 0,
        completed_by TEXT,
        completed_at TEXT,
        deleted_at TEXT
      );
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        is_outdoor INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (now()::text)
      );
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS activity_categories (
        activity_id TEXT NOT NULL,
        category_id TEXT NOT NULL,
        PRIMARY KEY (activity_id, category_id)
      );
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS activity_attachments (
        id TEXT PRIMARY KEY,
        activity_id TEXT NOT NULL,
        data_url TEXT NOT NULL,
        name TEXT,
        created_at TEXT NOT NULL DEFAULT (now()::text)
      );
    `);
    await this.pool.query(`ALTER TABLE activities ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION`);
    await this.pool.query(`ALTER TABLE activities ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION`);
    await this.pool.query(`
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
        created_at TEXT NOT NULL DEFAULT (now()::text)
      );
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS app_settings (
        id TEXT PRIMARY KEY,
        calendar_feed_token TEXT NOT NULL
      );
    `);
    await this.seedCategories();
  }

  private async seedCategories() {
    const result = await this.pool.query("SELECT COUNT(*)::int AS count FROM categories");
    if (Number(result.rows[0].count) > 0) return;
    for (const cat of DEFAULT_CATEGORIES) {
      await this.pool.query(
        "INSERT INTO categories (id, name, is_outdoor) VALUES ($1, $2, $3) ON CONFLICT (name) DO NOTHING",
        [uuidv4(), cat.name, cat.isOutdoor ? 1 : 0]
      );
    }
  }

  private async categoriesForActivities(ids: string[]): Promise<Map<string, string[]>> {
    const map = new Map<string, string[]>();
    if (ids.length === 0) return map;
    const placeholders = ids.map((_, i) => `$${i + 1}`).join(", ");
    const result = await this.pool.query(
      `SELECT ac.activity_id AS activity_id, c.name AS name
       FROM activity_categories ac
       JOIN categories c ON c.id = ac.category_id
       WHERE ac.activity_id IN (${placeholders})
       ORDER BY c.name ASC`,
      ids
    );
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
    const placeholders = ids.map((_, i) => `$${i + 1}`).join(", ");
    const result = await this.pool.query(
      `SELECT id, activity_id, data_url, name, created_at
       FROM activity_attachments
       WHERE activity_id IN (${placeholders})
       ORDER BY created_at ASC`,
      ids
    );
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
    const result = await this.pool.query(
      "SELECT * FROM activities WHERE deleted_at IS NULL ORDER BY created_at DESC"
    );
    return this.mapActivities(result.rows);
  }

  async getActivity(id: string): Promise<Activity | null> {
    await this.initialized;
    const result = await this.pool.query("SELECT * FROM activities WHERE id = $1", [id]);
    if (result.rows.length === 0) return null;
    const catMap = await this.categoriesForActivities([id]);
    const attMap = await this.attachmentsForActivities([id]);
    return this.mapRow(result.rows[0], catMap.get(id) ?? [], attMap.get(id) ?? []);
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
    await this.pool.query(
      `INSERT INTO activities (id, title, notes, date, location, latitude, longitude, window_start, window_end, created_by, created_at, updated_at, completed)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 0)`,
      [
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
      ]
    );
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

    const sets: string[] = ["updated_at = $1"];
    const args: (string | number | null)[] = [new Date().toISOString()];
    let i = 2;

    if (data.title !== undefined) { sets.push(`title = $${i++}`); args.push(data.title); }
    if (data.notes !== undefined) { sets.push(`notes = $${i++}`); args.push(data.notes); }
    if (data.date !== undefined) { sets.push(`date = $${i++}`); args.push(data.date); }
    if (data.location !== undefined) { sets.push(`location = $${i++}`); args.push(data.location); }
    if (data.latitude !== undefined) { sets.push(`latitude = $${i++}`); args.push(data.latitude); }
    if (data.longitude !== undefined) { sets.push(`longitude = $${i++}`); args.push(data.longitude); }
    if (data.windowStart !== undefined) { sets.push(`window_start = $${i++}`); args.push(data.windowStart); }
    if (data.windowEnd !== undefined) { sets.push(`window_end = $${i++}`); args.push(data.windowEnd); }

    args.push(id);
    await this.pool.query(`UPDATE activities SET ${sets.join(", ")} WHERE id = $${i}`, args);
    return this.getActivity(id);
  }

  async deleteActivity(id: string): Promise<boolean> {
    await this.initialized;
    const existing = await this.getActivity(id);
    if (!existing) return false;
    await this.pool.query("UPDATE activities SET deleted_at = $1 WHERE id = $2", [
      new Date().toISOString(),
      id,
    ]);
    return true;
  }

  async toggleActivity(id: string, completedBy?: string | null): Promise<Activity | null> {
    await this.initialized;
    const existing = await this.getActivity(id);
    if (!existing || existing.deletedAt) return null;

    const now = new Date().toISOString();
    if (existing.completed) {
      await this.pool.query(
        "UPDATE activities SET completed = 0, completed_by = NULL, completed_at = NULL, updated_at = $1 WHERE id = $2",
        [now, id]
      );
    } else {
      await this.pool.query(
        "UPDATE activities SET completed = 1, completed_by = $1, completed_at = $2, updated_at = $3 WHERE id = $4",
        [completedBy ?? null, now, now, id]
      );
    }
    return this.getActivity(id);
  }

  async rateActivity(id: string, rating: number): Promise<Activity | null> {
    await this.initialized;
    const existing = await this.getActivity(id);
    if (!existing || existing.deletedAt) return null;
    await this.pool.query("UPDATE activities SET rating = $1, updated_at = $2 WHERE id = $3", [
      rating,
      new Date().toISOString(),
      id,
    ]);
    return this.getActivity(id);
  }

  async setActivityCategories(id: string, categoryNames: string[]): Promise<Activity | null> {
    await this.initialized;
    const existing = await this.getActivity(id);
    if (!existing || existing.deletedAt) return null;
    await this.pool.query("DELETE FROM activity_categories WHERE activity_id = $1", [id]);
    if (categoryNames.length > 0) {
      await this.linkCategories(id, categoryNames);
    }
    await this.pool.query("UPDATE activities SET updated_at = $1 WHERE id = $2", [
      new Date().toISOString(),
      id,
    ]);
    return this.getActivity(id);
  }

  private async insertAttachment(
    activityId: string,
    att: { dataUrl: string; name?: string | null }
  ): Promise<void> {
    await this.pool.query(
      "INSERT INTO activity_attachments (id, activity_id, data_url, name, created_at) VALUES ($1, $2, $3, $4, $5)",
      [uuidv4(), activityId, att.dataUrl, att.name ?? null, new Date().toISOString()]
    );
  }

  async addAttachment(
    activityId: string,
    data: { dataUrl: string; name?: string | null }
  ): Promise<Activity | null> {
    await this.initialized;
    const existing = await this.getActivity(activityId);
    if (!existing || existing.deletedAt) return null;
    await this.insertAttachment(activityId, data);
    await this.pool.query("UPDATE activities SET updated_at = $1 WHERE id = $2", [
      new Date().toISOString(),
      activityId,
    ]);
    return this.getActivity(activityId);
  }

  async deleteAttachment(activityId: string, attachmentId: string): Promise<Activity | null> {
    await this.initialized;
    const existing = await this.getActivity(activityId);
    if (!existing || existing.deletedAt) return null;
    await this.pool.query("DELETE FROM activity_attachments WHERE id = $1 AND activity_id = $2", [
      attachmentId,
      activityId,
    ]);
    await this.pool.query("UPDATE activities SET updated_at = $1 WHERE id = $2", [
      new Date().toISOString(),
      activityId,
    ]);
    return this.getActivity(activityId);
  }

  private async linkCategories(activityId: string, names: string[]): Promise<void> {
    for (const rawName of names) {
      const name = rawName.trim();
      if (!name) continue;
      const categoryId = await this.ensureCategory(name);
      await this.pool.query(
        "INSERT INTO activity_categories (activity_id, category_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [activityId, categoryId]
      );
    }
  }

  private async ensureCategory(name: string, isOutdoor = false): Promise<string> {
    const existing = await this.pool.query("SELECT id FROM categories WHERE name ILIKE $1", [name]);
    if (existing.rows.length > 0) return existing.rows[0].id as string;
    const id = uuidv4();
    await this.pool.query(
      "INSERT INTO categories (id, name, is_outdoor) VALUES ($1, $2, $3) ON CONFLICT (name) DO NOTHING",
      [id, name, isOutdoor ? 1 : 0]
    );
    const inserted = await this.pool.query("SELECT id FROM categories WHERE name ILIKE $1", [name]);
    return inserted.rows[0].id as string;
  }

  async getCategories(): Promise<Category[]> {
    await this.initialized;
    const result = await this.pool.query("SELECT * FROM categories ORDER BY name ASC");
    return result.rows.map((row) => ({
      id: row.id as string,
      name: row.name as string,
      isOutdoor: Boolean(Number(row.is_outdoor)),
    }));
  }

  async createCategory(name: string, isOutdoor = false): Promise<Category> {
    await this.initialized;
    const id = await this.ensureCategory(name.trim(), isOutdoor);
    const result = await this.pool.query("SELECT * FROM categories WHERE id = $1", [id]);
    const row = result.rows[0];
    return {
      id: row.id as string,
      name: row.name as string,
      isOutdoor: Boolean(Number(row.is_outdoor)),
    };
  }

  async deleteCategory(id: string): Promise<boolean> {
    await this.initialized;
    const existing = await this.pool.query("SELECT id FROM categories WHERE id = $1", [id]);
    if (existing.rows.length === 0) return false;
    await this.pool.query("DELETE FROM activity_categories WHERE category_id = $1", [id]);
    await this.pool.query("DELETE FROM categories WHERE id = $1", [id]);
    return true;
  }

  async getCalendarFeedToken(): Promise<string> {
    await this.initialized;
    const result = await this.pool.query("SELECT * FROM app_settings LIMIT 1");
    if (result.rows.length > 0) return result.rows[0].calendar_feed_token as string;

    const token = process.env.CALENDAR_FEED_TOKEN || uuidv4();
    await this.pool.query(
      "INSERT INTO app_settings (id, calendar_feed_token) VALUES ($1, $2)",
      ["default", token]
    );
    return token;
  }

  async getDatedActivities(): Promise<Activity[]> {
    await this.initialized;
    const result = await this.pool.query(
      "SELECT * FROM activities WHERE deleted_at IS NULL AND date IS NOT NULL ORDER BY date ASC"
    );
    return this.mapActivities(result.rows);
  }

  async getActivityHistoryForAI(): Promise<ActivityHistoryItem[]> {
    await this.initialized;
    const result = await this.pool.query(
      "SELECT * FROM activities WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 100"
    );
    const rows = result.rows as Record<string, unknown>[];
    const catMap = await this.categoriesForActivities(rows.map((r) => r.id as string));
    return rows.map((row) => ({
      title: row.title as string,
      notes: (row.notes as string) ?? null,
      date: (row.date as string) ?? null,
      location: (row.location as string) ?? null,
      rating: row.rating != null ? Number(row.rating) : null,
      categories: catMap.get(row.id as string) ?? [],
      completed: Boolean(Number(row.completed)),
    }));
  }

  async getSuggestions(status?: SuggestionStatus): Promise<Suggestion[]> {
    await this.initialized;
    const result = status
      ? await this.pool.query("SELECT * FROM suggestions WHERE status = $1 ORDER BY created_at DESC", [status])
      : await this.pool.query("SELECT * FROM suggestions ORDER BY created_at DESC");
    return result.rows.map((row) => this.mapSuggestion(row));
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
    await this.pool.query(
      `INSERT INTO suggestions (id, title, notes, location, suggested_date, window_start, window_end, reason, categories, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending', $10)`,
      [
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
      ]
    );
    return (await this.getSuggestion(id))!;
  }

  async getSuggestion(id: string): Promise<Suggestion | null> {
    await this.initialized;
    const result = await this.pool.query("SELECT * FROM suggestions WHERE id = $1", [id]);
    if (result.rows.length === 0) return null;
    return this.mapSuggestion(result.rows[0]);
  }

  async updateSuggestionStatus(id: string, status: SuggestionStatus): Promise<Suggestion | null> {
    await this.initialized;
    const existing = await this.getSuggestion(id);
    if (!existing) return null;
    await this.pool.query("UPDATE suggestions SET status = $1 WHERE id = $2", [status, id]);
    return this.getSuggestion(id);
  }

  async clearPendingSuggestions(): Promise<void> {
    await this.initialized;
    await this.pool.query("DELETE FROM suggestions WHERE status = 'pending'");
  }

  async markSuggestionsViewed(): Promise<void> {
    await this.initialized;
    await this.pool.query(
      "UPDATE suggestions SET viewed_at = $1 WHERE status = 'pending' AND viewed_at IS NULL",
      [new Date().toISOString()]
    );
  }

  async countUnviewedPending(): Promise<number> {
    await this.initialized;
    const result = await this.pool.query(
      "SELECT COUNT(*)::int AS count FROM suggestions WHERE status = 'pending' AND viewed_at IS NULL"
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
      completed: Boolean(Number(row.completed)),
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
