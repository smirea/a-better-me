import type { Product } from "./database";

/** A package's net fluid ounces are US customary. Nutrition panel measures use 30 mL instead. */
const PACKAGE_SIZE = /(?:(?<![\d.,])(\d+)\s*[x×*]\s*)?(\d+(?:[.,]\d+)?|\.\d+)\s*(fl\.?\s*oz|kg|grm|gm|gr?|lbs?|onz|oza|oz|mlt|ml|cl|dl|l|pt|qt|gal)\b/gi;
const FL_OZ = 29.5735295625;
const PKG_UNITS: Record<string, ["g" | "mL", number]> = {
  g: ["g", 1], gr: ["g", 1], gm: ["g", 1], grm: ["g", 1], kg: ["g", 1000], oz: ["g", 28.349523125], onz: ["g", 28.349523125],
  lb: ["g", 453.59237], lbs: ["g", 453.59237], ml: ["mL", 1], mlt: ["mL", 1], cl: ["mL", 10], dl: ["mL", 100],
  l: ["mL", 1000], "fl oz": ["mL", FL_OZ], oza: ["mL", FL_OZ], pt: ["mL", 16 * FL_OZ], qt: ["mL", 32 * FL_OZ], gal: ["mL", 128 * FL_OZ],
};

const sameNet = (a: number, b: number) => Math.abs(a - b) <= Math.max(1, b * 0.05);

export function parsePackageSize(quantity = "", unit: "g" | "mL"): number | undefined {
  if (!quantity) return undefined;
  const text = quantity
    .replace(/gram(?:me|o)?s?\b/gi, "g").replace(/pounds?\b/gi, "lb").replace(/ounces?\b/gi, "oz")
    .replace(/pints?\b/gi, "pt").replace(/quarts?\b/gi, "qt").replace(/gallons?\b/gi, "gal").replace(/lit(?:er|re)s?\b/gi, "l")
    .replace(/(\d)\s+\.(\d)/g, "$1.$2")
    .replace(/\b([1-9]\d{0,2}),(\d{3})\b(?=\s*(?:g|grm|gm|ml|mlt)\b)/gi, "$1$2")
    .replace(/(?:(\d+)\s+)?(\d+)\/(\d+)(?=\s*(?:fl\.?\s*oz|oz|lbs?)\b)/gi, (_, whole, numerator, denominator) =>
      String(Number(whole ?? 0) + Number(numerator) / Number(denominator)),
    )
    .replace(/(\d+)\s*lbs?\.?,?\s*(\d+(?:\.\d+)?)\s*oz\b/gi, (b, lb, oz) =>
      Number(oz) < 16 ? `${Number(lb) + Number(oz) / 16} lb` : b,
    );
  const measures = [...text.matchAll(PACKAGE_SIZE)];
  // On 38.4 g / 1.34 oz of tea, "oz" is weight even when the drink is logged in mL.
  const explicit = measures.find((m) => m[3]!.toLowerCase() !== "oz")?.[3]?.toLowerCase();
  const ounces = (explicit ? PKG_UNITS[explicit]?.[0] ?? "mL" : unit) === "mL" ? "fl oz" : "oz";
  const sizes = measures.flatMap((m) => {
    const said = m[3]!.toLowerCase().replace(/^fl\.?\s*oz$/, "fl oz");
    const entry = PKG_UNITS[said === "oz" ? ounces : said];
    if (!entry) return [];
    const count = Number(m[1] ?? 1);
    const amt = count * Number(m[2]!.replace(",", ".")) * entry[1];
    return entry[0] === unit && amt > 0 && Number.isFinite(amt) ? [{ amt, count, metric: Number.isInteger(entry[1]) }] : [];
  });
  // “18 x 330 mL (11.1 fl oz)” gives the equivalent for one carton. Other labels repeat the total.
  const pack = sizes.find((s) => s.count > 1);
  if (pack) {
    for (const s of sizes) if (s.count === 1 && sameNet(s.amt * pack.count, pack.amt)) s.amt *= pack.count;
  }
  const metric = sizes.find((s) => s.metric), imperial = sizes.find((s) => !s.metric);
  // Some USDA rows lost digits in conversion ("5.3 OZ/50 g"). Do not pick either of two
  // materially different net weights. The other source may still supply a reliable one.
  // The comparable value in “1 qt 1.8 fl oz (33.8 fl oz) 1000 mL” is the total in parentheses.
  if (metric && imperial && !sizes.some((s) => !s.metric && sameNet(metric.amt, s.amt))) return;
  const picked = metric ?? imperial;
  return picked && Number(picked.amt.toPrecision(4));
}

/** One field per barcode in the same order. A six-pack's net volume and the serving in one can
 * are both searchable. A per-100 comparison alone is never evidence of a 100 g serving. */
export function packageAmount(product: Product, code: string) {
  const { per, nutrients, name } = product;
  const pack = product.packages?.[code], serving = pack?.serving ?? product.serving;
  const amounts = new Set<string>();
  if (pack?.grams) amounts.add(pack.grams + "g");
  if (pack?.milliliters) amounts.add(pack.milliliters + "mL");
  if (serving) {
    amounts.add(serving.quantity + serving.unit);
    const protein = pack?.panel ? pack.panel.nutrients.p : (nutrients?.p ?? 0) * serving.quantity / per.quantity;
    if (protein && protein >= 5 && /\b(protein|shake|yogurt|yoghurt|bar|skyr)\b/i.test(name)) amounts.add(Math.round(protein) + "p");
  }
  return [...amounts].join(",");
}

/** "12 oz" can be the weight of a bar or the volume of a drink. Only allow the
 * rounding of one printed unit to the other, never a different explicit metric size. */
export function sizeInQuery(query: string) {
  const sizes = query.match(PACKAGE_SIZE);
  if (!sizes) return;
  const name = query.replace(PACKAGE_SIZE, " ").trim();
  if (!/[a-z]/i.test(name)) return;
  // A label can give both units or both protein and net weight. One barcode must satisfy them all.
  const requested = sizes.map((size) => ({
    g: parsePackageSize(size, "g"), ml: parsePackageSize(size, "mL"), converted: /oz|lb|pt|qt|gal/i.test(size),
  }));
  if (requested.some(({ g, ml }) => !g && !ml)) return;
  const matches = (field: string) => {
    const amounts = field.split(",");
    return requested.every(({ g, ml, converted }) => amounts.some((amount) => {
      if (amount.endsWith("p")) return !converted && parseFloat(amount) === g;
      const target = amount.endsWith("mL") ? ml : g;
      return target !== undefined && Math.abs(parseFloat(amount) - target) <= (converted ? Math.max(0.5, target * 0.015) : 0.5);
    }));
  };
  return { name, matches };
}

const unitNames = Object.keys(PKG_UNITS).map((unit) => unit.replace(" ", ""));

/** Only after a literal miss. A trailing number may name a formula, or start a size like "12 fl o". */
export function withoutUnfinishedSize(name: string) {
  const tail = /[\s(](?:\d+\s*[x×*]\s*)?(?:\d+(?:[.,]\d*)?|\.\d+)\s*([a-z.]+(?:\s+[a-z]+)?)?$/i.exec(name);
  if (!tail) return;
  const unit = (tail[1] ?? "").toLowerCase().replaceAll(/[.\s]/g, "");
  if (unitNames.includes(unit) || !unitNames.some((name) => name.startsWith(unit))) return;
  const prefix = name.slice(0, tail.index).trim();
  if (/[a-z]/i.test(prefix)) return prefix;
}
