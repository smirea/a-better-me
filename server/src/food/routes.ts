import { z } from "zod";
import { ApiError } from "../http";
import { limit, route, type Route } from "../agent/route";
import { FoodLabel, FoodLabelRequest, readFoodLabel } from "./foodLabel";
import { MealPhoto, MealPhotoRequest, recognizeMeal } from "./mealPhoto";
import { outlineRamble, RambleOutline, RambleRequest } from "./ramble";
import { readSupplementLabel, SupplementLabel, SupplementLabelRequest } from "./supplementLabel";
import { BrandedFood, lookupBarcode, searchProducts } from "./openFoodFacts";
import { namesStarbucks, searchStarbucks } from "./starbucks";

/**
 * Branded foods for the app's food search, proxied from Open Food Facts so the phone holds no third-party client and
 * the mapping to registry nutrient ids lives in one place. Photo logging goes through here too, so the Gemini key
 * never leaves the server. Nothing is cached here: the phone caches what the owner
 * logs (`LocalStore.saveFood`), and a lookup is one request.
 */
export const foodRoutes = ({ geminiApiKey }: { geminiApiKey: string | null }): Route[] => [
  route({
    method: "GET",
    path: "/food-database/barcode/{barcode}",
    tag: "Food database",
    summary: "Look up a branded food by barcode",
    description:
      "Open Food Facts product data as the app's food: nutrients per 100 g (or 100 mL) under registry ids, the label serving first, then its spoon when the label gives one. A product without energy comes back without `k`, so a scanned spice jar can stand for its generic spice. 404 when the barcode is unknown.",
    response: BrandedFood,
    async run({ params }) {
      const barcode = params.barcode!;
      if (!/^\d{6,14}$/.test(barcode)) throw new ApiError(400, "A barcode is 6 to 14 digits");
      const food = await lookupBarcode(barcode);
      if (!food) throw new ApiError(404, `Open Food Facts has no usable product ${barcode}`);
      return food;
    },
  }),
  route({
    method: "GET",
    path: "/food-database/search",
    tag: "Food database",
    summary: "Search branded foods by name",
    description:
      "Starbucks' US menu items matching `q` (one food per item and size, from the menu the server bundles), then Open Food Facts products in its relevance order, each name and brand once, without the ones that have no energy or whose 0 kcal is a small serving's label rounded down. When Open Food Facts fails, the menu items alone answer, else 502.",
    query: z.object({ q: z.string().trim().min(2), limit: limit(20, 50) }),
    response: z.array(BrandedFood),
    async run({ query }) {
      const menu = searchStarbucks(query.q, query.limit);
      if (namesStarbucks(query.q) && menu.length === query.limit) return menu;
      let products: BrandedFood[];
      try {
        products = await searchProducts(query.q, query.limit);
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
      if (!geminiApiKey)
        throw new ApiError(503, "Photo logging needs GEMINI_API_KEY on the server");
      return recognizeMeal(body, geminiApiKey);
    },
  }),
  route({
    method: "POST",
    path: "/food-database/label",
    tag: "Food database",
    summary: "Read a food from photos of its package",
    description:
      "Gemini reads every photo in one call (the front, the nutrition facts panel, a store's price label) and answers one food: its name, brand, the store a store label names, and the panel's nutrition per printed serving under registry ids. A field no photo shows is left out. 503 when the server has no Gemini key.",
    body: FoodLabelRequest,
    response: FoodLabel,
    run({ body }) {
      if (!geminiApiKey)
        throw new ApiError(503, "Reading labels needs GEMINI_API_KEY on the server");
      return readFoodLabel(body, geminiApiKey);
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
      if (!geminiApiKey)
        throw new ApiError(503, "Reading labels needs GEMINI_API_KEY on the server");
      return readSupplementLabel(body, geminiApiKey);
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
      if (!geminiApiKey)
        throw new ApiError(503, "Ramble logging needs GEMINI_API_KEY on the server");
      return outlineRamble(body, geminiApiKey);
    },
  }),
];
