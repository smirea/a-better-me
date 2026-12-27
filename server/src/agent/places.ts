import { z } from "zod";
import { allShown } from "../../../shared/food/nutrients";
import { placeRow } from "../food/find";
import { globalPlace, globalPlaces, isChain, menuSizes } from "../food/menus";
import { ApiError } from "../http";
import type { Db, RowOf } from "./db";
import * as M from "./models";
import { foodSummaries } from "./foods";
import { readEntries, shownAmounts, totals } from "./nutrition";
import { flag, fresh, page, paged, route, type Route } from "./route";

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
  for (const row of db.exec("SELECT place_id AS id, day FROM food_entries WHERE place_id IS NOT NULL ORDER BY place_id, day")) {
    const found = of(row.id);
    if (found.lastVisit !== row.day) found.visitCount += 1;
    found.lastVisit = String(row.day);
  }
  for (const row of db.exec(
    "SELECT place_id AS id, COUNT(*) AS n FROM foods WHERE place_id IS NOT NULL AND archived = 0 GROUP BY place_id",
  )) {
    of(row.id).itemCount = Number(row.n);
  }
  return all;
}

/** What was used of the menu, most logged first, and the last visits, each the entries of one day and meal section. */
function detail(db: Db, place: RowOf<"places">) {
  const entries = readEntries(db, db.all("food_entries", "place_id = ?", [place.id])).toSorted(
    (a, b) => b.day.localeCompare(a.day) || a.minute - b.minute || a.createdAt.localeCompare(b.createdAt),
  );
  const logged = new Map<string, number>();
  for (const { food } of entries) if (food) logged.set(food.id, (logged.get(food.id) ?? 0) + 1);
  const items = foodSummaries(db, db.all("foods", "place_id = ? AND archived = 0", [place.id]))
    .map((item) => ({ ...item, timesLogged: logged.get(item.id) ?? 0 }))
    .toSorted((a, b) => b.timesLogged - a.timesLogged || a.name.localeCompare(b.name));
  const visits = [...Map.groupBy(entries, (row) => `${row.day}/${row.section ?? ""}`).values()].toSorted(
    (a, b) => b[0]!.day.localeCompare(a[0]!.day) || b[0]!.minute - a[0]!.minute,
  );
  return {
    ...place,
    itemCount: menuSizes.get(place.id) ?? items.length,
    visitCount: new Set(entries.map((row) => row.day)).size,
    lastVisit: entries[0]?.day ?? null,
    items,
    visits: visits.slice(0, VISITS).map((rows) => {
      const { totals: sum, unresolved } = totals(rows);
      return { day: rows[0]!.day, section: rows[0]!.section, entries: rows.map(shownAmounts), totals: allShown(sum), unresolved };
    }),
  };
}

export const placeRoutes: Route[] = [
  route({
    method: "GET",
    path: "/places",
    tag: "Places",
    summary: "List the places to eat at, most recently visited first",
    description: "The owner's own, and the chains whose whole menu is known, been to or not.",
    query: z.object({
      q: z.string().optional().meta({ description: "Matches the name, case-insensitively." }),
      archived: flag.optional(),
      ...page,
    }),
    response: paged(M.PlaceSummary),
    run({ db, query, now }) {
      const counts = stats(db);
      const q = query.q?.toLowerCase();
      const own = db.all("places");
      const rows = [...own, ...globalPlaces(now).filter((chain) => !own.some(({ id }) => id === chain.id))]
        .filter((row) => !q || row.name.toLowerCase().includes(q))
        .filter((row) => query.archived === undefined || row.archived === query.archived)
        .map((row) => ({ ...row, itemCount: 0, visitCount: 0, lastVisit: null, ...counts.get(row.id) }))
        .map((row) => ({ ...row, itemCount: menuSizes.get(row.id) ?? row.itemCount }))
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
    run: ({ db, params, now }) => detail(db, db.get("places", params.id!) ?? globalPlace(params.id!, now) ?? db.find("places", params.id!, "place")),
  }),
  route({
    method: "POST",
    path: "/places",
    tag: "Places",
    summary: "Create a place",
    description:
      "Look for it first with `GET /places?q=`. Its menu items are foods (`POST /foods`) with its `placeId`.",
    body: M.PlaceCreate,
    response: M.Place,
    run({ db, body, now }) {
      if (body.id && isChain(body.id)) throw new ApiError(422, `Ids that start like ${body.id} are of chains (GET /food-database/places). Leave \`id\` out for a new one`);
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
      placeRow(db, params.id!, now);
      const { id } = db.find("places", params.id!, "place");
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
      "Its menu items move to the library, and its entries keep their food but no longer name a place. Prefer archiving.",
    response: M.FoodDeleted,
    run({ db, params }) {
      // Its items would name nowhere from then on, and it would still be listed.
      if (isChain(params.id!)) throw new ApiError(409, "This chain is a place for everyone, so it can't be deleted. PATCH `archived: true` hides it");
      const id = db.find("places", params.id!, "place").id;
      db.commit(
        ...db.all("foods", "place_id = ?", [id]).map((row) => db.patch("foods", row.id, { placeId: null })),
        ...db.all("food_entries", "place_id = ?", [id]).map((row) => db.patch("food_entries", row.id, { placeId: null })),
        db.delete("places", id),
      );
      return { deleted: id, change: db.change() };
    },
  }),
];
