import { contradiction, type Label } from "../../server/src/food/label";
import { scaled, type Nutrients } from "../../shared/food/nutrients";
import { tidy } from "./lib";

export type RepairAction = {
  nutrient: string;
  rule:
    | "sodium_x1000"
    | "potassium_x1000"
    | "duplicate_mineral"
    | "cup_as_100g"
    | "fl_oz_as_ml"
    | "fat_missing_beside_sat_fat"
    | "net_carbs_as_total"
    | "impossible_fiber"
    | "impossible_iron"
    | "contradiction_fallback"
    | "usda_fallback_revision";
  action: "repaired" | "dropped";
  via: string;
  from?: number;
  to?: number;
};

export type SourceRecord = {
  source: "off" | "usda";
  date: string;
  perUnit: "g" | "mL";
  servingQty: number | null;
  nutrients: Nutrients;
  name: string;
  ingredients: string;
  /** True when OFF row is an unverified USDA import with no scans/images. */
  isStaleUsdaCopy?: boolean;
};

export type MergedNutrition = {
  perUnit: "g" | "mL";
  servingQty: number | null;
  nutrients: Nutrients;
  primarySource: "off" | "usda" | "none";
  sourcesUsed: ("off" | "usda")[];
  date: string;
  repairs: RepairAction[];
  contradiction?: string;
};

const TRACE_MINERALS = ["303", "309", "312", "315"] as const; // Fe, Zn, Cu, Mn
const MACRO_MINERALS = ["301", "304", "305", "306", "307"] as const; // Ca, Mg, P, K, Na
const HIGH_SODIUM_FOOD_RE =
  /\b(salt|seasoning|spice|rub|bouillon|broth|stock|base|soy|tamari|shoyu|miso|baking soda|bicarbonate|electrolyte|hydration|pickle|olive|anchov|caper|brine|cure|jerky|ham|bacon|salami|prosciutto|yeast|msg|glutamate|gravy|dip mix|soup mix|taco|chili mix|ranch|marinade|sauce|mustard|worcestershire|teriyaki|fish sauce|oyster sauce|ramen|noodle soup|dressing|pretzel|cracker|chip|popcorn|caviar|roe|seaweed|kelp|umeboshi|kimchi|sauerkraut|cheese|parmesan|feta|haloumi|halloumi|pastrami|corned beef|pepperoni|sausage|hot dog|frank|bologna|spam|sardine|herring|kipper|smoked|salted)\b/i;

const ALCOHOL_PRODUCT_RE =
  /\b(alcohol|vodka|rum|gin|whiskey|whisky|bourbon|scotch|tequila|mezcal|brandy|cognac|liqueur|wine|beer|ale|lager|ipa|stout|porter|pilsner|cider|hard\s+seltzer|seltzer|cocktail|margarita|mojito|sangria|sake|soju|prosecco|champagne|vermouth|absinthe|schnapps|amaro|aperol|campari|bitters|proof|abv|extract)\b/i;

/**
 * Reuses `server/src/food/label.ts`'s `contradiction()` check, plus rejects zero-macro high-calorie
 * rows on non-alcoholic products (where `label.ts` allows up to 100% pure alcohol).
 */
export function checkLabelContradiction(
  nutrients: Nutrients,
  perUnit: "g" | "mL",
  servingQty: number | null,
  productName = "",
): string | undefined {
  if (!Object.keys(nutrients).length) return undefined;
  if (
    nutrients.k !== undefined &&
    nutrients.k > 30 &&
    nutrients.p === 0 &&
    nutrients.f === 0 &&
    nutrients.c === 0 &&
    !(nutrients["221"] && nutrients["221"] > 0) &&
    !ALCOHOL_PRODUCT_RE.test(productName)
  ) {
    return `${tidy(nutrients.k)} kcal with 0 g protein, fat, and carbs on a non-alcoholic food`;
  }
  const label100: Label = { per: { quantity: 100, unit: perUnit }, nutrients };
  const c100 = contradiction(label100);
  if (!c100) return undefined;
  if (servingQty && servingQty > 0 && servingQty < 100) {
    const labelServ: Label = {
      per: { quantity: servingQty, unit: perUnit },
      nutrients: scaled(nutrients, servingQty / 100),
    };
    const cServ = contradiction(labelServ);
    if (!cServ) {
      // Guard against extreme small-serving blowups (e.g. 1.5 g tea bag with 66g P + 60g C)
      const pfc = (nutrients.p ?? 0) + (nutrients.f ?? 0) + (nutrients.c ?? 0);
      const maxPfc = perUnit === "mL" ? 151.5 : 106.5;
      if (servingQty >= 5 && pfc > maxPfc) return c100;
      if (pfc > maxPfc + 10) return c100;
      if ((nutrients.k ?? 0) > 955) return c100;
      return undefined;
    }
    return cServ;
  }
  return c100;
}

/** Measures how close a nutrient map's macros are to rounded US label per-serving values (0 = exact). */
function labelRoundnessScore(nutrients: Nutrients, scale: number): number {
  let score = 0;
  let count = 0;
  const check = (val: number | undefined, step: number) => {
    if (val === undefined || val <= 0) return;
    const v = val * scale;
    const rem = Math.abs(v - Math.round(v / step) * step) / step;
    score += rem;
    count++;
  };
  check(nutrients.k, 5);
  check(nutrients.p, 1);
  check(nutrients.f, 0.5);
  check(nutrients.c, 1);
  check(nutrients["307"], 5);
  return count ? score / count : 1;
}

function cleanSingleSource(src: SourceRecord, repairs: RepairAction[]): Nutrients {
  const n: Nutrients = { ...src.nutrients };
  const unit = src.perUnit;
  const serv = src.servingQty;

  // 1. Check for 1-cup / 1-serving (> 120 g/mL) filed directly under 100 g/mL, or fl-oz-as-mL bug
  const pfc = (n.p ?? 0) + (n.f ?? 0) + (n.c ?? 0);
  const maxPfc = unit === "mL" ? 151.5 : 106.5;
  if (serv && serv >= 120 && (pfc > maxPfc || (n.k ?? 0) > 955)) {
    const flOzFactor = 1 / 29.5735295625;
    const servFactor = 100 / serv;
    const tryServ = Object.fromEntries(Object.entries(n).map(([k, v]) => [k, tidy(v * servFactor)]));
    const tryFlOz =
      unit === "mL" && serv >= 150
        ? Object.fromEntries(Object.entries(n).map(([k, v]) => [k, tidy(v * flOzFactor)]))
        : undefined;

    if (tryFlOz && !checkLabelContradiction(tryFlOz, unit, serv) && (n.k ?? 0) > 955) {
      // Check if raw numbers were divided by fl oz instead of mL
      const flOz = serv / 29.5735295625;
      const impliedServK = (n.k! * flOz) / 100;
      const dist5 = Math.abs(impliedServK - Math.round(impliedServK / 5) * 5);
      if (impliedServK >= 5 && impliedServK <= 1500 && dist5 <= 1.2) {
        const oldK = n.k;
        Object.assign(n, tryFlOz);
        repairs.push({
          nutrient: "*",
          rule: "fl_oz_as_ml",
          action: "repaired",
          via: `self_div_29.57`,
          from: oldK,
          to: n.k,
        });
      }
    }
    if ((n.p ?? 0) + (n.f ?? 0) + (n.c ?? 0) > maxPfc || (n.k ?? 0) > 955) {
      const scaledMacroK = 4 * (tryServ.p ?? 0) + 9 * (tryServ.f ?? 0) + 4 * (tryServ.c ?? 0);
      const kFitsMacros = tryServ.k === undefined || tryServ.k >= scaledMacroK * 0.5 - 15;
      const scaledPfc = (tryServ.p ?? 0) + (tryServ.f ?? 0) + (tryServ.c ?? 0);
      if (
        !checkLabelContradiction(tryServ, unit, serv, src.name) &&
        kFitsMacros &&
        scaledPfc <= 105 &&
        labelRoundnessScore(n, 1) < 0.18
      ) {
        const oldK = n.k;
        Object.assign(n, tryServ);
        repairs.push({
          nutrient: "*",
          rule: "cup_as_100g",
          action: "repaired",
          via: `self_div_${tidy(serv / 100)}`,
          from: oldK,
          to: n.k,
        });
      }
    }
  } else if (serv && serv >= 220 && serv <= 260 && n.k !== undefined && n.k % 5 === 0 && labelRoundnessScore(n, 1) < 0.08) {
    // Single-source 1-cup (240 mL) milk/juice/soda filed directly under 100 mL/g
    const isFluidMilk =
      /\bmilk\b/i.test(src.name) &&
      !/\b(powder|dry|condensed|evaporated|chocolate|bar|cookie|cereal|bread|cheese|shake|protein|ice cream|butter|cream|pudding|candy|eggnog|kefir)\b/i.test(src.name);
    const isFluidJuiceSoda =
      /\b(juice|soda|cola|lemonade|kombucha|coconut water|iced tea|sports drink)\b/i.test(src.name) &&
      !/\b(concentrate|syrup|powder|mix|bar|candy|gumm|chew|fruit snack|jelly|jam|sauce|glaze)\b/i.test(src.name);
    const looksLikeCupMilk = isFluidMilk && n.k >= 85 && n.k <= 220 && (n.p ?? 0) >= 6.5 && (n.c ?? 0) >= 9;
    const looksLikeCupJuice = isFluidJuiceSoda && n.k >= 85 && n.k <= 220 && (n.c ?? 0) >= 21 && (n.f ?? 0) <= 1;
    if (looksLikeCupMilk || looksLikeCupJuice) {
      const factor = 100 / serv;
      const oldK = n.k;
      for (const k of Object.keys(n)) n[k] = tidy(n[k]! * factor);
      repairs.push({
        nutrient: "*",
        rule: "cup_as_100g",
        action: "repaired",
        via: `self_beverage_cup_div_${tidy(serv / 100)}`,
        from: oldK,
        to: n.k,
      });
    }
  }

  // 2. Sodium (`307`) or Potassium (`306`) off by 1000
  if (n["307"] !== undefined) {
    const na = n["307"];
    if (na > 45_000) {
      const fixed = tidy(na / 1000);
      if (fixed <= 43_000 && (fixed <= 15_000 || HIGH_SODIUM_FOOD_RE.test(src.name))) {
        n["307"] = fixed;
        repairs.push({ nutrient: "307", rule: "sodium_x1000", action: "repaired", via: "self_div_1000", from: na, to: fixed });
      } else {
        delete n["307"];
        repairs.push({ nutrient: "307", rule: "sodium_x1000", action: "dropped", via: "self_impossible", from: na });
      }
    } else if (na > 20_000 && !HIGH_SODIUM_FOOD_RE.test(src.name)) {
      // > 20 g sodium per 100 g on a food not named salt/seasoning/sauce/etc. is implausible
      delete n["307"];
      repairs.push({ nutrient: "307", rule: "sodium_x1000", action: "dropped", via: "self_implausible_non_salt", from: na });
    } else if (na > 0 && na < 1 && /\bsalt\b/i.test(src.ingredients)) {
      // Sub-1 mg sodium per 100 g when salt is an explicit ingredient -> unit bug, unprovable without other source
      delete n["307"];
      repairs.push({ nutrient: "307", rule: "sodium_x1000", action: "dropped", via: "self_tiny_with_salt", from: na });
    }
  }

  if (n["306"] !== undefined) {
    const kVal = n["306"];
    if (kVal > 55_000) {
      const fixed = tidy(kVal / 1000);
      if (fixed <= 15_000) {
        n["306"] = fixed;
        repairs.push({ nutrient: "306", rule: "potassium_x1000", action: "repaired", via: "self_div_1000", from: kVal, to: fixed });
      } else {
        delete n["306"];
        repairs.push({ nutrient: "306", rule: "potassium_x1000", action: "dropped", via: "self_impossible", from: kVal });
      }
    } else if (kVal > 20_000 && !/\b(salt|potassium|electrolyte|cream of tartar|baking|yeast|bouillon|seasoning)\b/i.test(src.name)) {
      delete n["306"];
      repairs.push({ nutrient: "306", rule: "potassium_x1000", action: "dropped", via: "self_implausible", from: kVal });
    }
  }

  // 3. Duplicate minerals (trace mineral copied from macro mineral, or 3+ identical minerals >= 20 mg)
  for (const trace of TRACE_MINERALS) {
    const tv = n[trace];
    if (tv === undefined || tv < 10) continue;
    const dupMacro = MACRO_MINERALS.find((m) => n[m] !== undefined && n[m] === tv);
    if (dupMacro) {
      delete n[trace];
      repairs.push({
        nutrient: trace,
        rule: "duplicate_mineral",
        action: "dropped",
        via: `equals_${dupMacro}`,
        from: tv,
      });
    }
  }
  // Impossible Iron (> 200 mg / 100 g — even dried spices top out around 125 mg)
  if (n["303"] !== undefined && n["303"] > 200) {
    const old = n["303"];
    delete n["303"];
    repairs.push({ nutrient: "303", rule: "impossible_iron", action: "dropped", via: "self_gt_200mg", from: old });
  }
  // 3+ macro minerals all holding the exact same value >= 20 mg (e.g. Ca === K === Na)
  const macroCounts = new Map<number, string[]>();
  for (const m of MACRO_MINERALS) {
    const v = n[m];
    if (v !== undefined && v >= 20) {
      const arr = macroCounts.get(v) ?? [];
      arr.push(m);
      macroCounts.set(v, arr);
    }
  }
  for (const [val, ids] of macroCounts) {
    if (ids.length >= 3) {
      for (const id of ids) {
        delete n[id];
        repairs.push({ nutrient: id, rule: "duplicate_mineral", action: "dropped", via: "3_identical_minerals", from: val });
      }
    }
  }

  // 4. Fat missing or 0 beside saturated fat (`606`)
  if (n["606"] !== undefined && n["606"] > 0) {
    if (n.f === 0 && n["606"] > 0.5) {
      delete n.f;
      repairs.push({ nutrient: "f", rule: "fat_missing_beside_sat_fat", action: "dropped", via: "self_zero_fat_with_sat", from: 0 });
    }
    if (n.f === undefined) {
      if (n["645"] !== undefined && n["646"] !== undefined) {
        const sum = tidy(n["606"] + n["645"] + n["646"] + (n["693"] ?? 0));
        const candidate = { ...n, f: sum };
        if (!checkLabelContradiction(candidate, unit, serv)) {
          n.f = sum;
          repairs.push({ nutrient: "f", rule: "fat_missing_beside_sat_fat", action: "repaired", via: "self_fatty_acid_sum", to: sum });
        }
      }
    }
  }

  // 5. Net carbs filed as total carbs (`c < fiber` beyond rounding slack)
  if (n.c !== undefined && n["291"] !== undefined && n["291"] >= 1 && n.c < n["291"] - 1) {
    const fib = n["291"];
    const sumCarbs = tidy(n.c + fib);
    const newPfc = (n.p ?? 0) + (n.f ?? 0) + sumCarbs;
    if (fib <= 95 && newPfc <= maxPfc) {
      const candidate = { ...n, c: sumCarbs };
      if (!checkLabelContradiction(candidate, unit, serv)) {
        const oldC = n.c;
        n.c = sumCarbs;
        repairs.push({ nutrient: "c", rule: "net_carbs_as_total", action: "repaired", via: "self_c_plus_fiber", from: oldC, to: sumCarbs });
      } else {
        delete n["291"];
        repairs.push({ nutrient: "291", rule: "impossible_fiber", action: "dropped", via: "self_contradicts_after_add", from: fib });
      }
    } else {
      delete n["291"];
      repairs.push({ nutrient: "291", rule: "impossible_fiber", action: "dropped", via: "self_exceeds_100g", from: fib });
    }
  }

  return n;
}

function macrosAgree(a: Nutrients, b: Nutrients): boolean {
  for (const id of ["k", "p", "f", "c"] as const) {
    const va = a[id];
    const vb = b[id];
    if (va === undefined || vb === undefined) continue;
    const tol = Math.max(id === "k" ? 15 : 2, 0.25 * Math.max(va, vb));
    if (Math.abs(va - vb) > tol) return false;
  }
  return true;
}

/**
 * Merges nutrition from OFF and/or USDA for one barcode:
 * - Applies cross-source provable repairs first (cup-as-100g, Na/K 1000x, net carbs, duplicate minerals, missing fat).
 * - Applies single-source repairs and checks `contradiction()` from `server/src/food/label.ts`.
 * - Picks newer non-contradictory source as primary, filling missing nutrients from secondary when macros agree.
 */
export function mergeNutrition(off: SourceRecord | null, usdaRevs: SourceRecord[]): MergedNutrition {
  const repairs: RepairAction[] = [];

  // Choose USDA revision: prefer rev 0 unless it is empty/contradictory and rev 1 is valid
  let usda: SourceRecord | null = null;
  if (usdaRevs.length > 0) {
    const r0 = usdaRevs[0]!;
    const r0Repairs: RepairAction[] = [];
    const r0Clean = cleanSingleSource(r0, r0Repairs);
    const r0Bad = !Object.keys(r0Clean).length || Boolean(checkLabelContradiction(r0Clean, r0.perUnit, r0.servingQty));
    if (r0Bad && usdaRevs.length > 1) {
      const r1 = usdaRevs[1]!;
      const r1Repairs: RepairAction[] = [];
      const r1Clean = cleanSingleSource(r1, r1Repairs);
      const r1Bad = !Object.keys(r1Clean).length || Boolean(checkLabelContradiction(r1Clean, r1.perUnit, r1.servingQty));
      if (!r1Bad) {
        usda = r1;
        repairs.push({ nutrient: "*", rule: "usda_fallback_revision", action: "repaired", via: "prior_usda_rev" });
      } else {
        usda = r0;
      }
    } else {
      usda = r0;
    }
  }

  if (!off && !usda) {
    return { perUnit: "g", servingQty: null, nutrients: {}, primarySource: "none", sourcesUsed: [], date: "", repairs };
  }

  if (!off || !usda) {
    const only = (off ?? usda)!;
    const cleaned = cleanSingleSource(only, repairs);
    const contra = checkLabelContradiction(cleaned, only.perUnit, only.servingQty, only.name);
    return {
      perUnit: only.perUnit,
      servingQty: only.servingQty,
      nutrients: contra ? {} : cleaned,
      primarySource: contra ? "none" : only.source,
      sourcesUsed: contra ? [] : [only.source],
      date: only.date,
      repairs,
      contradiction: contra,
    };
  }

  // Both OFF and USDA exist for this barcode!
  const offN: Nutrients = { ...off.nutrients };
  const usdaN: Nutrients = { ...usda.nutrients };
  const serv = off.servingQty || usda.servingQty;
  const perUnit = usda.perUnit || off.perUnit;

  // Cross-source Check A: Cup/serving filed under 100g (or double-divided)
  if (serv && serv >= 120 && offN.k && usdaN.k && offN.k > 15 && usdaN.k > 15) {
    const target = serv / 100;
    const ratio = offN.k / usdaN.k;
    const offHigh = Math.abs(ratio - target) / target <= 0.15;
    const usdaHigh = Math.abs(1 / ratio - target) / target <= 0.15;
    if (offHigh || usdaHigh) {
      const highN = offHigh ? offN : usdaN;
      const lowN = offHigh ? usdaN : offN;
      // Confirm across at least 1 other non-zero macro (p, f, c) so we don't confuse reformulations
      const macroMatches = (["p", "f", "c"] as const).filter((id) => {
        const vh = highN[id];
        const vl = lowN[id];
        return vh !== undefined && vl !== undefined && vl >= 0.5 && Math.abs(vh / vl - target) / target <= 0.25;
      });
      if (macroMatches.length >= 1) {
        // Distinguish "highN is 1-serving-filed-as-100g" vs "lowN was double-divided by serv/100"
        const highAsServ = labelRoundnessScore(highN, 1);
        const highScaledToServ = labelRoundnessScore(highN, target);
        if (highAsServ <= highScaledToServ) {
          // highN IS the per-serving numbers -> lowN is true per-100g!
          const oldK = highN.k;
          for (const k of Object.keys(highN)) highN[k] = tidy(highN[k]! / target);
          repairs.push({
            nutrient: "*",
            rule: "cup_as_100g",
            action: "repaired",
            via: `cross_source_${offHigh ? "off_div" : "usda_div"}_${tidy(target)}`,
            from: oldK,
            to: highN.k,
          });
        } else {
          // lowN was double-divided -> highN is true per-100g!
          const oldK = lowN.k;
          for (const k of Object.keys(lowN)) lowN[k] = tidy(lowN[k]! * target);
          repairs.push({
            nutrient: "*",
            rule: "cup_as_100g",
            action: "repaired",
            via: `cross_source_${offHigh ? "usda_mul" : "off_mul"}_${tidy(target)}`,
            from: oldK,
            to: lowN.k,
          });
        }
      }
    }
  }

  // Cross-source Check B: Sodium (`307`) or Potassium (`306`) off by 1000
  for (const [id, rule, maxPlausible] of [
    ["307", "sodium_x1000", 15_000],
    ["306", "potassium_x1000", 15_000],
  ] as const) {
    const vo = offN[id];
    const vu = usdaN[id];
    if (vo && vu && vo > 0 && vu > 0) {
      const ratio = vo / vu;
      if (ratio >= 700 && ratio <= 1400 && vu <= maxPlausible) {
        offN[id] = vu;
        repairs.push({ nutrient: id, rule, action: "repaired", via: "cross_source_usda", from: vo, to: vu });
      } else if (ratio >= 0.0007 && ratio <= 0.0014 && vo <= maxPlausible) {
        usdaN[id] = vo;
        repairs.push({ nutrient: id, rule, action: "repaired", via: "cross_source_off", from: vu, to: vo });
      } else if (ratio >= 0.0007 && ratio <= 0.0014 && vu <= maxPlausible && vo < 1) {
        // OFF is 1000x too small (e.g. 0.45 mg instead of 450 mg)
        offN[id] = vu;
        repairs.push({ nutrient: id, rule, action: "repaired", via: "cross_source_usda_1000x", from: vo, to: vu });
      } else if (ratio >= 700 && ratio <= 1400 && vo <= maxPlausible && vu < 1) {
        usdaN[id] = vo;
        repairs.push({ nutrient: id, rule, action: "repaired", via: "cross_source_off_1000x", from: vu, to: vo });
      }
    }
  }

  // Cross-source Check C: Net carbs filed as total carbs
  if (offN.c !== undefined && usdaN.c !== undefined && offN["291"] !== undefined && offN["291"] >= 1.5) {
    const fib = offN["291"];
    if (Math.abs(offN.c + fib - usdaN.c) <= 1.5 + 0.05 * usdaN.c && Math.abs(offN.c - usdaN.c) >= fib * 0.65) {
      const oldC = offN.c;
      offN.c = usdaN.c;
      repairs.push({ nutrient: "c", rule: "net_carbs_as_total", action: "repaired", via: "cross_source_usda", from: oldC, to: usdaN.c });
    }
  }
  if (usdaN.c !== undefined && offN.c !== undefined && usdaN["291"] !== undefined && usdaN["291"] >= 1.5) {
    const fib = usdaN["291"];
    if (Math.abs(usdaN.c + fib - offN.c) <= 1.5 + 0.05 * offN.c && Math.abs(usdaN.c - offN.c) >= fib * 0.65) {
      const oldC = usdaN.c;
      usdaN.c = offN.c;
      repairs.push({ nutrient: "c", rule: "net_carbs_as_total", action: "repaired", via: "cross_source_off", from: oldC, to: offN.c });
    }
  }

  // Cross-source Check D: Duplicate minerals in one source resolved by the other
  const ALL_MINERALS = ["301", "303", "304", "305", "306", "307", "309"] as const;
  const fixDupFromOther = (target: Nutrients, other: Nutrients, otherName: string) => {
    for (let i = 0; i < ALL_MINERALS.length; i++) {
      const a = ALL_MINERALS[i]!;
      const va = target[a];
      if (va === undefined || va < 20) continue;
      for (let j = i + 1; j < ALL_MINERALS.length; j++) {
        const b = ALL_MINERALS[j]!;
        if (target[b] !== va) continue;
        // Skip Ca===P unless other disagrees strongly
        const oa = other[a];
        const ob = other[b];
        if (oa !== undefined && ob !== undefined && oa !== ob) {
          const aDiff = Math.abs(va - oa) > Math.max(5, 0.2 * Math.max(va, oa));
          const bDiff = Math.abs(va - ob) > Math.max(5, 0.2 * Math.max(va, ob));
          if (aDiff && !bDiff) {
            target[a] = oa;
            repairs.push({ nutrient: a, rule: "duplicate_mineral", action: "repaired", via: `cross_source_${otherName}`, from: va, to: oa });
          } else if (bDiff && !aDiff) {
            target[b] = ob;
            repairs.push({ nutrient: b, rule: "duplicate_mineral", action: "repaired", via: `cross_source_${otherName}`, from: va, to: ob });
          }
        }
      }
    }
  };
  fixDupFromOther(offN, usdaN, "usda");
  fixDupFromOther(usdaN, offN, "off");

  // Cross-source Check E: Fat missing beside saturated fat
  if (offN["606"] && offN["606"] > 0 && offN.f === undefined && usdaN.f !== undefined && usdaN.f >= offN["606"] - 1) {
    offN.f = usdaN.f;
    repairs.push({ nutrient: "f", rule: "fat_missing_beside_sat_fat", action: "repaired", via: "cross_source_usda", to: usdaN.f });
  }
  if (usdaN["606"] && usdaN["606"] > 0 && usdaN.f === undefined && offN.f !== undefined && offN.f >= usdaN["606"] - 1) {
    usdaN.f = offN.f;
    repairs.push({ nutrient: "f", rule: "fat_missing_beside_sat_fat", action: "repaired", via: "cross_source_off", to: offN.f });
  }

  // Now run single-source repairs on both
  const offRepairs: RepairAction[] = [];
  const usdaRepairs: RepairAction[] = [];
  const offClean = cleanSingleSource({ ...off, nutrients: offN }, offRepairs);
  const usdaClean = cleanSingleSource({ ...usda, nutrients: usdaN }, usdaRepairs);

  const offContra = checkLabelContradiction(offClean, off.perUnit, off.servingQty, off.name);
  const usdaContra = checkLabelContradiction(usdaClean, usda.perUnit, usda.servingQty, usda.name);
  const offValid = Object.keys(offClean).length > 0 && !offContra;
  const usdaValid = Object.keys(usdaClean).length > 0 && !usdaContra;

  if (!offValid && !usdaValid) {
    return {
      perUnit,
      servingQty: serv,
      nutrients: {},
      primarySource: "none",
      sourcesUsed: [],
      date: off.date >= usda.date ? off.date : usda.date,
      repairs: [...repairs, ...offRepairs, ...usdaRepairs],
      contradiction: offContra ?? usdaContra,
    };
  }

  // Decide primary source: newer wins unless it contradicts or is an unverified USDA copy in OFF
  let primary: "off" | "usda";
  if (offValid && !usdaValid) {
    primary = "off";
    if (usdaContra) repairs.push({ nutrient: "*", rule: "contradiction_fallback", action: "repaired", via: "off_over_bad_usda" });
  } else if (usdaValid && !offValid) {
    primary = "usda";
    if (offContra) repairs.push({ nutrient: "*", rule: "contradiction_fallback", action: "repaired", via: "usda_over_bad_off" });
  } else if (off.isStaleUsdaCopy) {
    primary = "usda";
  } else if (off.date && usda.date && off.date > usda.date) {
    primary = "off";
  } else {
    primary = "usda";
  }

  const primaryN = primary === "off" ? offClean : usdaClean;
  const secondaryN = primary === "off" ? usdaClean : offClean;
  const secondaryValid = primary === "off" ? usdaValid : offValid;
  const primaryRepairs = primary === "off" ? offRepairs : usdaRepairs;

  const merged: Nutrients = { ...primaryN };
  const sourcesUsed: ("off" | "usda")[] = [primary];

  // Fill missing nutrients from secondary when secondary is valid and macros agree
  if (secondaryValid && macrosAgree(primaryN, secondaryN)) {
    let added = false;
    for (const [id, val] of Object.entries(secondaryN)) {
      if (merged[id] === undefined) {
        const candidate = { ...merged, [id]: val };
        if (!checkLabelContradiction(candidate, perUnit, serv)) {
          merged[id] = val;
          added = true;
        }
      }
    }
    if (added) sourcesUsed.push(primary === "off" ? "usda" : "off");
  }

  return {
    perUnit: primary === "off" ? off.perUnit : usda.perUnit,
    servingQty: primary === "off" ? (off.servingQty ?? usda.servingQty) : (usda.servingQty ?? off.servingQty),
    nutrients: merged,
    primarySource: primary,
    sourcesUsed,
    date: primary === "off" ? off.date : usda.date,
    repairs: [...repairs, ...primaryRepairs],
  };
}
