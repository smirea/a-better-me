# Our own food database

Builds `out/products.ndjson` (matching `.data/food-db/contract.md` and `Product` in [database.ts](../../server/src/food/database.ts)) from the Open Food Facts CSV export and USDA FoodData Central Branded Foods CSV zip, then packs and uploads immutable releases that the server reads for scans and branded searches ([why](../../docs/decisions/food-data.md#our-own-food-database)). Everything lives under the main checkout's `.data/food-db/` (`FOOD_DIR` in [data-file.ts](../../server/src/data-file.ts)), shared across worktrees.

## Pipeline (in order)

1. **`download.ts`** — downloads both source archives once into `.data/food-db/sources/` (no per-product fetches or paid APIs).
2. **`ingest.ts`** — streams both archives into `.data/food-db/stage/work.sqlite` and `.data/food-db/stage/dropped-not-us.ndjson.gz`.
3. **`clean.ts`** — nutrition repairs (`label.ts` `contradiction` at both 100 and serving, macros-per-serving and full-serving rescaling, kJ-as-kcal, cup-as-100, Na/K 1000x, duplicate minerals, net carbs, missing fat, sat-fat > total-fat cleanup, calorie-app `255`/`209` guess stripping, unit-mixup vitamin/mineral caps, source-less alcohol/polyol/caffeine stripping, liquid `g`→`mL` and solid `mL`→`g` normalization, USDA-first merge when macros agree or OFF is bot-touched/repaired/guessed), drop filters (foreign/non-US GS1, non-food, non-food supplements — keeping real foods, drinks, protein, collagen, and creatine while dropping vitamins, minerals, fish oil, and pills — stale, discontinued, unusable names), US store codes (`trader-joes-<digits>`, `h-e-b-<digits>`, `whole-foods-market-<digits>`, etc.), brand/name/serving-text cleaning (including recovering full product titles placed in OFF's brand field), and OCR-free ingredients (preferring USDA).
4. **`build.ts`** — merges OFF + USDA (sorting USDA revisions by newest date, `rev_rank`, and `fdc_id`), applies reader overrides from `reading/done/*.tsv` layered with `reading/round2/*.tsv` (plus `reading/new-names.tsv`, read-but-silent `"none"` from finished `reading/todo/`, and `reading/salt-twins.tsv`), collapses branded duplicates across brand spellings/harmless word differences/package sizes (guarding form/variant conflicts and unit reconciliation), matches plain foods with salt-twin selection and ingredient guards, checks every emitted product against `Product` and `release.ts`'s `problem`, and atomically writes `out/products.ndjson`, `out/decisions.tsv`, and `out/dropped.ndjson.gz`.
5. **`release.ts`** — validates `out/products.ndjson` against `Product`, collapses remaining same-brand reformulation duplicates in the search index while preserving every barcode lookup, and packs `barcodes/<0000..9999>.ndjson.gz` + `names.tsv.gz` into `.data/food-db/release` (local servers read from there) or uploads to R2.
6. **`lib.ts`** — shared paths, barcode/package-size parsers, streaming CSV/TSV readers, and atomic NDJSON/gzip writers.

## Commands

```sh
nice -n 10 bun scripts/food-db/download.ts
nice -n 10 bun scripts/food-db/ingest.ts
nice -n 10 bun scripts/food-db/build.ts           # writes .data/food-db/out/products.ndjson
bun scripts/food-db/release.ts                    # checks every record and writes .data/food-db/release
bun scripts/food-db/release.ts upload             # uploads missing files, keeps last three whole releases
```

## Reader Overrides (`reading/done/*.tsv` & `reading/round2/*.tsv`)

Tab-separated `<barcode>\t<field>\t<value>` applied in sorted filename order after rule-based cleaning (`reading/round2/*.tsv` layers on top of `reading/done/*.tsv`):

- `plain <usda-id|none>` — name decision; the serving rule (`countsTheSame`) decides `plain` vs `like` (preferring the closer-sodium salt twin in `reading/salt-twins.tsv` and preventing unsalted/no-salt-added tags when ingredients list salt). Barcodes in finished `reading/todo/<reader>/<packet>.tsv` without a `plain` line become decided `"none"`.
- `new <generic name>` — mapped via `reading/new-names.tsv` to a `plain-foods.json` id or `none` (unmapped names are printed).
- `name`, `short`, `brand` — text overrides (`none` clears `short`/`brand`; flavor-adding names apply only to their target barcode so they cannot smear onto unread generic siblings).
- `same <barcode>` — merges both records unless their numbers contradict under the serving rule or a `not_same` override suppresses the pair.
- `same_force <barcode>` — merges both records regardless of macro disagreement, preferring `<barcode>` as the canonical label (applied before round-1 `same`, resolving old-vs-new reformulations and broken-label duplicates).
- `not_same <barcode>` — suppresses a round-1 `same` link between the two barcodes.
- `drop foreign|notfood` — moves the record to `out/dropped.ndjson.gz`.
- `numbers serving|wrong|keep` — `serving` rescales macros (or all nutrients when whole-serving values were stored as per-100, including ≥120 mL drinks) by `100/serving`; `wrong` recovers whole-serving-stored-as-100 rows or falls back to the alternate source before stripping numbers; `keep` (round 2) overrides a stale round-1 `numbers` flag.
- `parts <json>` — sets `Product["parts"]` for kits and yogurts with toppings.

## Publishing a Release

1. Run `bun scripts/food-db/release.ts` and check the printed release name (`<date>-<hash>`).
2. Run `bun scripts/food-db/release.ts upload` before merging (safe to re-run; keeps the last three whole releases, including `RELEASE`).
3. Update `RELEASE` in [database.ts](../../server/src/food/database.ts), test scans and searches locally, then merge and deploy. Changes to [words.ts](../../server/src/food/words.ts) also require a new release.
