import { createClient, type Client } from "@libsql/client";
import { v4 as uuidv4 } from "uuid";
import type { Activity } from "@shared-tasks/shared";
import type { IDatabaseService } from "./interfaces/database.js";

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
        created_by TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        completed INTEGER NOT NULL DEFAULT 0,
        completed_by TEXT,
        completed_at TEXT,
        deleted_at TEXT
      );
      CREATE TABLE IF NOT EXISTS app_settings (
        id TEXT PRIMARY KEY,
        calendar_feed_token TEXT NOT NULL
      );
    `);
  }

  async getActivities(): Promise<Activity[]> {
    await this.initialized;
    const result = await this.client.execute(
      "SELECT * FROM activities WHERE deleted_at IS NULL ORDER BY created_at DESC"
    );
    return result.rows.map(this.mapRow);
  }

  async getActivity(id: string): Promise<Activity | null> {
    await this.initialized;
    const result = await this.client.execute({
      sql: "SELECT * FROM activities WHERE id = ?",
      args: [id],
    });
    if (result.rows.length === 0) return null;
    return this.mapRow(result.rows[0]);
  }

  async createActivity(data: {
    title: string;
    notes?: string | null;
    date?: string | null;
    createdBy?: string | null;
  }): Promise<Activity> {
    await this.initialized;
    const id = uuidv4();
    const now = new Date().toISOString();
    await this.client.execute({
      sql: `INSERT INTO activities (id, title, notes, date, created_by, created_at, updated_at, completed)
            VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      args: [id, data.title, data.notes ?? null, data.date ?? null, data.createdBy ?? null, now, now],
    });
    return (await this.getActivity(id))!;
  }

  async updateActivity(id: string, data: {
    title?: string;
    notes?: string | null;
    date?: string | null;
  }): Promise<Activity | null> {
    await this.initialized;
    const existing = await this.getActivity(id);
    if (!existing || existing.deletedAt) return null;

    const sets: string[] = ["updated_at = ?"];
    const args: (string | null)[] = [new Date().toISOString()];

    if (data.title !== undefined) { sets.push("title = ?"); args.push(data.title); }
    if (data.notes !== undefined) { sets.push("notes = ?"); args.push(data.notes); }
    if (data.date !== undefined) { sets.push("date = ?"); args.push(data.date); }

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
    return result.rows.map(this.mapRow);
  }

  private mapRow(row: Record<string, unknown>): Activity {
    return {
      id: row.id as string,
      title: row.title as string,
      notes: (row.notes as string) ?? null,
      date: (row.date as string) ?? null,
      createdBy: (row.created_by as string) ?? null,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
      completed: Boolean(row.completed),
      completedBy: (row.completed_by as string) ?? null,
      completedAt: (row.completed_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
    };
  }
}
