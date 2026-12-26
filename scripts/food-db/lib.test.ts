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
  expect(parsePackageSize("38.4 g/1.34 oz", "mL")).toBeUndefined();
  expect(parsePackageSize("38.4 g/1.34 oz", "g")).toBe(38.4);
  expect(parsePackageSize("12 oz/355 mL", "g")).toBeUndefined();
  expect(parsePackageSize("1/0 oz", "g")).toBeUndefined();
  expect(parsePackageSize(".5 oz", "g")).toBe(14.17);
  expect(parsePackageSize("433 gramos", "g")).toBe(433);
  expect(parsePackageSize("1 quart 1.8 fl. oz (33.8 fl. oz) 1000 mL", "mL")).toBe(1000);
  expect(parsePackageSize("1 gallon", "mL")).toBe(3785);
});

test("a pack has the total weight, even if the second unit describes one item", () => {
  expect(parsePackageSize("6 x 0.89 oz", "g")).toBe(151.4);
  expect(parsePackageSize("18 x 330 ml (11.1 fl oz)", "mL")).toBe(5940);
  expect(parsePackageSize("6×12 fl oz (355 mL) cans, 72 fl oz (2.13 L)", "mL")).toBe(2130);
  expect(parsePackageSize("15 x 9.5 fl oz (142.5 fl oz) / 15 x 281 ml (4.21 L)", "mL")).toBe(4215);
  expect(parsePackageSize("55 g (5 x 11 g)", "g")).toBe(55);
  expect(parsePackageSize("5 x 100 g / 5 x 1 oz", "g")).toBeUndefined();
});
