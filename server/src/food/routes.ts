import { z } from "zod";
import * as M from "../agent/models";
import { ApiError } from "../http";
import { limit, route, type Route } from "../agent/route";
import { FoodLabelRequest, readFoodLabel } from "./foodLabel";
import type { FoodDatabase } from "./database";
import { asPackageId } from "./find";
import { byBarcode, scan, searchBranded, settle } from "./found";
import type { GeminiHost } from "./gemini";
import { identify } from "./identify";
import { MealPhoto, MealPhotoRequest, recognizeMeal } from "./mealPhoto";
import { outlineRamble, RambleOutline, RambleRequest } from "./ramble";
import { readSupplementLabel, SupplementLabel, SupplementLabelRequest } from "./supplementLabel";
import { globalPlace, globalPlaces, menuSizes, namedChain, placeMenu, searchMenus } from "./menus";

/** The date of a chain's rows nobody has saved yet, so that a phone sees the same menu as the same. */
const UNSAVED = new Date(0).toISOString();

/** What the routes that look a food up need from their host. */
export type FoodHost = GeminiHost & { foodDatabase: FoodDatabase };

/**
 * Foods the owner hasn't saved: a barcode, a label photo, a branded search. Each answers the food it is as the rows the
 * phone saves, and saves nothing. The third-party clients and keys stay here.
 */
export const foodRoutes = (host: FoodHost): Route[] => [
  route({
    method: "GET",
    path: "/food-database/barcode/{barcode}",
    tag: "Food database",
    summary: "Find the food a package is, by its barcode",
    description:
      "A saved package is its food as it is now. Any other is looked up in our own database of North American products, and is a plain food, a saved product that it is another package of, or a product of its own. Nothing is saved: `POST /foods` with only `package: { barcode }` does the same and saves it. 404 says what to do when nobody knows the barcode.",
    response: M.FoundFood,
    run: ({ db, params, now }) => scan(db, params.barcode!, host.foodDatabase, now),
  }),
  route({
    method: "GET",
    path: "/food-database/search",
    tag: "Food database",
    summary: "Search branded foods by name or barcode",
    description:
      "A barcode finds its package as a scan would. A name finds products and the US menu items of Starbucks and Chick-fil-A, with the menu first when the chain is named, and the prepared meals of Whole Foods and H-E-B. A menu item's `parts` are what it can be ordered without, with, or with instead, and it is logged by its `food.id` as it is. Each food is there once, as saved when it is: a brand's olive oil is the plain food. `GET /foods` finds what is saved.",
    // A less popular match may still need a separate barcode lookup.
    query: z.object({ q: z.string().trim().min(2), limit: limit(20, 40) }),
    response: z.array(M.FoundFood),
    async run({ db, query, now }) {
      // "Coke 12" is a name search. A store's explicit package id ends in a dash and its item code.
      const barcode = /^[\d\s-]+$|-\d+\s*$/.test(query.q) && asPackageId(query.q);
      if (barcode) {
        const hit = await byBarcode(db, barcode, host.foodDatabase, now);
        if (hit) return hit.version ? [hit] : [];
      }
      const menu = searchMenus(db, query.q, query.limit, now);
      const chain = namedChain(query.q);
      if (chain) for (const item of menu) if (item.food.brand === chain) item.matchedBrand = true;
      if (chain && menu.length === query.limit) return menu;
      // A menu item that was merged into a product is in both.
      const listed = new Set(menu.map(({ food }) => food.id));
      const products = (await searchBranded(db, query.q, query.limit, host.foodDatabase, now)).filter(({ food }) => !listed.has(food.id));
      // A drink is a food per size, so a word like "chocolate" matches far more than the limit. Unless the query names
      // the chain, the menu takes half and the products the rest, and either fills what the other leaves.
      if (chain) return [...menu, ...products].slice(0, query.limit);
      const shown = Math.max(Math.ceil(query.limit / 2), query.limit - menu.length);
      return [...products.slice(0, shown), ...menu].slice(0, query.limit);
    },
  }),
  route({
    method: "GET",
    path: "/food-database/places",
    tag: "Food database",
    summary: "List the chains whose whole menu is known",
    description: "They are places for everyone, and one is saved as the owner's by naming it: logging an item of its menu, or its id as a `placeId`.",
    response: z.array(M.GlobalPlace),
    run: () => globalPlaces(UNSAVED).map((place) => ({ ...place, itemCount: menuSizes.get(place.id)! })),
  }),
  route({
    method: "GET",
    path: "/food-database/places/{id}",
    tag: "Food database",
    summary: "Get a chain with everything on its menu",
    description: "Hundreds of items, each as `GET /food-database/search` answers it, which finds one by its name. 404 for a place that is only the owner's.",
    response: M.GlobalMenu,
    run({ db, params }) {
      const place = globalPlace(params.id!, UNSAVED);
      if (!place) throw new ApiError(404, `No chain with id ${params.id}. The owner's own places are in GET /places`);
      const items = placeMenu(db, place.id, UNSAVED);
      return { place: { ...place, itemCount: items.length }, items };
    },
  }),
  route({
    method: "POST",
    path: "/food-database/photo",
    tag: "Food database",
    summary: "Name the foods in a meal photo",
    description:
      "Gemini lists each food it sees with its amount (grams, mL for a drink, or what the note says) and a generic `search` name; it never estimates nutrition. Match `search` with `GET /foods`. `note` corrects what the photo cannot show. 503 when the server has no Gemini key.",
    body: MealPhotoRequest,
    response: MealPhoto,
    run({ body }) {
      if (!host.geminiApiKey)
        throw new ApiError(503, "Photo logging needs GEMINI_API_KEY on the server");
      return recognizeMeal(body, host.geminiApiKey);
    },
  }),
  route({
    method: "POST",
    path: "/food-database/label",
    tag: "Food database",
    summary: "Read a food from photos of its package",
    description:
      "The photos (the front, the nutrition facts panel, the barcode, a store's price label) are read together, and answer the food it is the way a barcode does, from what they show. `version` is missing when they show no numbers, and `parts` are what comes apart in the package, so that the person can leave it out or add it. Nothing is saved. 503 when the server has no Gemini key.",
    body: FoodLabelRequest,
    response: M.FoundFood,
    async run({ db, body, now }) {
      if (!host.geminiApiKey)
        throw new ApiError(503, "Reading labels needs GEMINI_API_KEY on the server");
      const printed = await readFoodLabel(body, host.geminiApiKey);
      return settle(db, printed, await identify(db, printed, host.geminiApiKey, host.report), now);
    },
  }),
  route({
    method: "POST",
    path: "/food-database/supplement-label",
    tag: "Food database",
    summary: "Read a supplement from photos of its package",
    description:
      "Gemini reads every photo in one call (the front, the Supplement Facts panel) and answers one supplement: its name, brand, the serving size, and one component per panel row with its amount per serving. A field no photo shows is left out. 503 when the server has no Gemini key.",
    body: SupplementLabelRequest,
    response: SupplementLabel,
    run({ body }) {
      if (!host.geminiApiKey)
        throw new ApiError(503, "Reading labels needs GEMINI_API_KEY on the server");
      return readSupplementLabel(body, host.geminiApiKey);
    },
  }),
  route({
    method: "POST",
    path: "/food-database/ramble",
    tag: "Food database",
    summary: "Turn a spoken food ramble into log items",
    description:
      "Gemini reads the whole transcript so far and returns every item after the speaker's corrections, in spoken order: a `food` to search for by `name` (or reuse a logged entry by `ref`), or a `copy` of a logged meal minus `except`. The phone sends the recent meals and usual foods the speaker can point back at, and the options it shows per item. Send the full transcript each time; the answer replaces the last one. 503 when the server has no Gemini key.",
    body: RambleRequest,
    response: RambleOutline,
    run({ body }) {
      if (!host.geminiApiKey)
        throw new ApiError(503, "Ramble logging needs GEMINI_API_KEY on the server");
      return outlineRamble(body, host.geminiApiKey);
    },
  }),
];
