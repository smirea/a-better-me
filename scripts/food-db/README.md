# North American food catalog

The [server](../../server/src/food/database.ts) reads a versioned catalog built from [Open Food Facts](https://static.openfoodfacts.org/data/openfoodfacts-products.jsonl.gz), [USDA Branded Foods](https://fdc.nal.usda.gov/download-datasets/) and reviewed package labels. The [project notes](../../docs/research/food-search.md) cover source selection and measurements. See [food data](../../docs/decisions/food-data.md#our-own-food-database) for what happens to saved foods and changes to a label.

## Refresh

Run from the repository root. Worktrees share `.data/food-db` in the main checkout, including the working copy of `curation.tsv`.

```sh
nice -n 10 bun scripts/food-db/download.ts
nice -n 10 bun scripts/food-db/ingest.ts
nice -n 10 bun --smol scripts/food-db/build.ts
bun scripts/food-db/release.ts
```

1. The downloader discovers the latest dated USDA Branded CSV zip, checks the current Open Food Facts JSONL gzip and reuses unchanged files. Interrupted downloads resume against the same archive. The last good local files remain in place until replacements pass the size check. If curation is missing, the downloader restores it from the pinned release. It leaves local edits alone.
2. Ingest streams both archives into `stage/work.sqlite`. It keeps US, Canadian and Mexican Open Food Facts records and US USDA revisions. The full JSON identifies where a nutrient came from and when the label was entered. Calculated estimates and a recent metadata edit carry different evidence from a package label.
3. The builder applies [cleaning](clean.ts), resolves conflicting sources, applies package decisions and joins matching products. It writes `out/products.ndjson` in descending scan order and `out/dropped.ndjson.gz` with the reasons for exclusions. Review skipped decisions and conflicting links in its summary against the staged records. Rebuilding after a curation change only needs the last two commands.
4. The release step checks each row against [Product](../../server/src/food/database.ts) and the label checks in [release.ts](release.ts), then writes the local files. A malformed record or repeated barcode stops the release.

## What counts as the same food

- Some current USDA rows have 11 digits beginning with zero. If the value already passes the [GS1 check](https://ref.gs1.org/standards/genspecs/15.0.0/#page=465), leave it alone. Otherwise the builder checks which six leading digits occur on valid UPCs from the same owner. When only the interpretation with an omitted check digit fits, the full UPC can point to the original package. A store code, another observation at the short code or any source or review at the destination blocks this inference. Two existing records still need an ordinary match or review.
- The February 20–21, 2025 restaurant import in Open Food Facts gave menu items artificial IDs and often used 100 g for a whole order. [The builder](build.ts) checks the importer, timestamp and restaurant name format before admitting a barcode, leaving other observations at the same code eligible.
- [Serving comparisons](../../server/src/food/label.ts) consider both packages' servings. A label per 100 g or a pinch calls for a meaningful comparison amount. A tablespoon of two dips can look the same when a tub of each differs. Missing values are unknown. A form full of zeros may describe a real zero-calorie serving or an empty form, which the builder checks against comparable names and portions.
- [Plain foods](build.ts) use the same comparison as the server, including salted and unsalted variants. A label in mL requires a usable volume on the plain food. The package keeps its own label.
- The builder checks the market, formula and unit before joining packages. It keeps differences in serving, total package weight or volume, ingredient list and reported nutrition by barcode. One bad label does not invalidate a whole family of sizes.
- Search can group equivalent results without merging their barcode records. Manufacturer, product words, formula, serving size, country and package amount can all distinguish a match. A prefix index narrows the candidates, then [the same scoring code](../../server/src/food/database.ts) ranks full and precomputed lists. Queries for a specific package size use the full candidates.

## Updating names and brands

- Correct an individual package in the curation file below. Enter the brand as printed. The importer cleans source names before applying reviewed spellings.
- [Search terms](../../server/src/food/search-terms.json) lists normalized spellings for both the index and the query, contextual alternatives that keep the literal query, and descriptions that may be implicit in a product name. [House brands](../../server/src/food/house-brands.json) lists the labels a store name can find. Rebuild the search files when changing indexed spellings or ranking so the short lists and full search agree.
- `corrections` in that same file pairs a known misspelling with its intended word after normalization and singularization. For example, “tortilas” becomes `tortila` and can retry as `tortilla` after a miss. A single unscanned listing can also yield to a much more frequent spelling after a miss, subject to the [search rules](../../docs/decisions/food-data.md#our-own-food-database). These retries only affect queries and need no catalog rebuild.
- [Label brands](label-brands.json) supplies brand clues for serving units and sodium checks. A brand can have several spellings. A name followed by a word under `exceptBefore` gives no clue. Check the resulting servings in the next build.

## Package decisions

`curation.tsv` has one tab-separated row per reviewed package. [The parser](build.ts) also accepts the previous header without the final column.

```text
barcode	drop	numbers	same	name	short	brand	plain	parts	seen_name	seen_macros	portion
```

- `barcode` is the 14-digit id or a store-specific id such as `trader-joes-665636`. `drop` excludes a package classified as `foreign` or `notfood`.
- `seen_name` and `seen_macros` record what was reviewed. The latter uses `k/p/f/c/sug/na` per 100, with `?` for unknowns. A changed product can invalidate the whole decision. Changed numbers can invalidate just the label correction.
- `numbers` can be `serving` for a serving entered as per 100, `macros` for calories per 100 with macros per serving, or `wrong` to use the other source when available and otherwise clear unreliable numbers.
- `same` names a target barcode. A leading `^` prefers that target when numbers agree. A leading `!` resolves a known bad panel in favor of the target. A market mismatch blocks either link. Older packages with no recent evidence need a matching previous label even when a link was forced. The builder follows chains and checks each package against the combined label. If a link discards a reviewed serving or nutrition panel, the build reports its barcode. Recheck the link against the package photo.
- `name`, `short`, `brand`, `plain` and `parts` record corrections. `none` clears a short name or brand or blocks an automatic match to a plain food. A generic rename can expire when the source gains a more specific flavor or variant.
- A reviewed `plain` link can identify an older barcode. The old label must still agree with that food at the serving printed on the package. It supplies neither nutrition nor a decision for other packages with the same name.
- `portion` is JSON for one package. `quantity` and `unit` (`g` or `mL`) describe a serving. Optional `text` names the portion and `total` is the entire package in the same unit. A reviewed `nutrients` object gives the amounts printed for that serving, including `k` and only other known values. Omit `ingredients` to keep the imported list, supply a verified list, or use `null` to clear a list known to be wrong. A label or a corrected `market` (`CA` or `MX`) carries a `sourceUrl` so the evidence can be checked again. A serving and a pack total can be corrected without supplying new nutrition.

A package missing from both archives can enter through a sourced panel with a name and brand. Record the label name and per-100 values in the seen columns to detect a changed formula on the next import. The builder checks for a source record before filtering, so a rejected or discontinued package cannot return through a correction.

## Publishing a release

The local build prints `<date>-<hash>`. The hash covers the barcode records, search files, directory and curation. Under `food/<release>/`, each barcode belongs to a `barcodes/<last four digits>.ndjson.gz` file. The `search/<prefix>.tsv.gz` files include frequent labels. Files starting with `~` hold the leading matches for busy single-word searches. The directory `index.json.gz` records prefix counts, brand spellings, partial words and vocabulary.

Run `bun scripts/food-db/release.ts upload` before changing `RELEASE` in [database.ts](../../server/src/food/database.ts). Upload resumes missing files, including `curation.tsv.gz`, and writes the directory last to mark completion. Set `RELEASE` to the printed name, verify searches and scans, then deploy. Changes to [word normalization](../../server/src/food/words.ts), grouping or precomputed ranking need a matching rebuild because the server reads their output.

Several candidates can be uploaded while production still uses the same release. When the pin changes, CI removes older releases after a successful Worker deploy. It keeps the deployed release, the previous pin and one more recent complete release for comparison. Newer and incomplete uploads stay untouched. <!-- codex/gpt-6-3-astra (persistent). Multiple candidate uploads on one branch could otherwise delete the live catalog. -->

<!-- Recorded by codex/gpt-6-3-astra (persistent) for the North American catalog refresh. The shared build folder, source snapshots, completion marker and release pin keep a partial download, changed barcode or unfinished upload from silently changing a logged label. -->
