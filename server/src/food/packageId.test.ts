import { expect, test } from "bun:test";
import file from "../../../shared/food/package-ids.json";
import { packageId, printedPackage } from "./find";

test("a package has one id, which the phone makes too and which names it again", () => {
  for (const { barcode, store, id } of file.cases) {
    expect(printedPackage(barcode, store ?? undefined)).toBe(id);
    expect(packageId(id)).toBe(id);
  }
});

test("a barcode typed in the groups it is printed in is that barcode", () => {
  for (const text of ["0-36000-29145-2", "0 36000 29145 2", "036000291452", "36000-29145-2"]) expect(packageId(text)).toBe("00036000291452");
  expect(packageId("5-000159-407236")).toBe("05000159407236");
  expect(packageId("7622-3000")).toBe("00000076223000");
  expect(packageId("0-425261-4")).toBe("00000004252614");
});
