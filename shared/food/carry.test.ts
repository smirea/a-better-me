import { expect, test } from "bun:test";
import { carry, type CurrentFood } from "./carry";
import file from "./carry-cases.json";
import type { FoodComponent, VersionRow } from "./food";

type Weights = Record<string, number>;
/** `scoop-2` is another scoop, and one less than nothing is the hidden one it took the place of. */
const sizesOf = (weights: Weights = {}) =>
  Object.entries(weights).map(([id, grams]) => ({ id, name: id.replace(/-\d+$/, ""), grams: Math.abs(grams), ...(grams < 0 && { hidden: true as const }) }));
/** `egg-1`, or `extra about 2 scoop egg-1`. */
function component(id: string, said: string): FoodComponent {
  const words = said.split(" ");
  const optional = words[0] === "extra" ? "extra" : undefined;
  const [quantity, unit, version] = words.length > 1 ? words.slice(-3) : ["1", "serving", said];
  return { id, version: version!, amount: { quantity: Number(quantity), unit: unit! }, ...(optional && { optional }), ...(words.includes("about") && { estimated: true as const }) };
}

type Case = {
  name: string;
  foods: Record<string, string | { version: string; archived?: boolean; mergedInto?: string; sizes?: Weights }>;
  versions: Record<string, { made?: Record<string, string>; food?: string; unit?: VersionRow["per"]["unit"]; sizes?: Weights }>;
  carried: Record<string, Record<string, string>>;
  ids?: Record<string, string>;
  stuck?: string[];
};

const says = ({ amount: { quantity, unit }, estimated }: FoodComponent, version: string) =>
  (estimated ? "about " : "") + (quantity === 1 && unit === "serving" ? version : `${quantity} ${unit} ${version}`);

for (const one of file.cases as unknown as Case[])
  test(one.name, () => {
    const foods: CurrentFood[] = Object.entries(one.foods).map(([id, food]) =>
      typeof food === "string" ? { id, versionId: food } : { id, versionId: food.version, ...food },
    );
    const versions = new Map<string, VersionRow>(
      Object.entries(one.versions).map(([id, { made, food, unit, sizes }]) => [
        id,
        {
          id,
          foodId: food ?? id.replace(/-\d+$/, ""),
          per: { quantity: 1, unit: unit ?? "serving" },
          ...(made
            ? { components: Object.entries(made).map(([line, said]) => component(line, said)) }
            : { nutrients: { k: 100 } }),
          ...(sizes && { sizes: sizesOf(sizes) }),
        },
      ]),
    );
    const { carried, stuck } = carry(foods, {
      version: (id) => versions.get(id),
      food: (id) => ({ id, sizes: sizesOf(typeof one.foods[id] === "object" ? one.foods[id].sizes : {}) }),
      product: () => undefined,
    });
    const names = new Map(carried.map(({ version }) => [version.id, `=${version.foodId}`]));
    const contents = carried.map(({ version }) => [
      version.foodId,
      Object.fromEntries(version.components!.map((line) => [line.id, says(line, names.get(line.version) ?? line.version)])),
    ]);
    expect(Object.fromEntries(contents)).toEqual(one.carried);
    expect(contents.length).toBe(Object.keys(one.carried).length);
    expect(stuck).toEqual(one.stuck ?? []);
    for (const [food, id] of Object.entries(one.ids ?? {}))
      expect(carried.find(({ version }) => version.foodId === food)?.version.id).toBe(id);
  });
