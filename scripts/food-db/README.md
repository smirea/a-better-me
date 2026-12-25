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

## Round 2 Summary (2026-12-25, 191 reading files applied)

- **Counts**: 4,984,087 OFF + 2,010,212 USDA rows -> 980,222 US barcodes -> 657,881 kept single records -> 105,546 collapsed by brand+name -> **546,903 products** (115,781 scanned; 20,889 `plain` incl. 17 salt-twin swaps, 13,440 `like`, 241 `parts`, 237,776 English `size` units across 232 units, 49,760 read-but-silent `"none"` barcodes).
- **Serving rule** (`contract.md`): per serving (using the plain food's first size when missing or `< 15` and `< half` the first size; `100` for two products), each nutrient within `k` ≤ max(15 kcal, 10%), `p/f/c` ≤ max(2 g, 10%), `269/291` ≤ max(3 g, 15%), `606` ≤ max(1.5 g, 20%), `307` ≤ max(100 mg, 25%), OR explained by label rounding (`differences` in `label.ts`). Sodium-only failures try the salted/unsalted twin in `reading/salt-twins.tsv`.
- **Store codes & brand/duplicate collapse**: US store codes use `slug()` (`trader-joes-`, `h-e-b-`, `whole-foods-market-`, etc.); brands collapse ignoring spaces, punctuation, and accents with the most common spelling kept; filler words (`protein bar`, `bars`, `the`, `pure`, `original`, etc.) are stripped for collapse matching, and newest/USDA numbers win.
- **Read-but-silent rows**: barcodes in finished `reading/todo/<reader>/<packet>.tsv` packets without an explicit `plain` line in `reading/done/` are recorded as `"none"` in `decisions.tsv` and never receive a rule-assigned plain food.
