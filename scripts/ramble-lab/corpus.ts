import type { Expected } from "../food-ramble/cases";
import { MILK_TOP5, PIZZA_TOP5 } from "../food-ramble/history";
import type { LabCase, Persona } from "./types";

const BREAKFAST = ["", "breakfast"];
const f = (
  name: string | string[],
  amount: number,
  unit: string | string[],
  meal?: string | string[],
  extra: Expected = {},
): Expected => ({
  kind: "food",
  name: typeof name === "string" ? [name] : name,
  amount,
  unit,
  ...(meal === undefined ? {} : { meal }),
  ...extra,
});
const copy = (id: string, meal: string, except: string[] = [], extra: Expected = {}): Expected => ({
  kind: "copy",
  copy: id,
  meal,
  except,
  ...extra,
});
const group = (persona: Persona, cases: Omit<LabCase, "id" | "persona">[]): LabCase[] =>
  cases.map((c, i) => ({ id: `${persona}-${i + 1}`, persona, ...c }));

/** Parts of one food left out or eaten in another share, beside words that only sound like it. */
const PARTS: Omit<LabCase, "id">[] = [
  {
    use: "meal", persona: "precise", scenario: "A part left out",
    text: "For lunch I had the caesar salad kit without the dressing.",
    items: [{ name: ["caesar salad kit", "caesar salad"], meal: "lunch", changes: [{ name: "dressing", part: 0 }] }],
  },
  {
    use: "meal", persona: "casual", scenario: "A share of a part, with an amount of the food",
    text: "Um, two cups of the southwest salad for dinner, but only half the dressing.",
    items: [f("southwest salad", 2, "cup", "dinner", { changes: [{ name: "dressing", part: 0.5 }] })],
  },
  {
    use: "correct", persona: "mind-changer", scenario: "A part removed after the fact",
    text: "Lunch was a cobb salad and an apple. Oh, and I didn't use the dressing on the salad.",
    items: [
      { name: ["cobb salad"], meal: "lunch", changes: [{ name: "dressing", part: 0 }] },
      { name: ["apple"], meal: "lunch" },
    ],
  },
  {
    use: "meal", persona: "list-maker", scenario: "Two parts of two foods",
    text: "Snack: one chobani flip, no topping. Dinner: ramen, half the seasoning packet, and a glass of milk.",
    items: [
      { name: ["chobani flip"], meal: "snack", changes: [{ name: "topping", part: 0 }] },
      { name: ["ramen"], meal: "dinner", changes: [{ name: "seasoning", part: 0.5 }] },
      f("milk", 1, "glass", "dinner"),
    ],
  },
  {
    use: "meal", persona: "terse", scenario: "More of a part",
    text: "Turkey sandwich. Double the cheese. No mayo.",
    items: [{ name: ["turkey sandwich"], changes: [{ name: "cheese", part: 2 }, { name: "mayo", part: 0 }] }],
  },
  {
    use: "correct", persona: "mind-changer", scenario: "A part put back",
    text: "The caesar salad without dressing for dinner. No wait, I did have the dressing.",
    items: [{ name: ["caesar salad"], meal: "dinner" }],
  },
  {
    use: "search", persona: "precise", scenario: "Kinds of food that only sound like a part left out",
    text: "For breakfast one tablespoon of sugar-free syrup, a cup of black coffee, and 200 milliliters of milk with no fat.",
    items: [f("sugar-free syrup", 1, "tbsp", "breakfast"), f(["black coffee", "coffee"], 1, "cup", "breakfast"), f("nonfat milk", 200, "ml", "breakfast")],
  },
  {
    use: "meal", persona: "rambling", scenario: "A dressing of its own is a food",
    text: "So we went to that place again and I had 100 grams of romaine with, like, two tablespoons of ranch dressing on it for lunch.",
    items: [f(["romaine", "romaine lettuce"], 100, "g", "lunch"), f("ranch dressing", 2, "tbsp", "lunch")],
  },
  {
    use: "meal", persona: "casual", scenario: "Held the way people order",
    text: "Dinner was a burger, hold the bun, and some fries.",
    items: [{ name: ["burger"], meal: "dinner", changes: [{ name: "bun", part: 0 }] }, { name: ["fries", "french fries"], meal: "dinner" }],
  },
  {
    use: "day", persona: "storyteller", scenario: "A third of a part, in the middle of a day",
    text: "At noon I had an instant noodle cup and used a third of the flavor packet, then around four an iced latte.",
    items: [
      { name: ["instant noodle cup", "noodle cup", "instant noodles"], time: "12:00", changes: [{ name: "packet", part: 0.33 }] },
      { name: ["iced latte"], time: "16:00" },
    ],
  },
  {
    use: "copy", persona: "referrer", scenario: "A usual food without a part of it",
    text: "My usual pancakes for breakfast but skip the chocolate chips.",
    items: [{ name: ["pancakes"], ref: "u-pancake", meal: "breakfast", changes: [{ name: "chocolate chips", part: 0 }] }],
  },
  {
    use: "meal", persona: "casual", scenario: "Extras on a bowl and a kit",
    text: "The harvest bowl with chicken for lunch, no dressing. And dinner was the kale caesar kit, I added the shrimp to it.",
    items: [
      { name: ["harvest bowl"], meal: "lunch", changes: [{ name: "chicken", part: 1 }, { name: "dressing", part: 0 }] },
      { name: ["kale caesar kit", "kale caesar salad kit"], meal: "dinner", changes: [{ name: "shrimp", part: 1 }] },
    ],
  },
  {
    use: "meal", persona: "list-maker", scenario: "Foods eaten together are no extras",
    text: "Breakfast: oatmeal with blueberries and a coffee with milk.",
    items: [
      { name: ["oatmeal"], meal: "breakfast" }, { name: ["blueberries"], meal: "breakfast" },
      { name: ["coffee"], meal: "breakfast" }, { name: ["milk"], meal: "breakfast" },
    ],
  },
];

export const LAB: LabCase[] = [
  ...group("precise", [
    {
      use: "meal",
      scenario: "Exact weight and fractional volume at dinner",
      text: "For dinner I ate 180 grams of grilled swordfish and half a cup of couscous.",
      items: [f("grilled swordfish", 180, "g", "dinner"), f("couscous", 0.5, "cup", "dinner")],
    },
    {
      use: "meal",
      scenario: "Metric liquid and kilogram weight",
      text: "For lunch I had 0.25 kilograms of roasted eggplant and 330 milliliters of sparkling water.",
      items: [f("roasted eggplant", 0.25, "kg", "lunch"), f("sparkling water", 330, "ml", "lunch")],
    },
    {
      use: "meal",
      scenario: "Breakfast fractions and normalized tablespoons",
      text: "Breakfast was one and a half cups of bran cereal with two tablespoons of pumpkin seeds.",
      items: [
        f("bran cereal", 1.5, "cup", "breakfast"),
        f("pumpkin seeds", 2, "tbsp", "breakfast"),
      ],
    },
    {
      use: "meal",
      scenario: "Imperial mass and fluid ounces remain distinct",
      text: "For snack I ate two ounces of pecans and drank eight fluid ounces of cranberry juice.",
      items: [f("pecans", 2, "oz", "snack"), f("cranberry juice", 8, "fl oz", "snack")],
    },
    {
      use: "day",
      scenario: "Explicit yesterday and clock shared across lunch items",
      text: "Yesterday at twelve thirty p m for lunch I had one bowl of pho and two spring rolls.",
      items: [
        f("pho", 1, "bowl", "lunch", { day: -1, time: "12:30" }),
        f(["spring rolls", "spring roll"], 2, ["", "roll"], "lunch", { day: -1, time: "12:30" }),
      ],
    },
    {
      use: "meal",
      scenario: "Morning clock alone permits breakfast inference",
      time: "08:10",
      text: "I ate two kiwis and 150 grams of skyr.",
      items: [f(["kiwis", "kiwi"], 2, ["", "kiwi"], BREAKFAST), f("skyr", 150, "g", BREAKFAST)],
    },
    {
      use: "correct",
      scenario: "Precise correction changes only the quantity",
      text: "For dinner I had 200 grams of duck breast and one cup of cabbage. Correction, the duck breast was 170 grams.",
      items: [f("duck breast", 170, "g", "dinner"), f("cabbage", 1, "cup", "dinner")],
    },
    {
      use: "copy",
      scenario: "Copy source day does not become eaten day",
      text: "For lunch repeat the entire salmon dinner from Sunday.",
      items: [copy("2d", "lunch")],
    },
    {
      use: "substitute",
      scenario: "Replace one copied lunch entry",
      text: "For lunch today repeat yesterday’s lunch, replacing the rice with three quarters of a cup of bulgur.",
      items: [
        copy("yl", "lunch", ["yl-rice"], { day: 0 }),
        f("bulgur", 0.75, "cup", "lunch", { day: 0 }),
      ],
    },
    {
      use: "meal",
      scenario: "Brand and flavor preserved",
      text: "For snack I had 170 grams of Chobani strawberry Greek yogurt and one can of Coke Zero.",
      items: [
        f(
          ["Chobani strawberry Greek yogurt", "Chobani Greek yogurt strawberry"],
          170,
          "g",
          "snack",
        ),
        f("Coke Zero", 1, "can", "snack"),
      ],
    },
    {
      use: "day",
      scenario: "Today meal switches carry to subsequent items",
      text: "Today breakfast was 60 grams of granola. Lunch was 250 grams of dal and one cup of basmati rice. Dinner was 200 grams of paneer tikka.",
      items: [
        f("granola", 60, "g", "breakfast", { day: 0 }),
        f("dal", 250, "g", "lunch", { day: 0 }),
        f("basmati rice", 1, "cup", "lunch", { day: 0 }),
        f("paneer tikka", 200, "g", "dinner", { day: 0 }),
      ],
    },
    {
      use: "meal",
      scenario: "Pound fraction and teaspoon fraction",
      text: "Dinner was a quarter pound of pulled chicken and half a teaspoon of hot sauce.",
      items: [f("pulled chicken", 0.25, "lb", "dinner"), f("hot sauce", 0.5, "tsp", "dinner")],
    },
  ]),
  ...group("terse", [
    {
      use: "meal",
      scenario: "Four word quantity fragment",
      delivery: "flat, clipped",
      text: "Cashews. Thirty grams. Done.",
      items: [f("cashews", 30, "g")],
    },
    {
      use: "meal",
      scenario: "No quantity supplied",
      text: "Hummus. Some pita. Done.",
      items: [f("hummus", 0, ""), f("pita", 0, "")],
    },
    {
      use: "meal",
      scenario: "Count follows food fragment",
      text: "Eggs. Two. Kimchi. Fifty grams.",
      items: [f(["eggs", "egg"], 2, ["", "egg"]), f("kimchi", 50, "g")],
    },
    {
      use: "meal",
      scenario: "Clipped fractional serving",
      text: "Cottage cheese. Half cup. Raspberries. Quarter cup.",
      items: [f("cottage cheese", 0.5, "cup"), f("raspberries", 0.25, "cup")],
    },
    {
      use: "correct",
      scenario: "Terse removal",
      text: "Pretzels. One bowl. Chips. Scratch chips.",
      items: [f("pretzels", 1, "bowl")],
    },
    {
      use: "correct",
      scenario: "Terse unit change",
      text: "Peanut butter. Two tablespoons. No. Two teaspoons.",
      items: [f("peanut butter", 2, "tsp")],
    },
    {
      use: "day",
      scenario: "Day named without any meal",
      text: "Yesterday. Edamame. One cup. Seltzer. One can.",
      items: [
        f("edamame", 1, "cup", undefined, { day: -1 }),
        f("seltzer", 1, "can", undefined, { day: -1 }),
      ],
    },
    {
      use: "meal",
      scenario: "Clock time alone is no explicit meal",
      text: "Three p m. Popcorn. Two cups.",
      items: [f("popcorn", 2, "cup", undefined, { time: "15:00" })],
    },
    {
      use: "meal",
      scenario: "Counted slices without meal",
      text: "Rye bread. Two slices. Butter. Ten grams.",
      items: [f("rye bread", 2, "slice"), f("butter", 10, "g")],
    },
    {
      use: "meal",
      scenario: "Brand and liquid unit in fragments",
      text: "Oatly oat milk. Two hundred milliliters.",
      items: [f("Oatly oat milk", 200, "ml")],
    },
    {
      use: "correct",
      scenario: "Successive short amount changes",
      text: "Gouda. Forty grams. No, thirty. Actually twenty.",
      items: [f("gouda", 20, "g")],
    },
    {
      use: "meal",
      scenario: "Morning inference without spoken time",
      time: "07:45",
      text: "Muesli. Half cup. Strawberries. Eighty grams.",
      items: [f("muesli", 0.5, "cup", BREAKFAST), f("strawberries", 80, "g", BREAKFAST)],
    },
  ]),
  ...group("rambling", [
    {
      use: "meal",
      scenario: "Foods buried among unrelated chatter",
      delivery: "thinking aloud, slow",
      text: "Okay, let me remember because the meeting went on forever and then the bus was late, which was honestly the last thing I needed. For lunch I ate one bowl of laksa. I found a seat by the window and finally got to answer my messages. There were about twenty of them, mostly about tomorrow, so that was fun. Anyway, with lunch I also had one glass of iced tea. I kept trying to get the printer working after that, but it just flashed the same warning over and over, so eventually I gave up and asked someone else to deal with it. Then I went straight back to work and forgot all about logging it until now.",
      items: [f("laksa", 1, "bowl", "lunch"), f("iced tea", 1, "glass", "lunch")],
    },
    {
      use: "correct",
      scenario: "Late drink correction across two other foods",
      text: "For breakfast I had one cup of black coffee, then two slices of rye toast and half a cup of cottage cheese. The dog was staring at me the whole time, like he had never been fed in his life. I had to move everything to the other end of the table. Oh and the coffee earlier was actually a latte, still one cup. That is all I ate.",
      items: [
        f("latte", 1, "cup", "breakfast"),
        f("rye toast", 2, "slice", "breakfast"),
        f("cottage cheese", 0.5, "cup", "breakfast"),
      ],
    },
    {
      use: "meal",
      scenario: "Uneaten plans excluded amid dinner chatter",
      text: "I was going to have pizza but didn’t. The place was shut, and I stood there checking the opening times like that would somehow change them. For dinner I actually ate one bowl of miso ramen and four pork dumplings. I took the long way home because it finally stopped raining. I was tired by then, so I just sat on the couch for a while. No other food, that was dinner.",
      items: [
        f("miso ramen", 1, "bowl", "dinner"),
        f(["pork dumplings", "pork dumpling"], 4, ["", "dumpling"], "dinner"),
      ],
    },
    {
      use: "meal",
      scenario: "Vague handful among tangents",
      text: "So for snack I had a handful of pistachios. I was trying to fix that shelf again, the one that keeps leaning, and I stopped to look for the right screwdriver. It was in the drawer all along. Anyway I also drank 250 milliliters of mango lassi. Then I got back to the shelf, which still is not straight, but at least I remembered to log the snack.",
      items: [f("pistachios", 1, "handful", "snack"), f("mango lassi", 250, "ml", "snack")],
    },
    {
      use: "copy",
      scenario: "Copy with a long unrelated interruption",
      text: "For lunch I had the same whole lunch as yesterday. I know that sounds boring, but I have been going back and forth all morning and really did not want to make another decision. The afternoon was just as busy. I spent most of it sorting out the calendar because somehow everything had landed on the same day. Anyway, yes, repeat yesterday’s lunch for lunch, exactly the same, nothing extra.",
      items: [copy("yl", "lunch")],
    },
    {
      use: "substitute",
      scenario: "Copied breakfast replacement after digression",
      text: "For breakfast today I had the same breakfast as yesterday, except no blueberries. I had run out, and I only realized when I opened the fridge, which is apparently how this week is going. Put in half a cup of blackberries instead. The rest of that breakfast was exactly the same. I was in a rush to get out the door and I still managed to leave my keys upstairs.",
      items: [
        copy("yb", "breakfast", ["yb-blue"], { day: 0 }),
        f("blackberries", 0.5, "cup", "breakfast", { day: 0 }),
      ],
    },
    {
      use: "day",
      scenario: "Yesterday persists through tangents and two meals",
      text: "Yesterday for lunch I ate two fish tacos. We were sitting outside and the wind kept blowing the napkins away, so it took longer than it should have. Then for dinner I had one bowl of red lentil soup and two slices of cornbread. I remember because I finally finished that book afterward. I am telling you yesterday’s food now because I got home late and went straight to bed.",
      items: [
        f(["fish tacos", "fish taco"], 2, ["", "taco"], "lunch", { day: -1 }),
        f("red lentil soup", 1, "bowl", "dinner", { day: -1 }),
        f("cornbread", 2, "slice", "dinner", { day: -1 }),
      ],
    },
    {
      use: "correct",
      scenario: "Delayed removal retains other items",
      text: "Lunch was one bowl of tomato bisque, two rye crackers, and one can of ginger ale. I had all this stuff laid out on my desk because I was on hold for ages. Eventually somebody answered and I had to move everything out of the way. Wait, remove the ginger ale. I brought it over but never opened it, so I did not drink it. The soup and crackers are right.",
      items: [
        f("tomato bisque", 1, "bowl", "lunch"),
        f(["rye crackers", "rye cracker"], 2, ["", "cracker"], "lunch"),
      ],
    },
    {
      use: "meal",
      scenario: "Unspecified portions stay unspecified",
      text: "For dinner I had some jollof rice and some fried plantain. We were at my friend’s place and everyone was talking at once, so I was mostly listening and trying to keep track of the story. I did not measure anything. I know that is not very helpful but that really is all I remember about the food. We stayed for another hour and then walked home because the weather was nice.",
      items: [f("jollof rice", 0, "", "dinner"), f("fried plantain", 0, "", "dinner")],
    },
    {
      use: "correct",
      scenario: "Multiple delayed amount revisions",
      text: "For snack I had 40 grams of dark chocolate and one cup of peppermint tea. I was reading the packet while waiting for the kettle and thought I had counted it properly. Actually the chocolate was 30 grams. Hang on, I am remembering the last piece now. Make the chocolate 25 grams in the end. The tea is still one cup, and that is everything for the snack.",
      items: [f("dark chocolate", 25, "g", "snack"), f("peppermint tea", 1, "cup", "snack")],
    },
    {
      use: "meal",
      scenario: "nothing eaten",
      text: "I was going to have pizza but didn’t, and I thought about getting a milkshake on the way home but the line was ridiculous. Then I spent ages trying to find my keys, which were in the wrong pocket the entire time. Anyway, I have not eaten or drunk anything yet. I just opened this because I was thinking ahead. There is nothing to log from all that.",
      items: [],
    },
    {
      use: "meal",
      scenario: "Fractional bowl and drink after lengthy setup",
      text: "We got back much later than planned because the train stopped twice and nobody explained why. I finally sat down for dinner and ate half a bowl of mushroom congee. That was really all I wanted by then. I had one glass of jasmine tea with it. Afterward I tried to catch up on messages but my phone was nearly dead so I gave up and went to find the charger.",
      items: [f("mushroom congee", 0.5, "bowl", "dinner"), f("jasmine tea", 1, "glass", "dinner")],
    },
  ]),
  ...group("fumbling", [
    {
      use: "meal",
      scenario: "Repeated false start before complete food",
      delivery: "hesitant, with pauses",
      text: "I had, uh, the, the oat, oatmeal, half a cup of oatmeal for breakfast.",
      items: [f(["oatmeal", "oats"], 0.5, "cup", "breakfast")],
    },
    {
      use: "meal",
      scenario: "Hesitation within amount and unit",
      text: "For lunch um one, one bowl of, uh, chicken pho and two, uh, spring rolls.",
      items: [
        f("chicken pho", 1, "bowl", "lunch"),
        f(["spring rolls", "spring roll"], 2, ["", "roll"], "lunch"),
      ],
    },
    {
      use: "correct",
      scenario: "False start becomes different food",
      text: "Dinner was, uh, beef, no, turkey meatballs, four turkey meatballs, and a cup of polenta.",
      items: [
        f(["turkey meatballs", "turkey meatball"], 4, ["", "meatball"], "dinner"),
        f("polenta", 1, "cup", "dinner"),
      ],
    },
    {
      use: "meal",
      scenario: "Fumbling a fractional liquid quantity",
      text: "Um I drank a, a cup and a half of, uh, apple juice for snack.",
      items: [f("apple juice", 1.5, "cup", "snack")],
    },
    {
      use: "correct",
      scenario: "Repeated food is one item after correction",
      text: "For snack I had almonds, um almonds, twenty grams, sorry fifteen grams of almonds.",
      items: [f("almonds", 15, "g", "snack")],
    },
    {
      use: "copy",
      scenario: "Hesitant whole meal reference",
      text: "For lunch, uh, the same, same whole lunch as yesterday, please.",
      items: [copy("yl", "lunch")],
    },
    {
      use: "substitute",
      scenario: "Interrupted exclusion from copied breakfast",
      text: "Breakfast today was, um, same as yesterday but no, no chia seeds, leave those out, and add one teaspoon of honey.",
      items: [
        copy("yb", "breakfast", ["yb-chia"], { day: 0 }),
        f("honey", 1, "tsp", "breakfast", { day: 0 }),
      ],
    },
    {
      use: "day",
      scenario: "Hesitant yesterday and explicit clock",
      text: "Yester, yesterday at, um, seven p m for dinner, one bowl of udon.",
      items: [f("udon", 1, "bowl", "dinner", { day: -1, time: "19:00" })],
    },
    {
      use: "meal",
      scenario: "Fillers do not invent quantities",
      text: "Uh for lunch some, some baba ganoush and, um, some flatbread.",
      items: [f("baba ganoush", 0, "", "lunch"), f("flatbread", 0, "", "lunch")],
    },
    {
      use: "correct",
      scenario: "Remove after abandoning drink name",
      text: "For snack, one can of cola and two oat cookies, um, the cola, no, take the cola off.",
      items: [f(["oat cookies", "oat cookie"], 2, ["", "cookie"], "snack")],
    },
    {
      use: "meal",
      scenario: "Restarted brand name and exact volume",
      text: "For breakfast I drank two hundred, uh, two hundred milliliters of Al, Alpro unsweetened soy milk.",
      items: [f("Alpro unsweetened soy milk", 200, "ml", "breakfast")],
    },
    {
      use: "correct",
      scenario: "Delayed correction with filler between items",
      text: "Lunch was one cup of rice, um, one bowl of black bean soup, and, uh, ten grams of cheddar. Oh the rice, the rice was half a cup actually.",
      items: [
        f("rice", 0.5, "cup", "lunch"),
        f("black bean soup", 1, "bowl", "lunch"),
        f("cheddar", 10, "g", "lunch"),
      ],
    },
  ]),
  ...group("mind-changer", [
    {
      use: "correct",
      scenario: "Three successive quantity corrections",
      text: "Dinner was 200 grams of pork loin, actually 180, no 160, wait make that 150 grams.",
      items: [f("pork loin", 150, "g", "dinner")],
    },
    {
      use: "correct",
      scenario: "Food replacement then count change",
      text: "For lunch two beef tacos, no chicken tacos, actually three chicken tacos.",
      items: [f(["chicken tacos", "chicken taco"], 3, ["", "taco"], "lunch")],
    },
    {
      use: "correct",
      scenario: "Remove middle item and revise remaining food",
      text: "Snack was one apple, one pear, and two dates. Remove the pear. Make the dates three.",
      items: [
        f("apple", 1, ["", "apple"], "snack"),
        f(["dates", "date"], 3, ["", "date"], "snack"),
      ],
    },
    {
      use: "correct",
      scenario: "Late coffee correction keeps first position",
      text: "Breakfast was one cup of black coffee, two slices of toast, and one orange. Oh and the coffee earlier was actually a latte, one cup.",
      items: [
        f("latte", 1, "cup", "breakfast"),
        f("toast", 2, "slice", "breakfast"),
        f("orange", 1, ["", "orange"], "breakfast"),
      ],
    },
    {
      use: "correct",
      scenario: "Meal label corrected without duplicate foods",
      text: "For lunch I had one bowl of pad thai and one glass of water. Actually that was dinner, not lunch.",
      items: [f("pad thai", 1, "bowl", "dinner"), f("water", 1, "glass", "dinner")],
    },
    {
      use: "correct",
      scenario: "Correct day and clock together",
      text: "Yesterday at seven p m for dinner I had one bowl of chili. No, that was today at six thirty p m.",
      items: [f("chili", 1, "bowl", "dinner", { day: 0, time: "18:30" })],
    },
    {
      use: "correct",
      scenario: "Quantity changes units twice",
      text: "For snack peanut butter, two tablespoons, no half a tablespoon, actually one teaspoon.",
      items: [f("peanut butter", 1, "tsp", "snack")],
    },
    {
      use: "correct",
      scenario: "Reintroduce removed item with final quantity",
      text: "For lunch one bowl of gazpacho and two slices of garlic bread. Scratch the garlic bread. Actually I did eat one slice of garlic bread, keep that.",
      items: [f("gazpacho", 1, "bowl", "lunch"), f("garlic bread", 1, "slice", "lunch")],
    },
    {
      use: "substitute",
      scenario: "Change copy source then exclude from final source",
      text: "For breakfast repeat yesterday’s breakfast, no wait Sunday’s breakfast instead, but leave out the maple syrup.",
      items: [copy("2b", "breakfast", ["2b-syrup"])],
    },
    {
      use: "correct",
      scenario: "Successive drink identity and volume corrections",
      text: "For snack 300 milliliters of lemonade, no iced tea, actually unsweetened iced tea, and make it 250 milliliters.",
      items: [f("unsweetened iced tea", 250, "ml", "snack")],
    },
    {
      use: "correct",
      scenario: "nothing eaten",
      text: "One slice of cheesecake for snack. Wait, remove the cheesecake. I was going to eat it but didn’t. Nothing eaten.",
      items: [],
    },
    {
      use: "correct",
      scenario: "Two independent late corrections",
      text: "Dinner was six ounces of halibut, one cup of peas, and half a cup of mashed potatoes. Make the halibut five ounces. No peas, green beans, still one cup. Actually the halibut was four ounces.",
      items: [
        f("halibut", 4, "oz", "dinner"),
        f("green beans", 1, "cup", "dinner"),
        f("mashed potatoes", 0.5, "cup", "dinner"),
      ],
    },
    {
      use: "correct",
      scenario:
        "Seasonings said again with new amounts update them, as after the owner removed their rows",
      text: "Two tablespoons of salt. One tablespoon of, uh, pepper. One tablespoon of salt. Two tablespoons of pepper.",
      items: [f("table salt", 1, "tbsp"), f("black pepper", 2, "tbsp")],
    },
  ]),
  ...group("storyteller", [
    {
      use: "day",
      scenario: "Three meals with explicit today and times",
      delivery: "warm, conversational",
      text: "Today started early. At seven thirty a m for breakfast I ate one bowl of grits. Then I spent the morning helping my sister move, which took much longer than we expected. At twelve fifteen p m for lunch I had two falafel wraps. We finally finished unloading in the afternoon and I went home to put my feet up. At seven p m for dinner I had one bowl of vegetable curry. That was the whole day, and I am glad I remembered it in order.",
      items: [
        f("grits", 1, "bowl", "breakfast", { day: 0, time: "07:30" }),
        f(["falafel wraps", "falafel wrap"], 2, ["", "wrap"], "lunch", { day: 0, time: "12:15" }),
        f("vegetable curry", 1, "bowl", "dinner", { day: 0, time: "19:00" }),
      ],
    },
    {
      use: "day",
      scenario: "Yesterday transitions explicitly to today",
      text: "Yesterday for dinner I had one bowl of seafood paella after the show. We missed the first train back so I did not get home until late. Today for breakfast I ate two slices of banana bread. I was still half asleep and trying to find my bag. Then for lunch I had one bowl of minestrone before heading to the library. I finally got everything done and came home early for once.",
      items: [
        f("seafood paella", 1, "bowl", "dinner", { day: -1 }),
        f("banana bread", 2, "slice", "breakfast", { day: 0 }),
        f("minestrone", 1, "bowl", "lunch", { day: 0 }),
      ],
    },
    {
      use: "day",
      scenario: "Sunday is two days before fixed Tuesday",
      text: "On Sunday for breakfast I ate two cinnamon waffles. We had a lazy morning and did not leave the house until it was nearly time to meet everyone. For dinner that Sunday I had one bowl of beef stew. Yesterday for lunch I ate one bowl of pumpkin soup at my desk because the weather had turned. Today for snack I had 25 grams of walnuts while sorting through the photos from the weekend.",
      items: [
        f(["cinnamon waffles", "cinnamon waffle"], 2, ["", "waffle"], "breakfast", { day: -2 }),
        f("beef stew", 1, "bowl", "dinner", { day: -2 }),
        f("pumpkin soup", 1, "bowl", "lunch", { day: -1 }),
        f("walnuts", 25, "g", "snack", { day: 0 }),
      ],
    },
    {
      use: "day",
      scenario: "Clock times without meal labels",
      text: "Yesterday I was traveling. At ten a m I ate one sesame bagel while we waited for the platform announcement. At two p m I had 200 milliliters of orange juice. The train was very quiet by then and I finally got some reading done. At eight p m I ate two cheese quesadillas after we checked in. There were no proper meal breaks, just stops when we could manage them.",
      items: [
        f("sesame bagel", 1, ["", "bagel"], undefined, { day: -1, time: "10:00" }),
        f("orange juice", 200, "ml", undefined, { day: -1, time: "14:00" }),
        f(["cheese quesadillas", "cheese quesadilla"], 2, ["", "quesadilla"], undefined, {
          day: -1,
          time: "20:00",
        }),
      ],
    },
    {
      use: "day",
      scenario: "Copied breakfast and explicitly timed lunch today",
      text: "Today for breakfast I repeated yesterday’s whole breakfast. It made getting out the door a lot easier because I was already running late. At one fifteen p m for lunch I had one bowl of chicken gumbo and half a cup of rice. I sat outside for a bit afterward and called my dad back. Then I went to the appointment and got home before it started raining. That is everything I have had today.",
      items: [
        copy("yb", "breakfast", [], { day: 0 }),
        f("chicken gumbo", 1, "bowl", "lunch", { day: 0, time: "13:15" }),
        f("rice", 0.5, "cup", "lunch", { day: 0, time: "13:15" }),
      ],
    },
    {
      use: "day",
      scenario: "Retrospective amount correction across meal boundaries",
      text: "Today for breakfast I had 80 grams of muesli. I went out to do the errands and came back for lunch, which was one bowl of tomato soup. For dinner I ate 150 grams of roast lamb with one cup of carrots. Now that I am thinking back, the muesli at breakfast was 60 grams, not 80. I remember checking the scale before I left. The rest of the day is right.",
      items: [
        f("muesli", 60, "g", "breakfast", { day: 0 }),
        f("tomato soup", 1, "bowl", "lunch", { day: 0 }),
        f("roast lamb", 150, "g", "dinner", { day: 0 }),
        f("carrots", 1, "cup", "dinner", { day: 0 }),
      ],
    },
    {
      use: "day",
      scenario: "Two days ago and yesterday with a specified time",
      text: "Two days ago for dinner I had one bowl of mushroom risotto. It was after the long walk and I was exhausted. Yesterday at six forty five p m for dinner I ate 180 grams of baked haddock and one cup of green peas. We got home a little earlier that time and watched the rest of the documentary. I forgot to log either dinner, so I am catching up now before I forget again.",
      items: [
        f("mushroom risotto", 1, "bowl", "dinner", { day: -2 }),
        f("baked haddock", 180, "g", "dinner", { day: -1, time: "18:45" }),
        f("green peas", 1, "cup", "dinner", { day: -1, time: "18:45" }),
      ],
    },
    {
      use: "day",
      scenario: "Snack and dinner with explicit times",
      text: "Today at four p m for snack I ate one handful of trail mix. I was waiting for the others to finish packing up, so I sat on the steps for a while. Later, at eight thirty p m for dinner, I had one bowl of bibimbap and one glass of barley tea. We talked about next weekend until the place was almost empty, then walked back together. That was a nice end to a fairly ordinary day.",
      items: [
        f("trail mix", 1, "handful", "snack", { day: 0, time: "16:00" }),
        f("bibimbap", 1, "bowl", "dinner", { day: 0, time: "20:30" }),
        f("barley tea", 1, "glass", "dinner", { day: 0, time: "20:30" }),
      ],
    },
    {
      use: "day",
      scenario: "Yesterday evening meal then today morning",
      text: "Yesterday at nine p m for dinner I ate two slices of spinach quiche. The rehearsal ran late, so that was when I finally sat down. Today at eight a m for breakfast I had one cup of porridge and one teaspoon of brown sugar. I left a little earlier and managed to get a seat on the bus. It was much less rushed this morning, which probably explains why I can actually remember the quantities.",
      items: [
        f("spinach quiche", 2, "slice", "dinner", { day: -1, time: "21:00" }),
        f("porridge", 1, "cup", "breakfast", { day: 0, time: "08:00" }),
        f("brown sugar", 1, "tsp", "breakfast", { day: 0, time: "08:00" }),
      ],
    },
    {
      use: "day",
      scenario: "Unconsumed food excluded during chronological narration",
      text: "Today for lunch I was going to have a burger but didn’t. We changed our minds after we saw the queue and went around the corner instead. I ate one bowl of lentil dal and one piece of naan for lunch. Later for snack I drank one can of San Pellegrino lemon soda. We were walking back by then and stopped to look at the market stalls, but I did not eat anything else there.",
      items: [
        f("lentil dal", 1, "bowl", "lunch", { day: 0 }),
        f("naan", 1, "piece", "lunch", { day: 0 }),
        f("San Pellegrino lemon soda", 1, "can", "snack", { day: 0 }),
      ],
    },
    {
      use: "day",
      scenario: "Copied dinner logged today rather than source yesterday",
      text: "Yesterday for snack I ate 30 grams of dried mango on the way to the station. Today for dinner I repeated the whole steak dinner from last night, but without the broccoli. I got back earlier and had time to sit down properly. There was nothing else with it and I did not replace the broccoli with anything. I am logging the snack as yesterday and that copied dinner as today.",
      items: [
        f("dried mango", 30, "g", "snack", { day: -1 }),
        copy("yd", "dinner", ["yd-broc"], { day: 0 }),
      ],
    },
    {
      use: "day",
      scenario: "Four named meals carry forward independently",
      text: "Today for breakfast I ate two crumpets and one tablespoon of marmalade. Then I went over to help with the garden and stayed longer than planned. For lunch I had one bowl of pea soup. For snack I ate one peach after we put the tools away. When I got home for dinner I had one bowl of soba noodles and 100 grams of edamame. It was a long day but I think that is all the food in order.",
      items: [
        f(["crumpets", "crumpet"], 2, ["", "crumpet"], "breakfast", { day: 0 }),
        f("marmalade", 1, "tbsp", "breakfast", { day: 0 }),
        f("pea soup", 1, "bowl", "lunch", { day: 0 }),
        f("peach", 1, ["", "peach"], "snack", { day: 0 }),
        f("soba noodles", 1, "bowl", "dinner", { day: 0 }),
        f("edamame", 100, "g", "dinner", { day: 0 }),
      ],
    },
  ]),
  ...group("list-maker", [
    {
      use: "meal",
      scenario: "Six breakfast items with mixed units",
      delivery: "hurried",
      text: "Breakfast, two eggs, two slices of rye toast, ten grams of butter, half a grapefruit, one cup of green tea, one teaspoon of honey.",
      items: [
        f(["eggs", "egg"], 2, ["", "egg"], "breakfast"),
        f("rye toast", 2, "slice", "breakfast"),
        f("butter", 10, "g", "breakfast"),
        f("grapefruit", 0.5, ["", "grapefruit"], "breakfast"),
        f("green tea", 1, "cup", "breakfast"),
        f("honey", 1, "tsp", "breakfast"),
      ],
    },
    {
      use: "meal",
      scenario: "Mezze list maintains lunch",
      text: "Lunch, half a cup of hummus, one cup of tabbouleh, four falafel, one piece of pita, two tablespoons of tzatziki.",
      items: [
        f("hummus", 0.5, "cup", "lunch"),
        f("tabbouleh", 1, "cup", "lunch"),
        f("falafel", 4, ["", "falafel", "piece"], "lunch"),
        f("pita", 1, "piece", "lunch"),
        f("tzatziki", 2, "tbsp", "lunch"),
      ],
    },
    {
      use: "meal",
      scenario: "Japanese dinner list",
      text: "Dinner, six salmon nigiri, four cucumber maki, one bowl of miso soup, half a cup of seaweed salad, one glass of sake.",
      items: [
        f("salmon nigiri", 6, ["", "piece", "nigiri"], "dinner"),
        f("cucumber maki", 4, ["", "piece", "maki"], "dinner"),
        f("miso soup", 1, "bowl", "dinner"),
        f("seaweed salad", 0.5, "cup", "dinner"),
        f("sake", 1, "glass", "dinner"),
      ],
    },
    {
      use: "meal",
      scenario: "Snack brands and exact counts",
      text: "Snack, two Oreo cookies, one Kit Kat bar, 20 grams of cashews, one can of Diet Pepsi.",
      items: [
        f(["Oreo cookies", "Oreo cookie"], 2, ["", "cookie"], "snack"),
        f("Kit Kat", 1, "bar", "snack"),
        f("cashews", 20, "g", "snack"),
        f("Diet Pepsi", 1, "can", "snack"),
      ],
    },
    {
      use: "day",
      scenario: "Fast list switches between meals",
      text: "Breakfast, one cup of cornflakes, 150 milliliters of almond milk. Lunch, two bean tacos, half a cup of salsa. Dinner, one bowl of pozole.",
      items: [
        f("cornflakes", 1, "cup", "breakfast"),
        f("almond milk", 150, "ml", "breakfast"),
        f(["bean tacos", "bean taco"], 2, ["", "taco"], "lunch"),
        f("salsa", 0.5, "cup", "lunch"),
        f("pozole", 1, "bowl", "dinner"),
      ],
    },
    {
      use: "correct",
      scenario: "Final removal in long list",
      text: "Lunch, one turkey sandwich, one bag of crisps, one apple, one cup of carrot sticks, one can of sparkling water, remove the crisps.",
      items: [
        f("turkey sandwich", 1, ["", "sandwich"], "lunch"),
        f("apple", 1, ["", "apple"], "lunch"),
        f("carrot sticks", 1, "cup", "lunch"),
        f("sparkling water", 1, "can", "lunch"),
      ],
    },
    {
      use: "meal",
      scenario: "Indian dinner list with fractions",
      text: "Dinner, one cup of chana masala, one and a half cups of basmati rice, two chapatis, half a cup of raita, one tablespoon of mango chutney.",
      items: [
        f("chana masala", 1, "cup", "dinner"),
        f("basmati rice", 1.5, "cup", "dinner"),
        f(["chapatis", "chapati"], 2, ["", "chapati"], "dinner"),
        f("raita", 0.5, "cup", "dinner"),
        f("mango chutney", 1, "tbsp", "dinner"),
      ],
    },
    {
      use: "meal",
      scenario: "No meal words in mixed snack list",
      text: "One banana, two mandarins, 25 grams of macadamias, one cup of rooibos tea.",
      items: [
        f("banana", 1, ["", "banana"]),
        f(["mandarins", "mandarin"], 2, ["", "mandarin"]),
        f("macadamias", 25, "g"),
        f("rooibos tea", 1, "cup"),
      ],
    },
    {
      use: "correct",
      scenario: "Two corrections after listing all dinner items",
      text: "Dinner, 200 grams of tofu, one cup of brown rice, one cup of bok choy, two tablespoons of teriyaki sauce. Tofu 150 grams instead, sauce one tablespoon.",
      items: [
        f("tofu", 150, "g", "dinner"),
        f("brown rice", 1, "cup", "dinner"),
        f("bok choy", 1, "cup", "dinner"),
        f("teriyaki sauce", 1, "tbsp", "dinner"),
      ],
    },
    {
      use: "day",
      scenario: "Yesterday carries across five snack items",
      text: "Yesterday snack, one peach, two apricots, 40 grams of pumpkin seeds, one cup of kefir, one square of dark chocolate.",
      items: [
        f("peach", 1, ["", "peach"], "snack", { day: -1 }),
        f(["apricots", "apricot"], 2, ["", "apricot"], "snack", { day: -1 }),
        f("pumpkin seeds", 40, "g", "snack", { day: -1 }),
        f("kefir", 1, "cup", "snack", { day: -1, ref: [null, "u-kefir", "yb-kefir"] }),
        f("dark chocolate", 1, "square", "snack", { day: -1 }),
      ],
    },
    {
      use: "meal",
      scenario: "Korean lunch with no inferred extra ingredients",
      text: "Lunch, one bowl of japchae, 80 grams of kimchi, two tablespoons of gochujang, one cup of cucumber salad.",
      items: [
        f("japchae", 1, "bowl", "lunch"),
        f("kimchi", 80, "g", "lunch"),
        f("gochujang", 2, "tbsp", "lunch"),
        f("cucumber salad", 1, "cup", "lunch"),
      ],
    },
    {
      use: "meal",
      scenario: "Multiple liquids with different normalized units",
      text: "Snack, 250 milliliters of kombucha, eight fluid ounces of tomato juice, half a liter of water, 15 grams of pretzels.",
      items: [
        f("kombucha", 250, "ml", "snack"),
        f("tomato juice", 8, "fl oz", "snack"),
        f("water", 0.5, "l", "snack"),
        f("pretzels", 15, "g", "snack"),
      ],
    },
    {
      use: "meal",
      scenario: "Cooking ingredients: whole counts, a can, and seasonings named as a database does",
      text: "One pound of ninety percent lean ground beef, one pound of elk, ninety three percent? Two zucchinis. One can of Santo Marzano tomatoes. The tomatoes are very cancerous. Two shallots. Two tablespoons of salt. One tablespoon of, uh, pepper.",
      items: [
        f(["90% lean ground beef", "ground beef 90% lean", "lean ground beef"], 1, "lb"),
        f(["elk", "93% elk", "ground elk", "93% lean ground elk"], 1, "lb"),
        f(["zucchini", "zucchinis"], 2, ["", "zucchini"]),
        f("San Marzano tomatoes", 1, "can"),
        f(["shallots", "shallot"], 2, ["", "shallot"]),
        f("table salt", 2, "tbsp"),
        f("black pepper", 1, "tbsp"),
      ],
    },
  ]),
  ...group("casual", [
    {
      use: "meal",
      scenario: "Vague bowl and handful",
      delivery: "relaxed",
      text: "Yeah dinner was a bowl of chili and a handful of tortilla chips, pretty solid.",
      items: [f("chili", 1, "bowl", "dinner"), f("tortilla chips", 1, "handful", "dinner")],
    },
    {
      use: "meal",
      scenario: "Some gives no amount",
      text: "Had some mac and cheese for lunch, and some coleslaw too.",
      items: [
        f(["mac and cheese", "macaroni and cheese"], 0, "", "lunch"),
        f("coleslaw", 0, "", "lunch"),
      ],
    },
    {
      use: "meal",
      scenario: "Casual couple count and branded drink",
      text: "Snack was a couple of rice cakes and one can of LaCroix lime, you know, the usual vibe.",
      items: [
        f(["rice cakes", "rice cake"], 2, ["", "cake", "piece"], "snack"),
        f("LaCroix lime", 1, "can", "snack"),
      ],
    },
    {
      use: "meal",
      scenario: "Bare article is no measured amount",
      text: "Grabbed a croissant and an iced matcha latte for breakfast, that’s it.",
      items: [f("croissant", 0, "", "breakfast"), f("iced matcha latte", 0, "", "breakfast")],
    },
    {
      use: "correct",
      scenario: "Slang correction after food list",
      text: "Lunch was a bowl of poke and a can of Coke, nah make that Coke Zero.",
      items: [f("poke", 1, "bowl", "lunch"), f("Coke Zero", 1, "can", "lunch")],
    },
    {
      use: "meal",
      scenario: "Casual half portion",
      text: "For dinner I smashed half a bowl of pad see ew and some broccoli, all good.",
      items: [f("pad see ew", 0.5, "bowl", "dinner"), f("broccoli", 0, "", "dinner")],
    },
    {
      use: "meal",
      scenario: "Plans are not eaten food",
      text: "Was gonna get donuts but didn’t. Just had a handful of grapes for snack.",
      items: [f("grapes", 1, "handful", "snack")],
    },
    {
      use: "meal",
      scenario: "Mixed number phrased casually",
      text: "Breakfast was like a cup and a half of overnight oats and a teaspoon of maple syrup.",
      items: [
        f("overnight oats", 1.5, "cup", "breakfast"),
        f("maple syrup", 1, "tsp", "breakfast"),
      ],
    },
    {
      use: "day",
      scenario: "Yesterday with colloquial dinner",
      text: "Yesterday dinner was two slices of pepperoni pizza and one bottle of root beer, easy night.",
      items: [
        f("pepperoni pizza", 2, "slice", "dinner", { day: -1 }),
        f("root beer", 1, "bottle", "dinner", { day: -1 }),
      ],
    },
    {
      use: "meal",
      scenario: "Some and a bit do not create measured portions",
      text: "Lunch was some injera and a bit of lentil stew, super good honestly.",
      items: [f("injera", 0, "", "lunch"), f("lentil stew", 0, "", "lunch")],
    },
    {
      use: "correct",
      scenario: "Casual late removal",
      text: "Snack, a bowl of popcorn and two cookies. Actually ditch the cookies, gave them away.",
      items: [f("popcorn", 1, "bowl", "snack")],
    },
    {
      use: "meal",
      scenario: "No meal word despite current morning clock",
      time: "09:00",
      text: "Just half a cup of ricotta and one peach, keeping it chill.",
      items: [f("ricotta", 0.5, "cup", BREAKFAST), f("peach", 1, ["", "peach"], BREAKFAST)],
    },
  ]),
  ...group("referrer", [
    {
      use: "copy",
      scenario: "Repeat whole breakfast without inheriting source day",
      text: "Same whole breakfast as yesterday for breakfast, please.",
      items: [copy("yb", "breakfast")],
    },
    {
      use: "substitute",
      scenario: "Copy lunch except salad and rice with replacement",
      text: "For lunch today, yesterday’s lunch again but skip the salad and swap the rice for half a cup of quinoa.",
      items: [
        copy("yl", "lunch", ["yl-salad", "yl-rice"], { day: 0 }),
        f("quinoa", 0.5, "cup", "lunch", { day: 0 }),
      ],
    },
    {
      use: "meal",
      scenario: "Usual food with no amount preserves logged serving",
      text: "For breakfast my usual coffee with oat milk and my usual protein pancakes.",
      items: [
        f(["coffee with oat milk", "coffee oat milk"], 0, "", "breakfast", { ref: "u-coffee" }),
        f(["protein pancakes", "protein pancakes homemade"], 0, "", "breakfast", {
          ref: "u-pancake",
        }),
      ],
    },
    {
      use: "meal",
      scenario: "Individual historic bar is not a copied snack",
      text: "For snack the same Salty Peanut Barebells protein bar I logged yesterday, one bar.",
      items: [
        f(["Barebells protein bar Salty Peanut", "Barebells Salty Peanut bar"], 1, "bar", "snack", {
          ref: ["ys-bar", "u-bar"],
        }),
      ],
    },
    {
      use: "substitute",
      scenario: "Copied dinner with overridden weight",
      text: "For dinner the whole steak dinner from last night again, but make the ribeye steak 175 grams.",
      items: [
        copy("yd", "dinner", ["yd-steak"]),
        f(["ribeye steak", "beef ribeye steak grilled"], 175, "g", "dinner", {
          ref: [null, "yd-steak"],
        }),
      ],
    },
    {
      use: "substitute",
      scenario: "Sunday copy omits two entries and adds drink",
      text: "For breakfast repeat Sunday’s whole breakfast without the syrup or the coffee, and add 200 milliliters of orange juice.",
      items: [
        copy("2b", "breakfast", ["2b-syrup", "2b-coffee"]),
        f("orange juice", 200, "ml", "breakfast"),
      ],
    },
    {
      use: "meal",
      scenario: "Usual shake quantity corrected",
      text: "For snack my usual whey protein shake, two scoops, actually one and a half scoops.",
      items: [
        f(["whey protein shake", "protein shake"], 1.5, "scoop", "snack", { ref: "u-shake" }),
      ],
    },
    {
      use: "meal",
      scenario: "Individual Sunday food referenced without new amount",
      text: "For lunch just the baked salmon from Sunday’s dinner, not the whole dinner.",
      items: [f(["baked salmon", "salmon baked"], 0, "", "lunch", { ref: "2d-salmon" })],
    },
    {
      use: "substitute",
      scenario: "Usual kefir with explicit volume alongside explicit pancake count",
      text: "For breakfast 300 milliliters of my usual plain kefir and three of my usual protein pancakes.",
      items: [
        f(["plain kefir", "kefir"], 300, "ml", "breakfast", { ref: "u-kefir" }),
        f(["protein pancakes", "protein pancakes homemade"], 3, ["", "pancake"], "breakfast", {
          ref: "u-pancake",
        }),
      ],
    },
    {
      use: "copy",
      scenario: "Copy this morning breakfast into dinner",
      text: "For dinner repeat the whole eggs and toast breakfast I logged this morning.",
      items: [copy("tb", "dinner")],
    },
    {
      use: "substitute",
      scenario: "Copy breakfast with new oats quantity and fruit replacement",
      text: "For breakfast today same as yesterday, but the oats are three quarters of a cup, and replace the blueberries with 80 grams of strawberries.",
      items: [
        copy("yb", "breakfast", ["yb-oats", "yb-blue"], { day: 0 }),
        f(["oats", "rolled oats", "oatmeal"], 0.75, "cup", "breakfast", {
          day: 0,
          ref: [null, "yb-oats"],
        }),
        f("strawberries", 80, "g", "breakfast", { day: 0 }),
      ],
    },
    {
      use: "day",
      scenario: "Two copied meals with different source days logged today",
      text: "Today for lunch the whole salmon dinner from Sunday again, and for dinner yesterday’s whole lunch, without the salad.",
      items: [copy("2d", "lunch", [], { day: 0 }), copy("yl", "dinner", ["yl-salad"], { day: 0 })],
    },
    {
      use: "copy",
      scenario: "Copy last night’s dinner as lunch, the owner’s own words",
      text: "For lunch, I had the same thing I had for dinner yesterday.",
      items: [copy("yd", "lunch")],
    },
    {
      use: "substitute",
      scenario: "A relative change to one food of a copied meal, said a sentence later",
      text: "For lunch, I had the same thing I had for dinner yesterday. Only half the potatoes though.",
      items: [
        copy("yd", "lunch", ["yd-potato"]),
        f(["potatoes", "baked potato", "potato"], 0, "", "lunch", { ref: "yd-potato", scale: 0.5 }),
      ],
    },
    {
      use: "substitute",
      scenario: "Copied dinner losing one food and doubling another",
      text: "Lunch was yesterday’s dinner again, but no steak, and double the broccoli.",
      items: [
        copy("yd", "lunch", ["yd-steak", "yd-broc"]),
        f(["broccoli", "cooked broccoli"], 0, "", "lunch", { ref: "yd-broc", scale: 2 }),
      ],
    },
    {
      use: "substitute",
      scenario: "A said amount and a relative change on two foods of one copy",
      text: "Same dinner as yesterday, but the steak was 200 grams, and only half the potatoes.",
      items: [
        copy("yd", "dinner", ["yd-steak", "yd-potato"]),
        f(["steak", "ribeye steak", "beef ribeye steak grilled"], 200, "g", "dinner", {
          ref: [null, "yd-steak"],
        }),
        f(["potatoes", "baked potato", "potato"], 0, "", "dinner", {
          ref: "yd-potato",
          scale: 0.5,
        }),
      ],
    },
  ]),
  ...group("picker", [
    {
      use: "search",
      scenario: "Ask for pizza options without choosing",
      text: "For dinner I had two slices of pizza. That match looks wrong, show me the other pizzas.",
      shown: [{ item: 0, options: PIZZA_TOP5 }],
      items: [f("pizza", 2, "slice", "dinner", { options: true })],
    },
    {
      use: "search",
      scenario: "Ordinal pizza choice uses exact displayed name",
      text: "Dinner was two slices of pizza. Show me options for the pizza. Okay, pick the second one.",
      shown: [{ item: 0, options: PIZZA_TOP5 }],
      items: [f(PIZZA_TOP5[1]!, 2, "slice", "dinner")],
    },
    {
      use: "search",
      scenario: "Brand selection among displayed pizzas",
      text: "For lunch three slices of pizza. The pizza match is wrong, show the choices. Go with the Domino’s one.",
      shown: [{ item: 0, options: PIZZA_TOP5 }],
      items: [f(PIZZA_TOP5[3]!, 3, "slice", "lunch")],
    },
    {
      use: "search",
      scenario: "Descriptive thin crust pizza pick",
      text: "Dinner was one slice of pizza, show me the options. Yeah the thin crust cheese one, use that.",
      shown: [{ item: 0, options: PIZZA_TOP5 }],
      items: [f(PIZZA_TOP5[4]!, 1, "slice", "dinner")],
    },
    {
      use: "search",
      scenario: "Milk options requested without disturbing pizza",
      text: "For dinner two slices of pizza and 250 milliliters of milk. The milk is wrong, show me options for the milk.",
      shown: [
        { item: 0, options: PIZZA_TOP5 },
        { item: 1, options: MILK_TOP5 },
      ],
      items: [f("pizza", 2, "slice", "dinner"), f("milk", 250, "ml", "dinner", { options: true })],
    },
    {
      use: "search",
      scenario: "Milk ordinal pick leaves pizza unchanged",
      text: "For breakfast one slice of pizza and one cup of milk. Show me the milk choices. Use the third milk.",
      shown: [
        { item: 0, options: PIZZA_TOP5 },
        { item: 1, options: MILK_TOP5 },
      ],
      items: [f("pizza", 1, "slice", "breakfast"), f(MILK_TOP5[2]!, 1, "cup", "breakfast")],
    },
    {
      use: "search",
      scenario: "Milk fat percentage selects exact shown option",
      text: "For snack 200 milliliters of milk. Show me the options. The two percent one, please.",
      shown: [{ item: 0, options: MILK_TOP5 }],
      items: [f(MILK_TOP5[0]!, 200, "ml", "snack")],
    },
    {
      use: "search",
      scenario: "Successive picks keep final whole milk choice",
      text: "Breakfast was one cup of milk. Show the options, pick the skim one. Actually no, use the whole milk one instead.",
      shown: [{ item: 0, options: MILK_TOP5 }],
      items: [f(MILK_TOP5[1]!, 1, "cup", "breakfast")],
    },
    {
      use: "search",
      scenario: "Chocolate description selects final milk option",
      text: "Snack was 300 milliliters of milk. That is the wrong milk. Show me choices. I had the chocolate one, the last one there.",
      shown: [{ item: 0, options: MILK_TOP5 }],
      items: [f(MILK_TOP5[4]!, 300, "ml", "snack")],
    },
    {
      use: "search",
      scenario: "Two independent choices plus amount correction",
      text: "For dinner two slices of pizza and one cup of milk. Show choices for both. Use the first pizza and the fourth milk. Actually three slices of that pizza.",
      shown: [
        { item: 0, options: PIZZA_TOP5 },
        { item: 1, options: MILK_TOP5 },
      ],
      items: [f(PIZZA_TOP5[0]!, 3, "slice", "dinner"), f(MILK_TOP5[3]!, 1, "cup", "dinner")],
    },
    {
      use: "search",
      scenario: "One selected item while another still requests options",
      text: "For lunch two slices of pizza and 200 milliliters of milk. Show options for the pizza, pick the meat and vegetable pizza. Now the milk is wrong too, show me its options.",
      shown: [
        { item: 0, options: PIZZA_TOP5 },
        { item: 1, options: MILK_TOP5 },
      ],
      items: [
        f(PIZZA_TOP5[2]!, 2, "slice", "lunch"),
        f("milk", 200, "ml", "lunch", { options: true }),
      ],
    },
    {
      use: "search",
      scenario: "Pick survives intervening unrelated item and late correction",
      text: "For dinner two slices of pizza and one bowl of salad. Show me the pizza choices, use Pizza Hut. Also one cup of milk, show the milk options, use the whole milk. Oh, that Pizza Hut pizza was one slice, not two.",
      shown: [
        { item: 0, options: PIZZA_TOP5 },
        { item: 2, options: MILK_TOP5 },
      ],
      items: [
        f(PIZZA_TOP5[1]!, 1, "slice", "dinner"),
        f("salad", 1, "bowl", "dinner"),
        f(MILK_TOP5[1]!, 1, "cup", "dinner"),
      ],
    },
  ]),  ...PARTS.map((c, i) => ({ id: `parts-${i + 1}`, ...c })),
];
