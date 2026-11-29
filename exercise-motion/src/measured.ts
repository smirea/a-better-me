import type { Muscle } from "./muscles";

/**
 * How hard a muscle group works in an exercise according to electromyography, read across the studies that measured
 * it: the one or two muscles that lead, the ones every study finds clearly working, the ones that tick over, and
 * the ones that stay quiet.
 */
export type Tier = "prime" | "synergist" | "moderate" | "quiet";
export const TIERS: Tier[] = ["prime", "synergist", "moderate", "quiet"];

export interface MeasuredMuscle {
  tier: Tier;
  /**
   * Lowest and highest study value while lifting, as a percentage of a maximal voluntary contraction. Studies
   * normalise differently, so the same muscle in the same lift ranges two- to four-fold: a range to sit near, not
   * a number to match.
   */
  lifting: [number, number];
  /** Activity while lowering as a share of activity while lifting, where a study split the two. */
  lowering?: [number, number];
  sources: (keyof typeof SOURCES)[];
  /** What makes the figure weaker than it looks: one study, another lift's data, one head of the group. */
  caveat?: string;
  /**
   * The studies measured one head that does a different job from the rest of the group (adductor longus, not the
   * adductor magnus that extends the hip; the triceps' long head, which also pulls the arm down). Kept for the
   * record and left out of the scoring.
   */
  oneHead?: true;
}

export interface MeasuredExercise {
  /** What the studies loaded, to set against the load the model is run at. */
  load: string;
  muscles: Partial<Record<Muscle, MeasuredMuscle>>;
}

export const SOURCES = {
  park2022: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9602963",
  swinton2012: "https://ojs.ub.uni-konstanz.de/cpa/article/view/5378/4946",
  contreras2015: "https://pubmed.ncbi.nlm.nih.gov/26214739/",
  yavuz2017: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5435978",
  straub2024: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10987311",
  martinFuentes2020LegPress: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7369968",
  stien2021: "https://www.jssm.org/jssm-20-56.xml-Fulltext",
  freeman2006: "https://pubmed.ncbi.nlm.nih.gov/16540847/",
  kowalski2021: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9121296",
  kang2014: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4085219",
  gioftsos2016: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4968519",
  mccurdy2025: "https://journal.iusca.org/index.php/Journal/article/download/370/482/4963",
  martinFuentes2020Deadlift: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7046193",
  signorile2002: "https://pubmed.ncbi.nlm.nih.gov/12423182/",
  edelburg2017: "https://minds.wisconsin.edu/bitstream/handle/1793/76924/Edelburg_Holly_Thesis.pdf",
  buonsenso2025: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12452428",
  lehman2004: "https://pmc.ncbi.nlm.nih.gov/articles/PMC449729",
  coratella2023Curl: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10054060",
  coratella2020Raise: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819",
  campos2020: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7706677",
  rodriguezRidao2020: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505",
  schwanbeck2009: "https://pubmed.ncbi.nlm.nih.gov/19855308/",
  lusk2010: "https://pubmed.ncbi.nlm.nih.gov/20543740/",
  saeterbakken2021: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8296276",
  wojdala2020: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7589754",
  aguileraCastells2019: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6709890",
  muyor2022: "https://www.mdpi.com/2076-3417/12/21/11138",
  reinold2004: "https://www.jospt.org/doi/10.2519/jospt.2004.34.7.385",
  muyor2023: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10203828",
  coratella2022: "https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2022.825880/full",
  botton2013: "https://lida.sport-iat.de/ta/Record/4029334",
  sundstrup2012: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3414069",
} as const;

/**
 * Muyor et al. (2022): 20 active adults, eight reps at 30% of body mass (about 22 kg) with a bar on a high pulley,
 * standing upright, the bar swept from earlobe height to the navel, at shoulder width and at one and a half times it.
 * Levels are the whole rep, read off the paper's Figure 2 for the two grip widths; lowering over lifting is from
 * its Tables 3 and 4, which give microvolts by phase.
 */
const STRAIGHT_ARM_PULLDOWN = (attachment: string): MeasuredExercise => ({
  load: `30% of body mass, about 22 kg, on a bar, torso upright${attachment === "rope" ? "; nothing measures the rope" : ""}`,
  muscles: {
    lats: {
      tier: "prime",
      lifting: [17, 19],
      lowering: [0.61, 0.69],
      sources: ["muyor2022"],
      caveat: "One study, read off a chart.",
    },
    triceps: {
      tier: "prime",
      lifting: [19, 20],
      lowering: [0.53, 0.58],
      sources: ["muyor2022"],
      caveat: "One study, read off a chart. With the elbows straight it is the long head pulling the arm down.",
    },
    chest: {
      tier: "moderate",
      lifting: [3.5, 8],
      lowering: [0.5, 0.62],
      sources: ["muyor2022"],
      caveat: "Lower, middle and upper fibres measured apart; the lower work hardest.",
    },
    abs: { tier: "moderate", lifting: [7, 7], lowering: [0.52, 0.59], sources: ["muyor2022"] },
    front_delts: { tier: "quiet", lifting: [1.2, 1.3], lowering: [0.74, 0.76], sources: ["muyor2022"] },
  },
});

/**
 * Measured muscle activity for the exercises that have been studied, keyed by exercise id. `scripts/measured.ts`
 * holds the model against it. Only what a study measured is listed: a muscle missing here was not found quiet, it
 * was not wired up.
 */
export const MEASURED: Record<string, MeasuredExercise> = {
  "barbell-back-squat": {
    load: "60% of a one-rep maximum to a ten-rep maximum, 61 to 88 kg, trained lifters",
    muscles: {
      quads: {
        tier: "prime",
        lifting: [42, 110],
        lowering: [0.58, 0.87],
        sources: ["park2022", "swinton2012", "contreras2015"],
      },
      glutes: {
        tier: "synergist",
        lifting: [28, 67],
        lowering: [0.29, 0.29],
        sources: ["swinton2012", "contreras2015", "yavuz2017"],
      },
      lower_back: {
        tier: "synergist",
        lifting: [21, 76],
        lowering: [0.81, 1.07],
        sources: ["park2022", "swinton2012"],
      },
      hamstrings: {
        tier: "moderate",
        lifting: [15, 56],
        lowering: [0.52, 0.82],
        sources: ["park2022", "swinton2012", "contreras2015"],
      },
      calves: { tier: "moderate", lifting: [14, 45], lowering: [0.57, 0.57], sources: ["swinton2012", "straub2024"] },
      obliques: { tier: "moderate", lifting: [11, 22], lowering: [0.42, 0.82], sources: ["park2022", "swinton2012"] },
      adductors: {
        tier: "moderate",
        lifting: [13, 23],
        sources: ["straub2024"],
        caveat: "Adductor longus only. Adductor magnus, the head that extends the hip, has not been measured.",
        oneHead: true,
      },
      abs: { tier: "quiet", lifting: [3, 10], lowering: [0.39, 0.82], sources: ["park2022", "swinton2012"] },
    },
  },
  "smith-machine-back-squat": {
    load: "Free-bar squats at 60% of a one-rep maximum to a ten-rep maximum, 61 to 88 kg; the one Smith study (8-rep maximum) found the same activity as the free squat in every muscle but three",
    muscles: {
      quads: {
        tier: "prime",
        lifting: [42, 110],
        lowering: [0.58, 0.87],
        sources: ["park2022", "swinton2012", "contreras2015", "schwanbeck2009"],
        caveat: "Free-bar values. On the Smith machine vastus medialis read about a third lower; no other muscle measured differed.",
      },
      glutes: {
        tier: "synergist",
        lifting: [28, 67],
        lowering: [0.29, 0.29],
        sources: ["swinton2012", "contreras2015", "yavuz2017"],
      },
      lower_back: {
        tier: "synergist",
        lifting: [21, 76],
        lowering: [0.81, 1.07],
        sources: ["park2022", "swinton2012"],
      },
      hamstrings: {
        tier: "moderate",
        lifting: [15, 56],
        lowering: [0.52, 0.82],
        sources: ["park2022", "swinton2012", "contreras2015", "schwanbeck2009"],
        caveat: "Free-bar values. On the Smith machine biceps femoris read about a fifth lower.",
      },
      calves: {
        tier: "moderate",
        lifting: [14, 45],
        lowering: [0.57, 0.57],
        sources: ["swinton2012", "straub2024", "schwanbeck2009"],
        caveat: "Free-bar values. On the Smith machine the gastrocnemius read about a quarter lower.",
      },
      obliques: { tier: "moderate", lifting: [11, 22], lowering: [0.42, 0.82], sources: ["park2022", "swinton2012"] },
      adductors: {
        tier: "moderate",
        lifting: [13, 23],
        sources: ["straub2024"],
        caveat: "Adductor longus only. Adductor magnus, the head that extends the hip, has not been measured.",
        oneHead: true,
      },
      abs: { tier: "quiet", lifting: [3, 10], lowering: [0.39, 0.82], sources: ["park2022", "swinton2012"] },
    },
  },
  "45-deg-leg-press": {
    load: "40% of a one-rep maximum to a six-rep maximum, mostly on horizontal machines",
    muscles: {
      quads: { tier: "prime", lifting: [31, 105], sources: ["martinFuentes2020LegPress", "stien2021"] },
      glutes: {
        tier: "synergist",
        lifting: [88, 88],
        sources: ["stien2021", "martinFuentes2020LegPress"],
        caveat:
          "One study in these units, on one leg at a six-rep maximum. On a 45° sled at 40% load the glutes ran at three quarters of the vasti, each against its own activity at a one-rep maximum.",
      },
      hamstrings: { tier: "moderate", lifting: [11, 37], sources: ["martinFuentes2020LegPress", "stien2021"] },
      calves: { tier: "moderate", lifting: [14, 40], sources: ["martinFuentes2020LegPress"] },
      adductors: {
        tier: "quiet",
        lifting: [7, 7],
        sources: ["martinFuentes2020LegPress"],
        caveat: "Adductor longus at a light load, one study. Adductor magnus has not been measured.",
        oneHead: true,
      },
    },
  },
  "pin-loaded-leg-press": {
    load: "40% of a one-rep maximum to a six-rep maximum, mostly on horizontal machines like this one",
    muscles: {
      quads: { tier: "prime", lifting: [31, 105], sources: ["martinFuentes2020LegPress", "stien2021"] },
      glutes: {
        tier: "synergist",
        lifting: [88, 88],
        sources: ["stien2021", "martinFuentes2020LegPress"],
        caveat:
          "One study in these units, on one leg at a six-rep maximum. On a 45° sled at 40% load the glutes ran at three quarters of the vasti, each against its own activity at a one-rep maximum.",
      },
      hamstrings: { tier: "moderate", lifting: [11, 37], sources: ["martinFuentes2020LegPress", "stien2021"] },
      calves: { tier: "moderate", lifting: [14, 40], sources: ["martinFuentes2020LegPress"] },
      adductors: {
        tier: "quiet",
        lifting: [7, 7],
        sources: ["martinFuentes2020LegPress"],
        caveat: "Adductor longus at a light load, one study. Adductor magnus has not been measured.",
        oneHead: true,
      },
    },
  },
  "push-up": {
    load: "Bodyweight",
    muscles: {
      chest: { tier: "prime", lifting: [24, 79], sources: ["freeman2006", "kowalski2021", "kang2014"] },
      triceps: { tier: "prime", lifting: [14, 101], sources: ["freeman2006", "kowalski2021"] },
      serratus: { tier: "synergist", lifting: [15, 92], sources: ["kowalski2021", "gioftsos2016"] },
      front_delts: { tier: "synergist", lifting: [26, 71], sources: ["freeman2006", "kowalski2021"] },
      abs: { tier: "moderate", lifting: [20, 25], sources: ["freeman2006", "kang2014"] },
      obliques: { tier: "moderate", lifting: [22, 27], sources: ["freeman2006"] },
      upper_back: { tier: "moderate", lifting: [6, 59], sources: ["kowalski2021"] },
      lats: { tier: "moderate", lifting: [11, 14], sources: ["freeman2006"] },
      upper_traps: {
        tier: "quiet",
        lifting: [3, 51],
        sources: ["kowalski2021"],
        caveat: "Median of eight studies is 11; two report 45 to 51.",
      },
      lower_back: { tier: "quiet", lifting: [3, 5], sources: ["freeman2006"] },
      biceps: { tier: "quiet", lifting: [4, 4], sources: ["freeman2006"] },
    },
  },
  "dumbbell-romanian-deadlift": {
    load: "Barbell Romanian and stiff-leg deadlifts at an 8 to 12-rep maximum, about 70 kg; nothing measures dumbbells",
    muscles: {
      hamstrings: {
        tier: "prime",
        lifting: [38, 72],
        lowering: [0.4, 0.6],
        sources: ["mccurdy2025", "martinFuentes2020Deadlift"],
      },
      lower_back: {
        tier: "prime",
        lifting: [69, 100],
        lowering: [0.55, 0.66],
        sources: ["mccurdy2025", "martinFuentes2020Deadlift"],
      },
      glutes: {
        tier: "synergist",
        lifting: [42, 59],
        lowering: [0.4, 0.58],
        sources: ["mccurdy2025", "martinFuentes2020Deadlift"],
      },
      upper_back: {
        tier: "synergist",
        lifting: [75, 75],
        lowering: [0.92, 0.92],
        sources: ["mccurdy2025"],
        caveat: "One study, with a spread between lifters as large as the mean.",
      },
      lats: {
        tier: "synergist",
        lifting: [53, 53],
        lowering: [0.94, 0.94],
        sources: ["mccurdy2025"],
        caveat: "One study, with a spread between lifters as large as the mean.",
      },
      quads: { tier: "quiet", lifting: [6, 14], sources: ["martinFuentes2020Deadlift"] },
    },
  },
  "smith-machine-romanian-deadlift": {
    load: "Barbell Romanian and stiff-leg deadlifts at an 8 to 12-rep maximum, about 70 kg; nothing measures the Smith machine",
    muscles: {
      hamstrings: {
        tier: "prime",
        lifting: [38, 72],
        lowering: [0.4, 0.6],
        sources: ["mccurdy2025", "martinFuentes2020Deadlift"],
      },
      lower_back: {
        tier: "prime",
        lifting: [69, 100],
        lowering: [0.55, 0.66],
        sources: ["mccurdy2025", "martinFuentes2020Deadlift"],
      },
      glutes: {
        tier: "synergist",
        lifting: [42, 59],
        lowering: [0.4, 0.58],
        sources: ["mccurdy2025", "martinFuentes2020Deadlift"],
      },
      upper_back: {
        tier: "synergist",
        lifting: [75, 75],
        lowering: [0.92, 0.92],
        sources: ["mccurdy2025"],
        caveat: "One study, with a spread between lifters as large as the mean.",
      },
      lats: {
        tier: "synergist",
        lifting: [53, 53],
        lowering: [0.94, 0.94],
        sources: ["mccurdy2025"],
        caveat: "One study, with a spread between lifters as large as the mean.",
      },
      quads: { tier: "quiet", lifting: [6, 14], sources: ["martinFuentes2020Deadlift"] },
    },
  },
  "barbell-romanian-deadlift": {
    load: "Barbell Romanian and stiff-leg deadlifts at an 8 to 12-rep maximum, about 70 kg",
    muscles: {
      hamstrings: {
        tier: "prime",
        lifting: [38, 72],
        lowering: [0.4, 0.6],
        sources: ["mccurdy2025", "martinFuentes2020Deadlift"],
      },
      lower_back: {
        tier: "prime",
        lifting: [69, 100],
        lowering: [0.55, 0.66],
        sources: ["mccurdy2025", "martinFuentes2020Deadlift"],
      },
      glutes: {
        tier: "synergist",
        lifting: [42, 59],
        lowering: [0.4, 0.58],
        sources: ["mccurdy2025", "martinFuentes2020Deadlift"],
      },
      upper_back: {
        tier: "synergist",
        lifting: [75, 75],
        lowering: [0.92, 0.92],
        sources: ["mccurdy2025"],
        caveat: "One study, with a spread between lifters as large as the mean.",
      },
      lats: {
        tier: "synergist",
        lifting: [53, 53],
        lowering: [0.94, 0.94],
        sources: ["mccurdy2025"],
        caveat: "One study, with a spread between lifters as large as the mean.",
      },
      quads: { tier: "quiet", lifting: [6, 14], sources: ["martinFuentes2020Deadlift"] },
    },
  },
  "barbell-bench-press": {
    load: "A six-rep maximum and 70% of a one-rep maximum, moderate grip, trained men",
    muscles: {
      chest: {
        tier: "prime",
        lifting: [48, 118],
        sources: ["saeterbakken2021", "wojdala2020"],
        caveat: "Peak over the whole rep in one study, mean over six reps in the other; neither splits lifting from lowering.",
      },
      front_delts: { tier: "prime", lifting: [108, 116], sources: ["saeterbakken2021", "wojdala2020"] },
      triceps: {
        tier: "synergist",
        lifting: [71, 76],
        sources: ["saeterbakken2021", "wojdala2020"],
        caveat: "The long head in one study, which also pulls the arm down; the head is not named in the other.",
      },
      side_delts: { tier: "moderate", lifting: [29, 29], sources: ["saeterbakken2021"] },
      lats: { tier: "moderate", lifting: [28, 28], sources: ["saeterbakken2021"] },
      biceps: { tier: "moderate", lifting: [22, 22], sources: ["saeterbakken2021"] },
      rear_delts: { tier: "quiet", lifting: [12, 12], sources: ["saeterbakken2021"] },
    },
  },
  "dumbbell-bulgarian-split-squat": {
    load: "Bodyweight, rear foot on a bench, front foot on the floor, recreationally trained men",
    muscles: {
      quads: {
        tier: "prime",
        lifting: [65, 72],
        sources: ["aguileraCastells2019"],
        caveat: "Vastus medialis and lateralis of the front leg, averaged over whole reps; one study, at bodyweight.",
      },
      abductors: { tier: "synergist", lifting: [47, 47], sources: ["aguileraCastells2019"], caveat: "Gluteus medius of the front leg." },
      hamstrings: { tier: "moderate", lifting: [25, 25], sources: ["aguileraCastells2019"], caveat: "Biceps femoris of the front leg." },
      hip_flexors: {
        tier: "moderate",
        lifting: [34, 34],
        sources: ["aguileraCastells2019"],
        caveat: "Rectus femoris of the rear leg, which also straightens the knee; the iliopsoas was not measured.",
        oneHead: true,
      },
    },
  },
  "wide-grip-cable-lat-pulldown": {
    load: "70% of a one-rep maximum to a ten-rep maximum, about 55 to 64 kg",
    muscles: {
      lats: {
        tier: "prime",
        lifting: [45, 128],
        lowering: [0.47, 0.71],
        sources: ["signorile2002", "edelburg2017", "buonsenso2025"],
        caveat: "Includes teres major, which the app counts with the lats.",
      },
      upper_back: { tier: "synergist", lifting: [23, 61], sources: ["edelburg2017", "lehman2004"] },
      chest: {
        tier: "synergist",
        lifting: [64, 64],
        lowering: [0.66, 0.66],
        sources: ["signorile2002"],
        caveat: "One study, read off a chart.",
      },
      triceps: {
        tier: "synergist",
        lifting: [60, 60],
        lowering: [0.73, 0.73],
        sources: ["signorile2002"],
        caveat: "Long head only, one study, read off a chart.",
        oneHead: true,
      },
      rear_delts: {
        tier: "synergist",
        lifting: [48, 48],
        lowering: [0.58, 0.58],
        sources: ["signorile2002"],
        caveat: "One study, read off a chart.",
      },
      biceps: {
        tier: "synergist",
        lifting: [15, 15],
        sources: ["lehman2004"],
        caveat: "A held position at mid-pull. No study readable in full reports the biceps through a moving rep.",
      },
      lower_back: { tier: "moderate", lifting: [20, 20], sources: ["edelburg2017"] },
    },
  },
  "standing-dumbbell-biceps-curl": {
    load: "Cable curl with a straight bar at an eight-rep maximum, upper arms kept at the sides, competitive bodybuilders",
    muscles: {
      biceps: {
        tier: "prime",
        lifting: [71, 72],
        lowering: [0.29, 0.56],
        sources: ["coratella2023Curl"],
        caveat: "One study, a cable rather than dumbbells; biceps brachii and brachioradialis, read off its charts.",
      },
      front_delts: {
        tier: "moderate",
        lifting: [17, 17],
        lowering: [0.4, 0.4],
        sources: ["coratella2023Curl"],
        caveat: "One study, read off a chart.",
      },
    },
  },
  "standing-dumbbell-hammer-curl": {
    load: "Cable curl with a rope at an eight-rep maximum, upper arms kept at the sides, competitive bodybuilders",
    muscles: {
      biceps: {
        tier: "prime",
        lifting: [60, 66],
        lowering: [0.38, 0.52],
        sources: ["coratella2023Curl"],
        caveat: "One study, a cable rope rather than dumbbells; biceps brachii and brachioradialis, read off its charts.",
      },
      front_delts: {
        tier: "moderate",
        lifting: [25, 25],
        lowering: [0.36, 0.36],
        sources: ["coratella2023Curl"],
        caveat: "One study, read off a chart.",
      },
    },
  },
  "standing-dumbbell-lateral-raise": {
    load: "Dumbbells at an eight-rep maximum, seated, bodybuilders; and at 60% of a one-rep maximum, trained men",
    muscles: {
      side_delts: {
        tier: "prime",
        lifting: [30, 53],
        lowering: [0.64, 0.64],
        sources: ["coratella2020Raise", "campos2020"],
      },
      rear_delts: {
        tier: "synergist",
        lifting: [24, 56],
        lowering: [0.41, 0.41],
        sources: ["coratella2020Raise", "campos2020"],
        caveat: "As high as the side delts in one study, a fifth lower in the other.",
      },
      front_delts: {
        tier: "synergist",
        lifting: [21, 36],
        lowering: [0.85, 0.85],
        sources: ["coratella2020Raise", "campos2020"],
      },
      upper_traps: {
        tier: "moderate",
        lifting: [30, 30],
        lowering: [0.47, 0.47],
        sources: ["coratella2020Raise"],
        caveat: "One study, read off a chart.",
      },
      chest: { tier: "quiet", lifting: [10, 10], sources: ["coratella2020Raise"], caveat: "One study, read off a chart." },
    },
  },
  "45-deg-incline-dumbbell-press": {
    load: "Barbell bench press at 60% of a one-rep maximum on a 45° bench, about 35 kg, trained men; nothing measures dumbbells in the same units",
    muscles: {
      front_delts: {
        tier: "prime",
        lifting: [34, 34],
        sources: ["rodriguezRidao2020"],
        caveat: "One study, a barbell, read off a chart, lifting and lowering together.",
      },
      chest: {
        tier: "synergist",
        lifting: [8, 25],
        sources: ["rodriguezRidao2020"],
        caveat: "The clavicular head at 25%, the sternal and costal heads at 12% and 8%, read off a chart.",
      },
      triceps: { tier: "moderate", lifting: [14, 14], sources: ["rodriguezRidao2020"], caveat: "One study, read off a chart." },
    },
  },
  "low-incline-dumbbell-press": {
    load: "Barbell bench press at 60% of a one-rep maximum on 15° and 30° benches, about 40 kg, trained men; nothing measures dumbbells in the same units",
    muscles: {
      chest: {
        tier: "prime",
        lifting: [13, 30],
        sources: ["rodriguezRidao2020"],
        caveat: "The clavicular head at 28 to 30%, the sternal and costal heads at 13 to 25%, read off a chart.",
      },
      front_delts: {
        tier: "prime",
        lifting: [31, 33],
        sources: ["rodriguezRidao2020"],
        caveat: "One study, a barbell, read off a chart, lifting and lowering together.",
      },
      triceps: { tier: "moderate", lifting: [14, 14], sources: ["rodriguezRidao2020"], caveat: "One study, read off a chart." },
    },
  },
  "seated-dumbbell-overhead-press": {
    load: "Seated barbell shoulder press at 60% of a one-rep maximum, about 33 kg, back against an upright bench, trained men",
    muscles: {
      front_delts: { tier: "prime", lifting: [33, 33], sources: ["campos2020"], caveat: "One study, a barbell." },
      side_delts: { tier: "synergist", lifting: [28, 28], sources: ["campos2020"], caveat: "One study, a barbell." },
      rear_delts: { tier: "moderate", lifting: [11, 11], sources: ["campos2020"], caveat: "One study, a barbell." },
    },
  },
  "overhand-grip-cable-lat-pulldown": {
    load: "70% of a one-rep maximum for five reps, and a ten- to twelve-rep load held at mid-pull",
    muscles: {
      lats: {
        tier: "prime",
        lifting: [26, 62],
        sources: ["buonsenso2025", "lehman2004"],
        caveat:
          "Buonsenso's text gives 45 to 62 for every one of seven grips, the shoulder-width overhand one among them, and finds no effect of grip; Lehman's 26 is a wide overhand grip held at mid-pull.",
      },
      upper_back: {
        tier: "synergist",
        lifting: [23, 23],
        sources: ["lehman2004"],
        caveat: "Middle trapezius and rhomboids on a wide overhand grip; Buonsenso found grip makes no difference to them.",
      },
      biceps: {
        tier: "synergist",
        lifting: [15, 15],
        sources: ["lehman2004"],
        caveat: "A wide overhand grip held at mid-pull, one study.",
      },
    },
  },
  "underhand-grip-cable-lat-pulldown": {
    load: "70% of a one-rep maximum for five reps, and a ten- to twelve-rep load held at mid-pull",
    muscles: {
      lats: {
        tier: "prime",
        lifting: [22, 62],
        sources: ["lehman2004", "buonsenso2025", "lusk2010"],
        caveat:
          "Lehman's 22 is a reverse grip held at mid-pull; Buonsenso's 45 to 62 holds for every grip, the shoulder-width underhand one among them. Lusk found the lats less active underhand than overhand.",
      },
      biceps: { tier: "synergist", lifting: [20, 20], sources: ["lehman2004"], caveat: "One study, held at mid-pull." },
      upper_back: {
        tier: "synergist",
        lifting: [21, 21],
        sources: ["lehman2004"],
        caveat: "Middle trapezius and rhomboids, one study, held at mid-pull.",
      },
    },
  },
  "neutral-grip-cable-row": {
    load: "A ten- to twelve-rep pulldown load, held at mid-pull",
    muscles: {
      lats: {
        tier: "prime",
        lifting: [30, 37],
        sources: ["lehman2004"],
        caveat: "One study, held at mid-pull, with the shoulder blades let forward or drawn back; the handle isn't stated.",
      },
      upper_back: {
        tier: "prime",
        lifting: [30, 36],
        sources: ["lehman2004"],
        caveat: "Middle trapezius and rhomboids, as for the lats.",
      },
      biceps: { tier: "synergist", lifting: [18, 20], sources: ["lehman2004"], caveat: "One study, held at mid-pull." },
    },
  },
  "cable-bar-straight-arm-lat-pulldown": STRAIGHT_ARM_PULLDOWN("bar"),
  "cable-rope-straight-arm-lat-pulldown": STRAIGHT_ARM_PULLDOWN("rope"),
  "cable-front-raise": {
    load: "A dumbbell frontal raise at a 10-rep maximum by competitive bodybuilders; nothing measures the cable version",
    muscles: {
      front_delts: {
        tier: "prime",
        lifting: [95, 95],
        lowering: [0.11, 0.11],
        sources: ["coratella2020Raise"],
        caveat: "One study, read off a chart, with dumbbells.",
      },
      chest: {
        tier: "prime",
        lifting: [100, 100],
        lowering: [0.24, 0.24],
        sources: ["coratella2020Raise"],
        caveat: "Clavicular head only, which lifts the arm forward where the sternal head does not.",
        oneHead: true,
      },
      upper_traps: { tier: "moderate", lifting: [22, 22], lowering: [0.6, 0.6], sources: ["coratella2020Raise"] },
      triceps: { tier: "moderate", lifting: [16, 16], sources: ["coratella2020Raise"], caveat: "Read off a chart." },
      rear_delts: { tier: "moderate", lifting: [14, 14], sources: ["coratella2020Raise"], caveat: "Read off a chart." },
      side_delts: {
        tier: "moderate",
        lifting: [12, 12],
        sources: ["coratella2020Raise"],
        caveat: "Middle deltoid only; supraspinatus, which the catalog files with the side delts, was not measured.",
      },
    },
  },
  "cable-shoulder-external-rotation-with-arm-at-side": {
    load: "Standing external rotation at 0° of abduction against tubing at a 10-rep maximum, with and without a towel roll",
    muscles: {
      upper_back: {
        tier: "prime",
        lifting: [34, 50],
        sources: ["reinold2004"],
        caveat: "Infraspinatus 40 to 50 and teres minor 34 to 46, the rotator cuff the catalog files with the upper back.",
      },
      rear_delts: { tier: "synergist", lifting: [27, 31], sources: ["reinold2004"] },
      side_delts: {
        tier: "synergist",
        lifting: [11, 41],
        sources: ["reinold2004"],
        caveat: "Supraspinatus 41, which the catalog files with the side delts, and middle deltoid 11.",
      },
    },
  },
  "pin-loaded-machine-chest-press": {
    load: "60% of a one-rep maximum on a seated machine chest press with an overhand grip, about 48 kg, trained lifters",
    muscles: {
      chest: {
        tier: "prime",
        lifting: [25, 29],
        sources: ["muyor2023"],
        caveat: "One study, read off a chart: the clavicular, sternal and costal heads span the range.",
      },
      front_delts: { tier: "prime", lifting: [23, 23], sources: ["muyor2023"], caveat: "One study, read off a chart." },
      triceps: {
        tier: "moderate",
        lifting: [13, 13],
        sources: ["muyor2023"],
        caveat: "Long head only, one study, read off a chart.",
        oneHead: true,
      },
    },
  },
  "neutral-grip-pin-loaded-machine-shoulder-press": {
    load: "80% of a one-rep maximum on a seated lever shoulder press with forward-pointing neutral grips, about 76 kg, bodybuilders",
    muscles: {
      triceps: {
        tier: "prime",
        lifting: [93, 93],
        lowering: [0.61, 0.61],
        sources: ["coratella2022"],
        caveat: "Lateral head only, one study, read off a chart.",
      },
      front_delts: { tier: "prime", lifting: [84, 84], lowering: [0.57, 0.57], sources: ["coratella2022"], caveat: "One study, read off a chart." },
      chest: {
        tier: "synergist",
        lifting: [63, 63],
        lowering: [0.46, 0.46],
        sources: ["coratella2022"],
        caveat: "Clavicular head only, one study, read off a chart.",
      },
      upper_traps: { tier: "synergist", lifting: [54, 54], lowering: [0.54, 0.54], sources: ["coratella2022"], caveat: "One study, read off a chart." },
      side_delts: { tier: "synergist", lifting: [42, 42], lowering: [0.62, 0.62], sources: ["coratella2022"], caveat: "One study, read off a chart." },
      rear_delts: { tier: "moderate", lifting: [22, 22], lowering: [0.77, 0.77], sources: ["coratella2022"], caveat: "One study, read off a chart." },
    },
  },
  "plate-loaded-machine-shoulder-press": {
    load: "80% of a one-rep maximum on a barbell pressed in front of the head with an overhand grip, about 66 kg, bodybuilders",
    muscles: {
      triceps: {
        tier: "prime",
        lifting: [90, 90],
        lowering: [0.72, 0.72],
        sources: ["coratella2022"],
        caveat: "Lateral head only, one study, read off a chart. A barbell, the nearest measured press to an overhand lever press.",
      },
      front_delts: {
        tier: "prime",
        lifting: [86, 86],
        lowering: [0.53, 0.53],
        sources: ["coratella2022"],
        caveat: "One study, read off a chart, on a barbell.",
      },
      chest: {
        tier: "synergist",
        lifting: [70, 70],
        lowering: [0.57, 0.57],
        sources: ["coratella2022"],
        caveat: "Clavicular head only, one study, read off a chart, on a barbell.",
      },
      side_delts: { tier: "synergist", lifting: [58, 58], lowering: [0.55, 0.55], sources: ["coratella2022"], caveat: "One study, read off a chart, on a barbell." },
      upper_traps: { tier: "synergist", lifting: [53, 53], lowering: [0.53, 0.53], sources: ["coratella2022"], caveat: "One study, read off a chart, on a barbell." },
      rear_delts: { tier: "moderate", lifting: [29, 29], lowering: [0.83, 0.83], sources: ["coratella2022"], caveat: "One study, read off a chart, on a barbell." },
    },
  },
  "neutral-grip-machine-rear-delt-fly": {
    load: "Reverse pec deck at a ten-rep maximum, eight strength-trained men",
    muscles: {
      rear_delts: { tier: "prime", lifting: [90, 90], sources: ["botton2013"], caveat: "One study, lifting and lowering together." },
      side_delts: { tier: "moderate", lifting: [48, 48], sources: ["botton2013"], caveat: "One study, lifting and lowering together." },
    },
  },
  "machine-crunch-with-overhead-handles": {
    load: "Seated crunch machine at a ten-rep maximum, 42 untrained adults",
    muscles: {
      abs: { tier: "prime", lifting: [84, 84], sources: ["sundstrup2012"], caveat: "One study, a Technogym machine, lifting and lowering together." },
      hip_flexors: {
        tier: "synergist",
        lifting: [65, 65],
        sources: ["sundstrup2012"],
        caveat: "Rectus femoris only; the machine's fixed seat and feet let the hips help, which the floor and ball crunches do far less (27%).",
      },
    },
  },
};
