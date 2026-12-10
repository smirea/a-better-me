import { expect, test } from "bun:test";
import { handle } from "./api";
import { listedImages, sweepImages } from "./images";
import { localBucket } from "./local-bucket";
import { testServer } from "./testing";

const jpeg = (...rest: number[]) => new Uint8Array([0xff, 0xd8, 0xff, ...rest]);
const ID = "0b0e7a52-6f0c-4b65-9d57-2a0d3c1e9f10";
const OTHER = "9c1d2e3f-4a5b-4c6d-8e7f-0a1b2c3d4e5f";
const DAY = 86_400_000;

test("a picture is stored once: a second upload of its id keeps the first bytes", async () => {
  const { app, config } = testServer();
  const call = (method: string, body?: Uint8Array<ArrayBuffer>) =>
    handle(
      new Request(`http://api.test/api/images?id=${ID}`, {
        method,
        headers: { authorization: `Bearer ${config.ownerToken}` },
        body,
      }),
      app,
    );
  expect((await call("GET")).status).toBe(404);
  expect((await call("PUT", jpeg(1))).status).toBe(200);
  expect((await call("PUT", jpeg(2))).status).toBe(200);
  expect(new Uint8Array(await (await call("GET")).arrayBuffer())).toEqual(jpeg(1));
  expect((await call("PUT", new Uint8Array([1, 2, 3]))).status).toBe(415);
});

test("a picture is deleted only once no row has listed it for two days, and one listed again is spared", async () => {
  const bucket = localBucket(null);
  for (const id of [ID, OTHER]) await bucket.put(id, jpeg());
  const at = (days: number) => new Date(Date.UTC(2026, 10, 19) + days * DAY);
  const stored = async () =>
    (await bucket.list()).objects
      .map((object) => object.key)
      .filter((key) => key !== "orphans.json");

  expect(await sweepImages(bucket, new Set([ID]), at(0))).toEqual([]);
  expect(await sweepImages(bucket, new Set([ID]), at(1.9))).toEqual([]);
  expect(await stored()).toEqual([ID, OTHER].sort());

  // Listed again before the grace ran out, then dropped again: the two days start over.
  expect(await sweepImages(bucket, new Set([ID, OTHER]), at(1.95))).toEqual([]);
  expect(await sweepImages(bucket, new Set([ID]), at(2.5))).toEqual([]);
  expect(await sweepImages(bucket, new Set([ID]), at(4.5))).toEqual([OTHER]);
  expect(await stored()).toEqual([ID]);
});

test("the sweep keeps the pictures supplements, foods, places, and the log's food snapshots list, and refuses a dump without one of them", () => {
  const THIRD = "5e6f7a8b-9c0d-4e1f-a2b3-c4d5e6f7a8b9";
  const LOGO = "6f7a8b9c-0d1e-4f2a-b3c4-d5e6f7a8b9c0";
  const snapshot = (image?: string) => ({ name: "Swerve", source: "custom", nutrition: {}, ...(image && { image }) });
  const dump = {
    supplements: [{ images: `["${ID}"]` }, { images: "[]" }],
    foods: [{ image: OTHER }, { image: null }],
    places: [{ image: LOGO }, { image: null }],
    food_entries: [{ food: JSON.stringify(snapshot(THIRD)), alterations: null }],
    food_favorites: [{ food: JSON.stringify(snapshot()), alterations: null }],
    recipes: [{ ingredients: JSON.stringify([{ id: "a", food: snapshot(OTHER) }]) }],
  };
  expect(listedImages(dump)).toEqual(new Set([ID, OTHER, THIRD, LOGO]));
  expect(() => listedImages({ ...dump, foods: undefined } as never)).toThrow();
  expect(() => listedImages({ ...dump, places: undefined } as never)).toThrow();
});
