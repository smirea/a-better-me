# Our own food database

Builds `out/products.ndjson` (matching `Product` in [database.ts](../../server/src/food/database.ts)) from the Open Food Facts CSV export, USDA FoodData Central Branded Foods CSV zip, and `.data/food-db/curation.tsv`, then packs and uploads immutable releases that the server reads for scans and branded searches ([why](../../docs/decisions/food-data.md#our-own-food-database)). Everything lives under the main checkout's `.data/food-db/` (`FOOD_DIR` in [data-file.ts](../../server/src/data-file.ts)), shared across worktrees.

## Pipeline (in order)

1. **`download.ts`** — downloads both source archives once into `.data/food-db/sources/` and restores `.data/food-db/curation.tsv` from `food/<RELEASE>/curation.tsv.gz` in R2 when missing locally (no per-product fetches or paid APIs).
2. **`ingest.ts`** — streams both archives into `.data/food-db/stage/work.sqlite` and `.data/food-db/stage/dropped-not-us.ndjson.gz`, stopping on any non-zero archive extraction exit code.
3. **`clean.ts`** — solid/liquid unit inference and normalization, nutrition repairs (`label.ts` `contradiction` at both 100 and serving, macros-per-serving and full-serving rescaling, kJ-as-kcal, cup-as-100, Na/K 1000x, duplicate minerals, net carbs, missing fat, sat-fat > total-fat cleanup, calorie-app `255`/`209` guess stripping, unit-mixup vitamin/mineral caps, source-less alcohol/polyol/caffeine stripping, USDA-first merge when macros agree or OFF is bot-touched/repaired/guessed), drop filters (foreign/non-US GS1, non-food, non-food supplements — keeping real foods, drinks, protein, collagen, and creatine while dropping vitamins, minerals, fish oil, and pills — stale, discontinued, unusable names), US store codes (`trader-joes-<digits>`, `h-e-b-<digits>`, `whole-foods-market-<digits>`, etc.), brand/name/serving-text cleaning (including recovering full product titles placed in OFF's brand field), and OCR-free ingredients (preferring USDA).
4. **`build.ts`** — merges OFF + USDA (sorting USDA revisions by newest date, `rev_rank`, and `fdc_id`), applies settled per-package decisions from `.data/food-db/curation.tsv` (failing early if missing or malformed), collapses branded duplicates across brand spellings/harmless word differences/package sizes, matches plain foods with salt-twin selection derived from `shared/food/plain-foods.json`, validates every record via `release.ts`'s `checkRecord`, and atomically writes `out/products.ndjson` and `out/dropped.ndjson.gz`.
5. **`release.ts`** — validates `out/products.ndjson` against `Product`, collapses remaining same-brand reformulation duplicates in the search index while preserving every barcode lookup, packs `barcodes/<0000..9999>.ndjson.gz`, `names.tsv.gz`, and `names-unscanned.tsv.gz` into `.data/food-db/release`, and uploads barcodes, `curation.tsv.gz`, and `names.tsv.gz` (last) to R2.
6. **`lib.ts`** — shared paths, `curationKey`, barcode/package-size parsers, `labelInGrams` oil density conversion, checked `streamCmd` + streaming CSV/TSV readers, and atomic NDJSON/gzip writers.

## Commands

```sh
nice -n 10 bun scripts/food-db/download.ts
nice -n 10 bun scripts/food-db/ingest.ts
nice -n 10 bun scripts/food-db/build.ts           # writes .data/food-db/out/products.ndjson
bun scripts/food-db/release.ts                    # checks every record and writes .data/food-db/release
bun scripts/food-db/release.ts upload             # uploads barcodes, curation.tsv.gz, names.tsv.gz; keeps last three releases
```

## Output & Matching Rules

- **`out/products.ndjson`**: one JSON object per line matching `Product` in [database.ts](../../server/src/food/database.ts), UTF-8, `\n` only, sorted by scans descending then has-nutrients then first barcode, deterministic for the same input. A record with `plain` keeps its own nutrients, ingredients, and serving.
- **A serving counts the same** (`countsTheSame` in [label.ts](../../server/src/food/label.ts), which the server uses too) when, for one serving, each present nutrient is within: calories 15 kcal or 10%; protein and fat 2.5 g or 10%; carbs 3 g or 10%; sugar 5 g or 25%; fiber 4 g or 25%; saturated fat 2 g or 25%; sodium 150 mg or 30%. Missing nutrients on either side say nothing.
- **Comparing against a plain food**: at `comparedAt` in [label.ts](../../server/src/food/label.ts), as the server does: the label's serving, or the plain food's usual size when the label is per 100 or for a pinch. A label per 100 must also count the same in the serving its package names. A label in mL never matches a plain food that has no cup or spoon, since nothing says what it weighs. When a salted/unsalted twin exists in `plain-foods.json` and fits closer on sodium (without assigning an unsalted plain food when ingredients list salt), the twin is chosen.
- **Grams or mL**: a serving filed in mL is in grams when the package's own words say so (`isWeighed` in `clean.ts`): "1/2 cup (127 g)", 28 for a quarter cup of pecans, "6 pieces", or a name like "Sardines in Olive Oil".
- **Nothing but zeros** is a label where products of such names have nothing in as much, and else a form left empty, so the product has no numbers (`emptyForms` in `build.ts`). The database's own names tell, by words and pairs of words, so there is no list to keep: vinegar and an oil spray count nothing, noodles and a spoon of oil don't.
- **Two sources of one package** are each judged by their own serving, and neither says anything about whether the other is empty. When the one that is taken is empty, the other's numbers are, with its serving, container, and weight.
- **Every package of a product counts the same as the numbers it has.** That is at a serving of either, since 30 g of two dips can be alike where a 90 g tub isn't. Counting the same doesn't chain (102, 116, and 129 kcal), so packages are compared with the one whose numbers the product takes: the most complete, then the newest from USDA. What only another package tells, such as its sodium, counts as the product's from then on. Only a forced `same` joins what differs, and such a package then goes where its target goes. When a product is a plain food, the packages of it that don't count the same as that are products of their own. The serving is that of the package scanned most.
- **A package that leaves out a number** is joined after those that have it. When it fits several products that differ in just what it leaves out, it joins one only if that has over 80% of the scans and packages seen. Else it stays alone, and when it is the calories, a photo of its label says which it is.
- **A container** is what the package it is on says it holds. When joined packages differ, the product has no "1 container" and each package's weight is its own. A package's weight is from the source of its numbers (`pickPackage`), but many type a serving's into Open Food Facts, so USDA's stands beside one under two servings.
- **Release layout (`food/<release>/`)**: `barcodes/<last four digits>.ndjson.gz` (10,000 files; multi-barcode records appear in each ending; short store codes zero-padded), `names-unscanned.tsv.gz`, `curation.tsv.gz`, and `names.tsv.gz` (written last as the completeness marker).

## Curation File (`.data/food-db/curation.tsv`)

One settled row per curated package (sorted by unique `barcode`, order-independent, no rounds or auxiliary lookup files). `build.ts` stops with an error if the file is missing or any line is malformed; decisions for packages no longer in the downloads are counted (`missingFromSource`) rather than failing.

Columns (`\t`-separated, header required):
`barcode	drop	numbers	same	name	short	brand	plain	parts	seen_name	seen_macros`

- **`drop`**: `foreign` or `notfood` — drops the package to `out/dropped.ndjson.gz`.
- **`numbers`**: `serving` (whole serving typed as per 100 — rescale all nutrients by `100/serving`), `macros` (calories per 100, macros per serving — rescale non-calorie nutrients), or `wrong` (fall back to alternate source, else clear). Skipped as stale when current clean source numbers no longer match `seen_macros`.
- **`seen_name`**, **`seen_macros`** (`k/p/f/c/sug/na` per 100): what the sources said when it was decided, on every row. When neither is what they say now, the barcode is another product's, and nothing on the row is applied. A `same` that leads to it isn't either, but the rest of that row is.
- **`same`**: `<target-barcode>` (merge if numbers agree, with the target's and with those the product takes), `!<target-barcode>` (force-merge regardless of macro disagreement, preferring target), or `^<target-barcode>` (merge if numbers agree, preferring target). Followed to the end, so A same as B same as C is one product in any order of the rows; when B no longer agrees with C, A stays with B. Applied before group metadata; dropped stale packages with a live target are adopted as aliases.
- **`name`**, **`short`**, **`brand`**, **`plain`**, **`parts`**: settled product metadata (`none` clears `short`/`brand` or blocks auto-plain matching). A generic `name` override is skipped as stale if the source later gains strictly more specific words beyond `seen_name`.

## Publishing a Release

1. Run `bun scripts/food-db/release.ts` and check the printed release name (`<date>-<hash>`; the hash covers `curation.tsv` too).
2. Run `bun scripts/food-db/release.ts upload` before merging (safe to re-run; uploads barcodes, `curation.tsv.gz`, then `names.tsv.gz`, and keeps the last three whole releases uploaded, including `RELEASE`).
3. Update `RELEASE` in [database.ts](../../server/src/food/database.ts), test scans and searches locally, then merge and deploy. Changes to [words.ts](../../server/src/food/words.ts) also require a new release.
