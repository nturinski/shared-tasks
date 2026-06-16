import { Pool } from "pg";
import { DefaultAzureCredential } from "@azure/identity";
import { v4 as uuidv4 } from "uuid";
import type { Activity } from "@shared-tasks/shared";
import type { IDatabaseService } from "./interfaces/database.js";

// Microsoft Entra scope for Azure Database for PostgreSQL flexible server.
const AAD_SCOPE = "https://ossrdbms-aad.database.windows.net/.default";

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
      CREATE TABLE IF NOT EXISTS app_settings (
        id TEXT PRIMARY KEY,
        calendar_feed_token TEXT NOT NULL
      );
    `);
  }

  async getActivities(): Promise<Activity[]> {
    await this.initialized;
    const result = await this.pool.query(
      "SELECT * FROM activities WHERE deleted_at IS NULL ORDER BY created_at DESC"
    );
    return result.rows.map(this.mapRow);
  }

  async getActivity(id: string): Promise<Activity | null> {
    await this.initialized;
    const result = await this.pool.query("SELECT * FROM activities WHERE id = $1", [id]);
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
    await this.pool.query(
      `INSERT INTO activities (id, title, notes, date, created_by, created_at, updated_at, completed)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 0)`,
      [id, data.title, data.notes ?? null, data.date ?? null, data.createdBy ?? null, now, now]
    );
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

    const sets: string[] = ["updated_at = $1"];
    const args: (string | null)[] = [new Date().toISOString()];
    let i = 2;

    if (data.title !== undefined) { sets.push(`title = $${i++}`); args.push(data.title); }
    if (data.notes !== undefined) { sets.push(`notes = $${i++}`); args.push(data.notes); }
    if (data.date !== undefined) { sets.push(`date = $${i++}`); args.push(data.date); }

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
