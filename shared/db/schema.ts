import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { defineSchema } from "sync-engine/core";
import { z } from "zod";

/**
 * The synced tables, one SQLite schema that the server's space and every device run as the same DDL. Each table
 * mirrors a Swift model in `app-ios/Sources/App/Workouts/Model/` or `Nutrition/Model/`: ids are client-made, ordered
 * trees stay one JSON column, instants are ISO 8601 UTC text with milliseconds, and a calendar day (the nutrition log's
 * unit) is `YYYY-MM-DD` text. A column default is what a put that leaves the column out gets, so every column added
 * later needs a default or must be nullable.
 */

const json = (name: string) => text(name, { mode: "json" });
const bool = (name: string) => integer(name, { mode: "boolean" });

export const SETTINGS_ID = "settings";
export const WEIGHT_UNITS = ["kg", "lb"] as const;
/** `healthkit` rows mirror Apple Health: the phone copies them in, rewrites them when Health changes, and deletes them when Health drops them. */
export const BODY_SOURCES = ["manual", "healthkit"] as const;
/**
 * `plain` is the generic food many packages can be (eggs, olive oil). `product` is one brand's own food, whose label
 * agrees with no plain one. `dish` is cooked and sold ready to eat, and never merges with a plain food. `recipe` is made
 * of components. `quick_add` is typed numbers, which search and the library skip.
 */
export const FOOD_KINDS = ["plain", "product", "dish", "recipe", "quick_add"] as const;
/** Where a version's numbers are from. `published` is a restaurant's or store's own nutrition, `owner` typed by hand. */
export const FOOD_VERSION_SOURCES = [
  "label",
  "published",
  "usda",
  "open_food_facts",
  "owner",
  "estimate",
  "macrofactor",
] as const;
export const PLACE_KINDS = [
  "restaurant",
  "cafe",
  "fast_food",
  "food_truck",
  "market",
  "bakery",
  "bar",
  "cafeteria",
  "home",
  "other",
] as const;
export const DAY_STATUSES = ["none", "complete", "partial", "fasted"] as const;
export const SUPPLEMENT_TIMINGS = ["morning", "afternoon", "evening"] as const;
export const SUPPLEMENT_DOSE_STATUSES = ["taken", "skipped", "planned"] as const;
export const NOTE_COLORS = ["red", "blue", "green", "yellow", "purple"] as const;
export const BODY_METRIC_KINDS = [
  "visual_body_fat",
  "steps",
  "flights_climbed",
  "walking_distance",
  "neck",
  "shoulders",
  "bust",
  "chest",
  "waist",
  "hips",
  "left_bicep",
  "right_bicep",
  "left_forearm",
  "right_forearm",
  "left_wrist",
  "right_wrist",
  "left_thigh",
  "right_thigh",
  "left_calf",
  "right_calf",
  "left_ankle",
  "right_ankle",
] as const;
export const TRAINING_TYPES = ["none", "lifting", "cardio", "cardio_lifting"] as const;
export const PLAN_KINDS = ["setup", "check_in", "edit"] as const;
export const GOAL_KINDS = ["lose", "maintain", "gain"] as const;
export const PROGRAM_STYLES = ["coached", "collaborative", "manual"] as const;
export const DIET_STYLES = ["balanced", "low_fat", "low_carb", "keto"] as const;
export const PROTEIN_LEVELS = ["low", "moderate", "high", "extra_high"] as const;
export const CALORIE_FLOORS = ["standard", "low", "ignored"] as const;
export const NUTRIENT_GOAL_MODES = ["auto", "custom", "none"] as const;

const workoutTemplates = sqliteTable("workout_templates", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  notes: text("notes").notNull().default(""),
  /** `[WorkoutBlock]`, the ordered block tree a session copies when it starts from this template. */
  blocks: json("blocks").notNull().default([]),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  /** The program this template is a day of. Not a foreign key, like `template_id`. */
  programId: text("program_id"),
  gymId: text("gym_id"),
  archived: bool("archived").notNull().default(false),
});

const workoutSessions = sqliteTable("workout_sessions", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  /** The template it started from. Not a foreign key: deleting a template keeps its history. */
  templateId: text("template_id"),
  startedAt: text("started_at").notNull(),
  /** Null while the workout is in progress. */
  endedAt: text("ended_at"),
  notes: text("notes").notNull().default(""),
  blocks: json("blocks").notNull().default([]),
  programId: text("program_id"),
  /** `ProgramDay.id` inside the program's `days`. */
  programDayId: text("program_day_id"),
  cycle: integer("cycle"),
  gymId: text("gym_id"),
  pausedSeconds: integer("paused_seconds").notNull().default(0),
  /** What the workout recorded in Apple Health (`WorkoutHealthSummary`), null until it is saved there. */
  health: json("health"),
});

export const customExercises = sqliteTable("custom_exercises", {
  id: text("id").primaryKey(),
  /** The whole `Exercise`, as the app encodes it. */
  exercise: json("exercise").notNull(),
  isArchived: bool("is_archived").notNull().default(false),
});

/** Keyed by the exercise's ID, so two devices editing one exercise's settings offline converge on one row. */
export const exerciseSettings = sqliteTable("exercise_settings", {
  id: text("id").primaryKey(),
  pinnedNote: text("pinned_note").notNull().default(""),
  restSeconds: integer("rest_seconds"),
  doNotRecommend: bool("do_not_recommend").notNull().default(false),
  /** `ExerciseOverrides`: every key optional, `{}` is all defaults. */
  overrides: json("overrides").notNull().default({}),
});

/** One row with the id `settings`. The rest defaults are `RestCategory.defaultSeconds`. */
export const settings = sqliteTable("settings", {
  id: text("id").primaryKey(),
  weightUnit: text("weight_unit", { enum: WEIGHT_UNITS }).notNull().default("kg"),
  restCompoundUpper: integer("rest_compound_upper").notNull().default(120),
  restCompoundLower: integer("rest_compound_lower").notNull().default(180),
  restUpperIsolation: integer("rest_upper_isolation").notNull().default(90),
  restLowerIsolation: integer("rest_lower_isolation").notNull().default(90),
  restCore: integer("rest_core").notNull().default(60),
  /** `WorkoutSettings`, `ProfileSettings`, `DashboardLayout`, `ShortcutsLayout`: each rewritten whole by the app. */
  workout: json("workout").notNull().default({}),
  profile: json("profile").notNull().default({}),
  dashboard: json("dashboard").notNull().default({}),
  shortcuts: json("shortcuts").notNull().default({}),
  /** `NutritionSettings`, rewritten whole by the app like the four above. */
  nutrition: json("nutrition").notNull().default({}),
});

export const programs = sqliteTable("programs", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  color: text("color").notNull(),
  icon: text("icon").notNull(),
  cycles: integer("cycles").notNull(),
  currentCycle: integer("current_cycle").notNull().default(1),
  /** At most one program is meant to be active. The app keeps it so (`LocalStore.activate`); no index enforces it. */
  active: bool("active").notNull().default(false),
  archived: bool("archived").notNull().default(false),
  config: json("config").notNull().default({}),
  /** `[ProgramDay]`, in cycle order: `{ id, templateID? }`, a rest day without `templateID`. */
  days: json("days").notNull().default([]),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

const gymProfiles = sqliteTable("gym_profiles", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  icon: text("icon").notNull(),
  isDefault: bool("is_default").notNull().default(false),
  /** `{ [equipmentId]: GymEquipment }`, the selected items and their weight overrides. */
  equipment: json("equipment").notNull().default({}),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** A weigh-in. A `healthkit` row's id is its Health sample's UUID, so copying a sample again changes nothing. */
export const bodyWeights = sqliteTable("body_weights", {
  id: text("id").primaryKey(),
  measuredAt: text("measured_at").notNull(),
  weightKg: real("weight_kg").notNull(),
  source: text("source", { enum: BODY_SOURCES }).notNull().default("manual"),
  /** The scale's body fat percent, entered with the weight. */
  bodyFatPercent: real("body_fat_percent"),
});

/**
 * A bot token for the agent API (`/api`), made and revoked on a device. Only the SHA-256 of the token syncs, so the
 * server and the backups never hold a usable token. Revoking deletes the row.
 */
const apiTokens = sqliteTable("api_tokens", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  /** Lowercase hex SHA-256 of the whole token, `abm_` prefix included. */
  tokenHash: text("token_hash").notNull(),
  /** The token's first characters, so the owner can tell tokens apart. */
  hint: text("hint").notNull().default(""),
  createdAt: text("created_at").notNull(),
});

/**
 * Anything that can be eaten: a plain food, a branded product, a dish, a recipe, or a quick add. It holds what it is
 * called and how it looks; its numbers are its versions'. `docs/decisions/food-data.md` is the contract for this table
 * and the next three. The id is `usda-<fdcId>` for a USDA food, `gtin-<14 digits>` for one first met by its barcode, so
 * two devices saving one food converge on one row, and a lowercase UUID otherwise.
 */
export const foods = sqliteTable("foods", {
  id: text("id").primaryKey(),
  kind: text("kind", { enum: FOOD_KINDS }).notNull().default("product"),
  name: text("name").notNull(),
  /** One or two words for tight rows, when `name` is longer than that. */
  shortName: text("short_name"),
  brand: text("brand"),
  /** The food icon's name, or null for the default. */
  icon: text("icon"),
  /** The picture id (`docs/decisions/images.md`) of the package photo that stands in for the food's icon. */
  image: text("image"),
  /** The place whose menu item this is. A place's items list on its page, not in the library. */
  placeId: text("place_id"),
  /** The version a new log, favorite, or recipe uses. Past entries name their own. */
  versionId: text("version_id"),
  /** The food this one turned out to be. It is archived, and the server moves whatever still arrives for it there. */
  mergedInto: text("merged_into"),
  /** `[FoodSize]`, the first the one offered first: `{ id, name, grams?, milliliters?, estimated?, hidden? }`. */
  sizes: json("sizes").notNull().default([]),
  /** Hidden from the library and search. Foods, versions, and packages are never deleted, so no reference can dangle. */
  archived: bool("archived").notNull().default(false),
  notes: text("notes").notNull().default(""),
  /** A recipe's `IngredientSections`, preparation, and page. Null on everything else. */
  ingredientSections: json("ingredient_sections"),
  steps: json("steps"),
  prepMinutes: integer("prep_minutes"),
  cookMinutes: integer("cook_minutes"),
  link: text("link"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  /** Retired by food versions, read only by `scripts/migrate-food-versions.ts`, and dropped once it has run. */
  source: text("source", { enum: ["custom", "usda", "open_food_facts"] }).notNull().default("custom"),
  barcode: text("barcode"),
  nutrition: json("nutrition").notNull().default({}),
  store: text("store"),
  replaces: text("replaces"),
  ingredients: text("ingredients"),
});

/**
 * What is known about a food for a stretch of time: `per` of it holds `nutrients` and is made of `components`. A fix
 * edits the row, so every day, favorite, and recipe using it follows; a change from now on adds a row and moves
 * `foods.version_id`.
 */
export const foodVersions = sqliteTable("food_versions", {
  id: text("id").primaryKey(),
  foodId: text("food_id").notNull(),
  /**
   * `{ per, nutrients?, estimated?, components?, grams?, sizes? }` (`foodContents`). One column, because the later of two
   * edits must win whole: numbers for 170 g mean nothing beside a `per` of 100 g.
   */
  contents: json("contents").notNull().default({}),
  /** The ingredients statement as the package prints it. Shown and searched, never counted. */
  ingredients: text("ingredients"),
  source: text("source", { enum: FOOD_VERSION_SOURCES }).notNull().default("owner"),
  /** The page the numbers are from. */
  sourceUrl: text("source_url"),
  sourceNote: text("source_note"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/**
 * One package on a shelf and the food it is. The id is its barcode as 14 digits, or `<store>-<item code>` for a store's
 * own label, whose short codes other stores reuse.
 */
export const foodProducts = sqliteTable("food_products", {
  id: text("id").primaryKey(),
  foodId: text("food_id").notNull(),
  brand: text("brand"),
  name: text("name").notNull(),
  store: text("store"),
  /** What one whole package holds, which is its `container` size. */
  grams: real("grams"),
  milliliters: real("milliliters"),
  image: text("image"),
  /**
   * `{ per, nutrients, ingredients? }` as its own label prints them, when the food's numbers are not this label's. Kept
   * so that the match can be checked again; never counted.
   */
  label: json("label"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** Retired: recipes are foods. Read only by `scripts/migrate-food-versions.ts`, and dropped once it has run. */
export const recipes = sqliteTable("recipes", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  icon: text("icon"),
  /**
   * `[RecipeIngredient]`, in order: `{ id, food: FoodSnapshot, serving: Serving, section?, group? }`. `section` and
   * `group` are ids in `ingredient_sections`; a missing or unknown one is the first section.
   */
  ingredients: json("ingredients").notNull().default([]),
  /**
   * `IngredientSections`: `{ sections, groups, grouped, chosen? }`, the owner's named sections and the automatic
   * groups, each `[{ id, name, bySize? }]` in order, which of the two the recipe shows, and `chosen` once the owner
   * picked it with the toggle. Null is one section, "Ingredients".
   */
  ingredientSections: json("ingredient_sections"),
  /** How many servings the whole recipe makes. */
  servings: real("servings").notNull().default(1),
  /** The weight of everything the recipe makes, once cooked, which unlocks logging it by weight. */
  cookedGrams: real("cooked_grams"),
  /** `[String]`, the preparation steps. */
  steps: json("steps").notNull().default([]),
  prepMinutes: integer("prep_minutes"),
  cookMinutes: integer("cook_minutes"),
  /** The page it was imported from. */
  link: text("link"),
  notes: text("notes").notNull().default(""),
  archived: bool("archived").notNull().default(false),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  /** The place whose menu item this is. A place's items list on its page, not in the library's Recipes. */
  placeId: text("place_id"),
});

/**
 * Somewhere food is bought or eaten away from home: a restaurant, a café, a food truck, a market stall. Its menu items
 * are the foods and recipes naming it, and its visits are the entries naming it.
 */
export const places = sqliteTable("places", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind", { enum: PLACE_KINDS }),
  /** A food icon's name or an emoji, drawn when the place has no logo picture. */
  icon: text("icon"),
  /** The picture id (`docs/decisions/images.md`) of the place's logo. */
  image: text("image"),
  mapsUrl: text("maps_url"),
  /** Its website, or the page its published nutrition is on. */
  url: text("url"),
  notes: text("notes").notNull().default(""),
  archived: bool("archived").notNull().default(false),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/**
 * One time something was eaten: which version of which food, from which package, how much, and what was different about
 * it. It holds no copy of the food, so correcting a version corrects every entry of it.
 */
export const foodEntries = sqliteTable("food_entries", {
  id: text("id").primaryKey(),
  day: text("day").notNull(),
  /** Minutes since midnight, 0 through 1439. */
  minute: integer("minute").notNull().default(720),
  /**
   * `{ version, product?, amount, changes? }`: the version eaten, the package it came from when it was scanned (the only
   * record of what was bought), the amount as it was typed, and what was different. One column, because the later of two
   * edits must win whole: an amount in one food's sizes means nothing on another's version.
   */
  portion: json("portion"),
  /** The `MealSection` id the entry was logged into, kept when the sections change. Null before sections existed. */
  section: text("section"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  /** Where it was eaten. Any entry can name a place, a menu item's or not, and the place's visits are these entries. */
  placeId: text("place_id"),
  /** Retired by food versions, read only by `scripts/migrate-food-versions.ts`, and dropped once it has run. */
  food: json("food").notNull().default({}),
  serving: json("serving").notNull().default({}),
  alterations: json("alterations"),
  linkedId: text("linked_id"),
});

/** A food saved to log again. Several may be of one food. */
const foodFavorites = sqliteTable("food_favorites", {
  id: text("id").primaryKey(),
  /** As in `food_entries`, but the version only says which food: a favorite logs that food's current version. */
  portion: json("portion"),
  createdAt: text("created_at").notNull(),
  /** Retired by food versions, read only by `scripts/migrate-food-versions.ts`, and dropped once it has run. */
  food: json("food").notNull().default({}),
  serving: json("serving").notNull().default({}),
  alterations: json("alterations"),
});

/** What the owner said about a day. The id is the day; a day without a row is a plain logged day. */
const nutritionDays = sqliteTable("nutrition_days", {
  id: text("id").primaryKey(),
  status: text("status", { enum: DAY_STATUSES }).notNull().default("none"),
  /** Sparse nutrients that replace the log's totals for this day, or null to use the log. */
  override: json("override"),
});

/** Retired: the app and the agent API dropped food log notes. Kept because the schema is additive; nothing reads it. */
const foodLogNotes = sqliteTable("food_log_notes", {
  id: text("id").primaryKey(),
  day: text("day").notNull(),
  minute: integer("minute").notNull().default(720),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  color: text("color", { enum: NOTE_COLORS }).notNull().default("blue"),
});

/**
 * A visual body fat, tape measurement, or activity total (steps, flights climbed, walking distance) for a day. The id
 * is `<day>/<kind>`, so one value per day, and Apple Health's total replaces a manual one for its day.
 */
const bodyMetrics = sqliteTable("body_metrics", {
  id: text("id").primaryKey(),
  day: text("day").notNull(),
  kind: text("kind", { enum: BODY_METRIC_KINDS }).notNull(),
  /** Percent for `visual_body_fat`, a count for `steps` and `flights_climbed`, meters for `walking_distance`, centimeters for the rest. */
  value: real("value").notNull(),
  source: text("source", { enum: BODY_SOURCES }).notNull().default("manual"),
  updatedAt: text("updated_at").notNull(),
});

/**
 * The nutrition strategy from a day on: the goal, the coaching program, and the seven day targets, which apply until
 * the next plan's day. The id is that first day, so a second plan on one day replaces the first. A check-in freezes
 * the expenditure and trend weight it used here; every other series is recomputed from the log and the weigh-ins.
 */
export const nutritionPlans = sqliteTable("nutrition_plans", {
  id: text("id").primaryKey(),
  kind: text("kind", { enum: PLAN_KINDS }).notNull().default("edit"),
  /** `NutritionGoal`. */
  goal: json("goal").notNull().default({}),
  /** `CoachingProgram`. */
  coaching: json("coaching").notNull().default({}),
  /** `[DayTarget]`, seven, Monday first. */
  targets: json("targets").notNull().default([]),
  expenditureKcal: real("expenditure_kcal"),
  trendWeightKg: real("trend_weight_kg"),
  createdAt: text("created_at").notNull(),
});

/**
 * A micronutrient's floor, target, and ceiling from a day on. The id is `<day>/<nutrient>`. `auto` takes the
 * registry's defaults and ignores the three bounds, `none` shows no bounds, and a null bound under `custom` hides that
 * bound.
 */
const nutrientGoals = sqliteTable("nutrient_goals", {
  id: text("id").primaryKey(),
  nutrient: text("nutrient").notNull(),
  startsOn: text("starts_on").notNull(),
  mode: text("mode", { enum: NUTRIENT_GOAL_MODES }).notNull().default("auto"),
  floor: real("floor"),
  target: real("target"),
  ceiling: real("ceiling"),
});

/**
 * The name the on-device model suggested for a meal, keyed by the meal's hash (`MealComponents`: its distinct foods,
 * not their servings), stored when first suggested so the meal keeps that name on every device, created or not.
 * `version` is the instructions that named it (`MealName.version`); a device asks again for a name an older one wrote.
 */
const mealNames = sqliteTable("meal_names", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: text("created_at").notNull(),
  version: integer("version").notNull().default(1),
});

/**
 * Retired by `foods.short_name`. Read only by `scripts/migrate-food-versions.ts`, and dropped once it has run.
 *
 * The on-device model's one- or two-word name for a food ("Rolled oats"), keyed by a digest of the food's name and
 * brand (`FoodShortName.rowID`), so every snapshot of a food with that name shares it, whatever its id. A logged
 * recipe's tile shows it on each ingredient line.
 */
const foodShortNames = sqliteTable("food_short_names", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: text("created_at").notNull(),
});

/**
 * A pill the owner takes or took, or a group of supplements taken together (`members`). `components` is the label's
 * Supplement Facts per `serving`, in label order. `regimens` is the plan over time, oldest first: each says from when
 * to when, how often, at what time, and how many servings a dose is, so a dose change or a stop starts or ends one.
 * What was taken is `supplement_doses`. `images` is the ids of its pictures, in order, and the first is the one lists
 * show; their bytes are in the pictures bucket (`shared/images.ts`), never in a row. `tags` is ids in `tags`, `url`
 * is where it is bought, `members` lists the grouped supplements when it is a stack, and `notify` / `notify_minute`
 * configure per-supplement Time Sensitive reminders.
 */
const supplements = sqliteTable("supplements", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  brand: text("brand"),
  url: text("url"),
  serving: json("serving").notNull().default({}),
  components: json("components").notNull().default([]),
  regimens: json("regimens").notNull().default([]),
  note: text("note").notNull().default(""),
  images: json("images").notNull().default([]),
  tags: json("tags").notNull().default([]),
  /** `[SupplementMember]`, empty for an individual supplement, non-empty for a group/stack. */
  members: json("members").notNull().default([]),
  /** Whether to send a Time Sensitive reminder when a scheduled dose is still unsettled. */
  notify: bool("notify").notNull().default(false),
  /** Optional override reminder time (minutes since midnight, 0..1439); null uses Settings' time for its timing. */
  notifyMinute: integer("notify_minute"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/**
 * One supplement on one day, keyed `<supplement id>/<day>`: taken, skipped, or planned at a dose other than the plan's.
 * `amount` is servings, written when the row is, so a later dose change never rewrites what was taken. `alterations`
 * holds per-member changes/removals for a group dose on this day, or null when taken as the group defines it. A day
 * with no row is whatever the plan says.
 */
const supplementDoses = sqliteTable("supplement_doses", {
  id: text("id").primaryKey(),
  supplementId: text("supplement_id").notNull(),
  day: text("day").notNull(),
  status: text("status").notNull().default("taken"),
  amount: real("amount").notNull().default(1),
  /** `[SupplementAlteration]` when a group dose differs from its members on this day; null otherwise. */
  alterations: json("alterations"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/**
 * A label the owner groups supplements and their regimens under, such as a protocol they belong to: a name, a
 * `#rrggbb` color, and a note on what it is for.
 */
const tags = sqliteTable("tags", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  color: text("color").notNull(),
  note: text("note").notNull().default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** HealthKit category samples. logId identifies an app-authored sample whose original is already in ping_logs. */
const healthSymptoms = sqliteTable("health_symptoms", {
  id: text("id").primaryKey(),
  symptom: text("symptom").notNull(),
  value: integer("value").notNull(),
  startedAt: text("started_at").notNull(),
  endedAt: text("ended_at").notNull(),
  source: text("source").notNull(),
  sourceBundle: text("source_bundle").notNull(),
  logId: text("log_id"),
});

export const PING_KINDS = ["boolean", "range"] as const;
export const PING_MAX_STEPS = 10;
/** The swatches a ping's editor offers, by id. The app holds each one's color. */
export const PING_COLORS = [
  "red",
  "orange",
  "yellow",
  "lime",
  "green",
  "teal",
  "sky",
  "blue",
  "violet",
  "purple",
  "pink",
  "tan",
] as const;

/**
 * Something the owner logs in a tap: an event that happened (a glass of water) or a step on a scale (mood 1 to 5).
 * `steps` is a range ping's step labels in order, one string per step and empty for a step without a label, so
 * its length is the number of steps; a boolean ping has none. `position` orders the pings everywhere they list.
 * `color` is one of `PING_COLORS`, null for a ping made before pings had colors, which draws in the default tint.
 */
const pings = sqliteTable("pings", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  /** An SF Symbol name. */
  icon: text("icon").notNull().default("circle"),
  color: text("color", { enum: PING_COLORS }),
  symptom: text("symptom"),
  kind: text("kind", { enum: PING_KINDS }).notNull().default("boolean"),
  steps: json("steps").notNull().default([]),
  position: integer("position").notNull().default(0),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/**
 * One time a ping was logged. `value` is the step of a range ping, from 1, or a categorical answer. Zero is explicit absence,
 * 1 is present, 2–4 are symptom-specific. A missing row means no answer. Deleting a ping deletes its logs on the device that deletes it.
 */
const pingLogs = sqliteTable("ping_logs", {
  id: text("id").primaryKey(),
  pingId: text("ping_id").notNull(),
  symptom: text("symptom"),
  loggedAt: text("logged_at").notNull(),
  value: integer("value").notNull().default(1),
  note: text("note").notNull().default(""),
});

/**
 * A free-text note on the Pings timeline at a moment of a day, typed in its row after the Pings drawer's Text. It
 * belongs to no ping, so it stays out of the pings' counts, cards, and history.
 */
const timelineNotes = sqliteTable("timeline_notes", {
  id: text("id").primaryKey(),
  notedAt: text("noted_at").notNull(),
  text: text("text").notNull().default(""),
});

/**
 * A workout another app wrote to Apple Health (Garmin Connect, WHOOP, the Watch's Workout app), copied by the phone. The
 * app's own workouts are `workout_sessions`, never these. When several apps wrote the same session, one row stands
 * for it: the best-ranked source's, with every app that wrote it in `sources` (docs/decisions/health.md). The id is
 * that workout's Health UUID.
 */
const healthActivities = sqliteTable("health_activities", {
  id: text("id").primaryKey(),
  /** Health's activity type in snake case (`walking`, `running`, `traditional_strength_training`). */
  activityType: text("activity_type").notNull(),
  startedAt: text("started_at").notNull(),
  endedAt: text("ended_at").notNull(),
  activeKcal: real("active_kcal"),
  distanceMeters: real("distance_meters"),
  averageHeartRate: real("average_heart_rate"),
  maxHeartRate: real("max_heart_rate"),
  /** The app that wrote the kept workout, as Health names it (`Connect`, `WHOOP`). */
  source: text("source").notNull(),
  sourceBundle: text("source_bundle").notNull(),
  /** Every app that wrote this session, kept source first. */
  sources: json("sources").notNull().default([]),
});

/**
 * A sleep, a night or a nap, joined from one app's Apple Health sleep samples and copied by the phone. When several
 * apps tracked the same night, the best-ranked one's sleep stands for it (docs/decisions/health.md). The id is the
 * Health UUID of its first asleep sample. Durations are seconds inside the sleep: `asleep` is every asleep stage
 * together, so it is at least `deep + core + rem` (an app that does not stage writes only unspecified sleep).
 */
const healthSleeps = sqliteTable("health_sleeps", {
  id: text("id").primaryKey(),
  startedAt: text("started_at").notNull(),
  endedAt: text("ended_at").notNull(),
  asleepSeconds: real("asleep_seconds").notNull().default(0),
  awakeSeconds: real("awake_seconds").notNull().default(0),
  deepSeconds: real("deep_seconds").notNull().default(0),
  coreSeconds: real("core_seconds").notNull().default(0),
  remSeconds: real("rem_seconds").notNull().default(0),
  source: text("source").notNull(),
  sourceBundle: text("source_bundle").notNull(),
  /** Every app that tracked this sleep, kept source first. */
  sources: json("sources").notNull().default([]),
});

/**
 * One calendar day (`YYYY-MM-DD`) of Apple Health blood glucose readings (`HKQuantityType(.bloodGlucose)`), copied by
 * the phone from whichever CGM or meter wrote to Health (e.g. Lingo, Stelo). Intraday readings are compact
 * `[epochSec, mgDl]` pairs sorted by time, keeping each synced day a few KB instead of hundreds of individual rows.
 */
const healthGlucoseDays = sqliteTable("health_glucose_days", {
  id: text("id").primaryKey(),
  sampleCount: integer("sample_count").notNull().default(0),
  avgMgDl: real("avg_mg_dl"),
  minMgDl: real("min_mg_dl"),
  maxMgDl: real("max_mg_dl"),
  /** Every app or device that wrote samples on this day, most samples first. */
  sources: json("sources").notNull().default([]),
  /** Intraday readings in mg/dL as `[epochSec, mgDl]`, oldest first. */
  readings: json("readings").notNull().default([]),
});

/**
 * One WHOOP cycle / calendar day (`YYYY-MM-DD`), pulled by the Worker cron and foreground sync from WHOOP's app API.
 * Intraday series are compact `[epochSec, value]` pairs so each synced row stays ~15–25 KB on iOS; full lossless
 * 6-second heart rate lives server-side in `_whoop_hr_6s` for `GET /api/whoop-strain-graph` and `whoop-pull`.
 */
const whoopDays = sqliteTable("whoop_days", {
  id: text("id").primaryKey(),
  /** Signed WHOOP cycle id (may be negative after 32-bit rollover). */
  cycleId: integer("cycle_id"),
  startedAt: text("started_at"),
  /** Null while today's cycle is still open. */
  endedAt: text("ended_at"),
  dataState: text("data_state"),
  timezoneOffset: text("timezone_offset"),
  /** Native WHOOP 0–21 scaled day strain. */
  strain: real("strain"),
  /** Raw unscaled WHOOP `day_strain`. */
  rawDayStrain: real("raw_day_strain"),
  /** Strain Coach target and optimal range on the 0–21 scale. */
  strainTarget: real("strain_target"),
  strainTargetLow: real("strain_target_low"),
  strainTargetHigh: real("strain_target_high"),
  kilojoules: real("kilojoules"),
  avgHeartRate: integer("avg_heart_rate"),
  maxHeartRate: integer("max_heart_rate"),
  recoveryScore: integer("recovery_score"),
  restingHeartRate: integer("resting_heart_rate"),
  /** Nightly HRV RMSSD in milliseconds (`hrv_rmssd * 1000`). */
  hrvMs: real("hrv_ms"),
  spo2Avg: real("spo2_avg"),
  skinTempC: real("skin_temp_c"),
  respiratoryRate: real("respiratory_rate"),
  /** WHOOP sleep performance percentage (0–100). */
  sleepScore: integer("sleep_score"),
  sleepStartAt: text("sleep_start_at"),
  sleepEndAt: text("sleep_end_at"),
  sleepSeconds: integer("sleep_seconds"),
  deepSeconds: integer("deep_seconds"),
  lightSeconds: integer("light_seconds"),
  remSeconds: integer("rem_seconds"),
  awakeSeconds: integer("awake_seconds"),
  /** In-sleep efficiency percentage (0–100). */
  sleepEfficiency: real("sleep_efficiency"),
  /** Sleep consistency percentage (0–100). */
  sleepConsistency: integer("sleep_consistency"),
  sleepNeedSeconds: integer("sleep_need_seconds"),
  sleepDebtSeconds: integer("sleep_debt_seconds"),
  steps: integer("steps"),
  /** Strain Coach contributors (`hrZones1To3`, `hrZones4To5`, `strengthTime`, `steps`). */
  contributors: json("contributors"),
  syncedAt: text("synced_at").notNull(),
  /** True once the cycle is complete and settled (2+ days past end), so the Worker never re-polls WHOOP for it. */
  settled: bool("settled").notNull().default(false),
  /** Native WHOOP 0.0–3.0 Stress Monitor curve as `[epochSec, value]` (3-minute step). */
  stressSeries: json("stress_series").notNull().default([]),
  /** 1-minute heart rate downsampled from WHOOP's 6-second stream as `[epochSec, bpm]`. */
  heartRateSeries: json("heart_rate_series").notNull().default([]),
});

/**
 * One WHOOP workout activity (keyed by WHOOP `activity_id`), including its 6-second heart rate stream.
 */
const whoopActivities = sqliteTable("whoop_activities", {
  id: text("id").primaryKey(),
  cycleId: integer("cycle_id"),
  /** Cycle calendar day (`YYYY-MM-DD`). */
  day: text("day").notNull(),
  name: text("name").notNull(),
  activityType: text("activity_type").notNull(),
  sportId: integer("sport_id"),
  startedAt: text("started_at").notNull(),
  endedAt: text("ended_at").notNull(),
  durationSeconds: real("duration_seconds").notNull().default(0),
  strain: real("strain"),
  rawIntensityScore: real("raw_intensity_score"),
  cumulativeWorkoutIntensity: real("cumulative_workout_intensity"),
  calories: real("calories"),
  kilojoules: real("kilojoules"),
  averageHeartRate: real("average_heart_rate"),
  maxHeartRate: real("max_heart_rate"),
  /** Heart rate zone durations in seconds (`zone_durations_v2`). */
  zoneDurations: json("zone_durations"),
  /** 6-second heart rate stream during the workout as `[epochSec, bpm]`. */
  heartRateSeries: json("heart_rate_series").notNull().default([]),
});

/** The order here is the order of the generated Swift schema and of a snapshot pull. */
export const SYNCED_TABLES = {
  workout_templates: workoutTemplates,
  workout_sessions: workoutSessions,
  custom_exercises: customExercises,
  exercise_settings: exerciseSettings,
  settings,
  programs,
  gym_profiles: gymProfiles,
  body_weights: bodyWeights,
  api_tokens: apiTokens,
  foods,
  food_versions: foodVersions,
  food_products: foodProducts,
  recipes,
  food_entries: foodEntries,
  food_favorites: foodFavorites,
  nutrition_days: nutritionDays,
  food_log_notes: foodLogNotes,
  body_metrics: bodyMetrics,
  nutrition_plans: nutritionPlans,
  nutrient_goals: nutrientGoals,
  meal_names: mealNames,
  food_short_names: foodShortNames,
  supplements,
  supplement_doses: supplementDoses,
  tags,
  pings,
  ping_logs: pingLogs,
  timeline_notes: timelineNotes,
  health_activities: healthActivities,
  health_sleeps: healthSleeps,
  health_symptoms: healthSymptoms,
  health_glucose_days: healthGlucoseDays,
  whoop_days: whoopDays,
  whoop_activities: whoopActivities,
  places,
} as const;

export type SyncedTable = keyof typeof SYNCED_TABLES;

const array = z.array(z.unknown());
const object = z.record(z.string(), z.unknown());
const count = z.int().min(0);
const atLeastOne = z.int().min(1);
const positive = z.number().positive();
const amount = z.number().nonnegative();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** A nutrient registry id: a letter id (`k`, `nc`) or a three-digit USDA number. Not the registry's list itself, so a
 * nutrient a newer app adds needs no server deploy. */
export const nutrientID = z.string().regex(/^([a-z]{1,2}|\d{3})$/);

/**
 * The inner shapes of the nutrition data columns, as the Swift encoder writes them. The app's decoders are strict, so a
 * tree they cannot read would hide its row; checking it here refuses the write instead. Objects are not strict: a key
 * from an app a version ahead passes.
 */
export const nutrientAmounts = z.record(nutrientID, amount);
/** A number and a unit: `g`, `kg`, `oz`, `lb`, `mL`, `fl oz`, a spoon or cup, or the id of one of the food's sizes. */
export const foodAmount = z.object({ quantity: positive, unit: z.string().min(1) });
/** What a version's numbers are for. Never one of the food's sizes, so neither a package nor a new size can move them. */
export const foodPer = z.object({ quantity: positive, unit: z.enum(["g", "mL", "serving"]) });
/** `id` is what an amount's unit says, so it reads on its own: `scoop`, `container`, `cup-packed`. */
export const foodSize = z
  .object({
    id: z.string().regex(/^(?!(g|kg|oz|lb|ml)$)[a-z0-9]+(-[a-z0-9]+)*$/, "A size id is lowercase words, and not a weight"),
    name: z.string().min(1),
    grams: positive.optional(),
    milliliters: positive.optional(),
    /** The weight is a guess. */
    estimated: z.literal(true).optional(),
    /** Replaced or removed, and still what past amounts mean. */
    hidden: z.literal(true).optional(),
  })
  .refine((size) => size.grams || size.milliliters, "A size has grams or milliliters");
const once = <T extends { id: string }>(items: T[]) => new Set(items.map((item) => item.id)).size === items.length;
/** A share of what the food is made with: 0 left it out, 0.5 is half, 1 of an extra added it. */
export const foodPart = z.strictObject({ id: z.string().min(1), part: amount });
/**
 * What was different about a component in one entry: a share, or an amount as it was eaten. With `version` it is a food
 * in the component's place, or one the version doesn't have, under an `id` of its own.
 */
export const foodChange = z.union([
  foodPart,
  z.strictObject({
    id: z.string().min(1),
    amount: z.object({ quantity: amount, unit: z.string().min(1) }),
    version: z.string().min(1).optional(),
    product: z.string().min(1).optional(),
  }),
]);
/** This much of this version of a food, from this package, with these changes: what every row that eats a food says. */
export const foodPortion = z.object({
  version: z.string().min(1),
  product: z.string().min(1).optional(),
  amount: foodAmount,
  changes: z.array(foodChange).min(1).refine(once, "One change for each component").optional(),
});
/**
 * A food inside another, by its exact version. `optional` can be left out with a switch: `included` is in the version's
 * numbers (a salad's dressing), `extra` is not (added chicken). `id` is the same in every version of the food.
 */
export const foodComponent = foodPortion.extend({
  id: z.string().min(1),
  changes: z.array(foodPart).min(1).refine(once, "One change for each component").optional(),
  optional: z.enum(["included", "extra"]).optional(),
  /** The amount is a guess. */
  estimated: z.literal(true).optional(),
  section: z.guid().optional(),
  group: z.guid().optional(),
});
const sizes = z.array(foodSize).refine(once, "A size id is used once");
/** What is in a version of a food. */
export const foodContents = z
  .object({
    /** What the numbers and components are for: grams or mL whenever they are known, else servings (a recipe's 4). */
    per: foodPer,
    /** Measured or published amounts, sparse. A nutrient missing here is the sum of `components`. */
    nutrients: nutrientAmounts.optional(),
    /** Nutrient ids in `nutrients` that are estimates. */
    estimated: z.array(nutrientID).min(1).optional(),
    /** What it is made of, in order. */
    components: z.array(foodComponent).min(1).refine(once, "A component id is used once").optional(),
    /** What `per` weighs when it is in servings: a recipe's cooked weight. */
    grams: positive.optional(),
    /** Sizes that weigh something else in this version than in the food, from before two foods were merged. */
    sizes: sizes.optional(),
  })
  .refine((contents) => contents.nutrients || contents.components, "A version has nutrients, components, or both");
const minute = z.int().min(0).max(1439);
/* Retired shapes, for the code still being moved to food versions. */
/** Where a food snapshot came from. Only the first three are rows of `foods`; recipes and quick adds are snapshots. */
const FOOD_SOURCES = ["custom", "usda", "open_food_facts", "recipe", "quick_add"] as const;
export const FOOD_ROW_SOURCES = ["custom", "usda", "open_food_facts"] as const;
/** `quantity` of this measure is `servings` base servings: `{ name: 'cup', quantity: 1, servings: 2.4 }`. */
const measure = z.object({ name: z.string().min(1), quantity: positive, servings: positive });
export const serving = z.object({ measure, quantity: positive });
export const foodNutrition = z.object({
  nutrients: nutrientAmounts,
  baseGrams: positive.optional(),
  baseMilliliters: positive.optional(),
  measures: z.array(measure).min(1),
});
export const foodSnapshot = z.object({
  foodID: z.string().optional(),
  source: z.enum(FOOD_SOURCES),
  name: z.string().min(1),
  brand: z.string().optional(),
  icon: z.string().optional(),
  /** The food's picture id, drawn in place of its icon. */
  image: z.string().min(1).optional(),
  nutrition: foodNutrition,
});
/** No `original` is an added food, no `serving` a removed one. */
export const ingredientAlteration = z
  .object({
    id: z.string(),
    food: foodSnapshot,
    original: serving.optional(),
    serving: serving.optional(),
  })
  .refine((line) => line.original || line.serving, "An alteration keeps an original or a serving");

const ingredientSection = z.object({ id: z.guid(), name: z.string().min(1), bySize: z.boolean().optional() });
export const ingredientSections = z.object({
  sections: z.array(ingredientSection).min(1),
  groups: z.array(ingredientSection),
  grouped: z.boolean(),
  chosen: z.boolean().optional(),
});
const supplementServing = z.object({ quantity: positive, unit: z.string().min(1) });
/** A label row. A proprietary blend's ingredient has no amount. */
const supplementComponent = z.object({
  name: z.string().min(1),
  amount: amount.optional(),
  unit: z.string().optional(),
});
/** One supplement inside a supplement group/stack, with its serving count and snapshot for history. */
export const supplementMember = z.object({
  supplementID: z.guid(),
  name: z.string().min(1),
  serving: supplementServing,
  count: positive,
});
/** Per-member alteration of a group supplement dose on a day: no `count` is removed, no `originalCount` is added. */
export const supplementAlteration = z
  .object({
    supplementID: z.guid(),
    name: z.string().min(1),
    serving: supplementServing,
    originalCount: positive.optional(),
    count: positive.optional(),
  })
  .refine(
    (line) => line.originalCount !== undefined || line.count !== undefined,
    "A supplement alteration keeps an original or a taken count",
  );
const ids = z.array(z.string().min(1));
/**
 * A dose of `count` servings from `start` through `end` (open without one). How often is one of: every day (no
 * `weekdays`, `every`, or `asNeeded`), on `weekdays` (ISO, Monday 1), every `every` days counted from the last dose
 * taken or skipped (the start when none is recent), or `asNeeded`, never due. `tags` is ids in `tags`. `pauses` are
 * days off inside the range, each from `start` through `end`, open without one.
 */
export const supplementRegimen = z
  .object({
    start: day,
    end: day.optional(),
    count: positive,
    timing: z.enum(SUPPLEMENT_TIMINGS).optional(),
    weekdays: z.array(z.int().min(1).max(7)),
    every: z.int().min(2).optional(),
    asNeeded: z.literal(true).optional(),
    tags: ids.optional(),
    pauses: z.array(z.object({ start: day, end: day.optional() })).optional(),
  })
  .refine(
    (regimen) =>
      [regimen.weekdays.length > 0, regimen.every !== undefined, regimen.asNeeded].filter(Boolean)
        .length <= 1,
    "A regimen is on weekdays, every few days, or as needed, never two of them",
  );
const dayTarget = z.object({ energy: amount, protein: amount, fat: amount, carbs: amount });
const nutritionGoal = z.object({
  kind: z.enum(GOAL_KINDS),
  targetWeightKg: positive.optional(),
  ratePercentPerWeek: z.number(),
  startedOn: day,
});
const coachingProgram = z.object({
  style: z.enum(PROGRAM_STYLES),
  diet: z.enum(DIET_STYLES),
  protein: z.enum(PROTEIN_LEVELS),
  floor: z.enum(CALORIE_FLOORS),
  training: z.enum(TRAINING_TYPES),
  /** ISO weekdays, Monday 1, that get more calories. Empty spreads them evenly. */
  highDays: z.array(z.int().min(1).max(7)),
});

/** What the food columns hold. An agent's write is refused when it breaks one; a device's lands (`readable`). */
export const foodRules = {
  foods: {
    kind: z.enum(FOOD_KINDS),
    name: z.string().min(1),
    shortName: z.string().min(1),
    image: z.string().min(1),
    placeId: z.string().min(1),
    versionId: z.string().min(1),
    mergedInto: z.string().min(1),
    sizes,
    ingredientSections,
    steps: z.array(z.string()),
    prepMinutes: count,
    cookMinutes: count,
  },
  food_versions: {
    foodId: z.string().min(1),
    contents: foodContents,
    source: z.enum(FOOD_VERSION_SOURCES),
    sourceUrl: z.url(),
  },
  food_products: {
    id: z.string().regex(/^(\d{14}|[a-z0-9]+(-[a-z0-9]+)*-\d+)$/),
    foodId: z.string().min(1),
    name: z.string().min(1),
    grams: positive,
    milliliters: positive,
    image: z.string().min(1),
    label: z.object({ per: foodPer, nutrients: nutrientAmounts, ingredients: z.string().min(1).optional() }),
  },
  food_entries: {
    day,
    minute,
    portion: foodPortion,
    section: z.string().min(1),
    placeId: z.string().min(1),
  },
  food_favorites: { portion: foodPortion },
} satisfies { [T in SyncedTable]?: { [C in keyof (typeof SYNCED_TABLES)[T]["$inferSelect"]]?: z.ZodType } };

type Issue = z.core.$ZodIssue;
/** A value of another type, or none where there has to be one, which no reader could go on with. */
const unreadable = (issue: Issue): boolean =>
  issue.code === "invalid_type" || (issue.code === "invalid_union" && issue.errors.every((issues) => issues.some(unreadable)));
/**
 * The same columns, refusing only what can't be read. The engine drops a refused row from the phone that wrote it, and
 * a version takes every meal logged with it along. So a unit, a number, or a name that breaks a rule is kept and
 * counted as the phone counted it, and `server/src/food/keeper.ts` and `GET /food-health` name it.
 */
function readable<T extends Record<string, z.ZodType>>(rules: T): T {
  const kept = Object.entries(rules).map(([column, rule]) => [
    column,
    z.unknown().superRefine((value, context) => {
      for (const { message } of (rule.safeParse(value).error?.issues ?? []).filter(unreadable)) context.addIssue(message);
    }),
  ]);
  return Object.fromEntries(kept) as T;
}

/**
 * Per-column checks the engine runs before a write lands. A check that related two columns (a session's program with its day and cycle) is gone: two devices can patch them separately, so
 * the reader tolerates a half-set trio, as it already does for `cycles` and `current_cycle`.
 */
export const schema = defineSchema({
  tables: SYNCED_TABLES,
  values: {
    workout_templates: { blocks: array },
    workout_sessions: { blocks: array, cycle: atLeastOne, pausedSeconds: count },
    custom_exercises: { id: z.string().startsWith("custom-"), exercise: object },
    exercise_settings: { restSeconds: count, overrides: object },
    settings: {
      id: z.literal("settings"),
      weightUnit: z.enum(WEIGHT_UNITS),
      restCompoundUpper: count,
      restCompoundLower: count,
      restUpperIsolation: count,
      restLowerIsolation: count,
      restCore: count,
      workout: object,
      profile: object,
      dashboard: object,
      shortcuts: object,
      nutrition: object,
    },
    programs: { cycles: atLeastOne, currentCycle: atLeastOne, config: object, days: array },
    gym_profiles: { equipment: object },
    body_weights: {
      weightKg: z.number().positive(),
      source: z.enum(BODY_SOURCES),
      bodyFatPercent: z.number().min(0).max(100),
    },
    api_tokens: { tokenHash: z.string().regex(/^[0-9a-f]{64}$/) },
    foods: readable(foodRules.foods),
    food_versions: readable(foodRules.food_versions),
    food_products: readable(foodRules.food_products),
    food_entries: readable(foodRules.food_entries),
    food_favorites: readable(foodRules.food_favorites),
    places: {
      name: z.string().min(1),
      kind: z.enum(PLACE_KINDS),
      image: z.string().min(1),
      mapsUrl: z.url(),
      url: z.url(),
    },
    nutrition_days: { status: z.enum(DAY_STATUSES), override: nutrientAmounts },
    food_log_notes: { day, minute, title: z.string().min(1), color: z.enum(NOTE_COLORS) },
    body_metrics: {
      day,
      kind: z.enum(BODY_METRIC_KINDS),
      value: amount,
      source: z.enum(BODY_SOURCES),
    },
    nutrition_plans: {
      kind: z.enum(PLAN_KINDS),
      goal: nutritionGoal,
      coaching: coachingProgram,
      targets: z.array(dayTarget).length(7),
      expenditureKcal: positive,
      trendWeightKg: positive,
    },
    nutrient_goals: {
      nutrient: nutrientID,
      startsOn: day,
      mode: z.enum(NUTRIENT_GOAL_MODES),
      floor: amount,
      target: amount,
      ceiling: amount,
    },
    meal_names: { name: z.string().min(1), version: atLeastOne },
    food_short_names: { name: z.string().min(1) },
    supplements: {
      name: z.string().min(1),
      serving: supplementServing,
      components: z.array(supplementComponent),
      regimens: z.array(supplementRegimen),
      images: ids,
      tags: ids,
      members: z.array(supplementMember),
      notifyMinute: minute,
    },
    supplement_doses: {
      supplementId: z.string().min(1),
      day,
      status: z.enum(SUPPLEMENT_DOSE_STATUSES),
      amount: positive,
      alterations: z.array(supplementAlteration).min(1),
    },
    tags: { name: z.string().min(1), color: z.string().regex(/^#[0-9a-f]{6}$/i) },
    pings: {
      name: z.string().min(1),
      icon: z.string().min(1),
      color: z.enum(PING_COLORS),
      kind: z.enum(PING_KINDS),
      symptom: z.string().min(1),
      steps: z.array(z.string()).max(PING_MAX_STEPS),
      position: count,
    },
    ping_logs: { value: z.number().int().min(0).max(PING_MAX_STEPS), symptom: z.string().min(1) },
    health_symptoms: {
      symptom: z.string().min(1),
      value: z.number().int().min(0).max(4),
      source: z.string().min(1),
      sourceBundle: z.string().min(1),
    },
    timeline_notes: { text: z.string().min(1) },
    health_activities: {
      activityType: z.string().min(1),
      activeKcal: amount,
      distanceMeters: amount,
      averageHeartRate: amount,
      maxHeartRate: amount,
      source: z.string().min(1),
      sourceBundle: z.string().min(1),
      sources: z.array(z.string().min(1)),
    },
    health_sleeps: {
      asleepSeconds: amount,
      awakeSeconds: amount,
      deepSeconds: amount,
      coreSeconds: amount,
      remSeconds: amount,
      source: z.string().min(1),
      sourceBundle: z.string().min(1),
      sources: z.array(z.string().min(1)),
    },
    health_glucose_days: {
      id: day,
      sampleCount: count,
      avgMgDl: positive,
      minMgDl: positive,
      maxMgDl: positive,
      sources: z.array(z.string().min(1)),
      readings: array,
    },
    whoop_days: {
      id: day,
      cycleId: z.int(),
      strain: amount,
      rawDayStrain: amount,
      strainTarget: amount,
      strainTargetLow: amount,
      strainTargetHigh: amount,
      kilojoules: amount,
      avgHeartRate: count,
      maxHeartRate: count,
      recoveryScore: count,
      restingHeartRate: count,
      hrvMs: amount,
      spo2Avg: amount,
      skinTempC: z.number(),
      respiratoryRate: amount,
      sleepScore: count,
      sleepSeconds: count,
      deepSeconds: count,
      lightSeconds: count,
      remSeconds: count,
      awakeSeconds: count,
      sleepEfficiency: amount,
      sleepConsistency: count,
      sleepNeedSeconds: count,
      sleepDebtSeconds: count,
      steps: count,
      contributors: object,
      stressSeries: array,
      heartRateSeries: array,
    },
    whoop_activities: {
      cycleId: z.int(),
      day,
      name: z.string().min(1),
      activityType: z.string().min(1),
      sportId: z.int(),
      durationSeconds: amount,
      strain: amount,
      rawIntensityScore: amount,
      cumulativeWorkoutIntensity: amount,
      calories: amount,
      kilojoules: amount,
      averageHeartRate: amount,
      maxHeartRate: amount,
      zoneDurations: object,
      heartRateSeries: array,
    },
  },
});
