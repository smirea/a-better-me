import { z } from "zod";
import { MEASURES } from "../../../shared/food/food";
import { generateJson } from "./gemini";
import { stem, stems } from "./words";

export type RambleModel = { model: string; thinking?: "minimal" | "low" | "medium" | "high" };

/**
 * Picked by `scripts/ramble-lab/replay.ts` (docs/decisions/nutrition.md, Ramble logging): the fastest model that kept
 * the labelled rambles near 100% when read live, with no final read.
 */
export const RAMBLE_MODEL: RambleModel = { model: "gemini-3.6-flash", thinking: "minimal" };
const TIMEOUT_MS = 15_000;

export const MEALS = ["breakfast", "lunch", "dinner", "snack"] as const;
const day = z.iso.date();

const RambleLogged = z
  .object({
    id: z.string().min(1).max(80),
    name: z.string().trim().min(1).max(200),
    serving: z.string().trim().max(80),
  })
  .meta({ id: "RambleLogged" });

const RambleMeal = z
  .object({
    id: z.string().min(1).max(80),
    day,
    meal: z.enum(MEALS),
    entries: z.array(RambleLogged).min(1).max(30),
  })
  .meta({ id: "RambleMeal" });

/**
 * The phone sends what the speaker can point back at: recent meals to copy, the foods they log most ("my usual
 * pancake"), and the options it is showing for each item, so a pick ("the pepperoni") names one of them.
 */
export const RambleRequest = z.object({
  transcript: z.string().max(12_000),
  today: day,
  time: z.string().regex(/^\d{2}:\d{2}$/),
  meals: z.array(RambleMeal).max(40).default([]),
  usual: z.array(RambleLogged).max(60).default([]),
  shown: z
    .array(z.object({ item: z.int().min(0), options: z.array(z.string().max(200)).max(10) }))
    .max(40)
    .default([]),
});
export type RambleRequest = z.input<typeof RambleRequest>;

export const SpokenAmount = z
  .object({
    quantity: z.number().positive(),
    unit: z.string().min(1).meta({
      description: `A weight or a volume (${MEASURES.join(", ")}), a singular word that may be one of the food's sizes or the food itself ("slice", "scoop", "egg"), or "piece" for a count without a word ("2 bananas").`,
    }),
  })
  .meta({ id: "SpokenAmount" });
export type SpokenAmount = z.output<typeof SpokenAmount>;

/**
 * One line of the ramble's list. `food` is searched on the phone by `name`; `ref` names a logged entry to reuse
 * instead. `copy` is a whole logged meal minus `except`. `amount` is null when none was said, so the phone logs what is
 * usually eaten. `changes` are the parts of the food the speaker left out, had another share of, or added, which the phone
 * matches by name to its optional components. `scale` multiplies a `ref`'s logged serving ("only half
 * the potatoes" is 0.5), and is 1 otherwise. A food that refs an entry of a copied meal changes that entry, so the
 * copy's `except` always lists it. `day` is an offset from today, or null when the speaker
 * named no day and the phone's open day applies; `time` is a 24-hour clock or empty. `said` quotes the transcript's
 * words the item came from, which the phone highlights and flies into the row; it may be empty or misquoted.
 */
export const RambleItem = z
  .object({
    kind: z.enum(["food", "copy"]),
    name: z.string(),
    amount: SpokenAmount.nullable(),
    ref: z.string().nullable(),
    scale: z.number().positive(),
    changes: z.array(z.object({ name: z.string().min(1), part: z.number().min(0) })).meta({
      description: 'Shares of the food\'s parts, as an entry\'s `changes` has them: "without dressing" is `{ "name": "dressing", "part": 0 }`, and "with chicken", an extra, is all of it: `1`.',
    }),
    copy: z.string().nullable(),
    except: z.array(z.string()),
    day: z.int().min(-30).max(0).nullable(),
    meal: z.enum(["", ...MEALS]),
    time: z.string().regex(/^(\d{2}:\d{2})?$/),
    options: z.boolean(),
    said: z.string(),
  })
  .meta({ id: "RambleItem" });
export type RambleItem = z.output<typeof RambleItem>;
export const RambleOutline = z.object({ items: z.array(RambleItem) }).meta({ id: "RambleOutline" });
export type RambleOutline = z.output<typeof RambleOutline>;

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const weekday = (iso: string) => WEEKDAYS[new Date(`${iso}T12:00:00Z`).getUTCDay()]!;
const dayOffset = (iso: string, today: string) =>
  Math.round((Date.parse(`${iso}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000);
const dayLabel = (iso: string, today: string) => {
  const offset = dayOffset(iso, today);
  const relative = offset === 0 ? "today" : offset === -1 ? "yesterday" : `${-offset} days ago`;
  return `${relative}, ${weekday(iso)} ${iso}`;
};

/**
 * The model sees short aliases (`m1`, `e1`, `u1`) instead of the phone's UUIDs: it copies them more reliably, and the
 * schema limits every reference to the aliases that exist, so it cannot invent one.
 */
type Aliases = { meals: Map<string, string>; entries: Map<string, string> };

export function aliases(input: z.output<typeof RambleRequest>): Aliases {
  const meals = new Map<string, string>();
  const entries = new Map<string, string>();
  input.meals.forEach((meal, i) => {
    meals.set(`m${i + 1}`, meal.id);
    for (const entry of meal.entries) entries.set(`e${entries.size + 1}`, entry.id);
  });
  input.usual.forEach((entry, i) => entries.set(`u${i + 1}`, entry.id));
  return { meals, entries };
}

const logged = (entry: z.output<typeof RambleLogged>) =>
  entry.serving ? `${entry.name} (${entry.serving})` : entry.name;

const TRANSCRIPT = `The transcript is live speech-to-text: it has filler, false starts, missing punctuation, and misheard words, and it may stop mid-sentence. List what is clear so far: an item appears once its food is named, so a trailing "two slices of", "200 grams of", or "I drank" is not an item yet, and a copy appears once the meal it repeats is clear ("for lunch the steak" may still become "the steak dinner from last night"). The logged and usual foods below are the speaker's own, so a word that sounds like one of them is probably it.`;
const OMIT_EMPTY = `Leave out every field that is empty, 0, or false, except day 0 for a said "today": a food item with only a name is { "kind": "food", "name": "pizza" }, and "two cups of salad but only half the dressing" is { "kind": "food", "name": "salad", "amount": 2, "unit": "cup", "changes": [{ "name": "dressing", "part": 0.5 }] }. Leaving them out keeps the answer short, and the list updates live while the speaker talks.`;
const SAID = `Each item also has "said": the words of the transcript it came from, copied exactly as written there (same spelling, digits, and punctuation), shortest span that holds its food and amount, e.g. "2 tablespoons of chia seeds". For an item changed by a correction, quote the correcting words ("actually make that 250"). The app highlights these words, so never paraphrase.`;

function rambleInstructions(input: z.output<typeof RambleRequest>): string {
  let e = 0;
  const meals = input.meals.map((meal, i) => {
    const entries = meal.entries.map((entry) => `e${++e} ${logged(entry)}`).join("; ");
    return `- m${i + 1}: ${meal.meal}, ${dayLabel(meal.day, input.today)}: ${entries}`;
  });
  const usual = input.usual.map((entry, i) => `- u${i + 1} ${logged(entry)}`);
  const shown = input.shown.map(
    ({ item, options }) =>
      `- item ${item + 1}: ${options.map((option) => JSON.stringify(option)).join(", ")}`,
  );
  return `You turn a spoken ramble into food log entries for a calorie tracker, the way Todoist Ramble turns speech into tasks.
Today is ${weekday(input.today)} ${input.today}, and the time is ${input.time}.

${TRANSCRIPT}

Corrections come first. When the speaker changes their mind, keep only the final version: "actually", "wait", "no", "I mean", "make that", "not X, Y", "sorry". They may point back at an item ("the oats", "that last one") to change it. "Scratch that", "remove the X", or "I didn't have the X" removes it. Saying an item again with new details updates it. Never output the same item twice. Keep the items in the order they were first said.

Each item is one of two kinds.
- "food": one food or drink.
  - name: the food to search a food database for, in the speaker's words without the amount, the meal, or filler: "oats", "blueberries", "chia seeds", "kefir", "pepperoni pizza", "2% milk". Keep words that tell foods apart (brand, flavor, cut, cooked or raw). A brand goes first, however it was said ("milk from Fairlife" is "Fairlife milk", "yogurt by Chobani" is "Chobani yogurt"), with spoken numbers as digits ("nonfat milk from three six five" is "365 nonfat milk"). Fix obvious speech-to-text mishearings of food names, and write the word a food database uses ("no fat milk" is "nonfat milk"). Name a seasoning the way a food database does, since a bare word also names other foods flavored with it: "salt" is "table salt", and "pepper" said as a seasoning is "black pepper".
  - amount and unit: the amount, after corrections. Fractions are decimals: "half a cup" is 0.5 cup, "a cup and a half" is 1.5 cup. unit is g, kg, oz, lb, mL, fl oz, cup, tbsp, or tsp when the speaker used one of those, written that way ("grams" is g, "tablespoons" is tbsp), with liters as mL. For counted foods unit is the counted thing in the singular ("slice", "egg", "scoop", "bar", "piece", "bowl", "glass", "can"), or "" when the count is of the food itself ("2 bananas" is amount 2, unit ""). Leave the amount out when none was said; a bare "a" or "an" ("a banana", "a beer") is no amount, but "a cup of", "a slice of" is 1 cup, 1 slice.
  - ref: the id of a logged entry when the speaker points back at a food they logged before: "my usual pancake", "the same coffee", "the oats from yesterday", "the pancakes from Sunday", or a food of a meal they copy ("but the steak should be 180 grams", "only half the potatoes"). Prefer a usual food (u…) for "my usual" or "my regular". Naming a food is not pointing back: "40 grams of oats" has no ref even when they logged oats before, because the app matches a name to the speaker's own foods itself. With a ref, name is still the food's name, and amount stays 0 unless they said a new amount.
  - scale: with a ref, a change relative to that entry's logged serving: "only half the potatoes" is 0.5, "double the rice" is 2, "a third of the pasta" is 0.33. Leave scale out for a said amount ("make the steak 180 grams") and when nothing changes.
  - changes: only when the speaker left out a part of this food, had less or more of that part than it comes with, or got it with an extra: "the salad without dressing" is name "salad", changes [{ "name": "dressing", "part": 0 }], "ramen, half the seasoning packet" is part 0.5, and "double the cheese" is part 2. An extra that a salad, bowl, kit, or sandwich was ordered or topped with is part 1: "the harvest bowl with chicken" and "a harvest bowl, and I added the chicken to it" are both name "harvest bowl", changes [{ "name": "chicken", "part": 1 }]. Foods only eaten together are an item each: "oatmeal with blueberries" is oatmeal and blueberries, "coffee with milk" is coffee and milk, and "toast with butter" is toast and butter. So is a part said with an amount of its own. A part said with its food is never an item of its own, even when it is one of their usual foods. It may be in a sentence of its own ("no topping", "I didn't use the dressing"), and a food with a ref has changes too ("my usual shake without the milk"). name is then the food without those words. Words for what kind of food it is stay in name ("sugar-free syrup", "skinless chicken", "black coffee"), and a repeated meal stays one copy, with a changed or missing food of it handled by except and scale, never by changes.
- "copy": a whole logged meal again: "the same breakfast as yesterday", "yesterday's lunch", "the steak dinner from last night". copy is that meal's id (m…). Only when the speaker means the whole meal; one food from a meal ("the pancakes from Sunday") is a food item with that entry's ref. When they leave foods out, replace them, or change one's amount ("but with raspberries instead of blueberries", "without the syrup", "only half the potatoes"), except lists the ids of those entries (e…), and each replacement is its own food item right after the copy. Otherwise copy and except are empty for a food item.

For every item:
- meal: breakfast, lunch, dinner, or snack when the speaker said it or it follows from what they said ("at 3pm" alone is not a meal); otherwise "". A meal said once applies to the items that follow it until another is said. For a copy, meal is the meal it is logged as now ("for lunch, the steak dinner from last night" is lunch), which defaults to the copied meal's.
- time: a 24-hour "HH:MM" only when the speaker said a clock time ("a bar at 3pm" is "15:00"); otherwise "".
- day: the day it was eaten, only when the speaker names it, as days from today: 0 for "today", -1 for "yesterday I had…". Leave it out otherwise; the app then logs on the day the speaker has open. A copied meal's day never sets it: "yesterday's breakfast" logged now has no day. A day said once applies to the items that follow it.
- options: true when the speaker says the match for that food is wrong or asks to see its options ("that pizza is not right", "show me options for the pizza"). When they pick one, by name, description, brand, or position ("let's go with the pepperoni", "the plain nonfat one, not the vanilla", "the second one"), set name to it, to the option's exact text when it is in the shown options, and options to false. A pick changes only the item it is for.

${OMIT_EMPTY}

${SAID}

Ignore chatter that is not about food, and "that's it" or "done" at the end.

Logged meals:
${meals.length ? meals.join("\n") : "none"}

Usual foods:
${usual.length ? usual.join("\n") : "none"}

Options shown on screen, by item number:
${shown.length ? shown.join("\n") : "none"}`;
}

/**
 * A food and a copy are separate shapes, so a copy cannot leave out the meal it copies: with one shape and empty
 * fields omitted, the model sometimes answered `{ "kind": "copy", "name": "breakfast" }`.
 */
function responseSchema(names: Aliases) {
  const entries = [...names.entries.keys()];
  const when = {
    meal: { type: "string", enum: ["", ...MEALS] },
    time: { type: "string" },
    day: { type: "integer" },
  };
  const food = {
    type: "object",
    properties: {
      kind: { type: "string", enum: ["food"] },
      name: { type: "string" },
      amount: { type: "number" },
      unit: { type: "string" },
      ref: { type: "string", enum: ["", ...entries] },
      scale: { type: "number" },
      ...when,
      options: { type: "boolean" },
      said: { type: "string" },
      // Last, right after the words it is in: before the amount it cost amounts, and before `said` it was forgotten.
      changes: {
        type: "array",
        items: { type: "object", properties: { name: { type: "string" }, part: { type: "number" } }, required: ["name", "part"] },
      },
    },
    required: ["kind", "name", "said"],
  };
  const copy = {
    type: "object",
    properties: {
      kind: { type: "string", enum: ["copy"] },
      copy: { type: "string", enum: names.meals.size ? [...names.meals.keys()] : [""] },
      except: { type: "array", items: { type: "string", enum: entries.length ? entries : [""] } },
      ...when,
      said: { type: "string" },
    },
    required: ["kind", "copy", "said"],
  };
  return {
    type: "object",
    properties: {
      items: { type: "array", items: names.meals.size ? { anyOf: [food, copy] } : food },
    },
    required: ["items"],
  };
}

const ModelItem = z.object({
  kind: z.enum(["food", "copy"]),
  name: z.string().default(""),
  amount: z.number().min(0).default(0),
  unit: z.string().default(""),
  ref: z.string().default(""),
  scale: z.number().default(0),
  changes: z.array(z.object({ name: z.string(), part: z.number().min(0) })).default([]),
  copy: z.string().default(""),
  except: z.array(z.string()).default([]),
  meal: z.enum(["", ...MEALS]).default(""),
  time: z.string().default(""),
  day: z.int().optional(),
  options: z.boolean().default(false),
  said: z.string().default(""),
});
const ModelOutline = z.object({ items: z.array(ModelItem) });

const clock = (time: string) => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return "";
  return `${match[1]!.padStart(2, "0")}:${match[2]}`;
};

/** The words that tell foods apart. A number does, however short: "2% milk" is not whole milk. */
const nameWords = (name: string) => new Set(stems(name).filter((word) => word.length > 2 || /\d/.test(word)));
const WORDS: Record<string, string> = {
  gram: "g", gs: "g", gr: "g", kilogram: "kg", kilo: "kg", kgs: "kg", ounce: "oz", ozs: "oz", pound: "lb", lbs: "lb",
  milliliter: "mL", millilitre: "mL", ml: "mL", mls: "mL", "fluid ounce": "fl oz", floz: "fl oz",
  teaspoon: "tsp", tablespoon: "tbsp", tbs: "tbsp", tb: "tbsp", c: "cup",
};
/** An amount as the food tables have them: a measure spelled their way, or a word for a size. */
export function spokenAmount(quantity: number, said: string): SpokenAmount | null {
  const word = stem(said.trim().toLowerCase().replaceAll(".", ""));
  if (word === "l" || word === "liter" || word === "litre") return { quantity: (quantity || 1) * 1000, unit: "mL" };
  const unit = WORDS[word] ?? word;
  if (!quantity && !unit) return null;
  return { quantity: quantity || 1, unit: unit || "piece" };
}

/** A trailing "snack was one" read once as a food named "one": a name of only numbers is no food yet. */
const NUMBERS =
  /^(?:\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten|half|a half|dozen)(?:\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|half|dozen))*$/i;

/** Options a model marks unasked open their lists over the transcript mid-ramble. */
const ASKS_FOR_OPTIONS =
  /\b(options?|choices?|alternatives?|wrong|not right|show me|other ones?)\b/i;

/**
 * A ref names a food the speaker logged, so the logged name holds every word of the item's ("pancake" in "Protein
 * pancakes"). A word it lacks is a brand or kind the speaker asked for instead ("Fairlife milk" is not their "Organic
 * Nonfat Milk By 365"), which the phone searches for.
 */
const sameFood = (name: string, logged: string) => {
  const words = nameWords(logged);
  const said = [...nameWords(name)];
  return said.length > 0 && said.every((word) => words.has(word));
};

/**
 * Maps aliases back to the phone's ids and drops what does not fit: a copy of no meal, an except outside its meal, a
 * ref to an entry whose name lacks a word of the item's, options the speaker never asked for. A
 * food the speaker gave no meal or time joins the item before it ("lunch at 12:15 was ramen and a coke"), which the
 * model often leaves out once it omits empty fields.
 */
function resolveAliases(
  outline: z.output<typeof ModelOutline>,
  input: z.output<typeof RambleRequest>,
  names: Aliases,
): RambleOutline {
  const items: RambleItem[] = [];
  const logged = new Map(
    [...input.meals.flatMap((meal) => meal.entries), ...input.usual].map((entry) => [
      entry.id,
      entry.name,
    ]),
  );
  for (const item of outline.items) {
    const meal =
      item.kind === "copy" ? input.meals[[...names.meals.keys()].indexOf(item.copy)] : undefined;
    if (item.kind === "copy" && !meal) continue;
    if (item.kind === "food" && (!item.name.trim() || NUMBERS.test(item.name.trim()))) continue;
    const inMeal = new Set(meal?.entries.map((entry) => entry.id));
    const previous = items.at(-1);
    const said = item.day === undefined ? null : Math.min(0, Math.max(-30, item.day));
    const day = said ?? previous?.day ?? null;
    const follows = item.kind === "food" && previous !== undefined && day === previous.day;
    const carried = follows && !item.meal && !item.time ? previous!.meal : "";
    const sameMeal = follows && (!item.meal || item.meal === previous!.meal);
    const ref = (item.kind === "food" && refTo(names.entries.get(item.ref), item.name)) || null;
    const amount = item.kind === "food" ? spokenAmount(item.amount, item.unit) : null;
    // A scale of 1 changes nothing, so it never stands in for an amount the speaker did not say.
    const scaled =
      item.kind === "food" && !amount && item.scale > 0 && item.scale !== 1
        ? Math.min(item.scale, 10)
        : 0;
    items.push({
      kind: item.kind,
      name: item.kind === "food" ? item.name.trim() : "",
      // A scale without its ref ("half the potatoes" naming no logged food) is a count of the food.
      amount: amount ?? (scaled && !ref ? { quantity: scaled, unit: "piece" } : null),
      ref,
      scale: (ref && scaled) || 1,
      changes: item.kind === "food" ? item.changes.map(({ name, part }) => ({ name: name.trim().toLowerCase(), part })).filter(({ name }) => name) : [],
      copy: meal?.id ?? null,
      except: item.except
        .map((alias) => names.entries.get(alias)!)
        .filter((id) => id && inMeal.has(id)),
      day,
      meal: item.meal || (item.kind === "copy" ? meal!.meal : carried),
      time: clock(item.time) || (sameMeal ? previous!.time : ""),
      options: item.kind === "food" && item.options && ASKS_FOR_OPTIONS.test(input.transcript),
      said: item.said.trim(),
    });
  }
  // The instructions say a food said again updates the first, but mid-correction ("tofu 150 grams instead") the model
  // sometimes lists it twice for a read; the same food at the same meal, day, and time is one item, with the newer
  // details in the first one's place.
  const merged: RambleItem[] = [];
  for (const item of items) {
    const key = (other: RambleItem) =>
      [other.kind, other.name.toLowerCase(), other.day, other.meal, other.time, other.ref].join(
        "|",
      );
    const same = item.kind === "food" ? merged.findIndex((other) => key(other) === key(item)) : -1;
    if (same >= 0) merged[same] = item;
    else merged.push(item);
  }
  // A food at a copied meal's day, meal, and time that refs one of its entries ("only half the potatoes") stands in for
  // it, so the copy leaves it out even when the model forgot to, and the entry is never logged twice.
  const entriesOf = new Map(
    input.meals.map((meal) => [meal.id, new Set(meal.entries.map((entry) => entry.id))]),
  );
  merged.forEach((item, i) => {
    if (!item.ref) return;
    const copy = merged.slice(0, i).findLast((other) => other.kind === "copy");
    if (!copy || !entriesOf.get(copy.copy!)?.has(item.ref) || copy.except.includes(item.ref))
      return;
    if (item.day === copy.day && item.meal === copy.meal && item.time === copy.time)
      copy.except.push(item.ref);
  });
  return { items: merged };

  function refTo(id: string | undefined, name: string) {
    return id && sameFood(name, logged.get(id) ?? "") ? id : null;
  }
}

export async function outlineRamble(
  request: RambleRequest,
  apiKey: string,
  { model = RAMBLE_MODEL, signal }: { model?: RambleModel; signal?: AbortSignal } = {},
): Promise<RambleOutline> {
  const input = RambleRequest.parse(request);
  if (!input.transcript.trim()) return { items: [] };
  const names = aliases(input);
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const outline = await generateJson(
    model.model,
    {
      systemInstruction: { parts: [{ text: rambleInstructions(input) }] },
      contents: [{ role: "user", parts: [{ text: `Ramble: ${input.transcript}` }] }],
      generationConfig: {
        temperature: 0,
        responseMimeType: "application/json",
        responseJsonSchema: responseSchema(names),
        ...(model.thinking ? { thinkingConfig: { thinkingLevel: model.thinking } } : {}),
      },
    },
    ModelOutline,
    { apiKey, signal: signal ? AbortSignal.any([signal, timeout]) : timeout },
  );
  return resolveAliases(outline, input, names);
}
