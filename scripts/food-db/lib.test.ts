import { expect, test } from "bun:test";
import { parsePackageSize } from "./lib";

test("package weights understand US thousands, decimal commas, and fractions", () => {
  expect(parsePackageSize("5 lbs/2,268 g", "g")).toBe(2268);
  expect(parsePackageSize("2,268 kg", "g")).toBe(2268);
  expect(parsePackageSize("1,5 L", "mL")).toBe(1500);
  expect(parsePackageSize("7/8 oz", "g")).toBe(24.81);
  expect(parsePackageSize("1 1/2 fl oz", "mL")).toBe(44.36);
  expect(parsePackageSize("1 lb 8 oz", "g")).toBe(680.4);
  expect(parsePackageSize("10 oz/283 .5 g", "g")).toBe(283.5);
  expect(parsePackageSize("5.3 OZ/50 g", "g")).toBeUndefined();
  expect(parsePackageSize("4 oz/113.4 g", "g")).toBe(113.4);
  expect(parsePackageSize("4 oz/115 g", "g")).toBe(115);
  expect(parsePackageSize("1/0 oz", "g")).toBeUndefined();
});
