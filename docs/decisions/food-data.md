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
- **The first amount offered is what was last eaten,** else one of the first size.

## Numbers

`shared/food/food.ts` and `Core/Nutrition/Model/FoodMath.swift` are the only two places that calculate nutrition, and `shared/food/cases.json` runs against both.

- **A version's own number for a nutrient if it has one, otherwise the sum of its components.** A label or published nutrition gives own numbers, a recipe has only components, and a dish can have both.
- **Nothing calculated is stored.** A cache may be, if it can be thrown away.
- **A weight is what was on the plate, changes and all.** A count is a share of the food as it is made. So one salad without its 57 g of dressing and 283 g of salad without dressing are the same thing.
- **A change is a share or an amount.** `{ "id": "dressing", "part": 0 }` left it out, and `0.5` is half; a share needs no arithmetic when the amount changes. `{ "id": "oil", "amount": { "quantity": 14, "unit": "g" } }` is what was measured, as eaten in that entry, and grows with the entry's amount (`rescaled`). With a `version` it is another food, in that component's place or added.
- **A component holds only shares** of what it is made of itself, so nothing nests deeper than that. An entry made into a recipe becomes lines: itself with its measured changes as shares, and each added food as a line of its own.
- **A cooked recipe shrinks as a whole.** When a stew of 1,500 g weighs 900 g cooked, 1,000 g of its chicken is 600 g on the plate. That needs the whole list, which a food has when its energy comes from its components.
- **No honest answer is an error:** a missing row, a unit the food can't be measured in, a plate lighter than what was added to it, a food that contains itself.
- **The ingredients statement is text.** It is shown and searched, and never counted.

## Parts that can be left out

A component with `optional` is a switch on the food's page and on the logged entry. `included` is in the food's own numbers, so leaving it out subtracts (a salad's dressing). `extra` is not, so it starts off and adds (chicken on a salad). Turning a switch writes the same change Alter writes. A new log starts as the food was last eaten: with the same shares, and no measured change carried over.

## Correcting and changing

- **A save asks once, if it would move a logged day,** by itself or inside something: "Fix past entries" edits the version, so every day and recipe using it follows. "From now on" adds a version, makes it current, and leaves the past alone. Whether it would is calculated, not guessed from which fields changed: the entries that eat this version are added up before and after, and the question says how many days move. A menu item starts on the fix, anything else on "from now on".
- **Everything else is just saved:** a name, an icon, steps, or the numbers of something never eaten.
- **From now on reaches recipes.** Every food made with the old version gets a new one with the new version in it, once each and innermost first. Never in place, since a phone that is offline may have eaten the old one already. Component ids stay the same, so past changes and switches still apply.
- **Deleting archives.** Undo brings it back.

## The server keeps it whole

The phone works offline and an agent can write at the same moment, so one place settles what they did. `server/src/food/keeper.ts` runs inside the transaction of every write that touches these tables, from a device or an agent:

- **It carries new versions into recipes** by the rule above. So does the phone, at once and offline. Both make the same rows under the same ids (`shared/food/carry.ts`, its twin `FoodCarry.swift`, and `carry-cases.json`), so usually nothing is left to do here. When two edits made apart changed two ingredients of one recipe, this is where they meet.
- **It moves stragglers.** A merged food is archived with `merged_into`, and a version or package that still arrives for it goes to the food it became.
- **It writes down every change** to these tables: when, by whom, why, and the rows before and after, in a table only the server has. An agent can read a food's history and undo one change, unless the rows have changed since.
- **It never refuses a device's log.** An agent's request is checked whole and refused whole, with what is wrong and what would be right.

Only the server merges and splits, each in one transaction that is dropped unless every affected entry adds up to what it did before. A merge moves versions and packages and touches no entry. Sizes move too; one that weighs something else in the other food stays with the versions that came from its own (`contents.sizes`), so an old scoop keeps its weight even in a log that arrives later.

## Finding and making

Everything that brings a food in goes through one step: scan, label photo, search, Ramble, import, agent.

1. **A known package** is its food. Offline too.
2. **An unknown package** is looked up once, on the server. The model names the plain food it is from the list of those we have, or none. Its label then has to agree, on every nutrient both report, within what label rounding explains. Agreeing makes a package of the plain food. Otherwise it is a `product` of its own.
3. **A name** finds the food with that name and brand before it makes a new one. A dish only ever finds a dish of the same place.

Brand matters to the owner only when the numbers differ, so a plain food shows no brand, and search shows each food once.

## On screen

The owner sees foods and amounts. Versions, packages, and parts show up only when a food has them, and the app never asks a person to sort out data.

- **One food page,** in the library and in the logger. From the top: the name and what one amount of it is, the switches, the numbers, what it is made of, the ingredients statement. Then two sections most foods don't have: **History**, when there is more than one version, and **Packages**, when there is a barcode. Both are for reading: when each version applied and which numbers changed ("Protein 20 → 24 g"), and which brands are this food.
- **A switch reads as the part's name,** with its amount and calories beside it ("Dressing, 57 g, 280 cal"). It is on the food page, on a scanned food, and in the entry editor, always right under the amount, so leaving the dressing out is one tap before or after logging. The numbers above it follow at once.
- **A tile says what was different** in the fewest words, under the name: "no dressing", "half the rice", "with chicken". The same words come from one function for the log, the entry editor, Latest, and VoiceOver.
- **Alter is the whole list, the switches are its short form.** Both edit the same changes, so a part switched off is off in Alter too. A food with switches and nothing else to change has no Alter.
- **The editor marks a part.** In a food's ingredients, a row's menu says Always In, Can Leave Out, or Extra. A packaged or restaurant food with its own numbers can get such a part too, by adding the dressing as a food with an amount. Always In is the default, and nothing else asks about it.
- **Sizes are rows in the editor:** "1 scoop = 31 g". A new row needs a name and a weight or volume. Deleting one that was ever used hides it.
- **The question after an edit names the days:** "This changes 23 logged days", with Fix Past Entries, From Now On, and Cancel. No question when no logged day moves.
- **A scan opens the food, with the amount ready.** When a new barcode turns out to be a food we have, it opens that food and names the package in one line. When it is new, Create Food opens filled in. The owner is never asked whether two foods are the same: they are only joined when their numbers agree, so a wrong guess could not change a total.
- **The library sorts by last eaten** until the owner picks another order.
- **Not in the app:** merging, splitting, moving a package, going back to an old version, undoing an old change, marking a weight as estimated. An agent does these. The app's own Undo right after an action stays.
