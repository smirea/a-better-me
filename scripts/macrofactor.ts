/** What reading a MacroFactor export and writing it through the agent API takes. */
import { readFileSync } from "node:fs";
import { hashedId } from "./lib";
import { readXlsx, type Cell } from "./xlsx";

type Row = Record<string, unknown>;

export const stableId = (...parts: (string | number)[]): string =>
  hashedId("macrofactor", ...parts);

export const readExport = (path: string) => readXlsx(readFileSync(path));

/** Excel serials (days since 1899-12-30), `YYYY-MM-DD`, and `M/D/YYYY` text. */
export function toDay(cell: Cell | undefined): string {
  if (typeof cell === "number")
    return new Date(Date.UTC(1899, 11, 30) + Math.floor(cell) * 86_400_000)
      .toISOString()
      .slice(0, 10);
  const value = String(cell ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (us) return `${us[3]}-${us[1]!.padStart(2, "0")}-${us[2]!.padStart(2, "0")}`;
  throw new Error(`Not a date: ${JSON.stringify(cell)}`);
}

export type Counts = Record<
  string,
  { created: number; updated: number; unchanged: number; skipped: number }
>;

type Client = (method: string, path: string, body?: unknown) => Promise<any>;

export function client(server: string, token: string): Client {
  const base = `${server.replace(/\/+$/, "").replace(/\/api$/, "")}/api`;
  return async (method, path, body) => {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    if (!response.ok)
      throw new Error(`${method} /api${path}: ${response.status} ${await response.text()}`);
    return response.json();
  };
}

export async function every(api: Client, path: string, size = 1000): Promise<Row[]> {
  const rows: Row[] = [];
  for (let offset = 0; ; offset += size) {
    const page: { total: number; items: Row[] } = await api(
      "GET",
      `${path}${path.includes("?") ? "&" : "?"}limit=${size}&offset=${offset}`,
    );
    rows.push(...page.items);
    if (rows.length >= page.total || !page.items.length) return rows;
  }
}

/** Runs `tasks` a few at a time, the server's Durable Object serializing them anyway. */
export async function pool(tasks: (() => Promise<unknown>)[], width = 8) {
  let next = 0;
  await Promise.all(
    Array.from({ length: width }, async () => {
      while (next < tasks.length) await tasks[next++]!();
    }),
  );
}

export function format(counts: Counts) {
  const columns = ["created", "updated", "unchanged", "skipped"] as const;
  const width = Math.max(...Object.keys(counts).map((name) => name.length), 5);
  const lines = [["table".padEnd(width), ...columns.map((column) => column.padStart(9))].join(" ")];
  for (const [name, count] of Object.entries(counts))
    lines.push(
      [name.padEnd(width), ...columns.map((column) => String(count[column]).padStart(9))].join(" "),
    );
  return lines.join("\n");
}
