import { expect, test } from "bun:test";
import file from "../../../shared/food/package-ids.json";
import { packageId, printedPackage } from "./find";

test("a package has one id, which the phone makes too and which names it again", () => {
  for (const { barcode, store, id } of file.cases) {
    expect(printedPackage(barcode, store ?? undefined)).toBe(id);
    expect(packageId(id)).toBe(id);
  }
});
