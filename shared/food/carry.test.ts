import { expect, test } from "bun:test";
import { carry, type CurrentFood } from "./carry";
import file from "./carry-cases.json";
import type { VersionRow } from "./food";

type Case = {
  name: string;
  foods: Record<string, string | { version: string; archived?: boolean; mergedInto?: string }>;
  versions: Record<string, { made?: Record<string, string>; food?: string; unit?: "g" }>;
  carried: Record<string, Record<string, string>>;
  ids?: Record<string, string>;
  stuck?: string[];
};

for (const one of file.cases as unknown as Case[])
  test(one.name, () => {
    const foods: CurrentFood[] = Object.entries(one.foods).map(([id, food]) =>
      typeof food === "string" ? { id, versionId: food } : { id, versionId: food.version, ...food },
    );
    const versions = new Map<string, VersionRow>(
      Object.entries(one.versions).map(([id, { made, food, unit }]) => [
        id,
        {
          id,
          foodId: food ?? id.replace(/-\d+$/, ""),
          per: { quantity: 1, unit: unit ?? "serving" },
          ...(made
            ? { components: Object.entries(made).map(([line, version]) => ({ id: line, version, amount: { quantity: 1, unit: "serving" } })) }
            : { nutrients: { k: 100 } }),
        },
      ]),
    );
    const { carried, stuck } = carry(foods, {
      version: (id) => versions.get(id),
      food: (id) => ({ id, sizes: [] }),
      product: () => undefined,
    });
    const names = new Map(carried.map(({ version }) => [version.id, `=${version.foodId}`]));
    const contents = carried.map(({ version }) => [
      version.foodId,
      Object.fromEntries(version.components!.map((line) => [line.id, names.get(line.version) ?? line.version])),
    ]);
    expect(Object.fromEntries(contents)).toEqual(one.carried);
    expect(contents.length).toBe(Object.keys(one.carried).length);
    expect(stuck).toEqual(one.stuck ?? []);
    for (const [food, id] of Object.entries(one.ids ?? {}))
      expect(carried.find(({ version }) => version.foodId === food)?.version.id).toBe(id);
  });
