import type { IDatabaseService } from "./interfaces/database.js";
import { loadConfig } from "./config.js";

let databaseService: IDatabaseService | null = null;

/**
 * Returns the configured database service.
 *
 * The provider is selected by the `DATABASE_PROVIDER` env var:
 *  - `postgres` → Azure Database for PostgreSQL flexible server (passwordless)
 *  - anything else (default) → local SQLite via libSQL
 *
 * Providers are imported lazily so the native `@libsql/client` dependency is
 * never loaded in environments that use PostgreSQL (e.g. Azure).
 */
export async function getDatabase(): Promise<IDatabaseService> {
  if (databaseService) return databaseService;

  const provider = (process.env.DATABASE_PROVIDER ?? "sqlite").toLowerCase();

  if (provider === "postgres") {
    const { PostgresDatabaseService } = await import("./database.postgres.js");
    databaseService = new PostgresDatabaseService();
  } else {
    const { SqliteDatabaseService } = await import("./database.js");
    databaseService = new SqliteDatabaseService(loadConfig().databaseUrl);
  }

  return databaseService;
}
