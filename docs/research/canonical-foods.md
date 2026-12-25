# Canonical foods: one food for every brand of the same thing

Research from 2026-12-24 for the owner's ask: scanning or searching a plain food ("steak tenderloin", chia seeds) should give one clean food, with its brands and barcodes kept behind it. Nothing here is built or decided yet.

## What was measured

- **Search is mostly repeats.** Twelve everyday searches through production returned 587 rows. Grouped by `gemini-3.8-flash` from name and brand alone, they are 81 foods; 547 of the rows are plain foods. The grouping was not checked by hand.
- **Plain foods are most of the log.** Of 2,141 logged entries that are not recipes or quick adds, 1,392 (65%) are plain foods. They span 279 logged foods and 188 canonical ones; 138 of them merge into 47.
- **Names alone merge too much.** Only 323 of the 547 rows sit near their group's median nutrition. Flavored yogurt is sold as "Greek Nonfat Yogurt", and beef labels follow either USDA's lean-only or its lean-and-fat row (tenderloin about 150 or 250 kcal per 100 g).
- **Swapping nutrition is safe with a check, not without.** Replaying 386 logged days with USDA values: swapping every matched food moves a day by 22 kcal at the median, 149 at p90, and 772 at worst. Swapping only when the label's calories and macros agree (20%, plus label rounding) gives 5, 45, and 228. The check passes 1,027 of 1,236 matched entries. Logged recipes were left as they are.
- **USDA lacks some staples.** 34 of the 188 canonical foods had no USDA SR Legacy row (string cheese, jasmine rice, gnocchi, chickpea pasta).
- **Picking the nearest row by numbers alone fails.** It matched smoked salmon to ham. Lean and fat variants need a fixed family per food.
- **Free-text canonical names drift** ("greek yogurt, nonfat, plain" and "greek yogurt, plain, nonfat"), so a model must pick from a fixed catalog.
- **One store item is many Open Food Facts rows.** A store-packed barcode holds the package's price. 73,447 US rows are 26,140 item codes. `ScannedBarcode` already strips the price on a scan; search does not. Stores reuse codes, so a code alone does not identify a food.
- **Much of Open Food Facts is dead weight.** Of 1,020,032 US rows, 843,306 have no recorded scan and 455,592 have neither a scan nor a photo. USDA's branded data marks only 2,034 of 466,727 barcodes discontinued, so it cannot say what is stale.
- **Cost.** Grouping took about 18 input and 23 output tokens a product, and 1.6 to 2.2 s for one product alone. All US rows would be about $50 in Gemini's batch mode at 2026 prices and $100 from 2027-01-01, when the price doubles.

## Prior art

- USDA's Purchase to Plate Crosswalk links about 359,000 retail barcodes to its generic foods with semantic matching, then review by nutritionists.
- MacroFactor, Cronometer, and Nutritionix keep "common" and "branded" foods apart. None was found to link a barcode to its common food.
- US rules (9 CFR 317.345) let raw meat labels use USDA's own database values, which fits the two clusters above.

## Suggested shape

1. **A fixed catalog** of canonical foods: USDA rows grouped into families (tenderloin steak: lean, with fat), plus label medians where USDA has none.
2. **A barcode to canonical map on the server**, filled once in bulk, with an unknown barcode resolved when it is scanned.
3. **The nutrition check** on every match: agree with a variant and log it; otherwise keep the clean name with the label's numbers.
4. **One alias on the phone**, food key to canonical id, read through `CurrentFoods` as `Food.replaces` is, so history, search, Latest, Picks, scans, and Ramble all follow it. Logged entries keep their numbers. The product's own row keeps its brand, barcode, and label.
5. **Search** drops branded rows that map to a canonical food, and rows with neither a scan nor a photo.

`GenericSpices` is this idea by hand for about 45 spices, and the catalog would replace it.
