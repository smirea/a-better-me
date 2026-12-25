# Offline US Food Database Build

Builds `products.ndjson` (matching `.data/food-db/contract.md`) from the full Open Food Facts CSV export and USDA FoodData Central Branded Foods CSV zip, plus optional reader overrides from `.data/food-db/reading/done/*.tsv`. No live product-by-product fetches or model API calls.

## Scripts

- `download.ts` — downloads both source archives once into `.data/food-db/sources/`.
- `ingest.ts` — streams both archives into `.data/food-db/stage/work.sqlite` and `.data/food-db/stage/dropped-not-us.ndjson.gz`.
- `clean.ts` — nutrition repairs (`label.ts` `contradiction` + macros-per-serving rescaling, kJ-as-kcal, cup/can-as-100, Na/K 1000x, duplicate minerals, net carbs, missing fat), drop filters (foreign, non-food, supplements, stale, discontinued), US store-code mapping (`trader-joes-<digits>`, etc.), brand/name/serving-count normalization (`identify.ts` `counts`), and OCR-free ingredient selection (preferring USDA).
- `build.ts` — merges OFF + USDA per barcode, collapses branded duplicates across sizes, validates/applies `reading/done/*.tsv`, applies plain-food matching (name decides, serving-level numeric check vetoes into `plain` vs `like`), and writes deterministic, atomically-truncated outputs (`\n`-only, U+2028/U+2029 escaped).
- `lib.ts` — shared paths, barcode/package-size parsers, streaming CSV/TSV readers, atomic NDJSON/gzip writers.

## Usage

```sh
nice -n 10 bun scripts/food-db/download.ts
nice -n 10 bun scripts/food-db/ingest.ts
nice -n 10 bun scripts/food-db/build.ts                         # writes .data/food-db/out/next/ with reading/done/*.tsv
nice -n 10 bun scripts/food-db/build.ts --no-reading --out ...  # rule-only baseline
```

## Reader Overrides (`reading/done/*.tsv`)

Tab-separated `<barcode>\t<field>\t<value>` applied in sorted filename order after rule-based cleaning (their facts win):

- `plain <usda-id|none>` — name decision; serving-level rule turns valid ids into `plain` or `like`. Saved to `decisions.tsv` by barcode and carried by `(name, brand)` to unscanned records.
- `new <generic name>` — ignored here (handled when expanding `shared/food/plain-foods.json`).
- `name`, `short`, `brand` — overrides text (`none` clears `short`/`brand`).
- `same <barcode>` — merges both records unless their numbers contradict under the serving rule (contradictions logged).
- `drop foreign|notfood` — drops the record into `dropped.ndjson.gz`.
- `numbers serving|wrong` — `serving` rescales macros by `100/serving` if not already repaired; `wrong` recovers whole-serving-stored-as-100 rows when serving ≥ 5 g, scaled numbers pass `contradiction`, and scaled kcal lies within 30% of similar-name peers' median, otherwise removes numbers.
- `parts <json>` — sets `Identity["parts"]` for salad kits and yogurts with toppings.

## Round 2 Summary (2026-12-25, 112 reading files applied)

- **Counts**: 4,984,087 OFF + 2,010,212 USDA rows -> 980,222 US barcodes -> 657,942 kept single records -> 98,823 collapsed by brand+name -> **556,506 products** (656,744 barcodes incl. 9,664 US store codes; 120,130 scanned; 15,454 `plain`, 16,034 `like`, 143 `parts`).
- **Output size** (`out/next/products.ndjson`): **278.1 MB** raw, **54.8 MB** gzip (`-9`), **33.5 MB** zstd (`-19`); `decisions.tsv`: 0.46 MB; `dropped.ndjson.gz`: 109.7 MB. Verified byte-for-byte deterministic (`sha256` identical across runs).
- **Serving-rule limits** (`contract.md`): per label serving (or 100 when absent), `k` ≤ max(10 kcal, 10%), `p/f/c` ≤ max(2 g, 10%), `269/291` ≤ 3 g, `606` ≤ 1.5 g, `307` ≤ max(100 mg, 25%). Keeps Great Value Chicken Broth apart and joins Bob's Red Mill Whole Chia Seeds and Terra Delyssa Olive Oil; flat `606`/`269` limits without a `%` term over-veto no-serving oils/butter/honey, and `10 kcal / 10%` misses Chobani Nonfat Plain Greek Yogurt (`90` vs `100.3` kcal per 170 g) by 0.27 kcal.
