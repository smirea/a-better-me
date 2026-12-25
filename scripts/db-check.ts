/**
 * Runs production A Better Me space migrations (fresh + upgraded) and asserts `EXPLAIN QUERY PLAN` uses selective
 * indexes without table scans or temp sorts on hot server queries.
 */
import { bunSqlite } from "sync-engine/bun-sqlite";
import { createSpace, type SqlDriver, type SqlValue } from "sync-engine/core";
import { ABM_SERVER_MIGRATION } from "../server/src/db-migration";
import { ON_DAYS } from "../server/src/agent/nutrition";
import { EATEN } from "../server/src/food/find";
import { changesAsked, HISTORY } from "../server/src/food/history";
import { FIRST } from "../server/src/food/keeper";
import { ADDS } from "../server/src/food/lookup";
import { EATS, SCANNED, VERSIONS_OF } from "../server/src/food/reader";
import { schema } from "../shared/db/schema";

type QueryCheck = {
  name: string;
  sql: string;
  params?: SqlValue[];
  mustInclude: RegExp[];
  forbid?: RegExp[];
};

const FORBID_DEFAULT = [/\bSCAN\b/i, /\bUSE TEMP B-TREE\b/i];

function checkPlans(driver: SqlDriver, label: string, checks: QueryCheck[]) {
  const failures: string[] = [];
  for (const check of checks) {
    const plan = driver
      .exec(`EXPLAIN QUERY PLAN ${check.sql}`, check.params ?? [])
      .map((row) => String(row.detail))
      .join(" | ");
    for (const pattern of check.forbid ?? FORBID_DEFAULT) {
      if (pattern.test(plan)) {
        failures.push(`[${label}] ${check.name}: forbidden ${pattern} in plan "${plan}"\n  SQL: ${check.sql}`);
      }
    }
    for (const pattern of check.mustInclude) {
      if (!pattern.test(plan)) {
        failures.push(`[${label}] ${check.name}: missing ${pattern} in plan "${plan}"\n  SQL: ${check.sql}`);
      }
    }
  }
  if (failures.length) throw new Error(`db:check failed:\n${failures.join("\n")}`);
}

const HOT_QUERIES: QueryCheck[] = [
  {
    name: "rows by id, many at once",
    sql: "SELECT id, food_id, contents FROM food_versions WHERE id IN (SELECT value FROM json_each(?))",
    params: ['["a"]'],
    mustInclude: [/SEARCH food_versions USING PRIMARY KEY/i],
    forbid: [/SCAN food_versions/i],
  },
  {
    name: "the versions of foods",
    sql: `SELECT id, food_id AS foodId FROM food_versions WHERE ${VERSIONS_OF}`,
    params: ['["usda-1"]'],
    mustInclude: [/SEARCH food_versions USING COVERING INDEX idx_food_versions_food/i],
    forbid: [/SCAN food_versions/i],
  },
  {
    name: "a part of the food lookup",
    sql: "SELECT value FROM _food_lookup WHERE part = ?",
    params: ["foods"],
    mustInclude: [/SEARCH _food_lookup USING PRIMARY KEY/i],
  },
  {
    name: "the packages of a food",
    sql: "SELECT id FROM food_products WHERE food_id = ?",
    params: ["usda-1"],
    mustInclude: [/SEARCH food_products USING COVERING INDEX idx_food_products_food/i],
  },
  {
    name: "entries of versions",
    sql: `SELECT id, day, portion FROM food_entries WHERE ${EATS}`,
    params: ['["a"]'],
    mustInclude: [/SEARCH food_entries USING INDEX idx_food_entries_version/i],
    forbid: [/SCAN food_entries/i],
  },
  {
    name: "entries of packages",
    sql: `SELECT id, day, portion FROM food_entries WHERE ${SCANNED}`,
    params: ['["a"]'],
    mustInclude: [/SEARCH food_entries USING INDEX idx_food_entries_product/i],
    forbid: [/SCAN food_entries/i],
  },
  {
    name: "entries with changes",
    sql: `SELECT id, day, portion FROM food_entries WHERE ${ADDS}`,
    mustInclude: [/SCAN food_entries USING INDEX idx_food_entries_changed/i],
    forbid: [/\bUSE TEMP B-TREE\b/i],
  },
  {
    name: "how often versions were eaten",
    sql: EATEN.times,
    params: ['["a"]'],
    mustInclude: [/SEARCH food_entries USING (COVERING )?INDEX idx_food_entries_version/i],
    forbid: [/SCAN food_entries/i],
  },
  {
    name: "when versions were eaten last",
    sql: EATEN.last,
    params: ['["a"]'],
    mustInclude: [/SEARCH food_entries USING (COVERING )?INDEX idx_food_entries_version/i],
    forbid: [/SCAN food_entries/i, /\bUSE TEMP B-TREE\b/i],
  },
  {
    name: "the newest food changes",
    sql: changesAsked({ limit: 50 })[0],
    params: [100, 50],
    mustInclude: [/SEARCH _food_changes USING PRIMARY KEY/i],
  },
  {
    name: "a food's changes",
    sql: changesAsked({ foodId: "usda-1", limit: 50 })[0],
    params: ["usda-1", 100, 50],
    mustInclude: [/SEARCH _food_changes USING COVERING INDEX idx_food_changes_food/i],
  },
  {
    name: "an entry's changes",
    sql: changesAsked({ entryId: "entry", limit: 50 })[0],
    params: ["entry", 100, 50],
    mustInclude: [/SEARCH _food_changes USING COVERING INDEX idx_food_changes_row/i],
  },
  {
    name: "someone's food changes in a range of days",
    sql: changesAsked({ by: "app", from: "2026-12-01", to: "2026-12-08", limit: 50 })[0],
    params: ["app", "2026-12-01", "2026-12-08", 100, 50],
    mustInclude: [/SEARCH _food_changes USING PRIMARY KEY \(change>\? AND change<\?\)/i],
    // The subquery that finds where the range starts walks the key from its newest end.
    forbid: [/\bUSE TEMP B-TREE\b/i],
  },
  {
    name: "what this change wrote about a row already",
    sql: FIRST,
    params: [1, "foods", "usda-1"],
    mustInclude: [/SEARCH _food_changes USING PRIMARY KEY/i],
  },
  {
    name: "the rows of some food changes",
    sql: HISTORY.rows,
    params: ["[1]"],
    mustInclude: [/SEARCH _food_changes USING PRIMARY KEY/i],
    forbid: [/SCAN _food_changes/i],
  },
  {
    name: "what changed a food row since",
    sql: HISTORY.since,
    params: ["foods", "usda-1", 1],
    mustInclude: [/SEARCH _food_changes USING INDEX idx_food_changes_row/i],
  },
  {
    name: "bot token lookup by hash",
    sql: "SELECT * FROM api_tokens WHERE token_hash = ?",
    params: ["abc"],
    mustInclude: [/SEARCH api_tokens USING INDEX idx_api_tokens_hash/i],
  },
  {
    name: "latest weigh-in top-1",
    sql: "SELECT * FROM body_weights ORDER BY measured_at DESC LIMIT 1",
    mustInclude: [/SCAN body_weights USING INDEX idx_body_weights_measured_at/i],
    forbid: [/\bUSE TEMP B-TREE\b/i],
  },
  {
    name: "a place's visits",
    sql: "SELECT * FROM food_entries WHERE place_id = ?",
    params: ["5e6f7a8b-9c0d-4e1f-a2b3-c4d5e6f7a8b9"],
    mustInclude: [/SEARCH food_entries USING INDEX idx_food_entries_place_day/i],
  },
  {
    name: "every place's visit days",
    sql: "SELECT place_id AS id, day FROM food_entries WHERE place_id IS NOT NULL ORDER BY place_id, day",
    mustInclude: [/USING COVERING INDEX idx_food_entries_place_day/i],
    forbid: [/\bUSE TEMP B-TREE\b/i],
  },
  {
    name: "every place's menu food count",
    sql: "SELECT place_id AS id, COUNT(*) AS n FROM foods WHERE place_id IS NOT NULL AND archived = 0 GROUP BY place_id",
    mustInclude: [/USING INDEX idx_foods_place/i],
    forbid: [/\bUSE TEMP B-TREE\b/i],
  },
  {
    name: "a place's menu foods",
    sql: "SELECT * FROM foods WHERE place_id = ?",
    params: ["5e6f7a8b-9c0d-4e1f-a2b3-c4d5e6f7a8b9"],
    mustInclude: [/SEARCH foods USING INDEX idx_foods_place/i],
  },
  {
    name: "food entries for single day",
    sql: "SELECT * FROM food_entries WHERE day = ?",
    params: ["2026-12-06"],
    mustInclude: [/SEARCH food_entries USING INDEX idx_food_entries_day/i],
  },
  {
    name: "food entries of some days",
    sql: `SELECT id, day, portion FROM food_entries WHERE ${ON_DAYS}`,
    params: ['["2026-12-06"]'],
    mustInclude: [/SEARCH food_entries USING INDEX idx_food_entries_day/i],
    forbid: [/SCAN food_entries/i],
  },
  {
    name: "last food log day top-1",
    sql: "SELECT day FROM food_entries ORDER BY day DESC LIMIT 1",
    mustInclude: [/SCAN food_entries USING COVERING INDEX idx_food_entries_day/i],
    forbid: [/\bUSE TEMP B-TREE\b/i],
  },
  {
    name: "in-progress workout session lookup",
    sql: "SELECT * FROM workout_sessions WHERE ended_at IS NULL LIMIT 1",
    mustInclude: [/SCAN workout_sessions USING INDEX idx_workout_sessions_in_progress/i],
    forbid: [/\bUSE TEMP B-TREE\b/i],
  },
  {
    name: "last finished workout session top-1",
    sql: "SELECT * FROM workout_sessions WHERE ended_at IS NOT NULL ORDER BY started_at DESC LIMIT 1",
    mustInclude: [/SCAN workout_sessions USING INDEX idx_workout_sessions_finished_started/i],
    forbid: [/\bUSE TEMP B-TREE\b/i],
  },
  {
    name: "active program top-1",
    sql: "SELECT * FROM programs WHERE active = 1 ORDER BY updated_at DESC LIMIT 1",
    mustInclude: [/SCAN programs USING INDEX idx_programs_active_updated/i],
    forbid: [/\bUSE TEMP B-TREE\b/i],
  },
  {
    name: "default gym top-1",
    sql: "SELECT * FROM gym_profiles WHERE is_default = 1 ORDER BY updated_at DESC LIMIT 1",
    mustInclude: [/SCAN gym_profiles USING INDEX idx_gym_profiles_default_updated/i],
    forbid: [/\bUSE TEMP B-TREE\b/i],
  },
  {
    name: "program sessions lookup",
    sql: "SELECT * FROM workout_sessions WHERE program_id = ?",
    params: ["prog-1"],
    mustInclude: [/SEARCH workout_sessions USING INDEX idx_workout_sessions_program_id/i],
  },
  {
    name: "program templates lookup",
    sql: "SELECT * FROM workout_templates WHERE program_id = ?",
    params: ["prog-1"],
    mustInclude: [/SEARCH workout_templates USING INDEX idx_workout_templates_program_id/i],
  },
  {
    name: "steps metrics lookup",
    sql: "SELECT * FROM body_metrics WHERE kind = ?",
    params: ["steps"],
    mustInclude: [/SEARCH body_metrics USING INDEX idx_body_metrics_kind_day/i],
  },
  {
    name: "whoop activities by day range",
    sql: "SELECT * FROM whoop_activities WHERE day >= ? AND day <= ? ORDER BY day ASC, started_at ASC",
    params: ["2026-12-14", "2026-12-21"],
    mustInclude: [/SEARCH whoop_activities USING INDEX idx_whoop_activities_day/i],
  },
  {
    name: "whoop activities newest first",
    sql: "SELECT * FROM whoop_activities ORDER BY started_at DESC, id LIMIT 50",
    mustInclude: [/SCAN whoop_activities USING INDEX idx_whoop_activities_started/i],
    forbid: [/\bUSE TEMP B-TREE\b/i],
  },
  {
    name: "whoop 6s heart rate lookup by UTC day",
    sql: "SELECT day, runs FROM _whoop_hr_6s WHERE day IN (?, ?) ORDER BY day",
    params: ["2026-12-20", "2026-12-21"],
    mustInclude: [/SEARCH _whoop_hr_6s USING INDEX sqlite_autoindex__whoop_hr_6s_1/i],
  },
  {
    name: "blood glucose days by range newest first",
    sql: "SELECT * FROM health_glucose_days WHERE id >= ? AND id <= ? ORDER BY id DESC LIMIT 30",
    params: ["2026-12-01", "2026-12-23"],
    mustInclude: [/SEARCH health_glucose_days USING PRIMARY KEY/i],
    forbid: [/\bUSE TEMP B-TREE\b/i],
  },
];

// Fresh database
{
  const driver = bunSqlite(":memory:");
  const space = createSpace(driver, schema, { serverMigration: ABM_SERVER_MIGRATION });
  space.migrate();
  space.migrate();
  checkPlans(driver, "fresh", HOT_QUERIES);
}

// Upgraded database
{
  const driver = bunSqlite(":memory:");
  createSpace(driver, schema).migrate();
  const upgraded = createSpace(driver, schema, { serverMigration: ABM_SERVER_MIGRATION });
  upgraded.migrate();
  checkPlans(driver, "upgraded", HOT_QUERIES);
}

console.log(`db:check passed (${HOT_QUERIES.length} hot queries verified on fresh and upgraded databases)`);
