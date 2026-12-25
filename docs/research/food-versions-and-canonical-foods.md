# One food, its versions, its packages

Proposal from 2026-12-24 by claude-code/claude-opus-5-6 (high), argued through with codex/gpt-6-3-astra and antigravity/gemini-4-neon, for the owner's ask: "a system that has minimal to no duplicates both in the database and in the logging system". It joins two ideas: versions instead of copies, and one plain food behind many barcodes (`canonical-foods.md` on the `canonical-branded-products-research` branch). What was built is in [`docs/decisions/food-data.md`](../decisions/food-data.md).

## The problem, measured on production

- 2,894 log entries, 611 food and recipe rows. Nutrition is written out 3,632 times across the log, recipes, foods, and favorites.
- 1,969 entries have no food id, so nothing says which are the same food. 17 names exist under two ids.
- An entry copies a recipe's nutrition but not its ingredients, which are read from today's recipe. 20 of 54 unaltered entries whose recipe still exists disagree with it (Morning Pancake: 506 kcal logged, 604 from today's ingredients).
- 54 of 111 recipe ingredients point at 45 foods that are not stored, and 16 have no id.

## Tables

| Table | One row is | Holds |
|---|---|---|
| `foods` | something that can be eaten: a plain food, a branded one, the owner's own, a recipe, or a quick add | name, optional short name, brand, icon, photo, place, serving sizes, current version, steps and notes for a recipe |
| `food_versions` (new) | what is known about a food for a stretch of time | any of: measured numbers, components, the ingredients statement; and one source |
| `food_products` (new) | one package, keyed by its barcode, or by store and item code for a store's own label | the food it is, brand, package name, photo, what the container weighs |
| `food_entries` | one time something was eaten | version, package if scanned, amount, changes to the recipe |

Favorites and recipe components point at a food the same way an entry does: version, package, amount, changes. Recipes move into `foods` under their existing ids. A quick add is a food that search and the library skip, so every entry has a version and nothing needs a second path. Each quick add gets its own, and renaming one entry makes a new one, so two never share a title by accident.

An amount is a number and a unit: a weight, a volume, or one of the food's or package's serving sizes. Today every entry also copies what that serving size weighed, so correcting a recipe's cooked weight in place would change the grams already logged. Of 2,894 entries, 2,888 fit this as they are and 6 need a one-off conversion.

An entry does not store the food's id. Its version knows its food, so merging two foods moves their versions and packages and touches no entry. The package on an entry is the only record of what was actually scanned, and what lets a wrong merge be split again.

## Nutrition is stored once, where it was measured

Settled with the owner on 2026-12-24: "always use the highest quality level of information that we have".

- **Measured numbers:** a label, a restaurant's or store's published nutrition, USDA, or values the owner typed.
- **Components:** foods with amounts, each pointing at an exact version. Nutrition from components is calculated, never stored.
- **Ingredients statement:** the text printed on the package. It has no amounts, so it is shown and searched but never counted. Today 472 of the 480 prepared meals keep their source in that field, and only 5 have a real statement there.

One rule reads all of it: **a version's own number for a nutrient if it has one, otherwise the sum of its components.** The owner's correction is an own number, a recipe has only components, and a restaurant dish can have both. So can an imported MacroFactor recipe, whose total is known but only some of its ingredients. A changed ingredient adds or subtracts its difference from the total, never below zero.

**A restaurant or prepared dish never merges with a plain food.** A restaurant's steak carries butter the supermarket's does not, so without published numbers it is an estimate from components, butter included.

Calculating is cheap: totalling all logged days on a Mac took 5.3 ms with recipes calculated, 4.9 ms from stored numbers.

## Serving sizes

The owner's ask, 2026-12-24: "what is a typical serving for this thing what is a typical container ... making sure they always have the metrics". Today the log uses 89 unit names, among them "thsp", "f oz", "slice" and "slices", "ea" and "each". 148 of the 526 foods logged were only ever logged as a "serving" or "portion", which says nothing about how much. 586 entries call 1 g the serving.

Every food gets the same short list, and nothing else:

| Size | Example | Comes from |
|---|---|---|
| Weight and volume units | g, oz, lb; mL, cup, tbsp, tsp | Calculated. A food used by volume stores the weight of one cup, and the rest follow. |
| One of it, where it comes in pieces | 1 egg (50 g), 1 scoop (31 g), 1 medium banana (118 g) | Label or USDA |
| A typical serving | yogurt 170 g, nuts 30 g | The label's serving, else the FDA's [reference amounts](https://www.law.cornell.edu/cfr/text/21/101.12), which come from surveys of what people eat |
| The container | 1 container (340 g) | The package, since brands differ |

- **Every size has grams or mL.** 19 stored foods have no weight, 17 of them menu items. Theirs is estimated and marked. Their published numbers stay per serving, so the estimate cannot change a calorie.
- **Names come from one list,** singular, with no brands in them. A word that changes the weight stays: USDA gives brown sugar 220 g for a packed cup and 145 g for a loose one. "Serving" is used only when there is no better word.
- **The amount starts at what was last eaten,** and at the typical serving the first time. The log is steadier than any table: chia seeds were 10 g in 24 of 29 entries, eggs 150 g in 18 of 34.
- **Sizes belong to the food, not to a version,** so they are written once. A new size from now on is a new row in the list, and the old one is hidden while entries still use it. A recipe's serving is the exception: it is the version's cooked weight divided by its servings, calculated and never written.
- **Weights come from the sources above, never from the model when a source has one.** The model only matches the food to its USDA row and FDA category, and estimates what is left. A piece cannot outweigh its container, and a size must agree with the label and with USDA where both exist. Only disagreements go to the review list.

## Parts that can be left out

The owner's ask, 2026-12-24: a salad scanned from the store should offer its dressing as something to "just toggle on and off easily". It comes up about once a week: of 290 entries logged in the app in its first eight weeks, 9 have a with or without in the name ("House Side Salad (no dressing)", "Chicken torta, no sauce", "North Italia Add Chicken (salad)"), and 2 pancakes were altered to leave out creatine. The database already holds one Whole Foods Greek salad twice: 340 g and 450 kcal with its dressing, 283 g and 170 kcal without.

**A part is a component marked optional.** Nothing else is new: leaving it out is the same change an entry already stores when a recipe is eaten without an ingredient.

- **On the food's page,** from a scan, search, or the menu, each optional part is a switch: "Dressing, 57 g, 280 kcal". The same switch is on the logged entry. Tapping the amount allows half.
- **It starts as it was last time.** The first time, it starts as the food is sold. Latest and the hour's picks show the food once, as last eaten; today they skip every changed entry. The row says "no dressing", so its + logs that without opening the page.
- **Each part says whether the food's numbers include it.** Dressing in the box is included, so leaving it out subtracts. A paid extra ("add chicken") is not, so it starts off and adding it adds. Extras stop being foods of their own.
- **The numbers follow the one rule.** The Greek salad becomes one food of 450 kcal with a 280 kcal dressing.
- **Where the dressing's numbers come from,** best first: its own panel, since a label may give nutrition [for each component or as a composite](https://www.law.cornell.edu/cfr/text/21/101.9); the difference between two labels, as with the Greek salad; a matching dressing at the weight in the package, marked as an estimate.
- **How a part gets there:** the label reader adds it when a panel lists it separately, or the owner adds it once with the food picker. The cleanup proposes parts only for foods stored both ways and for logged foods whose name says "no" or "add". It does not guess across all 480 menu items.
- **The log's tile says "no dressing",** as it shows a changed recipe today.
- **Switching a part keeps the amount as it was typed,** whichever came first. One container without its 57 g of dressing and 283 g without dressing are the same 170 kcal; one container with half of it is 311.5 g and 310 kcal. Today changing an ingredient keeps the fraction of the serving instead, so 283 g typed first would come out as 141 kcal.

A dressing brought from home is still its own entry.

## Rules

1. **A food is one set of numbers at a time.** Raw and cooked, or 93% and 96% lean, are different foods.
2. **A package joins the plain food when its label agrees.** One that disagrees (a fattier smoked salmon) is its own food with a clean name and its brand.
3. **A renamed food, a new icon, or new steps make no version.** Changed numbers or ingredients do.
4. **Saving changed numbers asks once,** when the current version was logged, on its own or inside a recipe: "New version from now on" or "Fix past entries".
   - A fix edits the version itself. Every day, favorite, and recipe using it follows from that one write, and Undo restores the row. Component lines keep their ids, so an entry's own changes still apply; a change to a line the fix removes no longer does.
   - A change adds a version and moves the food's current version to it. Older versions are never touched.
   - The question says how many days move, counted through recipes: Liquid Egg Whites was never logged alone in the 2026-12-01 backup, but was in eight Morning Pancakes.
   - A menu item starts on "Fix past entries", anything else on "New version".
5. **A new version of an ingredient gives each current recipe using it a new version,** in the app and the agent API alike. Today at most three recipes share one.
6. **An amount means what was typed.** After a fix, 200 g stays 200 g, and one scoop stays one scoop at its corrected size. An entry points at a serving size by its id, so renaming "taco" to "piece" keeps two of them. A size that is removed is hidden like a deleted food, and entries that used it still read it.
7. **Deleting hides.** A logged food's versions stay.
8. **Everything enters through one find-or-create step:** scan, label photo, search, Ramble, import, agent API. Barcodes are padded to one length first (129 stored ones have 12 digits, 83 have 13) and are the package's id, so two devices make one row. A store's own label keeps its short item code with the store, since stores reuse those codes. Catalog foods have fixed ids.

## Matching

- **The model picks the food from a fixed list; numbers only confirm or reject.** Picking by numbers alone matched smoked salmon to ham.
- **Compare every nutrient both sides report,** not only the four macros, allowing for label rounding, and never grams with mL. A macros-only check put a 3,000 mg sodium sauce on a 225 mg one.
- **Fill in only what is missing, once, when foods merge.** The filled nutrients are listed on the version as estimates. A recorded zero stays, and sodium, added sugar, and fortified vitamins are never filled. In the replay plain foods went from 24 to 28 known nutrients an entry.

## Cleanup

Old entries join the same food but keep their exact numbers: 894 distinct versions under about 494 foods. Every total of all 412 logged days must come out the same as before, except the filled-in nutrients, or nothing is written.

1. Collect every food from the log, foods, recipes, favorites, and altered entries. 520 stored foods, most of them the 495 menu items, were never logged under their id.
2. Rebuild old recipe versions. Backups and altered entries give full ingredients for 71 of 721 recipe entries, and MacroFactor's partial lists for about 240 more. The rest keep their numbers with no ingredient list.
3. Move the sources out of the ingredients field.
4. Match, merge, and fill as above, and write each food's serving sizes. An old amount moves to the new size when the weights agree ("thsp" to "tbsp") and otherwise becomes its exact grams, so no total moves. Uncertain matches, vague names ("Random Crap"), and broken rows go to a review list.

Identical entries are not duplicates: 12 pairs with the same food, amount, and minute add up to 2,117 kcal that may well have been eaten. The food grouping behind the 494 came from `gemini-3.8-flash` and was read through, not checked item by item.

## What the simplification pass cut from this plan

| Cut | Why it is not needed |
|---|---|
| "Corrected by" links between versions, and the pointer to the version replaced | A fix edits the version. Order comes from the dates. |
| The follow flag and the Linked switch on an entry | A fix already moves every entry. Of 38 menu item entries 5 do not follow, and all 5 hold the item's exact numbers. The owner agreed on 2026-12-24, reversing part of the 2026-12-10 decision: "if we lose the ability to cherry pick one entry in the past and change it, that is not something I'm concerned with". |
| Four levels of sources looked up for each nutrient | One rule with two steps. |
| A source, link, and date for each kind of information | One source on the version. |
| "At least" on totals | None of 20 real recipes has magnesium for every ingredient, so it would show nearly everywhere. |
| Merging old numbers that differ only by rounding (894 to 690) | It saves 204 small rows and costs a tolerance, a drift limit, and an approval. Keeping them makes the check "nothing changed". |
| The serving size copied into every amount, and converting amounts between base weights | An amount names its unit, and the food knows what that unit weighs. |
| Redirects for merged foods | Merging moves the versions and packages. |
| Special numbers on the entry for quick adds | A quick add is a food like any other. |
| Hiding search results with no scan and no photo | Showing each food once already removes the repeats. |
| Fetching ingredients statements from store websites | A separate job on data, with no code in the app. The field is ready for it. |

Three suggestions were turned down. Storing a recipe's total next to its components would bring back a second copy that a fix has to chase. Dropping the package from an entry would lose what was scanned for good. Letting a version hold numbers or components but not both would leave the imported recipes without their ingredients.

## What the app can drop

**Goes with this work:**

- **Recalculating a changed recipe entry's nutrition** and storing it (`FoodEntry.altered`), and `Serving.fitted` and `kept`, which convert copied serving sizes.
- **Filling in missing icons** on ingredients (`IngredientList.setIcon`, the icon query in `NutritionQueries.swift`).
- **The copies and everything that maintains them:** `FoodSnapshot` in stored rows; `setSnapshots`, `setSnapshotIcons`, `setSnapshotPictures`, `withFoodIcon`, and the favorite and recipe rewriting in `correctFood` (`NutritionStore.swift`); `relink`, `linkable`, and `LinkableItem` (`PlaceStore.swift`); `relinked` (`server/src/agent/nutrition.ts`); the search through every copy for photos (`SNAPSHOT_COLUMNS`, `server/src/images.ts`).
- **Matching foods by name and brand** (`FoodSearchResult.keySQL` and `key`, 28 uses).
- **Replacement foods:** `CurrentFoods.swift` (74 lines), `Food.replaces` (3 rows), `FoodUpdate`, and the editor's separate Update mode.
- **`GenericSpices.swift`** (115 lines). Its owner-approved spice list becomes rows of the plain food catalog.
- **The short name table** and its hashed keys, replaced by one field on the food. Plain foods already have short names; the model names only long branded ones.
- **The `recipes` table** and the paired food-or-recipe branches in search, places, library, and the agent API. The recipe editor and Prepare stay.
- **`FoodSearch.cache`,** which only a test calls, and the separate save-before-logging calls in the logger, favorites, and ingredient swap: the find-or-create step does it. The indexes on `linked_id` and `recipes.place_id` go too.
- **Two barcode lookups,** one of them a text scan for store codes, become one lookup in `food_products`.
- **The MacroFactor food importer,** its check, and its tests (about 1,400 lines). It last created entries on 2026-10-27, would write the old copies, and invented the "Other ingredients (MacroFactor totals)" line found in 32 recipes of the 2026-11-25 backup, which a version with a total and partial components replaces. The workout importer takes a few helpers from it, which move.

**Refactored:**

- One portion shape (version, package, amount, changes) for entries, favorites, components, the logger, and Ramble.
- One control for changing what was in a dish: the optional switch and Alter write the same change.
- One calculation for nutrition, tested with the same cases in Swift and TypeScript.
- Apple Health's change check compares what it would write instead of listing which edits count.
- The shopping list adds up by food instead of by short name.

**Could go today, whatever happens to this plan:** `LegacyImport` (44 lines, 154 of tests), which moved the phone off the storage used before 2026-11. Its old tables and backup file on the phone go only after the owner confirms the server holds everything (`sync.md`).

**Stays:** meal names, keyed by food; recipe and supplement changes. Supplements look like foods but deliberately count toward no nutrition totals, so merging them would add a rule, not remove one.

## Order

1. **Tables, the one calculation, and the find-or-create step.** The app and agent API read versions, with the copies still there as a fallback.
2. **Clean up history,** from a dry run and the review list.
3. **Scan and search.** Resolve a barcode on first scan and remember it on the server; show each food once.
4. **Delete** everything listed above, copies last.

Classifying every scanned US product up front is left out. Both reviewers argued to wait and see what first scans miss.

## Risks

- A wrong merge changes what search and history offer. Past numbers do not move, and the package on each scanned entry lets it be split.
- A fix overwrites the numbers it corrects. After Undo is gone, only the daily backup has them.
- 39 Swift files read log entries, and about 46 lines of SQL name the table.
- The sync engine accepts or rejects each row alone, so an entry could arrive without its version. Versions sync first, and the old copy stays until every reference resolves.
