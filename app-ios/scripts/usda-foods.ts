#!/usr/bin/env bun
/**
 * Regenerates the bundled USDA generic foods, `Sources/CoreResources/Nutrition/usda-foods.sqlite`:
 * `bun app-ios/scripts/usda-foods.ts`. It downloads the pinned FoodData Central release once into `.cache/usda/`,
 * checks its sha256, and writes a read-only SQLite file the app's `FoodSearch` opens. Each row holds a food's name, a
 * ranking prior, its nutrients per 100 g, and its sizes as `foods.sizes` holds them (`docs/decisions/food-data.md`), so a
 * search reads names into memory and decodes the rest only for the rows it shows. The foods in
 * `shared/food/plain-foods.json` take their names and sizes from there and keep USDA's description beside them. A row
 * that is one of the others to anyone but a lab is only a `twins` row, its description and the food it is.
 * `scripts/check-generated.ts` fails when the file is older than this script or that list.
 */
import { $ } from 'bun';
import { Database } from 'bun:sqlite';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const DATASET = {
	name: 'FoodData Central SR Legacy',
	version: '2018-04',
	url: 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip',
	sha256: 'b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0',
};

type SupplementalDataset = {
	name: string;
	file: string;
	folder: string;
	url: string;
	sha256: string;
	dataType: string;
};

/** Only foods named in `plain-foods.json` are pulled from these; their other rows stay out of search. */
const SUPPLEMENTAL: SupplementalDataset[] = [
	{
		name: 'FoodData Central Foundation Foods',
		file: 'foundation-2026-10-29.zip',
		folder: 'FoodData_Central_foundation_food_csv_2026-10-29',
		url: 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_foundation_food_csv_2026-10-29.zip',
		sha256: 'c3158a5d1b758f56ef20ec76d93603d2bf872e739d51f5f3079e3ef46181351a',
		dataType: 'foundation_food',
	},
	{
		name: 'FoodData Central FNDDS',
		file: 'survey-2024-10-31.zip',
		folder: 'FoodData_Central_survey_food_csv_2024-10-31',
		url: 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_survey_food_csv_2024-10-31.zip',
		sha256: '5ccc25ec2777a8982fbb61378a42f415316173eb11e48c9a8ba4cb19f5a4f29c',
		dataType: 'survey_fndds_food',
	},
];

export const OUT = resolve(import.meta.dir, '../Sources/CoreResources/Nutrition/usda-foods.sqlite');
const REGISTRY = resolve(import.meta.dir, '../Sources/CoreResources/Nutrition/nutrients.json');
const CACHE = resolve(import.meta.dir, '../../.cache/usda');

/** This script and the plain foods: a change to either makes the bundled file stale. */
export const generatorHash = () =>
	createHash('sha256')
		.update(readFileSync(import.meta.path))
		.update(readFileSync(PLAIN_FOODS))
		.digest('hex');

/** Infant foods and the regional Alaska Native foods only crowd an adult's search. */
const DROPPED_CATEGORIES = new Set(['Baby Foods', 'American Indian/Alaska Native Foods']);

/** Prepared dishes rank below the plain foods they share words with. */
const CATEGORY_PRIOR: Record<string, number> = {
	'Fast Foods': -3,
	'Restaurant Foods': -3,
	'Meals, Entrees, and Side Dishes': -2,
};

/**
 * The foods people eat, by USDA id, with the names and sizes a person uses (`docs/decisions/food-data.md`). The server
 * reads the same file, so both save one row for one food.
 */
const PLAIN_FOODS = resolve(import.meta.dir, '../../shared/food/plain-foods.json');
type PlainFood = {
	id: string;
	name: string;
	shortName?: string;
	aliases: string[];
	sizes: Size[];
	nutrients: Record<string, number>;
};
const PLAIN_PRIOR = 8;

/** A note on 57 SR Legacy names that says nothing about the food. */
const NOISE = " (Includes foods for USDA's Food Distribution Program)";
/** A brand or chain in capitals ("KELLOGG'S", "McDONALD'S"): branded products rank below generic ones. */
const BRAND = /\b[A-Z][A-Z'&.-]{2,}\b/;
const BRAND_PRIOR = -3;

/**
 * What tells two SR Legacy rows apart only in a lab: enrichment, vitamins added by law, where and when it was grown, the
 * grade and trim of a cut, and the salt in the cooking water, which is its own food in a log. "With salt added" on nuts
 * or butter is another product and stays.
 */
const LAB_WORDS = [
	/\b(un)?enriched\b/g,
	/\b(un)?bleached\b/g,
	/\bwith(out)? added (vitamin [ad]\b( and (vitamin )?[ad]\b)?|ascorbic acid)( and (with|without) added vitamin [ad]\b)?/g,
	/\bwith(out)? calcium propionate\b/g,
	/\b(calcium-fortified|exposed to ultraviolet light)\b/g,
	/\ball (commercial varieties|varieties|areas|grades|classes)\b/g,
	/\b(california|florida|arizona|year round average|(november|june) through (may|october) average)\b/g,
	/\b(choice|select|prime)\b/g,
	/\btrimmed to [\d/]+" fat\b/g,
];
const COOKED = /\b(cooked|boiled|baked|steamed|microwaved)\b/;
const COOKING_SALT = /\bwith(out)? (added )?salt\b(?! added)/g;

/** Rows that are a plain food in other words, with that food: its aliases already say "navel orange" and "vodka". */
const TWINS: Record<string, string> = {
	'Alcoholic beverage, distilled, rum, 80 proof': 'usda-174815',
	'Alcoholic beverage, distilled, vodka, 80 proof': 'usda-174815',
	'Butter, Clarified butter (ghee)': 'usda-173412',
	'Cereals, oats, regular and quick and instant, unenriched, cooked with water (includes boiling and microwaving), with salt':
		'usda-173905',
	'Milk, fluid, 1% fat, without added vitamin A and vitamin D': 'usda-170872',
	'Oranges, raw, navels': 'usda-169097',
	'Peanut Butter, smooth': 'usda-172470',
	'Pears, raw, bartlett': 'usda-169118',
	'Squash, summer, all varieties, raw': 'usda-168464',
};

/** The same for descriptions of one food: its words without the lab's, in any order. */
function foodKey(description: string): string {
	let text = description.toLowerCase();
	for (const pattern of LAB_WORDS) text = text.replace(pattern, ' ');
	if (COOKED.test(text)) text = text.replace(COOKING_SALT, ' ');
	return text
		.split(/[^a-z0-9%]+/)
		.filter(Boolean)
		.toSorted()
		.join(' ');
}

/** Whether a person would log either for the other: calories within a tenth, and each macro within a tenth or a gram. */
const agree = (a: Record<string, number>, b: Record<string, number>) =>
	Math.abs(a.k! - b.k!) <= Math.max(5, 0.1 * Math.max(a.k!, b.k!)) &&
	['p', 'c', 'f'].every(id => {
		const [one, other] = [a[id] ?? 0, b[id] ?? 0];
		return Math.abs(one - other) <= Math.max(1, 0.1 * Math.max(one, other));
	});

/**
 * The USDA numbers a registry id reads, the first one a food reports winning. A USDA nutrient number is the registry's
 * id unless listed here: the macros have letters (Foundation Foods often reports Atwater energy 958 or 957 instead of
 * 208), SR Legacy reports total trans fat as 605 while the registry keeps MacroFactor's 693, and most foods report only
 * the undifferentiated 18:3 (619), which is almost all ALA, instead of 851. The omega totals 901 and 902 are
 * MacroFactor's own ids, summed from the fatty acids USDA lists, with the undifferentiated isomers standing in where
 * the n-3 or n-6 form is missing.
 */
const SOURCES: Record<string, string[]> = {
	k: ['208', '958', '957'],
	p: ['203'],
	f: ['204'],
	c: ['205'],
	'693': ['605', '693'],
	'851': ['851', '619'],
};
const sources = (id: string) => SOURCES[id] ?? [id];
const SUMS: Record<string, string[][]> = {
	'901': [['851', '619'], ['629'], ['631'], ['621']],
	'902': [['675', '618'], ['853', '620'], ['685'], ['672']],
};
/** The registry stores water in mL; USDA in grams, which is the same amount. */
const UNITS: Record<string, string> = { KCAL: 'kcal', G: 'g', MG: 'mg', UG: 'mcg' };
const WATER = '255';
/** The size offered first: MacroFactor's "1 medium" banana, then a large, then the label's serving. */
const DEFAULT_SIZES = [/^medium\b/, /^large\b/, /^serving$/];

type Size = { id: string; name: string; grams: number };
type Row = Record<string, string>;

/** FoodData Central's CSVs quote every field and escape a quote by doubling it. */
function parseCsv(text: string): Row[] {
	const rows: string[][] = [];
	let row: string[] = [];
	let field = '';
	let quoted = false;
	const endField = () => {
		row.push(field);
		field = '';
	};
	for (let index = 0; index < text.length; index++) {
		const char = text[index]!;
		if (quoted) {
			if (char !== '"') field += char;
			else if (text[index + 1] === '"') field += text[index++];
			else quoted = false;
		} else if (char === '"') quoted = true;
		else if (char === ',') endField();
		else if (char === '\n') {
			endField();
			rows.push(row);
			row = [];
		} else if (char !== '\r') field += char;
	}
	if (field || row.length) {
		endField();
		rows.push(row);
	}
	const [header, ...body] = rows;
	return body.map(values => Object.fromEntries(header!.map((name, index) => [name, values[index] ?? ''])));
}

async function download(source: { file: string; url: string; sha256: string }): Promise<string> {
	mkdirSync(CACHE, { recursive: true });
	const zip = join(CACHE, source.file);
	if (!existsSync(zip)) {
		console.log(`Downloading ${source.url}`);
		const response = await fetch(source.url);
		if (!response.ok) throw new Error(`${source.url} answered ${response.status}`);
		await Bun.write(`${zip}.part`, response);
		renameSync(`${zip}.part`, zip);
	}
	const sha256 = createHash('sha256').update(readFileSync(zip)).digest('hex');
	if (sha256 !== source.sha256) throw new Error(`${zip} has sha256 ${sha256}, expected ${source.sha256}`);
	return zip;
}

const round = (value: number) => Math.round(value * 1000) / 1000;

const SPOONS: Record<string, number> = { tsp: 1, tbsp: 3, cup: 48 };
/** In teaspoons too, and offered as a cup. */
const POURED: Record<string, number> = { 'fl oz': 6, ml: 1 / 5 };
const SPOON = /^(tsp|teaspoon|tbsp|tablespoon|cup)s?\b/;
/** Weights are calculated, so a portion that is only a weight ("oz, boneless", "3 oz") is no size. */
const WEIGHT = /^(g|gram|kg|oz|ounce|lb|pound)s?\b/;
const HOW_BIG = /\b(extra large|extra small|small|medium|large|jumbo|miniature|mini|thin|thick)\b/;
const FILLERS = new Set(['and', 'or', 'of', 'in', 'the', 'a', 'not', 'with', 'without', 'approx', 'about', 'nlea', 'serving', 'yield', 'yields']);
const PLURALS: Record<string, string> = { leaves: 'leaf', loaves: 'loaf', halves: 'half', berries: 'berry', cherries: 'cherry' };
const singular = (word: string) => PLURALS[word] ?? (/[^su]s$/.test(word) ? word.slice(0, -1) : word);

/**
 * USDA's portion as one or two plain words: "medium (7" to 7-7/8" long)" is a medium, "slice, thin" a thin slice, and
 * "piece, cooked, excluding refuse" a piece. A spoon or cup keeps what was done to the food in it ("cup, chopped"),
 * which decides what it weighs. Nothing for a weight, or for what a pound of raw meat yields.
 */
function readable(portion: string): { spoon?: string; name: string } | undefined {
	if (/\byields?,? from [\d/ ]+ ?lb/i.test(portion) || /to make/i.test(portion)) return undefined;
	const text = portion
		.toLowerCase()
		.replace(/\([^)]*\)?/g, ' ')
		.replace(/[\d/.-]*\d[\d/.-]*("| ?fl oz| ?oz| ?dia)?/g, ' ')
		.replace(/[^a-z, ]/g, ' ')
		.replace(/ or .*/, '')
		.trim();
	const poured = /^(fl oz|ml)\b/.exec(text)?.[1];
	if (poured) return { spoon: poured, name: '' };
	if (!text || WEIGHT.test(text)) return undefined;
	const words = (part: string) => part.split(/[ ,]+/).filter(word => word && !FILLERS.has(word));
	const spoon = SPOON.exec(text);
	if (spoon) {
		const unit = { teaspoon: 'tsp', tablespoon: 'tbsp' }[spoon[1]!] ?? spoon[1]!;
		return { spoon: unit, name: words(text.slice(spoon[0].length)).slice(0, 2).join(' ') };
	}
	const big = HOW_BIG.exec(text)?.[1];
	const [head = ''] = text.replace(HOW_BIG, ' ').split(/,| with | without | excluding /);
	const name = [big, ...words(head).slice(0, 2).map(singular)].filter(Boolean).join(' ');
	return { name: name || 'serving' };
}

/**
 * The sizes a food is offered in, the usual one first. Spoons and cups of one state ("chopped") become the one listed
 * first, weighed by the largest, whose rounding matters least: the app calculates the others from it.
 */
function sizes(portions: Row[]): Size[] {
	const all = new Map<string, Size>();
	const states = new Map<string, { size: Size; unit: string; weighed: number }>();
	const listed = portions
		.toSorted((a, b) => Number(a.seq_num) - Number(b.seq_num))
		.map(row => ({ name: row.modifier || row.portion_description || '', grams: Number(row.gram_weight) / (Number(row.amount) || 1) }));
	for (const { name: portion, grams } of listed) {
		const read = grams > 0 ? readable(portion) : undefined;
		if (!read) continue;
		if (!read.spoon) {
			const id = read.name.replaceAll(' ', '-');
			if (!all.has(id)) all.set(id, { id, name: read.name, grams: round(grams) });
			continue;
		}
		const unit = read.spoon in POURED ? 'cup' : read.spoon;
		const teaspoons = POURED[read.spoon] ?? SPOONS[unit]!;
		const known = states.get(read.name);
		if (!known) {
			const id = [unit, ...read.name.split(' ').filter(Boolean)].join('-');
			const size = { id, name: [unit, read.name].filter(Boolean).join(', '), grams: round((grams / teaspoons) * SPOONS[unit]!) };
			states.set(read.name, { size, unit, weighed: teaspoons });
			all.set(id, size);
		} else if (teaspoons > known.weighed) {
			known.size.grams = round((grams / teaspoons) * SPOONS[known.unit]!);
			known.weighed = teaspoons;
		}
	}
	const found = [...all.values()];
	for (const pattern of DEFAULT_SIZES) {
		const index = found.findIndex(size => pattern.test(size.name));
		if (index > 0) found.unshift(...found.splice(index, 1));
		if (index >= 0) break;
	}
	return found;
}

function readNutrients(
	nutrients: Row[],
	amounts: Row[],
	registry: { id: string; unit: string }[],
	only?: Set<string>,
): Map<string, Map<string, number>> {
	const byId = new Map(nutrients.map(row => [row.id!, row.nutrient_nbr!]));
	const byNbr = new Map(nutrients.map(row => [row.nutrient_nbr!, row.nutrient_nbr!]));
	const unitOf = new Map(nutrients.map(row => [row.nutrient_nbr!, row.unit_name!]));
	for (const { id, unit } of registry) {
		for (const number of [...sources(id), ...(SUMS[id]?.flat() ?? [])]) {
			const usda = unitOf.get(number);
			if (!usda) continue;
			const expected = number === WATER ? 'mL' : unit;
			if (number !== WATER && UNITS[usda] !== expected)
				throw new Error(`USDA ${number} is ${usda}, registry ${id} is ${unit}`);
		}
	}
	const byFood = new Map<string, Map<string, number>>();
	for (const row of amounts) {
		if (only && !only.has(row.fdc_id!)) continue;
		const number = byId.get(row.nutrient_id!) ?? byNbr.get(row.nutrient_id!);
		if (!number || row.amount === '') continue;
		const values = byFood.get(row.fdc_id!) ?? new Map<string, number>();
		values.set(number, Number(row.amount));
		byFood.set(row.fdc_id!, values);
	}
	return byFood;
}

function mapNutrition(values: Map<string, number>, registry: { id: string }[]): Record<string, number> {
	const nutrition: Record<string, number> = {};
	for (const { id } of registry) {
		const sum = SUMS[id];
		if (sum) {
			const parts = sum.map(options =>
				options.map(number => values.get(number)).find(value => value !== undefined),
			);
			if (parts.some(value => value !== undefined))
				nutrition[id] = round(parts.reduce((total, value) => total! + (value ?? 0), 0)!);
			continue;
		}
		const value = sources(id)
			.map(number => values.get(number))
			.find(amount => amount !== undefined);
		if (value !== undefined) nutrition[id] = value;
	}
	return nutrition;
}

async function generate() {
	const zip = await download({ ...DATASET, file: `sr-legacy-${DATASET.version}.zip` });
	const folder = `FoodData_Central_sr_legacy_food_csv_${DATASET.version}`;
	const read = async (file: string) => parseCsv(await $`unzip -p ${zip} ${`${folder}/${file}`}`.text());
	const [foods, categories, nutrients, amounts, portions] = await Promise.all(
		['food.csv', 'food_category.csv', 'nutrient.csv', 'food_nutrient.csv', 'food_portion.csv'].map(read),
	);
	const registry: { id: string; unit: string }[] = await Bun.file(REGISTRY).json();

	const categoryName = new Map(categories!.map(row => [row.id!, row.description!]));
	const byFood = readNutrients(nutrients!, amounts!, registry);
	const portionsByFood = Map.groupBy(portions!, row => row.fdc_id!);

	const list: PlainFood[] = await Bun.file(PLAIN_FOODS).json();
	const plain = new Map(list.map(food => [food.id, food]));
	const all = foods!
		.filter(food => !DROPPED_CATEGORIES.has(categoryName.get(food.food_category_id!) ?? ''))
		.toSorted((a, b) => Number(a.fdc_id) - Number(b.fdc_id))
		.map(food => {
			const nutrition = mapNutrition(byFood.get(food.fdc_id!) ?? new Map(), registry);
			const description = food.description!.replace(NOISE, '');
			const listed = plain.get(`usda-${food.fdc_id}`);
			plain.delete(`usda-${food.fdc_id}`);
			// The server saves the list's numbers and a phone the bundled ones, as the same row.
			if (listed && !Bun.deepEquals(listed.nutrients, nutrition))
				throw new Error(`${listed.id} ${listed.name}: plain-foods.json and ${DATASET.name} disagree on its nutrients`);
			return {
				id: Number(food.fdc_id),
				description,
				listed,
				nutrition,
				prior: listed
					? PLAIN_PRIOR
					: (CATEGORY_PRIOR[categoryName.get(food.food_category_id!)!] ?? 0) + (BRAND.test(description) ? BRAND_PRIOR : 0),
				sizes: listed?.sizes ?? sizes(portionsByFood.get(food.fdc_id!) ?? []),
			};
		});
	for (const source of SUPPLEMENTAL) {
		if (!plain.size) break;
		const extraZip = await download(source);
		const readExtra = async (file: string) => parseCsv(await $`unzip -p ${extraZip} ${`${source.folder}/${file}`}`.text());
		const [extraFoods, extraNutrients, extraAmounts] = await Promise.all(
			['food.csv', 'nutrient.csv', 'food_nutrient.csv'].map(readExtra),
		);
		const matched = extraFoods!.filter(
			food => food.data_type === source.dataType && plain.has(`usda-${food.fdc_id}`),
		);
		if (!matched.length) continue;
		const extraByFood = readNutrients(extraNutrients!, extraAmounts!, registry, new Set(matched.map(food => food.fdc_id!)));
		for (const food of matched) {
			const nutrition = mapNutrition(extraByFood.get(food.fdc_id!) ?? new Map(), registry);
			const listed = plain.get(`usda-${food.fdc_id}`)!;
			plain.delete(listed.id);
			if (!Bun.deepEquals(listed.nutrients, nutrition))
				throw new Error(`${listed.id} ${listed.name}: plain-foods.json and ${source.name} disagree on its nutrients`);
			all.push({
				id: Number(food.fdc_id),
				description: food.description!.replace(NOISE, ''),
				listed,
				nutrition,
				prior: PLAIN_PRIOR,
				sizes: listed.sizes,
			});
		}
	}
	if (plain.size) throw new Error(`Plain foods missing from USDA datasets: ${[...plain.keys()].join(', ')}`);

	// A listed food speaks for its twins, else the plainest row: cooked without salt, in the fewest letters.
	const describes = new Map(all.map(food => [`usda-${food.id}`, food.description]));
	const sameAs = new Map(Object.entries(TWINS).map(([description, id]) => [description, describes.get(id)!]));
	const twins: [string, number][] = [];
	const kept: typeof all = [];
	const salted = (food: { description: string }) => Number(/\bwith (added )?salt\b/.test(food.description));
	for (const group of Map.groupBy(all, food => foodKey(sameAs.get(food.description) ?? food.description)).values()) {
		const shown: typeof all = [];
		for (const food of group.toSorted(
			(a, b) => Number(!!b.listed) - Number(!!a.listed) || salted(a) - salted(b) || a.description.length - b.description.length || a.id - b.id,
		)) {
			const same = food.listed ? undefined : shown.find(other => agree(other.nutrition, food.nutrition));
			if (same) twins.push([food.description, same.id]);
			else shown.push(food);
		}
		kept.push(...shown);
	}
	const found = new Set(twins.map(([description]) => description));
	const apart = Object.keys(TWINS).filter(description => !found.has(description));
	if (apart.length) throw new Error(`Not in ${DATASET.name}, or not the same food by its numbers: ${apart.join('; ')}`);
	const rows = kept
		.toSorted((a, b) => a.id - b.id)
		.map(({ id, description, listed, nutrition, prior, sizes }) => [
			id,
			listed?.name ?? description,
			listed?.shortName ?? null,
			listed ? JSON.stringify(listed.aliases) : null,
			listed ? description : null,
			prior,
			JSON.stringify(nutrition),
			JSON.stringify(sizes),
		]);

	const temporary = `${OUT}.tmp`;
	rmSync(temporary, { force: true });
	const db = new Database(temporary, { create: true });
	db.run('PRAGMA journal_mode = DELETE');
	db.run('CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID');
	db.run(
		'CREATE TABLE foods (fdc_id INTEGER PRIMARY KEY, name TEXT NOT NULL, short_name TEXT, aliases TEXT, description TEXT, prior REAL NOT NULL, nutrients TEXT NOT NULL, sizes TEXT NOT NULL)',
	);
	db.run('CREATE TABLE twins (description TEXT NOT NULL, fdc_id INTEGER NOT NULL)');
	const meta = db.prepare('INSERT INTO meta VALUES (?, ?)');
	const insert = db.prepare('INSERT INTO foods VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
	const twin = db.prepare('INSERT INTO twins VALUES (?, ?)');
	db.transaction(() => {
		for (const [key, value] of Object.entries({
			dataset: DATASET.name,
			version: DATASET.version,
			sha256: DATASET.sha256,
			generator: generatorHash(),
			foods: String(rows.length),
		})) {
			meta.run(key, value);
		}
		for (const row of rows) insert.run(...row);
		for (const row of twins) twin.run(...row);
	})();
	db.run('VACUUM');
	db.close();
	renameSync(temporary, OUT);
	console.log(`Wrote ${rows.length} foods and ${twins.length} twins to ${OUT} (${(Bun.file(OUT).size / 1e6).toFixed(1)} MB)`);
}

if (import.meta.main) await generate();
