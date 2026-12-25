import { z } from "zod";
import * as M from "../agent/models";
import { ApiError } from "../http";
import { limit, route, type Route } from "../agent/route";
import { FoodLabelRequest, readFoodLabel } from "./foodLabel";
import { scan, searchBranded, settle, type FoundFood } from "./found";
import { identify } from "./identify";
import { MealPhoto, MealPhotoRequest, recognizeMeal } from "./mealPhoto";
import { outlineRamble, RambleOutline, RambleRequest } from "./ramble";
import { readSupplementLabel, SupplementLabel, SupplementLabelRequest } from "./supplementLabel";
import { namesStarbucks, searchStarbucks } from "./starbucks";

/**
 * Foods from outside the database: a barcode, a label photo, a branded search. Each answers the food it is as the rows
 * the phone saves, and saves nothing. The third-party clients and keys stay here.
 */
export const foodRoutes = (keys: { geminiApiKey: string | null }): Route[] => [
  route({
    method: "GET",
    path: "/food-database/barcode/{barcode}",
    tag: "Food database",
    summary: "Find the food a package is, by its barcode",
    description:
      "A package the database has is its food as it is now. Any other is looked up on Open Food Facts, and is a plain food when its label agrees with that food's numbers, else a product of its own. Nothing is saved: `POST /foods` with only `package: { barcode }` does the same and saves it. 404 says what to do when nobody knows the barcode.",
    response: M.FoundFood,
    run: ({ db, params, now }) => scan(db, params.barcode!, keys, now),
  }),
  route({
    method: "GET",
    path: "/food-database/search",
    tag: "Food database",
    summary: "Search branded foods by name",
    description:
      "What the database doesn't have yet, each food once: Starbucks' US menu items matching `q` (a dish per item and size), then Open Food Facts products in its relevance order. Find what it has with `GET /foods`. When Open Food Facts fails, the menu items alone answer, else 502.",
    query: z.object({ q: z.string().trim().min(2), limit: limit(20, 50) }),
    response: z.array(M.FoundFood),
    async run({ db, query, now }) {
      const menu = searchStarbucks(db, query.q, query.limit, now);
      if (namesStarbucks(query.q) && menu.length === query.limit) return menu;
      let products: FoundFood[];
      try {
        products = await searchBranded(db, query.q, query.limit, keys, now);
      } catch (error) {
        if (menu.length) return menu;
        throw error;
      }
      // A drink is a food per size, so a word like "chocolate" matches far more than the limit. Unless the query names
      // Starbucks, the menu takes half and Open Food Facts the rest, and either fills what the other leaves.
      const share = namesStarbucks(query.q) ? query.limit : Math.ceil(query.limit / 2);
      const shown = Math.min(menu.length, Math.max(share, query.limit - products.length));
      return [...menu.slice(0, shown), ...products].slice(0, query.limit);
    },
  }),
  route({
    method: "POST",
    path: "/food-database/photo",
    tag: "Food database",
    summary: "Name the foods in a meal photo",
    description:
      "Gemini lists each food it sees with its edible weight in grams and a generic `search` name; it never estimates nutrition. Match `search` against a food database and scale its nutrients by `grams`. `note` corrects what the photo cannot show. 503 when the server has no Gemini key.",
    body: MealPhotoRequest,
    response: MealPhoto,
    run({ body }) {
      if (!keys.geminiApiKey)
        throw new ApiError(503, "Photo logging needs GEMINI_API_KEY on the server");
      return recognizeMeal(body, keys.geminiApiKey);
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
      if (!keys.geminiApiKey)
        throw new ApiError(503, "Reading labels needs GEMINI_API_KEY on the server");
      const printed = await readFoodLabel(body, keys.geminiApiKey);
      const [identity] = await identify(db, [printed], keys.geminiApiKey);
      return settle(db, printed, identity!, now);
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
      if (!keys.geminiApiKey)
        throw new ApiError(503, "Reading labels needs GEMINI_API_KEY on the server");
      return readSupplementLabel(body, keys.geminiApiKey);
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
      if (!keys.geminiApiKey)
        throw new ApiError(503, "Ramble logging needs GEMINI_API_KEY on the server");
      return outlineRamble(body, keys.geminiApiKey);
    },
  }),
];
