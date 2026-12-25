import { join } from "node:path";

export const DATA_DIR = "/Users/stefan/code/a-better-me/.data/food-db";
export const SOURCES_DIR = join(DATA_DIR, "sources");
export const STAGE_DIR = join(DATA_DIR, "stage");
export const OUT_DIR = join(DATA_DIR, "out");

export const USER_AGENT = "food-db-build/1.0";

export const OFF_URL = "https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz";
export const OFF_FILE = join(SOURCES_DIR, "en.openfoodfacts.org.products.csv.gz");

export const USDA_BRANDED_VERSION = "2026-10-29";
export const USDA_BRANDED_URL = `https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_branded_food_csv_${USDA_BRANDED_VERSION}.zip`;
export const USDA_BRANDED_FILE = join(SOURCES_DIR, `FoodData_Central_branded_food_csv_${USDA_BRANDED_VERSION}.zip`);

export const WORK_DB = join(STAGE_DIR, "work.sqlite");
export const DROPPED_FILE = join(OUT_DIR, "dropped.ndjson.gz");
export const PRODUCTS_JSON = join(OUT_DIR, "products.ndjson");
export const PRODUCTS_JSON_GZ = join(OUT_DIR, "products.ndjson.gz");
export const PRODUCTS_JSON_ZST = join(OUT_DIR, "products.ndjson.zst");
export const PLAIN_MATCHES_FILE = join(OUT_DIR, "plain-matches.ndjson");
export const PROPOSED_PLAIN_FILE = join(OUT_DIR, "proposed-plain-foods.json");
export const STATS_FILE = join(OUT_DIR, "stats.json");
