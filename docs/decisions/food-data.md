# Food data

One food, its versions, and its packages. The log says which version was eaten and how much, and holds no copy of the food. Settled with the owner on 2026-12-24 ("minimal to no duplicates both in the database and in the logging system"); the research, the numbers behind it, and what was turned down are in [`docs/research/food-versions-and-canonical-foods.md`](../research/food-versions-and-canonical-foods.md). This file is the contract the app, the server, and the agent API share. Contract by claude-code/claude-opus-5-6 (xhigh).

Two people use this. The owner tracks a day, wants it accurate, and does not want to manage a database. An AI agent does the managing, now through the agent API and later for most of it. So the app offers the few things a person does while eating, and everything else is a clear operation with an honest error in the API.

## Tables

`shared/db/schema.ts` defines them; a column's comment says what it holds.

| Table | One row is |
|---|---|
| `foods` | something that can be eaten. Its name, look, sizes, place, and preparation. Editing any of these is one write and never makes a version. |
| `food_versions` | what is known about a food for a stretch of time: `per` an amount, its numbers, what it is made of, its ingredients statement, and where that is from |
| `food_products` | one package, by barcode, and the food it is |
| `food_entries` | one time something was eaten: version, package, amount, changes |
| `food_favorites` | a food to log again, always at its current version |

- **Kinds.** `plain` is the generic food many packages can be. `product` is one brand's own food, whose label agrees with no plain one. `dish` is cooked and sold ready to eat, and never merges with a plain food, since its butter and oil are part of it. `recipe` is made of components. `quick_add` is typed numbers; each is its own food, and search, the library, and meals skip it.
- **An entry does not name the food,** only the version, which does. Merging two foods moves versions and packages and touches no entry.
- **Ids that two devices would both make are fixed:** `usda-<fdcId>`, `gtin-<14 digits>`, and `<food id>-v1` for such a food's first version. Everything else is a UUID.
- **A reference to a row that isn't there is an error, not a zero.** Rows can arrive one at a time, so a reader leaves out what it can't resolve and logs it.

## Amounts and sizes

An amount is a number and a unit, exactly as it was typed: `{ "quantity": 2, "unit": "large" }`. A unit is one of:

- a weight or a volume: `g`, `kg`, `oz`, `lb`, `mL`, `fl oz`, `tsp`, `tbsp`, `cup`
- the id of one of the food's `sizes`, which are readable words: `scoop`, `container`, `medium`. A spoon or cup whose contents matter says so: `cup-packed`, `tbsp-ground`.
- `serving`, for a version whose `per` is in servings (a recipe, a dish with no published weight, a quick add)

**Every food offers the same short list,** in this order: what is usually eaten of it, one piece where it comes in pieces, the container, then weights and volumes. Sizes are only the first three; weights and volumes are calculated. One spoon or cup with a weight gives the food its density, so the other spoons, mL, and grams all follow from it.

- **Every size has grams or mL.** A guess is marked `estimated`. It is never what the numbers hang on: a dish published per serving keeps `per` in servings.
- **Names are one or two lowercase singular words** with no brand and no weight in them. `serving` only when there is no better word.
- **`container` is the package's when one was scanned,** else the food's.
- **A size is never reused for another weight.** A new scoop is a new size, and the old one is `hidden`, so past amounts keep meaning what they meant. Correcting a wrong weight edits it in place.
- **The first amount offered is what was last eaten,** else one of the first size.

## Numbers

`shared/food/food.ts` and `Core/Nutrition/Model/FoodMath.swift` are the only two places that calculate nutrition, and `shared/food/cases.json` runs against both.

- **A version's own number for a nutrient if it has one, otherwise the sum of its components.** A label or published nutrition gives own numbers, a recipe has only components, and a dish can have both.
- **Nothing calculated is stored.** A cache may be, if it can be thrown away.
- **A weight is what was on the plate, changes and all.** A count is a share of the food as it is made. So one salad without its 57 g of dressing and 283 g of salad without dressing are the same thing.
- **Changes are amounts as eaten in that entry:** `{ "id": "dressing", "amount": { "quantity": 0, "unit": "g" } }` left it out. Changing an entry's amount scales them with it (`rescaled`), and switching a part keeps the amount as typed (`withPart`).
- **The ingredients statement is text.** It is shown and searched, and never counted.

## Parts that can be left out

A component with `optional` is a switch on the food's page and on the logged entry. `included` is in the food's own numbers, so leaving it out subtracts (a salad's dressing). `extra` is not, so it starts off and adds (chicken on a salad). Turning a switch writes the same change Alter writes. A new log starts as the food was last eaten: with the same parts on, off, or halved, and no other change carried over.

## Correcting and changing

- **A save that changes no number is just saved:** name, icon, photo, sizes, sections, steps, notes, switches.
- **A save that changes numbers asks once, if the current version was eaten,** by itself or inside something: "Fix past entries" edits the version, so every day and recipe using it follows. "From now on" adds a version, makes it current, and leaves the past alone. The question says how many days a fix moves. A menu item starts on the fix, anything else on "from now on". A version nobody ate is edited without asking.
- **From now on reaches recipes.** Each food whose current version contains the old one gets the new one the same way, in the same write. Component ids stay the same across versions, so changes and switches carry over.
- **A fix can't make a food contain itself,** and is refused if it would.
- **Deleting a food that was eaten archives it.** One that never was is deleted with its versions and packages. Undo restores either.

## Finding and making

Everything that brings a food in goes through one step: scan, label photo, search, Ramble, import, agent.

1. **A known package** is its food. Offline too.
2. **An unknown package** is looked up once, on the server. The model names the plain food it is from the list of those we have, or none. Its label then has to agree, on every nutrient both report, within what label rounding explains. Agreeing makes a package of the plain food. Otherwise it is a `product` of its own.
3. **A name** finds the food with that name and brand before it makes a new one. A dish only ever finds a dish of the same place.

Brand matters to the owner only when the numbers differ, so a plain food shows no brand, and search shows each food once.
