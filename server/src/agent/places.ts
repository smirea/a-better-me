import { z } from "zod";
import type { Db, RowOf } from "./db";
import * as M from "./models";
import { entry, newEntry, recipeNutrition, total } from "./nutrition";
import { fresh, page, paged, route, type Route } from "./route";

const VISITS = 20;

/** Each place's visits: the days it has entries on, and the last of them. */
function visitCounts(db: Db) {
  const rows = db.all("food_entries", "place_id IS NOT NULL");
  const counts = new Map<string, { days: Set<string>; last: string }>();
  for (const row of rows) {
    const found = counts.get(row.placeId!) ?? { days: new Set(), last: row.day };
    found.days.add(row.day);
    if (row.day > found.last) found.last = row.day;
    counts.set(row.placeId!, found);
  }
  return counts;
}

function summary(db: Db, place: RowOf<"places">, visits = visitCounts(db).get(place.id)) {
  return {
    ...place,
    itemCount: db.count("foods", "place_id = ?", [place.id]) + db.count("recipes", "place_id = ?", [place.id]),
    visitCount: visits?.days.size ?? 0,
    lastVisit: visits?.last ?? null,
  };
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
  const visits = Map.groupBy(entries, (row) => `${row.day}/${row.section ?? ""}`);
  return {
    ...summary(db, place),
    items,
    visits: [...visits.values()].slice(0, VISITS).map((rows) => ({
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
      const counts = visitCounts(db);
      const q = query.q?.toLowerCase();
      const rows = db
        .all("places")
        .filter((row) => !q || row.name.toLowerCase().includes(q))
        .filter((row) => query.archived === undefined || row.archived === query.archived)
        .map((row) => summary(db, row, counts.get(row.id)))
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
