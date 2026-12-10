import { z } from "zod";
import type { Db, RowOf } from "./db";
import * as M from "./models";
import { entry, newEntry, recipeNutrition, total } from "./nutrition";
import { fresh, page, paged, route, type Route } from "./route";

const VISITS = 20;

type Stats = { itemCount: number; visitCount: number; lastVisit: string | null };

/** Every place's menu size, visit days, and last visit, in three reads however many places there are. */
function stats(db: Db) {
  const all = new Map<string, Stats>();
  const of = (id: unknown) => {
    const key = String(id);
    const found = all.get(key) ?? { itemCount: 0, visitCount: 0, lastVisit: null };
    all.set(key, found);
    return found;
  };
  // Two columns of the partial covering index, in its order: SQLite's own COUNT(DISTINCT) or GROUP BY needs a temp
  // B-tree, and each place's days arrive sorted, so a new day is one unlike the one before it.
  for (const row of db.select("SELECT place_id AS id, day FROM food_entries WHERE place_id IS NOT NULL ORDER BY place_id, day")) {
    const found = of(row.id);
    if (found.lastVisit !== row.day) found.visitCount += 1;
    found.lastVisit = String(row.day);
  }
  for (const table of ["foods", "recipes"]) {
    for (const row of db.select(
      `SELECT place_id AS id, COUNT(*) AS n FROM ${table} WHERE place_id IS NOT NULL AND archived = 0 GROUP BY place_id`,
    )) {
      of(row.id).itemCount += Number(row.n);
    }
  }
  return all;
}

/** The menu, most logged first, and the last visits, each the entries of one day and meal section. */
function detail(db: Db, place: RowOf<"places">) {
  const entries = db
    .all("food_entries", "place_id = ?", [place.id])
    .toSorted((a, b) => b.day.localeCompare(a.day) || a.minute - b.minute || a.createdAt.localeCompare(b.createdAt));
  const logged = new Map<string, number>();
  for (const row of entries) {
    const id = row.linkedId ?? (row.food as { foodID?: string }).foodID?.toLowerCase();
    if (id) logged.set(id, (logged.get(id) ?? 0) + 1);
  }
  const items = [
    ...db.all("foods", "place_id = ? AND archived = 0", [place.id]).map((row) => ({
      kind: "food" as const,
      id: row.id,
      name: row.name,
      nutrition: row.nutrition as z.output<typeof M.FoodNutrition>,
    })),
    ...db.all("recipes", "place_id = ? AND archived = 0", [place.id]).map((row) => ({
      kind: "recipe" as const,
      id: row.id,
      name: row.name,
      nutrition: recipeNutrition(row),
    })),
  ]
    .map((item) => ({ ...item, timesLogged: logged.get(item.id) ?? 0 }))
    .toSorted((a, b) => b.timesLogged - a.timesLogged || a.name.localeCompare(b.name));
  const visits = [...Map.groupBy(entries, (row) => `${row.day}/${row.section ?? ""}`).values()].toSorted(
    (a, b) => b[0]!.day.localeCompare(a[0]!.day) || b[0]!.minute - a[0]!.minute,
  );
  return {
    ...place,
    itemCount: items.length,
    visitCount: new Set(entries.map((row) => row.day)).size,
    lastVisit: entries[0]?.day ?? null,
    items,
    visits: visits.slice(0, VISITS).map((rows) => ({
      day: rows[0]!.day,
      section: rows[0]!.section,
      entries: rows.map(entry),
      totals: total(rows as Parameters<typeof total>[0]),
    })),
  };
}

export const placeRoutes: Route[] = [
  route({
    method: "GET",
    path: "/places",
    tag: "Places",
    summary: "List the places the owner eats at, most recently visited first",
    query: z.object({
      q: z.string().optional().meta({ description: "Matches the name, case-insensitively." }),
      archived: z.stringbool().optional(),
      ...page,
    }),
    response: paged(M.PlaceSummary),
    run({ db, query }) {
      const counts = stats(db);
      const q = query.q?.toLowerCase();
      const rows = db
        .all("places")
        .filter((row) => !q || row.name.toLowerCase().includes(q))
        .filter((row) => query.archived === undefined || row.archived === query.archived)
        .map((row) => ({ ...row, itemCount: 0, visitCount: 0, lastVisit: null, ...counts.get(row.id) }))
        .toSorted((a, b) => (b.lastVisit ?? "").localeCompare(a.lastVisit ?? "") || a.name.localeCompare(b.name));
      return { total: rows.length, items: rows.slice(query.offset, query.offset + query.limit) };
    },
  }),
  route({
    method: "GET",
    path: "/places/{id}",
    tag: "Places",
    summary: "Get a place with its menu and its last visits",
    response: M.PlaceDetail,
    run: ({ db, params }) => detail(db, db.find("places", params.id!, "place")),
  }),
  route({
    method: "POST",
    path: "/places",
    tag: "Places",
    summary: "Create a place",
    description:
      "Look for it first with `GET /places?q=`. Its menu items are custom foods (`POST /foods`) and recipes (`POST /recipes`) with its `placeId`.",
    body: M.PlaceCreate,
    response: M.Place,
    run({ db, body, now }) {
      const row: RowOf<"places"> = {
        ...body,
        image: null,
        id: fresh(db, "places", body.id),
        createdAt: now,
        updatedAt: now,
      };
      db.commit(db.put("places", row));
      return row;
    },
  }),
  route({
    method: "PATCH",
    path: "/places/{id}",
    tag: "Places",
    summary: "Edit or archive a place",
    body: M.PlacePatch,
    response: M.Place,
    run({ db, params, body, now }) {
      const id = db.find("places", params.id!, "place").id;
      db.commit(db.patch("places", id, { ...body, updatedAt: now }));
      return db.find("places", id, "place");
    },
  }),
  route({
    method: "DELETE",
    path: "/places/{id}",
    tag: "Places",
    summary: "Delete a place",
    description:
      "Its menu items move back to the library's Foods and Recipes, and its entries keep their food but no longer name a place. Prefer archiving.",
    response: M.Deleted,
    run({ db, params }) {
      const id = db.find("places", params.id!, "place").id;
      db.commit(
        ...db.all("foods", "place_id = ?", [id]).map((row) => db.patch("foods", row.id, { placeId: null })),
        ...db.all("recipes", "place_id = ?", [id]).map((row) => db.patch("recipes", row.id, { placeId: null })),
        ...db.all("food_entries", "place_id = ?", [id]).map((row) => db.patch("food_entries", row.id, { placeId: null })),
        db.delete("places", id),
      );
      return { deleted: id };
    },
  }),
  route({
    method: "POST",
    path: "/places/{id}/visits",
    tag: "Places",
    summary: "Log an order at a place",
    description:
      "Every item becomes an entry at the place, at one day, minute, and section. Give menu items by `foodId` or `recipeId`: they are followed, so correcting an item later corrects every visit it was eaten on. A one-off is a `food` snapshot (a `quick_add` for a rough estimate). Make something a menu item first (`POST /foods` or `POST /recipes` with the `placeId`) when it may be ordered again.",
    body: M.PlaceVisitCreate,
    response: z.array(M.FoodEntry),
    run({ db, params, body, now }) {
      const placeId = db.find("places", params.id!, "place").id;
      const rows = body.items.map((item) =>
        newEntry(db, { ...item, day: body.day, minute: body.minute, section: body.section, placeId }, now),
      );
      db.commit(...rows.map((row) => db.put("food_entries", row)));
      return rows.map(entry);
    },
  }),
];
