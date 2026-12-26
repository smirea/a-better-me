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
