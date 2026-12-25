# One food, its versions, its packages

Proposal from 2026-12-24 by claude-code/claude-opus-5-6 (high), argued through with codex/gpt-6-3-astra and antigravity/gemini-4-neon, for the owner's ask: "a system that has minimal to no duplicates both in the database and in the logging system". It joins two ideas: versions instead of copies, and one plain food behind many barcodes (`canonical-foods.md` on the `canonical-branded-products-research` branch). Nothing here is built or decided yet.

## The problem, measured on production

- 2,894 log entries, 611 food and recipe rows. Nutrition is written out 3,632 times across the log, recipes, foods, and favorites.
- 1,969 entries have no food id, so nothing says which are the same food. 17 names exist under two ids.
- An entry copies a recipe's nutrition but not its ingredients, which are read from today's recipe. 20 of 54 unaltered entries whose recipe still exists disagree with it (Morning Pancake: 506 kcal logged, 604 from today's ingredients).
- 54 of 111 recipe ingredients point at 45 foods that are not stored, and 16 have no id.

## Tables

| Table | One row is | Holds |
|---|---|---|
| `foods` | something the owner logs: a plain food, a branded one, their own, or a recipe | name, brand, icon, photo, place, current version, steps and notes for a recipe |
| `food_versions` (new) | what is known about a food at one time, never edited or deleted | any of: measured numbers, components, and the ingredients statement, each with its source; the version it replaced, or the one that corrects it |
| `food_products` (new) | one package, keyed by its barcode | the food it is, brand, package name, photo, its own serving sizes |
| `food_entries` | one time something was eaten | version, package if scanned, amount, changes to the recipe, follow flag |

Favorites and recipe ingredients point at a food the same way an entry does: version, package, amount, changes. Recipes move into `foods` under their existing ids. Quick adds keep their few numbers on the entry.

An entry does not store the food's id. Its version knows its food, so merging two foods later moves their versions and no entry.

## Nutrition is stored once, where it was measured

Settled with the owner on 2026-12-24: "always use the highest quality level of information that we have". A version keeps every kind of information there is, and the best one supplies the numbers.

- **Measured numbers:** a label, a restaurant's or store's published nutrition, USDA, or values the owner typed.
- **Components:** foods with amounts, each pointing at an exact version. Marked known (the owner's recipe) or estimated (a restaurant dish worked out from its menu and photo). Nutrition from components is calculated, never stored.
- **Ingredients statement:** the text printed on the package. It has no amounts, so it is shown and searched but never counted. It is a different field from components.
- **Source:** where each came from, with its link and date. Today 472 of the 480 prepared meals keep the source in `foods.ingredients`, and only 5 have a real statement there.

The best source of each nutrient wins, in this order:

1. The owner's correction.
2. Numbers for this exact item: its label or published nutrition. For the owner's own recipe, its known components.
3. Estimated components.
4. The matching plain food, only for a plain food's missing nutrients.

A nutrient taken from 3 or 4 is marked as an estimate. A total some component lacks a nutrient for reads "at least": of 20 recipes with real ingredient lists, none has magnesium for every ingredient.

**A restaurant or prepared dish never merges with a plain food.** A restaurant's steak carries butter the supermarket's does not, so without published numbers it is an estimate from components, butter included.

Calculating is cheap: totalling all logged days on a Mac took 5.3 ms with recipes calculated, 4.9 ms from stored numbers. A saved total is allowed only as a cache that can be thrown away. Apple Health's change check must cover versions and corrections, since a day can change without its entries changing.

## Rules

1. **A food is one set of numbers at a time.** Raw and cooked, or 93% and 96% lean, are different foods.
2. **A package joins the plain food when its label agrees.** One that disagrees (a fattier smoked salmon) is its own food with a clean name and its brand. Pinning odd versions to packages was tried and dropped: tapping "Smoked salmon" in history could not know which numbers to log.
3. **A renamed food, a new icon, or new steps make no version.** Changed numbers or ingredients do.
4. **Saving a change asks once,** when the old version was logged: "New version from now on" (default) or "Fix past entries". A fix marks the old version as corrected by the new one, so every day and recipe using it follows from one write; the question says how many days move and by how much, and Undo removes the mark. Entries that follow their food, as menu items do today, move without asking. The per-entry choice stays: 33 entries follow and 5 of menu items do not.
5. **An ingredient that is different from now on gives each current recipe using it a new version,** in the app and the agent API alike. Today at most three recipes share one.
6. **Reading an entry through another version keeps the grams or mL eaten,** not the serving count. 586 entries have a base weight of 1 g, and 73 foods changed theirs, so a bare pointer move would change amounts.
7. **Deleting hides.** A logged food's versions stay.
8. **Everything enters through one find-or-create step:** scan, label photo, search, Ramble, import, agent API. Barcodes are padded to one length first (129 stored ones have 12 digits, 83 have 13) and are the package's id, so two devices make one row. Catalog foods have fixed ids. A merged food leaves a redirect.

## Matching

- **The model picks the food from a fixed list; numbers only confirm or reject.** Picking by numbers alone matched smoked salmon to ham.
- **Compare every nutrient both sides report,** not only the four macros, allowing for label rounding, and never grams with mL. A macros-only check put a 3,000 mg sodium sauce on a 225 mg one.
- **Fill in only what is missing,** from the plain food, marked as an estimate. A recorded zero stays, and sodium, added sugar, and fortified vitamins are never filled. Only plain foods are filled, by looking the nutrient up rather than copying it in.

Replaying the log, all 412 days, with other nutrients held to 10%:

| Calories and macros may differ by | Versions (894 now) | Day's calories, 1 in 10 above | Worst day | Worst day, sodium |
|---|---|---|---|---|
| label rounding only | 690 | 2 | 11 | 6 mg |
| 5% | 635 | 5 | 32 | 17 mg |
| 20% | 627 | 7 | 38 | 48 mg |

They cover about 494 foods. Rounding only is the choice for history: looser settings merge little more. Plain foods go from 24 to 28 known nutrients an entry. The food grouping came from `gemini-3.8-flash` and was read through, not checked item by item; it still kept a few pairs apart ("Kefir, lowfat" and "Kefir, low fat, plain").

## Cleanup

1. Collect every food from the log, foods, recipes, favorites, and altered entries. The replay covers the log only; 520 stored foods, most of them the 495 menu items, were never logged under their id.
2. Rebuild old recipe versions. Backups and altered entries give full ingredients for 71 of 721 recipe entries, and MacroFactor's partial lists for about 240 more. The rest keep their numbers with no ingredient list.
3. Move the sources out of the ingredients field. A plain request for one of the 198 linked Whole Foods pages returned its full ingredients statement, so those can be filled in; most H-E-B rows cite third-party sites, which are untested.
4. Match, merge, and fill as above. Uncertain matches, vague names ("Random Crap"), and broken rows go to a review list.
5. Replay all 412 days, and write only when every day is within the limits above.

Identical entries are not duplicates: 12 pairs with the same food, amount, and minute add up to 2,117 kcal that may well have been eaten.

## Order

1. **Tables and the find-or-create step.** Move the app and agent API to read versions, with the copies still there as a fallback.
2. **Clean up history,** from a dry run and the review list.
3. **Scan and search.** Resolve a barcode on first scan and remember it on the server; show each food once; drop search rows with no scan and no photo.
4. **Remove what this replaces:** the copies, `linked_id`'s rewriting, `Food.replaces`, `GenericSpices`, and the code that repaints icons and photos on every copy.

Classifying every scanned US product up front is left out. Both reviewers argued to wait and see what first scans miss.

## Risks

- A wrong merge changes what search and history offer. Merges are redirects, so they can be split again, and past numbers barely move.
- 39 Swift files read log entries, and about 46 lines of SQL name the table.
- The sync engine accepts or rejects each row alone, so an entry could arrive without its version. Versions sync first, and the old copy stays until every reference resolves.
