# Finding the right food

The goal is to type what is on a US or North American package, recognize the right result and log the amount eaten. A scan of that package should agree. A different flavor, formula, serving or country can change the answer even when the name looks the same.

## Starting point

On December 26, 2026 the [catalog builder](../../scripts/food-db/README.md) used the October 29 USDA Branded download, an Open Food Facts export and 143,240 package decisions. Release `2026-12-25-77abd6cb` had 533,361 products. The downloader reused any local archive indefinitely. Search checked the smaller index first and stopped when it found ten foods, even when a better match was in the larger index.

## What to check

| Option | Decision to make | Evidence |
| --- | --- | --- |
| Refresh the two current sources | Can we detect a newer file and repeat a build without losing decisions? | Publication dates, changed packages and reproducible inputs |
| Add a source | Which public downloads, brand labels, store pages or menu feeds add reliable US or Canadian foods? | Actual fetches, identifiers, market, units, date, availability and terms |
| Correct labels and amounts | Where do the source, the package and the amount logged disagree? | Whole-catalog checks followed by comparisons to actual labels |
| Consolidate results | Which repeats can share a result while keeping all useful variants and barcodes? | Same-name packages, serving comparisons and scans |
| Improve matching and speed | Can people find a product by the words they use, including partial names? | Fixed queries on the current and candidate releases, result order and response times |

The [food data contract](../decisions/food-data.md) describes how a selected result becomes a food and what happens to existing entries. Catalog measurements and checks of published labels answer different questions. A coherent set of numbers alone cannot establish that a label is current.

## What the sources can tell us

Checked on December 26, 2026. A URL that answers today says little about the right to copy a catalog, how often it changes, or whether a particular panel belongs to the package in hand.

| Source | What we verified | Use here |
| --- | --- | --- |
| [USDA FoodData Central Branded](https://fdc.nal.usda.gov/download-datasets/) | The October 29 archive had 2,009,095 US rows including old revisions, 1,117 from New Zealand and none from Canada or Mexico. The [documentation](https://fdc.nal.usda.gov/GBFPD_Documentation/) distinguishes the April and October downloads from the monthly API. [USDA publishes under CC0](https://fdc.nal.usda.gov/faq/). | Find the newest dated CSV zip on each refresh. Prefer the as-sold panel over a prepared one when the dates tie. Keep earlier revisions available for comparison. |
| [USDA API](https://fdc.nal.usda.gov/api-guide/) and Branded JSON | The public demo key returned HTTP 429. In a sample of 2,341 JSON records the serving calorie field generally reproduced the CSV per-100 value scaled to a serving and rounded to three significant figures. It cannot recover the exact digits on the box. | The CSV stays the repeatable bulk source. An API response is useful for checking a specific new UPC between releases. Searching in the app never depends on it. |
| [Open Food Facts JSONL](https://static.openfoodfacts.org/data/openfoodfacts-products.jsonl.gz) | The full [nutrition structure](https://openfoodfacts.github.io/openfoodfacts-server/dev/ref-perl-pod/ProductOpener/Nutrition.html) distinguishes the source of each value. In the first 100,000 rows, 39,951 North American entries included an added-sugar estimate. This is a barcode-ordered diagnostic sample. The [Parquet export](https://huggingface.co/datasets/openfoodfacts/product-database) omits the explicit serving quantity unit. | Read the North American records, including Canadian and Mexican products missing from the US catalog. Use reported values including printed zeroes. Never discard a whole panel just because one field was estimated. See [Open Food Facts attribution and licensing](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/) for the ODbL database and separate image terms. |
| [Health Canada, Canadian Nutrient File 2026](https://health-infobase.canada.ca/nutrition/canadian-nutrient-file/technical-notes.html) | The file covers 5,993 foods. Most numbers average similar foods. Some cereals and chocolate bars are brand specific. | A reference for generic foods. An average should never replace a branded label. |
| [PepsiCo](https://contact.pepsico.com/pepsico/article/smartlabel) and [Hershey](https://smartlabel.hersheys.com/) labels | The manufacturers publish dated product pages. A spot check of 85 PepsiCo and 90 Hershey packages found 12 and 30 missing from the starting catalog. Among the panels comparable on the same basis, calories agreed on 54 of 55 and 57 of 60. This checks only those packages. | Useful evidence when investigating a discrepancy. [PepsiCo](https://www.pepsico.com/terms-of-use) and [Hershey](https://www.thehersheycompany.com/en_us/home/terms-and-conditions.html) describe personal-use limits. The [central SmartLabel directory](https://smartlabel.org/terms-of-use/) explicitly prohibits extraction. No bulk republication from these sites. |
| [Target](https://www.target.com/c/terms-conditions/-/N-4sr7l) and [Wegmans](https://www.wegmans.com/terms) | Store listings sometimes disagree on serving size even when the calories per gram agree. Both sites restrict automated collection. | Excluded from the download. Store descriptions alone do not establish the formulation. |
| [FatSecret](https://platform.fatsecret.com/docs/guides/storable-data) | Only specified fields can be kept indefinitely under the standard rules. | Unsuitable for a permanent offline release of entire labels. |

## How to judge the work

- Compare the same queries and result limits against both releases. Include short prefixes, punctuation, missing spaces, misspellings, package strength, common foods, private labels, Canadian and Mexican brands, and both UPC and padded GTIN input. Look at the first result and whether a genuinely different variant remains reachable.
- Count product rows and barcode coverage separately. A repeated name can mean a genuine difference in flavor, preparation, sodium, serving or strength. Combining every equal name would erase real choices.
- Check every emitted label for internal contradictions. Inspect flagged products against the raw sources and manufacturer labels. Missing is different from zero. Even a perfectly consistent label may be obsolete.
- Measure real requests separately from local CPU time and simulated storage reads. A saved food, including one split off or corrected by its owner, should still resolve to the owner's version.
