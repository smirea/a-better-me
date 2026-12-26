# Finding the right food

The goal is to type what is on a US or North American package, recognize the right result and log the amount eaten. A scan of that package should agree. A different flavor, formula, serving or country can change the answer even when the name looks the same.

**Use the USDA and Open Food Facts downloads together.** The biggest gains came from recovering the printed serving, recognizing old copies of the same source and searching the entire catalog. Check disputed packages against the actual label. Use retailer and state lists to find gaps. Keep searches independent of every external site.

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
| [Open Food Facts package photos](https://registry.opendata.aws/openfoodfacts-images/) | The [image archive](https://openfoodfacts.github.io/openfoodfacts-server/api/aws-images-dataset/) has multiple views and revisions of some packages. The back can show a different barcode from the one a contributor entered. | Check the printed barcode, market, flavor, preparation, number of servings and net contents. Keep the evidence URL with a corrected panel. The app doesn't download photos to answer searches. |
| [California WIC](https://data.ca.gov/@california-department-of-public-health/california-wic-authorized-product-list) and [New York WIC](https://nyswicvendors.com/upc-resources/) | The California CSV updated December 8 and New York's December 17 workbook yielded 6,870 and 19,155 distinct retail codes after normalization and check digit validation. They share 3,043 codes. Descriptions can identify a milk fat percentage, pack size or frozen variety that the catalog title omits. | Use the 22,982 codes to measure coverage of these staples. These are state eligibility lists. They neither supply complete nutrition nor represent the entire grocery aisle. A listing alone never restores old nutrition. |
| [Health Canada, Canadian Nutrient File 2026](https://health-infobase.canada.ca/nutrition/canadian-nutrient-file/technical-notes.html) | The file covers 5,993 foods. Most numbers average similar foods. Some cereals and chocolate bars are brand specific. | A reference for generic foods. An average should never replace a branded label. |
| [University of Toronto FLIP](https://labbelab.utoronto.ca/projects/food-label-information-price-flip/) | A Canadian package database. The team describes an application, a cost-recovery fee and a data sharing or licensing agreement. | A potential licensed source for Canadian gaps. No data or purchase from this program. |
| [GS1 México Infocode](https://www.gs1mexico.org/infocode-gs1-mexico) | Companies supply product descriptions, images and ingredients under their registered GTINs. We found a consumer lookup but couldn't verify a public bulk feed. | Check an individual Mexican package or ask about data access. |
| [Instituto Nacional de Salud Pública, BAM](https://portal.insp.mx/informacion-relevante/bam-bienvenida) | The institute describes about 1,980 commonly eaten foods in the 2019 edition, using data from 2016–18. | Useful for Mexican food names and generic composition. Too old to establish a current packaged formula. |
| [Mexican point-of-sale catalog](https://github.com/Minepacman/codigos-barras-mx) | The project includes data from Open Food Facts. | A repeated record there cannot independently confirm a label we already have from that source. |
| [NIH Dietary Supplement Label Database](https://dsld.od.nih.gov/api-guide) | The US supplement label API covers many items outside the food catalog. | Useful for checking whether an ambiguous product is a capsule or a food. A bulk import would bring pills into food searches. |
| [PepsiCo](https://contact.pepsico.com/pepsico/article/smartlabel) and [Hershey](https://smartlabel.hersheys.com/) labels | The manufacturers publish dated product pages. A spot check of 85 PepsiCo and 90 Hershey packages found 12 and 30 missing from the starting catalog. Among the panels comparable on the same basis, calories agreed on 54 of 55 and 57 of 60. This checks only those packages. | Useful evidence when investigating a discrepancy. [PepsiCo](https://www.pepsico.com/terms-of-use) and [Hershey](https://www.thehersheycompany.com/en_us/home/terms-and-conditions.html) describe personal-use limits. The [central SmartLabel directory](https://smartlabel.org/terms-of-use/) explicitly prohibits extraction. No bulk republication from these sites. |
| [Target](https://www.target.com/c/terms-conditions/-/N-4sr7l) and [Wegmans](https://www.wegmans.com/terms) | Store listings sometimes disagree on serving size even when the calories per gram agree. Both sites restrict automated collection. | Excluded from the download. Store descriptions alone do not establish the formulation. |
| [Kroger Products API](https://www.postman.com/kroger/the-kroger-co-s-public-workspace/http-request/4826685-06dfe544-1c32-4b3f-ab2e-3cda6e249ba9) | The authenticated endpoint accepts a term, product ID, brand or location. We couldn't establish that it supplies a complete Nutrition Facts panel. | Candidate for checking individual identities. The catalog uses public brand information from [Kroger](https://www.thekrogerco.com/wp-content/uploads/2025/10/Kroger-Co-2025-Responsible-Business-Report.pdf#page=6), [Target](https://corporate.target.com/about/products-services/target-brands) and [Walmart](https://corporate.walmart.com/content/dam/corporate/documents/newsroom/2025/04/24/walmart-releases-2025-annual-report-and-proxy-statement/walmart-inc-2025-annual-report.pdf#page=10). A matching store brand says nothing about local stock. |
| [OpenNutrition](https://www.opennutrition.app/about) | Its packaged grocery data draws primarily on USDA with names and servings from Open Food Facts. Its restaurant data has a separate collection process. | Avoid counting the same two sources a third time. Use a chain's published menu for its own prepared food. |
| [FatSecret](https://platform.fatsecret.com/docs/guides/storable-data) | Only specified fields can be kept indefinitely under the standard rules. | Unsuitable for a permanent offline release of entire labels. |

## What changed in December

The October 29 USDA file and December 26 Open Food Facts export produced release `2026-12-26-143492f9`. Of the 4,985,467 Open Food Facts records, the staging pass found 1,022,395 US, 131,464 Canadian and 18,481 Mexican records. The release carries 167,428 barcode decisions. See the [refresh and publishing instructions](../../scripts/food-db/README.md) for how to reuse them.

| Market | Products | Barcodes | Barcodes with calories or a matching plain food |
| --- | ---: | ---: | ---: |
| US in the previous release | 533,361 | 629,256 | 612,228 |
| US | 548,909 | 641,424 | 570,280 |
| Canada | 100,896 | 106,765 | 101,580 |
| Mexico | 12,669 | 13,889 | 12,095 |
| New total | 662,474 | 762,078 | 683,955 |

**US nutrition coverage fell by 41,948 codes.** For 33,913 codes that lost calories, both sources had only old values and Open Food Facts had no scan or photo. A bulk import or automated conversion can make old data look new. A scan can still identify a known package with missing numbers. It stays out of the list of foods ready to log. Saved foods and previous logs are unchanged.

The state lists give an independent check on a narrower set of groceries. Of 22,982 valid WIC codes, usable coverage rose from 12,322 to 12,929. We gained 1,324 and lost 717. A state listing helps confirm the description, but doesn't confirm the nutrition. A further 469 US codes with an omitted check digit can now be scanned under the completed UPC. Scanning either form returned the same package in all 469 checks.

### What label review caught

- The name attached to [Starry 012000221514](https://smartlabel.pepsico.info/012000221514-0005-en-US/index.html) said turkey breast even after a December edit. The bottle is 591 mL with 240 calories and 65 g carbohydrate.
- A [Pepsi mini six-pack](https://smartlabel.pepsico.info/012000230196-0005-en-US/index.html) has six 222 mL cans. The 100 calories on one can belong to that serving. The case total and the serving now travel separately with the barcode.
- The [Quest chocolate chip cookie dough bar](https://www.questnutrition.com/products/chocolate-chip-cookie-dough-protein-bar) reports 21 g of protein per 60 g bar. Treating that value as grams per 100 g would log only 12.6 g.
- The [Canadian Pacific soup label](https://images.openfoodfacts.org/images/products/005/260/305/4805/2.jpg) gives 160 calories for a 250 mL cup. The source had recorded that amount for 100 g.
- Two sizes of Like Air brownie rice cakes share a name. The [snack bag](https://images.openfoodfacts.org/images/products/081/019/854/0833/2.jpg) lists 90 calories per 21 g bag. The [larger bag](https://images.openfoodfacts.org/images/products/081/019/854/0819/2.jpg) lists 120 per 28 g serving. Each barcode returns its own panel.
- Reviewers checked 195 potential frozen pizzas. The name now says frozen on 140 packages. The other 52 were different products and three lacked enough evidence. A matching topping alone can describe a refrigerated pizza, a snack or a frozen entrée.

The builder checked every output record for duplicate barcodes and contradictory values. All 1,203 reviewed portions survived grouping. Scans agreed with pasted barcode searches for the 1,198 usable packages. Five scans identified the package but lacked trustworthy nutrition and gave no loggable result. All 1,060 reviewed panels retained the supplied amounts. Of these, 977 directly supplied the food's nutrition and 83 were attached to matching plain foods. These counts measure whether the import preserved the evidence. They cannot establish that every item still on a shelf has the same label.

### What someone searching sees

For the same 88 queries against both local releases, each requesting up to 20 results, five empty searches fell to zero. The five were `vitacoco`, `chobnai`, `chobanni` and two ways of typing the Vita Coco barcode. There were 14 repeated normalized brand and title combinations in the first ten results across 11 searches before the change, and none afterwards. That measures repetition on screen. Packages with different amounts or ingredients retain their own details.

The same run used 131 storage reads, down from 1,180. Median local request time went from 39 to 3 ms and the 95th percentile from 48 to 14 ms. These are local file and API timings, with no network. We also checked 251 prefixes against full result calculation and found no ordering differences.

- Trying store brands before spelling corrections puts Kirkland French Toast Bagel first for “Costco toast” and Great Value Birthday Cake Batter Bites first for “Walmart cake batter”. Search recognizes “paste” as a real word, so “Barilla paste” stays empty. “Barilla psata” finds pasta.
- Product listings can repeat a typo. We checked 36 [reviewed spellings](../../server/src/food/search-terms.json) with 15 brands each that had the correctly spelled food in the catalog. The 487 searches that used to be empty matched the correctly spelled results in order. The 53 with existing results kept them. This sample measures the selected spelling pairs. It says nothing about how often people make these typos.
- Eight previously empty branded searches including “Tillamook chedder”, “Fairlife protien” and “Mission tortilas” returned the same 20 results as their correct spellings. The first five also agreed in the iPhone replay. “Gardein sausge” kept the plant-based Saus’ge products while “Jimmy Dean sausge” found pork sausage.
- In 160 searches for 40 staples at Costco, Sam's Club, Walmart and Target, empty result lists fell from 63 to one. “Organic sugar Sam's Club” had no matching store brand. The store [lists Wholesome](https://www.samsclub.com/ip/Wholesome-Organic-Cane-Sugar-6-lbs/1251145606), which is sold elsewhere too. Search keeps “organic” and avoids passing off the store's conventional sugar as organic.
- A separate sample used the brand and product name of 500 items each from Canada, Mexico and three US scan ranges (none, 1–25 and over 25). We counted a matching barcode group, plain food or normalized brand and name. 2,423 of 2,500 appeared first, 2,490 in the first five and 2,499 in the first twenty. A Mexican KitKat missed the first page among US variants. Naming the country brought all 1,000 Canadian and Mexican targets into the first five. These queries use catalog names, so they are easier than free-form searches.
- The iPhone search code replayed 257 inputs with real catalog responses. “Sliced turkey Costco” showed Kirkland Signature, “Target vanilla ice cream” showed Favorite Day and “Philly cream cheese” showed [Philadelphia](https://www.kraftheinz.com/philadelphia/products/00021000612239-original-cream-cheese). “Philly cheesesteak” still found food by that name. Two queries, “Dr Pepper Ten” and “Twiglets”, had no result. The replay exercised the search and serving logic without tapping through the app.

## How to judge the work

- Compare the same queries and result limits against both releases. Include short prefixes, punctuation, missing spaces, misspellings, package strength, common foods, private labels, Canadian and Mexican brands, and both UPC and padded GTIN input. Look at the first result and whether a genuinely different variant remains reachable.
- Count product rows and barcode coverage separately. A repeated name can mean a genuine difference in flavor, preparation, sodium, serving or strength. Combining every equal name would erase real choices.
- Check every emitted label for internal contradictions. Inspect flagged products against the raw sources and manufacturer labels. Missing is different from zero. Even a perfectly consistent label may be obsolete.
- Measure real requests separately from local CPU time and simulated storage reads. A saved food, including one split off or corrected by its owner, should still resolve to the owner's version.
