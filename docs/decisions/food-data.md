# Food data

One food, its versions, and its packages. The log says which version was eaten and how much, and holds no copy of the food. Settled with the owner on 2026-12-24 ("minimal to no duplicates both in the database and in the logging system"); the research, the numbers behind it, and what was turned down are in [`docs/research/food-versions-and-canonical-foods.md`](../research/food-versions-and-canonical-foods.md). This file is the contract the app, the server, and the agent API share. Contract by claude-code/claude-opus-5-6 (xhigh).

Two people use this. The owner tracks a day, wants it accurate, and does not want to manage a database. An AI agent does the managing, now through the agent API and later for most of it. So the app offers the few things a person does while eating, and everything else is a clear operation with an honest error in the API.

## Tables

`shared/db/schema.ts` defines them; a column's comment says what it holds.

| Table | One row is |
|---|---|
| `foods` | something that can be eaten. Its name, look, sizes, place, and preparation. Editing any of these is one write and never makes a version. |
| `food_versions` | what is known about a food for a stretch of time: its `contents` (`per` an amount, its numbers, what it is made of), its ingredients statement, and where that is from |
| `food_products` | one package, by barcode, and the food it is. When the food's numbers are not this label's, it keeps its own label, as evidence and never counted. |
| `food_entries` | one time something was eaten: a `portion`, a day, a minute, and a place |
| `food_favorites` | a `portion` to log again. Its version only says which food: it logs that food's current one. |

- **Kinds.** `plain` is the generic food many packages can be. `product` is one brand's own food, whose label agrees with no plain one. `dish` is cooked and sold ready to eat, and never merges with a plain food, since its butter and oil are part of it. `recipe` is made of components. `quick_add` is typed numbers; search, the library, and meals skip it. Each is its own food, so editing one that a copied entry shares makes a new one.
- **A `portion` says what was eaten in one shape everywhere:** `{ version, product?, amount, changes? }`, in entries, favorites, and components. It is one column, and so are a version's `contents`, so of two edits made apart the later wins whole. An amount in one food's scoops can't end up on another food's version, nor numbers for 170 g beside a `per` of 100 g.
- **An entry does not name the food,** only the version, which does.
- **Nothing is deleted.** Foods, versions, and packages are archived or pointed away from, so no reference can dangle.
- **Ids that two devices would both make are fixed:** `usda-<fdcId>`, `gtin-<14 digits>`, and `<food id>-v1` for such a food's first version. Everything else is a UUID.
- **A reference to a row that isn't there is an error, not a zero.** Rows can arrive one at a time, so a reader leaves out what it can't resolve and logs it.

## Amounts and sizes

An amount is a number and a unit, exactly as it was typed: `{ "quantity": 2, "unit": "large" }`. A unit is one of:

- a weight or a volume: `g`, `kg`, `oz`, `lb`, `mL`, `fl oz`, `tsp`, `tbsp`, `cup`. The last four are what [US nutrition labels](https://www.law.cornell.edu/cfr/text/21/101.9) mean by them: 30, 5, 15, and 240 mL.
- the id of one of the food's `sizes`, which are readable words: `scoop`, `container`, `medium`. A spoon or cup whose contents matter says so: `cup-packed`, `tbsp-ground`.
- `serving`, for a version whose `per` is in servings (a recipe, a dish with no published weight, a quick add)

**`per` is grams or mL whenever they are known, else servings.** Never a size: a label for "1 container (340 g)" is stored per 340 g, so neither a corrected size nor another package can move the numbers.

**Every food offers the same short list,** in this order: what is usually eaten of it, one piece where it comes in pieces, the container, then weights and volumes. Sizes are only the first three; weights and volumes are calculated. One spoon or cup with a weight gives the food its density, so the other spoons, mL, and grams all follow from it.

- **Every size has grams or mL.** A guess is marked `estimated`. It is never what the numbers hang on: a dish published per serving keeps `per` in servings.
- **Names are one or two lowercase singular words** with no brand and no weight in them. `serving` only when there is no better word.
- **`container` is the package's when one was scanned,** else the food's.
- **A size is never reused for another weight.** A new scoop is a new size, and the old one is `hidden`, so past amounts keep meaning what they meant. Correcting a wrong weight edits it in place. A package's weight is only ever corrected: a maker who changes how much is in it has to [change the barcode](https://gs1.org/1/gtinrules/en/rule/266/declared-net-content).
- **The first amount offered is what was last eaten,** else one of the first size. That is the entry logged or edited last, whatever day it is for and wherever it was eaten, with the food and everything added to it as they are now, and it is the same in search, Latest, the library, a scan, a place's menu, and the agent API. A change that repoints many entries at once leaves the time they were written alone. Picks take the last one of their hour or section.
- **A food's current version is its own.** One that names another food's has none until that is put right: it isn't offered and reaches no recipe, since it would log the other's numbers under its name. What was eaten names its version, and stays.

## Numbers

`shared/food/food.ts` and `Core/Nutrition/Model/FoodMath.swift` are the only two places that calculate nutrition, and `shared/food/cases.json` runs against both.

- **A version's own number for a nutrient if it has one, otherwise the sum of its components.** A label or published nutrition gives own numbers, a recipe has only components, and a dish can have both.
- **Nothing calculated is stored.** A cache may be, if it can be thrown away.
- **A weight is what was on the plate, changes and all.** A count is a share of the food as it is made. So one salad without its 57 g of dressing and 283 g of salad without dressing are the same thing.
- **A change is a share or an amount.** `{ "id": "dressing", "part": 0 }` left it out, and `0.5` is half; a share needs no arithmetic when the amount changes. `{ "id": "oil", "amount": { "quantity": 14, "unit": "g" } }` is what was measured, as eaten in that entry, and grows with the entry's amount (`rescaled`). With a `version` it is another food, in that component's place, or added when no component has that id. A person or an agent adds one without giving an id, so a part that is gone is an error and never an addition.
- **A component holds only shares** of what it is made of itself, so nothing nests deeper than that. An entry made into a recipe becomes lines: itself with its measured changes as shares, and each added food as a line of its own.
- **A cooked recipe shrinks as a whole.** When a stew of 1,500 g weighs 900 g cooked, 1,000 g of its chicken is 600 g on the plate. That needs the whole list, which a food has when its energy comes from its components.
- **A weight that can't be true is one nobody knows.** A dish of 100 g made with 150 g of beef has no known weight once the beef is left out, not -50 g. A size, a package, or a dish that weighs 0 g or 0 mL has no weight either, so an amount in it can't be added up, and says so, instead of holding 0 calories.
- **No honest answer is an error:** a missing row, a unit the food can't be measured in, a plate lighter than what was added to it, a food that contains itself, less than none of anything, a sum no number can hold. The server keeps a phone's broken row, so the math is what refuses to count it.
- **The ingredients statement is text.** It is shown and searched, and never counted.

## Parts that can be left out

A component with `optional` is a switch on the food's page and on the logged entry. `included` is in the food's own numbers, so leaving it out subtracts (a salad's dressing). `extra` is not, so it starts off and adds (chicken on a salad). Turning a switch writes the same change Alter writes. `estimated` on a component says its amount is a guess, and goes once somebody gives one; the part's row says "about 40 g" for it, or for a food whose calories, protein, fat, or carbs are guessed, and no number or question depends on it. A new log starts exactly as the food was last eaten, changes and all, since whoever wants "the usual" means the milk in it too; the agent API's `lastPortion` does the same, and so does a favorite: one function says what a portion is now (`now` in `server/src/food/reader.ts`, `FoodBook.now`), with what was added to it at its current version too. When the word for the amount means something else now, the amount is the weight that was eaten, so nothing that was measured changes with it. That is the container of a package of another size, a size from before the food was merged into this one that weighs something else here, a deleted size, and the container of a package that is another food's now. A corrected size and an edited recipe's serving keep their word. Only an amount that never had a weight starts on the first size, with what was a share and without what was measured.

## Correcting and changing

- **A save asks once, if it would move a logged day,** by itself or inside something: "Fix past entries" edits the version, so every day and recipe using it follows. "From now on" adds a version, makes it current, and leaves the past alone. Whether it would is calculated, not guessed from which fields changed: the entries that eat this version are added up before and after, and the question says how many days move. What follows from other nutrients counts too, such as net carbs from carbs and fiber. A menu item lists the fix first, anything else "from now on". An agent can say since when ("the powder changed last week"): the entries from that day on then eat the new version, and mean the new scoop when that is what changed, by themselves and in recipes. Such a recipe goes on with the new scoop.
- **Everything else is just saved:** a name, an icon, steps, or the numbers of something never eaten.
- **From now on reaches recipes.** Every food made with the old version gets a new one with the new version in it, once each and innermost first. Never in place, since a phone that is offline may have eaten the old one already. Component ids stay the same, so past changes and switches still apply.
- **Deleting archives.** Undo brings it back.

## The server keeps it whole

The phone works offline and an agent can write at the same moment, so one place settles what they did. `server/src/food/keeper.ts` runs inside the transaction of every write that touches these tables, from a device or an agent:

- **It carries new versions into recipes** by the rule above. So does the phone, at once and offline. Both make the same rows under the same ids (`shared/food/carry.ts`, its twin `FoodCarry.swift`, and `carry-cases.json`), so usually nothing is left to do here. When two edits made apart changed two ingredients of one recipe, this is where they meet. A recipe that can't follow, since an amount in it is in a unit the new version lacks, keeps the old one, and follows as soon as a corrected version, size, or package lets it.
- **It moves stragglers.** A merged food is archived with `merged_into`, and a version or package that still arrives for it goes to the food it became. The merged food itself stays as the merge left it, whatever a device writes to it. A recipe that arrives with a scoop of it keeps what that scoop weighed: where the unit weighs something else in the other food, the line becomes that weight.
- **It keeps a food that is made again.** A bundled or scanned food has the same ids everywhere, so a phone that doesn't have it yet makes it anew when it logs it. Its rows then have another `created_at` than the ones here, which an edit never does. The ones here stay as they are, corrections and all, and go back to that phone; a food that was deleted comes back. So a correction typed on that phone before its first sync, when the food was here already, is dropped with its copy: both arrive as one new row, and nothing in it says which of its numbers were typed. <!-- Recorded by claude-code/claude-opus-5-6 (unknown effort) after such a copy put a corrected yogurt back to its first numbers, past days included, with nothing to show it. -->
- **It writes down every change** to these tables: when, by whom, why, and the rows before and after, in a table only the server has. An agent can read a food's history and undo one change, unless the rows have changed since. What was logged from a merged food's package goes back with it: a scoop from that tub was its own food's scoop.
- **It never refuses a device's log.** As in every table ([Sync](sync.md#server)), a device's row that breaks a rule (`rules` in `shared/db/schema.ts`: numbers for 2 oz, a size used twice, an amount of 0, a day that isn't real) is kept and counted as the phone counted it, since refusing it would delete it from the phone, and a version takes every meal logged with it along. A warning goes to Sentry, and `GET /food-health` names it until it is fixed. An agent can fix each: it replaces what it can name, and a size that is hidden or a version's own, or a nutrient that doesn't exist, goes with the next `PATCH /foods/{id}` that sends `sizes` or a `version`. A food pointed at another food's version has no current version until it is sent one. An undo puts back what was there, broken or not. An agent's request is checked whole and refused whole, with what is wrong and what would be right. <!-- Recorded by claude-code/claude-opus-5-6 (unknown effort) after a food typed per 2 oz was refused and took its logged meal with it. Loosening the rules for a phone loses nothing: both engines read such rows alike. -->

**A request reads what it is about, not everything.** Naming, making, finding, or reading a food, or logging one, costs what that food touches; only `GET /food-health`, `GET /export`, and new meal section times go through every entry. The space pays for each row it reads and stops for the day at 250,000, and an agent works in it all day: a search that read every food and entry cost 20,000. What needs a little of every row is therefore kept in one row a part, `_food_lookup` (`server/src/food/lookup.ts`): the foods' names, the packages' names, what each recipe holds, what entries add in their changes, and each day's energy and protein for the expenditure. The keeper follows every write in its transaction. It is only a copy: a script that writes past the keeper empties the table, and it is made again when next asked for. <!-- Recorded by claude-code/claude-opus-5-6 (unknown effort) after a review measured the cost of each request. -->

Only the server merges and splits, each in one transaction that is dropped unless every affected entry adds up to what it did before. A merge moves versions and packages and touches no entry. Sizes move too; one that weighs something else in the other food stays with the versions that came from its own (`contents.sizes`), so an old scoop keeps its weight even in a log that arrives later, and a phone's fix, which may not have seen the merge, never changes them. A food's current version never has sizes of its own: when a merge or a split makes such a version current, they become the food's, or changing the food's sizes would do nothing. A recipe or favorite that goes on with the other food's numbers keeps its weight, written as grams or mL where the unit weighs something else there. No operation of an agent, undo included, may leave an entry, a food, a recipe, or a favorite that added up before without numbers; it is refused and says which one is in the way.

## Finding and making

Everything that brings a food in goes through one step: scan, label photo, search, Ramble, import, agent.

1. **A known package** is its food. Offline too.
2. **An unknown package** is looked up once, on the server. The model names the plain food it is from the list of those we have, or none. Its label then has to prove it: agree on every nutrient both report, within what label rounding explains, and say enough that another food's label would not. Where it can't, the product has to be called that. That makes a package of the plain food. Otherwise it is a `product` of its own.
3. **A name** finds the food with that name and brand before it makes a new one, also under a name that was merged away. A dish only ever finds a dish of the same place.
4. **A plain food nobody has used yet** comes from the list of plain foods, with USDA's numbers. Search finds it by name and alias beside the foods that are rows, unless a plain food of that name is there already. A new food finds it by its name only, since an alias ("bread") can be several foods. Naming it by its id, in an entry, a component, or a new food, makes its row. Undoing that leaves the row, since another device may have made the same one.

Brand matters to the owner only when the numbers differ, so a plain food shows no brand, and search shows each food once. The plain foods, with the names people type for them and their usual sizes, are one list for the phone and the server, `shared/food/plain-foods.json` ([Nutrition](nutrition.md#food-data)).

### What a scan, a label photo, and a branded search answer

One shape, `FoundFood` (`server/src/food/found.ts`), and nothing is saved until the phone saves it or an agent posts it. By claude-code/claude-opus-5-6 (high).

```
{ food, version?, problem?, product?, parts: [{ id, food, version }] }
```

- **Every row is as it would be saved, with `saved`:** whether it is already there. The phone writes the ones that aren't through sync, now or offline a minute later, and `POST /foods` with only `package: { barcode }` does the same in one call. Ids follow the contract, so both together are one food.
- **What isn't known is missing.** No `version` means there are no numbers to trust, and `problem` says why: none printed, or numbers no food can have (6 kcal beside 18 g of fat, as Open Food Facts has for one bag of walnuts, or more sugar than carbs). Such a food is never saved by itself. Numbers that are only odd are taken, since a real food refused here can't be scanned at all: of 2,536 products looked at on 2026-12-25, an earlier, stricter check refused 124, most of them real (cider whose alcohol isn't printed, erythritol and allulose, low-carb bread), and this one 33.
- **The model only says which food it is,** from names: the plain food, the saved product of the same brand, a readable name, what a serving counts, what comes apart. It never sees or gives a nutrition number, and a food it names is only taken when the label or the name bears it out. When it gives no answer within 5 seconds, a product is what its printed name says, checked the same way, so whatever has a known label can always be logged in the shop.
- **Where the label can't tell, the name does.** A label without calories or a macro, or of a serving so small that rounding explains it all, fits many foods: 1 g of stevia and 1 g of sugar both print 0 kcal. The food the model names is then taken only when the product is called that, by its name or an alias, its brand aside: "Simply Organic Garlic Powder" is garlic powder, "sugar substitute" is not sugar. Otherwise it is a food of its own. A page without any numbers is ready to log the same way. <!-- Recorded by claude-code/claude-opus-5-6 (high). The owner asked on 2026-11-30 to "bundle all barcodes under the one", and spice jars are just what a label proves nothing of: with the label alone, 10 of the 141 barcodes scanned while building this no longer joined their plain food. With the name they do, and none joins a wrong one. -->
- **A label is compared as it was printed.** Each number may be off by its rounding step at the label's own serving, and the serving's weight by its own rounding. A zero is a little, not nothing and not anything. A nutrient Open Food Facts gives as 0 that US panels don't list was left empty, and is not compared.
- **A known package whose photo disagrees changed.** A brand's own food gets a new version, with the parts, sizes, and package weight the new label shows. A package of a plain food becomes a food of its own, and the others stay.
- **Sizes come from the panel:** its serving ("1 bar", "2 Tbsp" as `serving` and one `tbsp`), one piece, and the `container`. In a four-pack whose serving is one container, `container` is one of the four and the whole is `package`, since "1 container" must never log all four.
- **A part is one component with `optional`, and `parts` holds the food it is,** by the component's `id`. Only what lies in a packet or cup of its own is one: a kit's dressing, cheese, and croutons, a yogurt's topping. Never a sandwich's mayonnaise.
  - Printed by itself, or in a column with and one without, it is a food of the brand's with those numbers. What the label leaves out of it is filled in from the closest plain food and listed in `contents.estimated`.
  - Otherwise it is the closest plain food at an amount the model guesses, capped at what the whole food's numbers have room for, all such parts together.
  - An amount the label doesn't print is `estimated` on the component. The food's own total never is: with the part in, it is what the label prints.
  - `optional` is `extra` when the panel says it leaves the part out, or its total has next to no room for it. Else `included`.
  - A part no plain food is like, such as a ramen's seasoning, isn't listed.

### Spoken and photographed amounts

Ramble and the meal photo answer `amount: { quantity, unit }` in the units above: a measure, a singular word the phone looks for among the food's sizes ("scoop", or the food's own word, "egg"), or `piece` for a count without one ("2 bananas"). A word the food has no size for counts like a piece. It is null when none was said. Ramble's `changes: [{ name, part }]` are an entry's changes by the part's name: "without dressing" is `{ "name": "dressing", "part": 0 }`, and an extra, "the harvest bowl with chicken", is part 1. Foods only eaten together ("oatmeal with blueberries") are items of their own. The phone finds the component by its food's name or its id, one name holding every word of the other. When the food has none, what was eaten is logged beside it as a food of its own, since a day that silently lacks the chicken is worse than a line to delete, and for what was left out the row says "Couldn't find hot sauce in it".

## On screen

The owner sees foods and amounts. Versions, packages, and parts show up only where they change what to do, and the app never asks a person to sort out data. Astra walked through seven real meals and purchases with an earlier draft; what it hit is settled here.

- **One food page,** in the library and in the logger. From the top: the name (and the package, when one was scanned: "Fage, 1 container (907 g)"), the amount, the parts, the numbers, what it is made of, the ingredients statement. A food with more than one version ends with one History row; it opens the list of when each applied and what changed ("Protein 25 → 24 g").
- **A part is one row right under the amount: None, Half, All.** "Dressing, 57 g, 280 cal" is one tap to leave out, on the food page, after a scan, and in the entry editor, and the numbers above follow at once. An extra uses the same control and starts at None. Tapping its amount types any other. A row is there for a food's optional parts, and for anything this portion changes, so what is different can always be seen and put back.
- **What is different is said in words** wherever the food is, right after the amount ("1 serving, no dressing"), where a long name can't cut it off, and in the fewest: "no dressing", "half the rice", "with turkey". One function writes them for the log's tile, Latest, a search result beside its +, the entry editor, and VoiceOver. A row that would log last week's salad without its dressing says so before it is tapped.
- **Alter is the whole list, the parts are its short form.** Both edit the same changes. Alter leaves out, changes an amount, adds, and swaps one food for another at the same amount, and shows the amounts of the portion on the plate, not of a serving.
- **An ingredient's menu has one item for this: Optional.** A packaged or restaurant food with its own numbers can get a part too, by adding the dressing as a food with an amount, which moves no logged day. The label reader and the menus fill it in when they can. Extras are set by an agent.
- **Edit Food is on every food page and every logged entry,** whoever made the food, with the label camera in it. From an entry it opens the numbers that entry used, and says for which days when a newer version exists; those can only be fixed.
- **Editing after scanning one of several packages is about that package.** If its new numbers don't agree with the food's, it becomes a food of its own by itself, and the other packages stay as they are.
- **The question after an edit says what changed and what moves:** "Protein 25 → 24 g per scoop. 23 logged days use it." Fix Past Entries, From Now On, Cancel. There is no silent default, since a corrected typo and a new formula are the same edit. No question when no logged day moves.
- **Sizes are rows in the editor:** "1 scoop = 31 g". A new row needs a name and a weight or volume. Deleting one that was ever used hides it.
- **"Nutrition For" is a way to look at the numbers, not an edit.** The ones nobody typed follow it (300 per 100 mL is 45 per tablespoon), also after a label photo, and the food keeps them for the amount it had them for. One typed since the editor opened stays as typed, since it was read off a label. In a new food all are typed. An amount that can't be compared isn't offered: 100 g of a drink appears once a cup or spoon of it has a weight. cal and kJ work the same. By claude-code/claude-opus-5-6 (high): tapping "1 tbsp" used to make one tablespoon 300 calories.
- **A scan opens the food, with the amount ready.** When a new barcode turns out to be a food we have, it opens that food and names the package. A new one opens the same way, with its numbers and parts, and logging it is what saves it. Create Food opens instead when nobody knows the barcode or its numbers can't be right, and says which. The owner is never asked whether two foods are the same: they are only joined when their numbers agree, so a wrong guess could not change a total.
- **"1 container" is only offered again when it weighs the same.** After a 150 g cup, a 907 g tub starts on 150 g, never on the whole tub. A drink says mL, also when its grams are known. A first scan doesn't start on it either, unless the container is the label's serving; a food with no other size starts on what its numbers are for (100 g). Weights and pieces carry over between packages.
- **The library sorts by last eaten** until the owner picks another order.
- **Not in the app:** merging, splitting, moving a package, the list of a food's packages, going back to an old version, undoing an old change, marking a weight as estimated. An agent does these. The app's own Undo right after an action stays.
