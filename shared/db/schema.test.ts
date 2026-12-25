import { expect, test } from "bun:test";
import {
  foodContents,
  foodPortion,
  foodSize,
  nutrientAmounts,
  supplementAlteration,
  supplementMember,
  supplementRegimen,
} from "./schema";

/** What `RowJSON` writes for these values; `NutritionModelTests` asserts the same text on the Swift side. */
const yogurt = '{"nutrients":{"291":2,"c":12,"f":4,"k":120,"p":10},"per":{"quantity":100,"unit":"g"}}';
const sizes = '[{"grams":150,"id":"container","name":"container"}]';
const salad =
  '{"components":[{"amount":{"quantity":30,"unit":"g"},"id":"dressing","optional":"included","version":"usda-171304-v1"}],"grams":400,"per":{"quantity":2,"unit":"serving"}}';
const eaten =
  '{"amount":{"quantity":1,"unit":"serving"},"changes":[{"id":"dressing","part":0},{"amount":{"quantity":15,"unit":"g"},"id":"bacon","version":"bacon-v1"}],"product":"00017077001328","version":"salad-v1"}';

test("the validators accept the nutrition JSON the app encodes", () => {
  expect(foodContents.safeParse(JSON.parse(yogurt)).success).toBe(true);
  expect(foodSize.array().safeParse(JSON.parse(sizes)).success).toBe(true);
  expect(foodContents.safeParse(JSON.parse(salad)).success).toBe(true);
  expect(foodPortion.safeParse(JSON.parse(eaten)).success).toBe(true);
});

test("the validators refuse the column defaults and trees the app cannot decode", () => {
  expect(foodContents.safeParse({}).success).toBe(false);
  expect(foodPortion.safeParse({}).success).toBe(false);
  expect(
    foodPortion.safeParse({ version: "a", amount: { quantity: 0, unit: "g" } }).success,
  ).toBe(false);
  expect(nutrientAmounts.safeParse({ k: -1 }).success).toBe(false);
  expect(nutrientAmounts.safeParse({ energy: 100 }).success).toBe(false);
});

test("a supplement regimen is accepted as the app encodes it, open or ended, daily, on ISO weekdays, every few days, or as needed, paused or not, and never two schedules at once", () => {
  /** What `RowJSON` wrote for these regimens on a device, read from its `supplements.regimens` column. */
  for (const regimen of [
    '{"count":1,"start":"2026-11-17","weekdays":[2,3,4,5,6,7]}',
    '{"count":1,"end":"2026-11-16","start":"2026-07-20","timing":"morning","weekdays":[]}',
    '{"count":6,"pauses":[{"end":"2026-11-29","start":"2026-11-23"},{"start":"2026-12-07"}],"start":"2026-11-16","weekdays":[1]}',
    '{"count":1,"every":3,"start":"2026-11-17","weekdays":[]}',
    '{"asNeeded":true,"count":2,"start":"2026-11-17","weekdays":[]}',
  ]) {
    expect(supplementRegimen.safeParse(JSON.parse(regimen)).success).toBe(true);
  }
  expect(
    supplementRegimen.safeParse({ count: 1, start: "2026-11-17", weekdays: [0] }).success,
  ).toBe(false);
  for (const mixed of [
    { weekdays: [1], every: 3 },
    { weekdays: [1], asNeeded: true },
    { weekdays: [], every: 3, asNeeded: true },
    { weekdays: [], every: 1 },
  ]) {
    expect(supplementRegimen.safeParse({ count: 1, start: "2026-11-17", ...mixed }).success).toBe(false);
  }
  expect(supplementRegimen.safeParse({ count: 0, start: "2026-11-17", weekdays: [] }).success).toBe(
    false,
  );
  expect(
    supplementRegimen.safeParse({
      count: 1,
      start: "2026-11-17",
      weekdays: [],
      pauses: [{ end: "2026-11-20" }],
    }).success,
  ).toBe(false);
});

test("a supplement group member and dose alteration are accepted as the app encodes them and an alteration keeps an original or a taken count", () => {
  const member =
    '{"count":2,"name":"Magnesium Glycinate","serving":{"quantity":1,"unit":"capsule"},"supplementID":"5D4F2C1A-0000-4000-8000-000000000001"}';
  expect(supplementMember.safeParse(JSON.parse(member)).success).toBe(true);
  expect(supplementMember.safeParse({ ...JSON.parse(member), count: 0 }).success).toBe(false);
  for (const line of [
    '{"count":2,"name":"Magnesium Glycinate","originalCount":2,"serving":{"quantity":1,"unit":"capsule"},"supplementID":"5D4F2C1A-0000-4000-8000-000000000001"}',
    '{"name":"Magnesium Glycinate","originalCount":2,"serving":{"quantity":1,"unit":"capsule"},"supplementID":"5D4F2C1A-0000-4000-8000-000000000001"}',
    '{"count":1,"name":"Zinc","serving":{"quantity":1,"unit":"capsule"},"supplementID":"5D4F2C1A-0000-4000-8000-000000000002"}',
  ]) {
    expect(supplementAlteration.safeParse(JSON.parse(line)).success).toBe(true);
  }
  expect(
    supplementAlteration.safeParse({
      supplementID: "5D4F2C1A-0000-4000-8000-000000000001",
      name: "Magnesium",
      serving: { quantity: 1, unit: "capsule" },
    }).success,
  ).toBe(false);
});
