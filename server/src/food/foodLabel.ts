import { z } from "zod";
import { printedPackage } from "./find";
import { generateJson } from "./gemini";
import type { Printed } from "./identify";
import { GEMINI_MODEL } from "./mealPhoto";
import { RAMBLE_MODEL, type RambleModel } from "./ramble";

const LabelImage = z.object({
  image: z.base64().min(1).max(8_000_000),
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp", "image/heic"]),
});

const images = z.array(LabelImage).min(1).max(8);
export const LabelPhotos = z.object({ images });
export const FoodLabelRequest = z.object({
  images,
  barcode: z.string().min(1).optional().meta({ description: "The package's barcode when it was scanned. One in a photo is read too." }),
});

/** The label's nutrients, named with the unit the model reports them in, which is the registry id's unit. */
const NUTRIENTS: [key: string, id: string][] = [
  ["calories_kcal", "k"],
  ["protein_g", "p"],
  ["total_fat_g", "f"],
  ["total_carbohydrate_g", "c"],
  ["dietary_fiber_g", "291"],
  ["total_sugars_g", "269"],
  ["added_sugars_g", "539"],
  ["sugar_alcohols_g", "sa"],
  ["erythritol_g", "er"],
  ["xylitol_g", "xy"],
  ["maltitol_g", "ma"],
  ["sorbitol_g", "so"],
  ["allulose_g", "au"],
  ["saturated_fat_g", "606"],
  ["trans_fat_g", "693"],
  ["monounsaturated_fat_g", "645"],
  ["polyunsaturated_fat_g", "646"],
  ["cholesterol_mg", "601"],
  ["sodium_mg", "307"],
  ["potassium_mg", "306"],
  ["calcium_mg", "301"],
  ["iron_mg", "303"],
  ["magnesium_mg", "304"],
  ["phosphorus_mg", "305"],
  ["zinc_mg", "309"],
  ["vitamin_a_mcg", "320"],
  ["vitamin_c_mg", "401"],
  ["vitamin_d_mcg", "328"],
  ["vitamin_e_mg", "323"],
  ["vitamin_k_mcg", "430"],
  ["thiamin_mg", "404"],
  ["riboflavin_mg", "405"],
  ["niacin_mg", "406"],
  ["vitamin_b6_mg", "415"],
  ["folate_mcg", "417"],
  ["vitamin_b12_mcg", "418"],
  ["caffeine_mg", "262"],
];

/** What a part of the food, or the food without it, prints: the panel's main lines. */
const MAIN = NUTRIENTS.filter(([, id]) => ["k", "p", "f", "c", "291", "269", "539", "606", "693", "601", "307"].includes(id));

const amount = z.number().min(0).nullish();
const amounts = (keys: typeof NUTRIENTS) => z.object(Object.fromEntries(keys.map(([key]) => [key, amount]))).nullish();
const weight = z.number().positive().nullish();
const ModelLabel = z.object({
  name: z.string().nullish(),
  brand: z.string().nullish(),
  store: z.string().nullish(),
  barcode: z.string().nullish(),
  serving: z
    .object({
      quantity: z.number().positive(),
      unit: z.string().min(1),
      grams: weight,
      milliliters: weight,
    })
    .nullish(),
  servingsPerContainer: weight,
  package: z.object({ grams: weight, milliliters: weight }).nullish(),
  nutrients: amounts(NUTRIENTS),
  parts: z
    .array(
      z.object({
        name: z.string().min(1),
        grams: weight,
        own: amounts(MAIN),
        without: amounts(MAIN),
        withoutGrams: weight,
        counted: z.boolean().default(true),
      }),
    )
    .default([]),
});
type ModelLabel = z.output<typeof ModelLabel>;

const PROMPT = `You read food packaging for a calorie tracker. The photos all show one food: its front, its nutrition facts panel, a store's price label, or other sides. Combine what they show into one answer.

- "name" is the product's name as a person would call it ("Chicken Tikka Masala", "Greek Yogurt, Plain"), without the brand. If no photo names it, describe the food from its ingredients or what it looks like, in at most five words.
- "brand" is the brand printed on the package. A store's own prepared food (a deli or bakery label packed for the store) has the store as its brand.
- "store" is the store the label says the food was packed for or sold at ("Packed for Whole Foods Market"), as its everyday name ("Whole Foods Market"). Null for a manufacturer's package that names no store.
- "barcode" is the digits printed under the bars, all of them, the small ones at both ends too. Null when no photo shows them whole.
- "serving" is the serving the nutrition panel describes: its quantity and unit as printed ("1 ea", "2/3 cup", "1 bar", "100 g"; a per-100 g panel is quantity 100, unit "g"), and its weight in grams or volume in milliliters when the panel or the package gives it. When the package holds one serving and only the net weight is printed, the serving weighs the net weight.
- "servingsPerContainer" as printed; null when not printed or "about".
- "package" is the net weight or volume printed for the whole package, in grams or milliliters ("NET WT 16 OZ (454g)" is 454 grams). Null when not printed.
- "nutrients" are the amounts per serving, in the unit each key names, read from the panel's amount column. "sugar_alcohols_g" is the panel's Sugar Alcohol line; a single sugar alcohol (erythritol, xylitol, maltitol, sorbitol) or allulose goes in its own key only when the panel prints its amount. Use a % Daily Value only for a nutrient that has no amount printed, converting with the FDA's 2020 Daily Values. Null for a nutrient the photos don't show. When the panel has a column for the food as sold and one for it prepared with something that isn't in the package (milk, an egg), read the one as sold. When it has one column with and one without something that is in the package (the dressing), read the one with it.
- "parts" are what comes in this package beside the food in a packet or cup of its own, or has a column of its own, so that it can be left out: a salad kit's dressing, a snack pack's dip. Never an ingredient that is mixed in. Empty for nearly every food. For each part: "name" in one or two words ("dressing"); "grams" it weighs in one serving of the whole, when printed; "own" its amounts in one serving of the whole when a panel or column gives the part by itself; "without" the amounts of the column for the food without it, and "withoutGrams" what that serving weighs, when printed; "counted" false only when the panel says its numbers are for the food without it. Null for what isn't printed: never work out or guess a number.
- Leave everything null that no photo shows. Never guess nutrition for a food whose panel is not in the photos.`;

export const nullable = (type: string) => ({ type, nullable: true });
const lines = (keys: typeof NUTRIENTS) => ({
  type: "OBJECT",
  nullable: true,
  properties: Object.fromEntries(keys.map(([key]) => [key, nullable("NUMBER")])),
  propertyOrdering: keys.map(([key]) => key),
});

/** The `responseSchema` subset Gemini accepts (OpenAPI 3.0), not JSON Schema. */
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" },
    brand: nullable("STRING"),
    store: nullable("STRING"),
    barcode: nullable("STRING"),
    serving: {
      type: "OBJECT",
      nullable: true,
      properties: {
        quantity: { type: "NUMBER" },
        unit: { type: "STRING" },
        grams: nullable("NUMBER"),
        milliliters: nullable("NUMBER"),
      },
      required: ["quantity", "unit"],
      propertyOrdering: ["quantity", "unit", "grams", "milliliters"],
    },
    servingsPerContainer: nullable("NUMBER"),
    package: {
      type: "OBJECT",
      nullable: true,
      properties: { grams: nullable("NUMBER"), milliliters: nullable("NUMBER") },
      propertyOrdering: ["grams", "milliliters"],
    },
    nutrients: lines(NUTRIENTS),
    parts: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          grams: nullable("NUMBER"),
          own: lines(MAIN),
          without: lines(MAIN),
          withoutGrams: nullable("NUMBER"),
          counted: { type: "BOOLEAN" },
        },
        required: ["name", "counted"],
        propertyOrdering: ["name", "grams", "own", "without", "withoutGrams", "counted"],
      },
    },
  },
  // Required because Gemini once left the name out of a label it read everything else from.
  required: ["name"],
  propertyOrdering: [
    "name",
    "brand",
    "store",
    "barcode",
    "serving",
    "servingsPerContainer",
    "package",
    "nutrients",
    "parts",
  ],
};

const INGREDIENTS_PROMPT = `Read the ingredients statement on this food's package into data: every ingredient in its order, "place" counting from 1, "name" in lowercase, and "of" what its parentheses hold. "allergens" are what the "Contains" line lists. Both are empty when no photo shows them: never list what you only expect.`;
const Ingredients = z.object({
  ingredients: z.array(z.object({ name: z.string(), of: z.array(z.string()).nullish() })).default([]),
  allergens: z.array(z.string()).default([]),
});
const INGREDIENTS_SCHEMA = {
  type: "OBJECT",
  properties: {
    ingredients: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { place: { type: "INTEGER" }, name: { type: "STRING" }, of: { type: "ARRAY", items: { type: "STRING" } } },
        required: ["place", "name"],
        propertyOrdering: ["place", "name", "of"],
      },
    },
    allergens: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["ingredients", "allergens"],
};

/** How a request asks: the panel by default. */
type Asking = RambleModel & { timeoutMs: number };
const PANEL: Asking = { model: GEMINI_MODEL, thinking: "low", timeoutMs: 45_000 };
/** The panel takes about this long too, so the ingredients never hold it up. */
const STATEMENT: Asking = { ...RAMBLE_MODEL, timeoutMs: 8_000 };

/** Gemini's answer about a package's photos, in `responseSchema`'s shape. */
export function askAboutPhotos<T>(
  { images }: z.output<typeof LabelPhotos>,
  prompt: string,
  responseSchema: object,
  schema: z.ZodType<T>,
  apiKey: string,
  { model, thinking, timeoutMs } = PANEL,
) {
  return generateJson(
    model,
    {
      contents: [
        {
          role: "user",
          parts: [
            ...images.map((image) => ({ inline_data: { mime_type: image.mediaType, data: image.image } })),
            { text: prompt },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema,
        thinkingConfig: { thinkingLevel: thinking },
      },
    },
    schema,
    { apiKey, signal: AbortSignal.timeout(timeoutMs) },
  );
}

/**
 * The ingredients the photos show. Asked apart from the panel, since Gemini blocks an answer that copies a common
 * statement as a recitation: as numbered data most get through, and one that doesn't costs only itself.
 */
async function readIngredients(photos: z.output<typeof LabelPhotos>, apiKey: string): Promise<string | undefined> {
  const { ingredients, allergens } = await askAboutPhotos(photos, INGREDIENTS_PROMPT, INGREDIENTS_SCHEMA, Ingredients, apiKey, STATEMENT);
  const list = ingredients.map(({ name, of }) => (of?.length ? `${name} (${of.join(", ")})` : name)).join(", ");
  return text(allergens.length && list ? `${list}. Contains: ${allergens.join(", ")}` : list);
}

export const text = (value: string | null | undefined) => value?.trim() || undefined;
const tidy = (value: number) => Number(value.toPrecision(6));

function read(panel: ModelLabel["nutrients"]): Record<string, number> | undefined {
  const found = NUTRIENTS.flatMap(([key, id]) => {
    const value = panel?.[key];
    return value === null || value === undefined ? [] : [[id, tidy(value)] as const];
  });
  return found.length ? Object.fromEntries(found) : undefined;
}

/** What the column with a part has more than the one without it. */
const between = (all: Record<string, number>, rest: Record<string, number>) =>
  Object.fromEntries(Object.entries(all).flatMap(([id, value]) => (rest[id] === undefined ? [] : [[id, tidy(Math.max(0, value - rest[id]))]])));

/** Whether the last digit is the one the others give, so that a misread digit is no barcode. */
const checks = (digits: string) =>
  [8, 12, 13, 14].includes(digits.length) &&
  [...digits].toReversed().reduce((sum, digit, place) => sum + Number(digit) * (place % 2 ? 3 : 1), 0) % 10 === 0;

/** What the photos show, with nothing filled in. */
export async function readFoodLabel(
  request: z.output<typeof FoodLabelRequest>,
  apiKey: string,
): Promise<Printed> {
  const [label, ingredients] = await Promise.all([
    askAboutPhotos(request, PROMPT, RESPONSE_SCHEMA, ModelLabel, apiKey),
    readIngredients(request, apiKey).catch((error: unknown) => {
      console.warn("food-label: no ingredients", error);
      return undefined;
    }),
  ]);
  const { serving } = label;
  const store = text(label.store);
  const nutrients = read(label.nutrients);
  const seen = label.barcode?.replaceAll(/\D/g, "") ?? "";
  const barcode = request.barcode ?? (checks(seen) ? seen : undefined);
  const weighed = serving?.grams
    ? ({ quantity: tidy(serving.grams), unit: "g" } as const)
    : serving?.milliliters
      ? ({ quantity: tidy(serving.milliliters), unit: "mL" } as const)
      : undefined;
  const key = weighed?.unit === "mL" || (!weighed && label.package?.milliliters) ? "milliliters" : "grams";
  const whole = label.package?.[key] ?? (weighed && label.servingsPerContainer && weighed.quantity * label.servingsPerContainer);
  return {
    barcode: barcode && printedPackage(barcode, store),
    name: text(label.name) ?? "Food",
    brand: text(label.brand),
    store,
    ...(serving && { servingText: `${serving.quantity} ${serving.unit}` }),
    serving: weighed,
    whole: whole ? { [key]: tidy(whole) } : {},
    ingredients,
    label: nutrients && { per: weighed ?? { quantity: 1, unit: "serving" }, nutrients },
    parts: label.parts.map((part) => {
      const own = read(part.own);
      const without = read(part.without);
      const left = weighed?.unit === "g" && part.withoutGrams ? weighed.quantity - part.withoutGrams : 0;
      return {
        name: part.name.trim(),
        grams: part.grams ?? (left > 0 ? tidy(left) : undefined),
        nutrients: own ?? (nutrients && without && between(nutrients, without)),
        counted: part.counted,
      };
    }),
    source: "label",
  };
}
