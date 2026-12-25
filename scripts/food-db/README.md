# Food Database Build (Stage 1)

Offline data build from the whole published **Open Food Facts** CSV export and **USDA FoodData Central Branded Foods** CSV release (`2026-10-29`), evaluated against A Better Me's 583 plain foods (`shared/food/plain-foods.json`) and server label rules (`server/src/food/label.ts`).

No new dependencies were added; every script runs directly with `bun` and reuses `server/src/food/{find,label,words}.ts` and `shared/food/{food,nutrients}.ts`.

## Files & Usage

All downloads and outputs live in `/Users/stefan/code/a-better-me/.data/food-db/` (git-ignored):

- `sources/` — pinned whole-dataset downloads (`en.openfoodfacts.org.products.csv.gz`, `FoodData_Central_branded_food_csv_2026-10-29.zip`), fetched once with `User-Agent: food-db-build/1.0`.
- `out/products.ndjson` (`.gz`, `.zst`) — full deduplicated product catalog (`655,623` rows).
- `out/products-minimal.ndjson` (`.gz`, `.zst`) — scan/search minimal projection.
- `out/plain-matches.ndjson` — products matched to `shared/food/plain-foods.json` (`13,608` products / `16,418` barcodes).
- `out/proposed-plain-foods.json` — top 200 multi-brand generic food clusters missing from `plain-foods.json`.
- `out/dropped.ndjson.gz` — every dropped row with its drop reason so any rule can be reversed.
- `out/stats.json`, `out/sizes.json` — machine-readable build counts and size measurements.

Run end-to-end:

```bash
nice -n 10 bun scripts/food-db/download.ts
nice -n 10 bun scripts/food-db/ingest.ts
nice -n 10 bun scripts/food-db/build.ts
nice -n 10 bun scripts/food-db/plain.ts
nice -n 10 bun scripts/food-db/audit.ts
nice -n 10 bun scripts/food-db/measure.ts
```

---

## 1. Counts at Each Step

### Raw Inputs

| Source | Raw Rows | Notes |
| --- | ---: | --- |
| Open Food Facts CSV (`2026-12-25`) | 4,984,087 | 1,022,138 tagged US/PR/VI; 3,961,949 non-US |
| USDA Branded Foods CSV (`2026-10-29`) | 2,010,212 | 2,009,095 US rows across 465,622 unique raw GTINs (26,201,321 nutrient rows); 1,117 NZ rows |
| **Combined raw rows** | **6,994,299** | |

### Deduplication & Collapsing

| Step | Before | After | Collapsed / Merged |
| --- | ---: | ---: | --- |
| USDA historical revisions (`fdc_id` -> latest 2 per raw GTIN) | 2,009,095 | 465,622 raw GTINs | 1,543,473 older snapshots |
| USDA 12- vs 14-digit zero-padding (`packageId`) | 463,164 raw GTINs | 439,739 14-digit GTINs | 23,425 internal USDA duplicates |
| Same 14-digit GTIN across OFF + USDA | 896,165 OFF + 439,739 USDA | 969,300 distinct GTINs | 366,604 barcodes in both sources (83.4% of USDA) |
| Store-packed barcodes (`2`-prefix / short, `storeUnknown: true`) | 90,543 raw rows | 38,294 kept products | Across 40,908 item codes (sub-clustered by name + macros so unrelated stores don't collide) |
| Same brand + name across package sizes (matching macros via `label.ts`) | 696,534 kept barcode rows | **655,623 products** | 40,911 package-size barcodes collapsed into 28,227 multi-barcode products |

### Drop Rules (`out/dropped.ndjson.gz`)

Every dropped row is saved in `out/dropped.ndjson.gz` with its `reason`:

| Drop Rule | Rows Dropped | Definition |
| --- | ---: | --- |
| `not_us` | 3,976,486 | 3,961,949 OFF non-US + 1,117 USDA NZ + 13,420 OFF-only non-US-prefix products tagged with foreign primary markets (France, Morocco, UK, Germany, etc.) or non-English labels |
| `stale` | 190,126 | 0 scans, no photo, and last change `< 2022-01-01` (5+ years), or OFF-only created `< 2024-01-01` with only bot edits |
| `no_numbers_and_no_ingredients` | 91,759 | No usable nutrition (empty, all-zero without serving, or unrepaired contradiction) and no ingredients text |
| `invalid_barcode` | 37,883 | Non-numeric, `< 6` or `> 14` digits, all-zeros, QR/receipt/gift-card codes |
| `no_usable_name` | 19,783 | Empty, `< 2` letters, barcode-only, or placeholder (`unknown`, `test`, `product`, etc.) |
| `supplement` | 8,376 | Vitamins, minerals, herbal/probiotic/fish-oil capsules, tablets, softgels, gummies (preserving protein powders/bars/shakes, meal shakes, electrolytes, tea, coffee pods) |
| `discontinued` | 1,239 | Marked `discontinued_date` in USDA with no live OFF scan or photo |
| `non_food` | 866 | OTC medicines, cosmetics, soaps, tobacco, pet food |

### Final `products` Summary

- **Products**: `655,623` (covering `696,534` distinct barcodes/item codes)
- **With valid/repaired nutrition**: `634,915` (`96.8%`)
- **With ingredients**: `331,763` (`50.6%`)
- **With ≥ 1 OFF scan**: `138,498` (`21.1%`)
- **With photo**: `409,882` (`62.5%`)
- **Source breakdown**: `115,551` merged from both OFF & USDA (`17.6%`), `98,221` USDA-only (`14.9%`), `441,851` OFF-only (`67.4%`)

---

## 2. Nutrient Validation & Repairs

Reuses `contradiction()` from `server/src/food/label.ts` (evaluated at printed serving when `< 100` g/mL to respect US label rounding, plus a guard against `> 30 kcal` with `0 g` protein/fat/carbs on non-alcoholic foods). Missing nutrients stay omitted (unknown), never zero.

| Rule | Action | Count | How Detected / Repaired |
| --- | --- | ---: | --- |
| `net_carbs_as_total` | repaired | 8,141 | Cross-source (`c + fiber ≈ usda.c`) or self (`c < fiber - 1` where `c + fiber` fits macros & `<= 100 g`) |
| `contradiction_fallback` | repaired | 3,616 | Newer source failed `contradiction()`; fell back to the other source |
| `duplicate_mineral` | dropped | 3,039 | Trace mineral (`Fe`, `Zn`, `Cu`, `Mn` `>= 10 mg`) copied verbatim from `Ca`/`K`/`Na`/`P`, or 3+ identical macro minerals |
| `duplicate_mineral` | repaired | 868 | Equal minerals in one source resolved by the other source |
| `cup_as_100g` | repaired | 2,216 | Cross-source ratio `≈ serving / 100` (disambiguating 1-serving-as-100g vs double-divided via US label roundness), self-contradiction resolved by `/ (serving/100)`, or single-source fluid milk/juice/soda with exact 1-cup panel values under 100 mL |
| `sodium_x1000` | repaired | 1,522 | Cross-source `~1000x` ratio or `Na > 45,000 mg/100g` (mg entered as g) where `/ 1000` is plausible |
| `sodium_x1000` | dropped | 1,097 | Unprovable `> 20,000 mg` on non-salt food, `> 45M`, or `0 < Na < 1 mg` with salt in ingredients |
| `usda_fallback_revision` | repaired | 1,024 | Newest USDA `fdc_id` was empty or contradictory; used previous valid USDA revision |
| `impossible_iron` | dropped | 799 | `Fe > 200 mg / 100 g` |
| `potassium_x1000` | repaired | 324 | Cross-source `~1000x` ratio or `K > 55,000 mg/100g` where `/ 1000` is plausible |
| `potassium_x1000` | dropped | 153 | Unprovable `K > 20,000 mg` on non-salt/electrolyte food |
| `impossible_fiber` | dropped | 322 | `fiber > c` where `c + fiber` exceeds 100 g or contradicts calories |
| `fat_missing_beside_sat_fat` | repaired | 297 | Missing `f` beside `606 > 0` filled from other source or `606 + 645 + 646 + 693` sum |
| `fat_missing_beside_sat_fat` | dropped | 213 | Impossible `f = 0` beside `606 > 0.5` dropped to unknown |
| `fl_oz_as_ml` | repaired | 5 | Beverage nutrients divided by fl oz instead of mL (29.57x inflated) |
| USDA unit repair (`ingest.ts`) | repaired | 5,826 | Corrupted USDA LI `serving_size_unit` (`MG`, `IU`, `MC`) on solid/liquid foods restored to `g`/`mL` |

---

## 3. Plain Foods Matching & Proposed Additions

Using `differences()`, `proves()`, and `isCalled()` from `server/src/food/label.ts` against `shared/food/plain-foods.json`:

- **Matched**: `13,608` products (`16,418` barcodes) matched to `424 / 583` existing plain foods.
- **Name-matched but nutrition disagreed**: `49,424` products. Top systematic causes:
  1. **Olive oil** (`483` products across `154` brands): `15 mL` (`13.5–14 g`) filed as `15 g`, yielding `800 kcal / 93.3 g fat` per 100 g vs USDA's `884 kcal / 100 g` per 100 g.
  2. **Boneless skinless raw chicken breast** (`422` products across `156` brands): modern trimmed retail labels cluster at `104 kcal, 22.3 g P, 1.34 g F` vs SR Legacy's `120 kcal, 22.5 g P, 2.62 g F`.
  3. **Whole & 2% milk** (`~300` products): macro values match USDA, but US retail labels print `120–130 mg` sodium per cup vs SR Legacy's `105 mg`, tripping `label.ts`'s sodium tolerance.
  4. **String cheese** (`281` products across `152` brands): currently an alias of `Mozzarella, part-skim` (`254 kcal, 15.9 g F`), whereas US string cheese sticks cluster tightly around `286 kcal, 25 g P, 21.4 g F, 714 mg Na`.

### Curated Proposed Missing Plain Foods

Taken from multi-brand clusters with tight nutrition agreement (median of agreeing labels per 100 g or 100 mL, plus usual sizes):

| Proposed Plain Food | Agreeing / Total (Brands) | Unit | kcal | P (g) | F (g) | Sat (g) | C (g) | Fib (g) | Sug (g) | Na (mg) | Usual Sizes |
| --- | ---: | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Tortilla chips | 1,426 / 1,537 (463) | g | 500 | 7.1 | 25.0 | 3.6 | 64.3 | 7.1 | 0.0 | 393 | serving (28 g) |
| Potato chips | 1,454 / 1,514 (410) | g | 536 | 7.1 | 32.1 | 5.4 | 53.6 | 3.6 | 3.5 | 564 | serving (28 g) |
| Pepper jack cheese | 500 / 635 (280) | g | 367 | 23.8 | 28.6 | 17.9 | 3.5 | 0.0 | 0.0 | 643 | serving (28 g), slice (23 g) |
| Colby jack cheese | 558 / 639 (204) | g | 393 | 24.7 | 32.1 | 17.9 | 2.8 | 0.0 | 0.0 | 607 | serving (28 g), cup (112 g) |
| Lemonade | 299 / 499 (316) | mL | 45 | 0.0 | 0.0 | 0.0 | 11.3 | 0.0 | 10.8 | 4 | cup (240 mL) |
| Kimchi | 308 / 507 (261) | g | 36 | 1.8 | 0.0 | 0.0 | 6.9 | 3.3 | 3.3 | 653 | serving (28 g) |
| String cheese *(split from part-skim mozz)* | 281 / 322 (152) | g | 286 | 25.0 | 21.4 | 12.5 | 3.6 | 0.0 | 0.0 | 714 | stick (28 g) |
| Potato gnocchi | 205 / 324 (194) | g | 158 | 4.2 | 0.4 | 0.0 | 34.1 | 1.7 | 0.7 | 400 | serving (140 g), cup (145 g) |
| Pizza sauce | 222 / 305 (193) | g | 49 | 1.6 | 1.6 | 0.0 | 8.2 | 1.6 | 4.9 | 397 | serving (62 g), cup (246 g) |
| Basmati rice, dry | 218 / 346 (186) | g | 356 | 8.0 | 0.0 | 0.0 | 77.8 | 2.0 | 0.0 | 0 | serving (45 g), cup (180 g) |
| Collagen peptides | 290 / 334 (164) | g | 354 | 90.0 | 0.0 | 0.0 | 0.0 | — | 0.0 | 350 | scoop (11 g), serving (14 g) |
| Plantain chips | 294 / 323 (155) | g | 511 | 3.6 | 28.6 | 8.3 | 64.3 | 3.6 | 0.0 | 190 | serving (28 g) |
| Dried mango | 234 / 251 (152) | g | 350 | 2.5 | 0.0 | 0.0 | 85.0 | 4.7 | 64.0 | 75 | serving (40 g) |
| Chicken noodle soup | 149 / 206 (123) | g | 44 | 2.9 | 1.0 | 0.2 | 5.3 | 0.4 | 0.7 | 290 | cup (245 g), can (454 g) |
| Baked beans | 192 / 249 (107) | g | 115 | 5.4 | 0.8 | 0.0 | 23.1 | 4.6 | 9.2 | 408 | serving (130 g), cup (260 g) |
| Cinnamon raisin bagel | 120 / 124 (93) | g | 271 | 9.0 | 1.2 | 0.0 | 56.5 | 2.8 | 9.5 | 412 | bagel (94 g) |
| Turkey bacon | 89 / 186 (86) | g | 179 | 21.4 | 8.9 | 1.8 | 0.0 | 0.0 | 0.0 | 750 | serving (28 g), slice (14 g) |
| Everything bagel | 113 / 186 (80) | g | 274 | 9.6 | 2.9 | 0.0 | 53.2 | 2.7 | 5.2 | 486 | bagel (95 g) |
| Cacao nibs | 55 / 80 (58) | g | 570 | 13.3 | 44.4 | 26.7 | 33.3 | 21.4 | 0.0 | 0 | serving (28 g) |
| Oat milk, unsweetened | 63 / 89 (51) | mL | 42 | 0.8 | 1.7 | 0.2 | 6.7 | 0.4 | 2.8 | 46 | cup (240 mL) |
| Chickpea pasta, dry | 73 / 95 (34) | g | 353 | 21.4 | 5.5 | 0.0 | 60.0 | 10.9 | 3.1 | 15 | serving (56 g) |
| Bone broth, chicken | 32 / 36 (31) | mL | 17 | 3.8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 146 | cup (240 mL) |

*(Note: `Coconut water`, `Hamburger bun` (with `hot dog bun`), `Naan`, `Hemp hearts`, `Sourdough bread`, and `Jasmine rice` (under `White rice, dry`) already exist in `plain-foods.json`; several others in `out/proposed-plain-foods.json` are alias/variant gaps rather than new foods.)*

---

## 4. Self-Audit Results (Before vs After Systematic Fixes)

### 200 Most Scanned + 200 Random Products (Compared Against Raw OFF/USDA Rows)

Round 1 (seed `20261225`) uncovered six systematic bugs:
1. Foreign OFF products (France, Morocco, UK, Germany, etc.) incidentally tagged `en:united-states` dominated top scans (53.5% of Top 200). Fixed via `countries_tags` + GS1 prefix filtering (`isForeignOffTaggedUs`), preserving US/Canada UPC-A, US UPC-E, Aldi US (`4099100`/`406145`), and single-country US imports.
2. Non-food items (cigarettes, hand cream, hand soap, OTC pain & fever medicine) leaked through. Added `isNonFood` drop rule (`866` rows).
3. `cup_as_100g` self-repair divided a milk row with a single-field carb typo (`482.5 g`) by `4.7`, leaving `102.7 g` carbs per 100 mL. Added macro-calorie consistency guard.
4. `0 g P / 0 g F / 0 g C` with high calories (`42–250 kcal`) on non-alcoholic products (green tea, bottled water) slipped past `label.ts`'s alcohol allowance. Added non-alcohol zero-macro contradiction check.
5. Whole-bottle quantities (`1000–1500 mL`) entered as serving size, plus all-lowercase brands/names and no-space units (`177ml`, `33cl`). Fixed unit regex, serving ceiling (`< 1000`), and casing/suffix cleanup.
6. Plain-food no-nutrition fallback matched vegan `"Cheese"` to cheddar, `"Split peas"` to cooked, baby food `"Apple"` to raw apple, canned tuna in spring water to raw ahi tuna, and dried dill weed spice jars to fresh dill. Added baby-food, spice-jar, canned-in-water, and no-nutrition broad/cooked guards.

Re-sampled on fresh seed `20261226`:

| Error Kind | Top 200 Before | Top 200 After | Random 200 Before | Random 200 After |
| --- | ---: | ---: | ---: | ---: |
| Non-US foreign product leak | 107 (53.5%) | 1 (0.5%)* | 12 (6.0%) | 10 (5.0%)** |
| Dirty brand or name formatting | 17 (8.5%) | 11 (5.5%) | 2 (1.0%) | 3 (1.5%) |
| Non-food / missing nutrition (ingredients only) | 11 (5.5%) | 1 (0.5%) | 11 (5.5%) | 9 (4.5%) |
| Bad serving size (`>= 1000`) or solid/liquid unit | 7 (3.5%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) |
| Unrepaired bad nutrition / contradiction | 5 (2.5%) | 1 (0.5%)† | 5 (2.5%) | 1 (0.5%) |
| Bad automatic repair | 1 (0.5%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) |
| Supplement leaked as food | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) |

\* In Top 200 After, 3 of the 8 non-`00/01` prefix rows were 8-digit US UPC-E (`Pure Life`, `Coke`, `Dr Pepper`) and 4 were legitimate US-sold imports (`Rummo`, `Toblerone`, `Crespo`, `Mogu Mogu`).  
\*\* In Random 200 After, remaining non-US-prefix OFF-only rows had only `en:united-states` in `countries_tags` and English names (cannot be separated from US imports without external country-of-sale data).  
† The 1 row (`Ozarka Bottled Spring Water`) had its bogus `118 kcal` water nutrition caught and stripped by the new zero-macro check.

### 100 Random Plain Matches (Inspected by Eye)

- **Before (seed `20261225`)**: **94 / 100 correct (6.0% error rate)** — 3 ambiguous/wrong no-nutrition matches (vegan cheese, bare relish, dry split peas -> cooked), 1 baby food, 1 canned tuna in water -> raw tuna, 1 dried dill weed spice jar -> fresh dill.
- **After (seed `20261226`)**: **99 / 100 correct (1.0% error rate)** — 1 remaining error: a seasoned salt named `"Salt"` with no nutrition and `"SALT, SPICES INCLUDING ONION, GARLIC..."` in ingredients. All 99 others matched the right food, state (raw/cooked/dry/frozen), fat level, and unsweetened/plain status.

### Owner's Historical Barcodes (Aggregate Only — Private Data Omitted)

Evaluated against `tables.food_products` (`264` barcodes total: `253` standard GTINs, `6` store-packed, `5` named `<store>-<item>` codes):

- **Known in new DB**: **235 / 264 (`89.0%` overall; `90.7%` of scannable numeric barcodes; `97.1%` of barcodes present anywhere in OFF or USDA)**.
- **Unknown (`29`)**: `17` not present in either OFF or USDA, `7` dropped by our staleness rule (`scans = 0`, no photo, `< 2022`), `5` named `<store>-<item>` codes.
- **Nutrition agreement on the 235 known** (via `server/src/food/label.ts` `differences()`):
  - **183 / 235 (`77.9%`) agree on all 8 leading nutrients within US label rounding.**
  - **52 / 235 (`22.1%`) disagree**: `29` branded macro differences (reformulations or newer label photos photographed directly by the owner), `10` filed under a plain USDA food whose macros differ from the brand's printed label, `7` sodium-only difference, `3` fiber/sugar/sat-fat-only difference, `2` `g` vs `mL` unit difference only, `1` new DB had an unrepaired contradiction.
- **Plain food agreement** (`35` barcodes filed under one of the 583 plain foods): `11` matched the exact same plain food, **`0` matched a wrong plain food**, `24` unmatched (mostly the systematic label-vs-USDA gaps noted in §3: chicken breast, milk sodium, olive oil 15 mL-as-15 g, or custom/specific cuts).

### 30 Everyday Searches

Comparing raw US source rows (`off_raw` + `usda_raw` latest revision) vs deduplicated `products` vs distinct foods after collapsing `plain`-matched products into their single plain food:

| Query | Raw US Rows | Surviving Products | Distinct Foods (Plain Collapsed) | Plain Catalog Entries |
| --- | ---: | ---: | ---: | ---: |
| steak tenderloin | 154 | 73 | 71 | 0 |
| ribeye | 1,123 | 434 | 434 | 2 |
| Greek yogurt | 7,230 | 3,297 | 3,275 | 3 |
| chia seeds | 1,094 | 513 | 421 | 1 |
| protein bar | 7,188 | 3,467 | 3,467 | 0 |
| oat milk | 654 | 418 | 418 | 0 |
| frozen pizza | 242 | 121 | 121 | 0 |
| chicken breast | 13,987 | 4,721 | 4,578 | 7 |
| rolled oats | 550 | 267 | 225 | 1 |
| almond butter | 2,661 | 1,232 | 1,188 | 1 |
| peanut butter | 17,574 | 7,924 | 7,902 | 1 |
| cottage cheese | 2,583 | 1,127 | 1,124 | 4 |
| string cheese | 1,130 | 468 | 463 | 1 |
| olive oil | 8,729 | 3,771 | 3,171 | 1 |
| black beans | 3,790 | 1,551 | 1,525 | 3 |
| jasmine rice | 1,286 | 681 | 582 | 2 |
| sourdough bread | 1,030 | 709 | 696 | 1 |
| sparkling water | 7,196 | 2,181 | 2,163 | 1 |
| whey protein | 4,051 | 2,792 | 2,792 | 0 |
| ground beef | 5,714 | 2,127 | 1,922 | 10 |
| salmon fillet | 1,036 | 331 | 312 | 1 |
| avocado oil | 1,159 | 674 | 547 | 1 |
| almond milk | 2,074 | 991 | 966 | 1 |
| coconut water | 2,309 | 961 | 935 | 1 |
| cheddar cheese | 13,276 | 4,911 | 4,507 | 1 |
| tortilla chips | 5,370 | 2,406 | 2,406 | 0 |
| marinara sauce | 1,549 | 617 | 613 | 1 |
| maple syrup | 1,791 | 793 | 678 | 1 |
| gnocchi | 847 | 501 | 501 | 0 |
| diet coke | 178 | 63 | 63 | 0 |

Overall across all 30 queries, raw US source rows dropped by **~55–65%** into deduplicated `products`, and plain foods collapse hundreds of identical store-brand staples (`olive oil`: `-600`, `cheddar cheese`: `-404`, `ground beef`: `-205`, `chicken breast`: `-143`, `avocado oil`: `-127`, `maple syrup`: `-115`, `jasmine rice`: `-99`, `chia seeds`: `-92`).

---

## 5. Output Sizes & Phone Name Index

| Artifact | Rows | Plain (MB) | Gzip (MB) | Zstd (MB) | Notes |
| --- | ---: | ---: | ---: | ---: | --- |
| Full `products.ndjson` | 655,623 | 625.19 | 113.01 | 83.34 | All fields (ingredients, categories, evidence, repairs) |
| Minimal `products-minimal.ndjson` | 655,623 | 174.72 | 41.91 | 34.65 | Only scan + search fields (`id`, `barcodes`, `brand`, `name`, `per`, `serving`, `nutrients`, `packages`, `plainId`, `scans`) |
| **Phone name index — All non-plain w/ kcal** | 616,202 | 45.21 TSV / 51.61 SQLite | 15.26 / 19.04 | 12.72 / 16.12 | 12.9 ms in-memory scan |
| **Phone name index — With scan or photo** | 400,119 | 28.38 TSV / 32.47 SQLite | 9.84 / 12.40 | 8.21 / 10.52 | 10.4 ms in-memory scan |
| **Phone name index — ≥ 1 scan** | 128,163 | 9.52 TSV / 10.86 SQLite | 3.41 / 4.16 | 2.78 / 3.51 | 3.3 ms in-memory scan |
| **Phone name index — ≥ 2 scans** | 39,832 | 3.01 TSV / 3.46 SQLite | 1.13 / 1.33 | 0.91 / 1.14 | 1.3 ms in-memory scan |

*(Phone name index columns: `id`, `brand`, `name`, `scans`, `unit`, `serving`, `k`, `p`, `f`, `c`. Plain-matched products are excluded since `usda-foods.sqlite` already covers them offline.)*

---

## 6. Top 10 Remaining Problems (by Products Touched)

| # | Problem | Products Touched | % of 655,623 |
| ---: | --- | ---: | ---: |
| 1 | Missing package weight (`grams`/`milliliters` unknown on all barcodes) | 390,364 | 59.5% |
| 2 | Missing ingredients statement | 323,860 | 49.4% |
| 3 | Missing all micronutrients (no Ca, Fe, K, Vit D, Vit C, Vit A) | 249,416 | 38.0% |
| 4 | Zero scans and no photo (active only via USDA 2022–2026 or recent OFF edit) | 224,462 | 34.2% |
| 5 | Missing serving size weight | 176,224 | 26.9% |
| 6 | Missing fiber, sugar, or sodium (among rows with nutrition) | 165,315 | 25.2% |
| 7 | Missing brand | 105,013 | 16.0% |
| 8 | Non-US barcode prefix on OFF-only rows (US imports + untagged foreign leaks) | 62,976 | 9.6% |
| 9 | Store-packed barcodes (`2`-prefix) with unknown store | 38,294 | 5.8% |
| 10 | Missing saturated fat beside `>= 1 g` total fat | 25,257 | 3.9% |

*(Smaller tail problems also tracked: `6,676` missing calories only, `5,474` mixed-case ALL-CAPS or abbreviated names, `3,522` unrepaired nutrition contradictions kept only for ingredients, `3,056` high-kcal `mL` rows that may include unprovable single-source cup-as-100mL beverages, `361` fat still missing beside saturated fat with no second source.)*

---

## 7. Where a Model Would Still Help (and Its Scope)

Deterministic rules handled deduplication, repairs, and high-precision plain matching (`99%` precision on 100-sample audit), leaving three tasks that genuinely need language judgment if we want higher recall/polish:

1. **Higher-recall plain food classification** (matching messy/wordy titles like *"Organic Grass-Fed Pasture Raised Large Grade A Brown Eggs, 12 ct"* or *"Kirkland Signature Organic Extra Virgin Italian Olive Oil"* that weren't covered by exact alias stems, plus flagging flavored/seasoned edge cases like seasoned salt): **~138,500 scanned products** (or `~400,000` with scan/photo) — ~120 chars input (`name + brand + first 120 chars ingredients`) ≈ `~5.5M` input tokens for the 138.5k scanned tier (`~16M` for 400k).
2. **Readable title/brand cleanup & short names** (fixing mixed-case shouting like `"MAYO Real Mayonnaise"`, splitting missing brands out of product names on `105,013` brandless rows, and generating `shortName`): **~110,000 rows** (missing-brand + dirty-name subset) — ~80 chars input ≈ `~2.5M` input tokens.
3. **Separable kit parts** (identifying salad kits / yogurt flips with separate dressing/topping packets, as `identify.ts` does): **~12,000–18,000** kit/bowl/salad rows — ~250 chars input ≈ `~1.2M` input tokens.

---

## 8. What Was Not Checked

- **Product-level visual truth against physical packages**: audit verified our output rows against the raw OFF/USDA source rows, not against physical grocery packages or label photos (except indirectly through the owner's 264 logged barcodes).
- **Non-US imports vs foreign leaks among single-country `en:united-states` OFF rows**: the `62,976` OFF-only non-US-prefix rows that had only `en:united-states` in `countries_tags` and English names were not individually verified as sold in US stores.
- **Micronutrient accuracy beyond the 5 repair rules**: vitamins (`Vit A`, `Vit D`, `Vit C`, `B` vitamins) and amino acids were not audited against external lab data beyond USDA unit verification and the duplicate-mineral/1000x/iron checks.
- **Unmatched plain-food false-negative rate**: we audited precision on 100 random plain matches (99/100 correct), and quantified recall on the owner's 35 plain-filed barcodes (11/35 matched, 0 wrong), but did not manually label 100 random *unmatched* products to measure corpus-wide recall.
- **On-device iOS Swift search latency and RAM footprint**: name-index scan latency (`1.3–12.9 ms`) was measured in Bun on macOS, not in Swift on an iPhone.
