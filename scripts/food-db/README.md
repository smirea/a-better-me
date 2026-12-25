# Our own food database

Builds `out/products.ndjson` (matching `.data/food-db/contract.md` and `Product` in [database.ts](../../server/src/food/database.ts)) from the Open Food Facts CSV export and USDA FoodData Central Branded Foods CSV zip, then packs and uploads immutable releases that the server reads for scans and branded searches ([why](../../docs/decisions/food-data.md#our-own-food-database)). Everything lives under the main checkout's `.data/food-db/` (`FOOD_DIR` in [data-file.ts](../../server/src/data-file.ts)), shared across worktrees.

## Pipeline (in order)

1. **`download.ts`** — downloads both source archives once into `.data/food-db/sources/` (no per-product fetches or paid APIs).
2. **`ingest.ts`** — streams both archives into `.data/food-db/stage/work.sqlite` and `.data/food-db/stage/dropped-not-us.ndjson.gz`.
3. **`clean.ts`** — nutrition repairs (`label.ts` `contradiction` at both 100 and serving, macros-per-serving rescaling, kJ-as-kcal, cup-as-100, Na/K 1000x, duplicate minerals, net carbs, missing fat), drop filters (foreign, non-food, supplements, stale, discontinued), US store codes (`trader-joes-<digits>`, `h-e-b-<digits>`, `whole-foods-market-<digits>`, etc.), brand/name/English serving-count cleaning, and OCR-free ingredients (preferring USDA).
4. **`build.ts`** — merges OFF + USDA per barcode, collapses branded duplicates across brand spellings/harmless word differences/package sizes (comparing calories and macros at the larger label serving, keeping the most-scanned serving, filling non-zero sugar/fiber/saturated fat/sodium from sibling rows), applies reader overrides from `reading/done/*.tsv` (plus `reading/new-names.tsv`, read-but-silent `"none"` from finished `reading/todo/`, and `reading/salt-twins.tsv`), checks every emitted product against `Product` and `release.ts`'s `problem`, and atomically writes `out/products.ndjson`, `out/decisions.tsv`, and `out/dropped.ndjson.gz`.
5. **`release.ts`** — validates `out/products.ndjson` against `Product` and packs `barcodes/<0000..9999>.ndjson.gz` + `names.tsv.gz` into `.data/food-db/release` (local servers read from there) or uploads to R2.
6. **`lib.ts`** — shared paths, barcode/package-size parsers, streaming CSV/TSV readers, and atomic NDJSON/gzip writers.

## Commands

```sh
nice -n 10 bun scripts/food-db/download.ts
nice -n 10 bun scripts/food-db/ingest.ts
nice -n 10 bun scripts/food-db/build.ts           # writes .data/food-db/out/products.ndjson
bun scripts/food-db/release.ts                    # checks every record and writes .data/food-db/release
bun scripts/food-db/release.ts upload             # uploads missing files, keeps last three whole releases
```

## Reader Overrides (`reading/done/*.tsv`)

Tab-separated `<barcode>\t<field>\t<value>` applied in sorted filename order after rule-based cleaning (their facts win):

- `plain <usda-id|none>` — name decision; the serving rule (`countsTheSame`) decides `plain` vs `like` (retrying `reading/salt-twins.tsv` on sodium-only vetoes). Barcodes in finished `reading/todo/<reader>/<packet>.tsv` without a `plain` line become decided `"none"`.
- `new <generic name>` — mapped via `reading/new-names.tsv` to a `plain-foods.json` id or `none` (unmapped names are printed).
- `name`, `short`, `brand` — text overrides (`none` clears `short`/`brand`).
- `same <barcode>` — merges both records unless their numbers contradict under the serving rule.
- `drop foreign|notfood` — moves the record to `out/dropped.ndjson.gz`.
- `numbers serving|wrong` — `serving` rescales macros by `100/serving`; `wrong` recovers whole-serving-stored-as-100 rows when serving ≥ 5 g, scaled numbers pass `contradiction`, and scaled kcal is within 30% of similar-name peers' median, otherwise strips numbers.
- `parts <json>` — sets `Product["parts"]` for kits and yogurts with toppings.

## Publishing a Release

1. Run `bun scripts/food-db/release.ts` and check the printed release name (`<date>-<hash>`).
2. Run `bun scripts/food-db/release.ts upload` before merging (safe to re-run; keeps the last three whole releases, including `RELEASE`).
3. Update `RELEASE` in [database.ts](../../server/src/food/database.ts), test scans and searches locally, then merge and deploy. Changes to [words.ts](../../server/src/food/words.ts) also require a new release.
