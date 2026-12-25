import type { ServerMigration } from "sync-engine/core";
import { LOOKUP_FORMAT } from "./food/lookup";

/** What food versions replaced (`docs/decisions/sync.md`, "Schema changes are additive"). */
const REPLACED = {
  tables: ["recipes", "food_log_notes", "food_short_names"],
  columns: {
    foods: ["source", "barcode", "nutrition", "store", "replaces", "ingredients"],
    food_entries: ["food", "serving", "alterations", "linked_id"],
    food_favorites: ["food", "serving", "alterations"],
  },
};

/**
 * Server-only tables and hot-query indexes owned by A Better Me and gated by `space.migrate()`'s
 * `_meta['server_schema']` fingerprint so cold wakes cost one primary-key lookup.
 */
export const ABM_SERVER_MIGRATION: ServerMigration = {
  descriptor: `abm-server-v8-lookup-${LOOKUP_FORMAT}`,
  apply(driver) {
    driver.exec("CREATE INDEX IF NOT EXISTS idx_health_symptoms_started ON health_symptoms (started_at DESC, id)");
    // SQLite drops no column an index names.
    driver.exec("DROP INDEX IF EXISTS idx_food_entries_linked");
    for (const table of REPLACED.tables) driver.exec(`DROP TABLE IF EXISTS ${table}`);
    for (const [table, columns] of Object.entries(REPLACED.columns)) {
      const present = new Set(driver.exec(`PRAGMA table_info(${table})`).map((column) => column.name));
      for (const column of columns.filter((name) => present.has(name))) driver.exec(`ALTER TABLE ${table} DROP COLUMN ${column}`);
    }
    driver.exec(
      "CREATE TABLE IF NOT EXISTS _whoop_state (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
    );
    driver.exec(
      "CREATE TABLE IF NOT EXISTS _whoop_hr_6s (day TEXT PRIMARY KEY, runs TEXT NOT NULL, sample_count INTEGER NOT NULL DEFAULT 0, settled INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL)",
    );
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_whoop_activities_day ON whoop_activities (day, started_at)",
    );
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_whoop_activities_started ON whoop_activities (started_at DESC, id)",
    );
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_body_weights_measured_at ON body_weights (measured_at)",
    );
    driver.exec("CREATE INDEX IF NOT EXISTS idx_food_entries_day ON food_entries (day)");
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_food_entries_place_day ON food_entries (place_id, day) WHERE place_id IS NOT NULL",
    );
    // What eats a version, how often, and when last: the queries spell the expressions exactly like this
    // (`food/reader.ts`). Only entries with a version are in it, so making it writes nothing for the ones without.
    driver.exec("DROP INDEX IF EXISTS idx_food_entries_version");
    driver.exec(
      "CREATE INDEX idx_food_entries_version ON food_entries (json_extract(portion, '$.version'), updated_at, day, minute, created_at, id) WHERE json_extract(portion, '$.version') IS NOT NULL",
    );
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_food_entries_product ON food_entries (json_extract(portion, '$.product')) WHERE json_extract(portion, '$.product') IS NOT NULL",
    );
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_food_entries_changed ON food_entries (id) WHERE json_extract(portion, '$.changes') IS NOT NULL",
    );
    driver.exec("CREATE INDEX IF NOT EXISTS idx_food_versions_food ON food_versions (food_id)");
    driver.exec("DROP INDEX IF EXISTS idx_food_versions_made");
    // What finding a food takes of every row, in one row a part (`food/lookup.ts`). Emptied here, so it is made again
    // after a deploy that changed `LOOKUP_FORMAT`.
    driver.exec("CREATE TABLE IF NOT EXISTS _food_lookup (part TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID");
    driver.exec("DELETE FROM _food_lookup");
    driver.exec("CREATE INDEX IF NOT EXISTS idx_food_products_food ON food_products (food_id)");
    // Every change to the food tables, one `change` a request (`food/keeper.ts`). `before` and `after` hold the columns
    // that changed as they are stored: no `before` made the row, no `after` deleted it.
    driver.exec(
      `CREATE TABLE IF NOT EXISTS _food_changes (change INTEGER NOT NULL, "table" TEXT NOT NULL, id TEXT NOT NULL, food_id TEXT, at TEXT NOT NULL, author TEXT NOT NULL, reason TEXT, before TEXT, after TEXT, PRIMARY KEY (change, "table", id)) WITHOUT ROWID`,
    );
    driver.exec('CREATE INDEX IF NOT EXISTS idx_food_changes_row ON _food_changes ("table", id, change)');
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_food_changes_food ON _food_changes (food_id, change) WHERE food_id IS NOT NULL",
    );
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_foods_place ON foods (place_id) WHERE place_id IS NOT NULL",
    );
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_workout_sessions_finished_started ON workout_sessions (started_at DESC) WHERE ended_at IS NOT NULL",
    );
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_workout_sessions_in_progress ON workout_sessions (id) WHERE ended_at IS NULL",
    );
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_workout_sessions_program_id ON workout_sessions (program_id)",
    );
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_workout_templates_program_id ON workout_templates (program_id)",
    );
    driver.exec("CREATE INDEX IF NOT EXISTS idx_api_tokens_hash ON api_tokens (token_hash)");
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_programs_active_updated ON programs (updated_at DESC) WHERE active = 1",
    );
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_gym_profiles_default_updated ON gym_profiles (updated_at DESC) WHERE is_default = 1",
    );
    driver.exec(
      "CREATE INDEX IF NOT EXISTS idx_body_metrics_kind_day ON body_metrics (kind, day)",
    );
  },
};
