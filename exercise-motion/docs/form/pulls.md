# Form: rows, pulldowns and straight-arm pulldowns

What a good rep of each pull looks like, measured, with sources. A rep is held to these by its `FormCheck`s. The catalog's instructions define the variant; research fills in what they leave open. Angles follow `src/body.ts`; "flare" is the upper arm's angle out from the side of the torso seen from behind (0 tucked, 90 a T).

## Sources

- **[Andersen 2014]** Andersen V, Fimland MS, Wiik E, Skoglund A, Saeterbakken AH. Effects of grip width on muscle strength and activation in the lat pull-down. *J Strength Cond Res* 28(4):1135–42. https://pubmed.ncbi.nlm.nih.gov/24662157/ — narrow, medium and wide pronated grips at 1, 1.5 and 2× biacromial width; similar lat activity, so any width in that band works.
- **[Signorile 2002]** Signorile JF, Zink AJ, Szwed SP. A comparative electromyographical investigation of muscle utilization patterns using various hand positions during the lat pull-down. *J Strength Cond Res* 16(4):539–46. https://pubmed.ncbi.nlm.nih.gov/12423182/ — the wide grip pulled to the front works the lats hardest. The triceps long head follows the lats and is highest on the same grip.
- **[Sperandei 2009]** Sperandei S, Barros MA, Silveira-Júnior PC, Oliveira CG. Electromyographic analysis of three different types of lat pull-down. *J Strength Cond Res* 23(7):2033–8. https://pubmed.ncbi.nlm.nih.gov/19855327/ — pull to the front of the neck, not behind it.
- **[Lusk 2010]** Lusk SJ, Hale BD, Russell DM. Grip width and forearm orientation effects on muscle activity during the lat pull-down. *J Strength Cond Res* 24(7):1895–900. https://pubmed.ncbi.nlm.nih.gov/20543740/ — the lats work a little harder with an overhand grip than an underhand one; grip width makes no difference.
- **[Buonsenso 2025]** Buonsenso A et al. Electromyographic analysis of back muscle activation during lat pulldown exercise: effects of grip variations and forearm orientation. *J Funct Morphol Kinesiol* 10(3):345. https://www.mdpi.com/2411-5142/10/3/345 — seven grips, upright or leaning back 30°: no difference in back-muscle activity.
- **[Lehman 2004]** Lehman GJ, Buchan DD, Lundy A, Myers N, Nalborczyk A. Variations in muscle activation levels during traditional latissimus dorsi weight training exercises. *Dyn Med* 3:4. https://pmc.ncbi.nlm.nih.gov/articles/PMC449729/ — the seated row works the middle traps and rhomboids hardest; retracting on purpose doesn't raise them further.
- **[Padovan 2025]** Padovan et al. High-density surface electromyography excitation of prime movers in the narrow vs. wide grip seated row. *J Hum Kinet*. https://johk.pl/?p=9499 — a narrow, tucked row favours the lats; a wide, flared row favours the traps and rear and side delts.
- **[Gill, SBS]** Gill C. Does your rowing grip actually affect back development? Stronger By Science. https://www.strongerbyscience.com/rowing/ — 0–30° flare is mostly shoulder extension (lats, teres major), 60–90° is mostly horizontal extension (rear delts, upper back), and about 45° is a balance. Recommends ending the eccentric in protraction and the concentric in full retraction.
- **[Fenwick 2009]** Fenwick CMJ, Brown SHM, McGill SM. Comparison of different rowing exercises: trunk muscle activation and lumbar spine motion, load, and stiffness. *J Strength Cond Res* 23(2):350–8. https://pubmed.ncbi.nlm.nih.gov/19197209/ — an unsupported row loads the lumbar spine most, so a still trunk is the point of the supported rows.
- **[Muyor 2022]** Muyor JM, López-Miñarro PA, Alacid F. Comparison of electromyographic activity during barbell pullover and straight arm pulldown exercises. *Appl Sci* 12(21):11138. https://doi.org/10.3390/app122111138 — the straight-arm pulldown at 1–1.5× biacromial width works the lats and the triceps long head; at 30% of body mass, about 22 kg.
- **[Schoenfeld 2015]** Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/ — reps lasting 0.5 to 8 s grow muscle alike.
- **[ACSM 2009]** American College of Sports Medicine position stand. Progression models in resistance training for healthy adults. *Med Sci Sports Exerc* 41(3):687–708. https://pubmed.ncbi.nlm.nih.gov/19204579/ — slow to moderate velocities for hypertrophy work.
- Coaching consensus on the pulldown's backward lean: [NASM](https://blog.nasm.org/biomechanics-of-the-lat-pulldown) says 20–30°, [ACE](https://www.acefitness.org/resources/everyone/exercise-library/158/seated-lat-pulldown/) says no more than 30°, and others say 10–15°. No controlled study sets the angle; Buonsenso 2025 found 0° and 30° alike.

## Every pull: tempo

- About 1.5 s to pull, a 0.5 s squeeze at the contraction, about 2 s to return, and 0.4 s at full stretch (`PULL_TEMPO` in `src/exercises/_rows.ts`). Hypertrophy doesn't depend on tempo within 0.5–8 s [Schoenfeld 2015], so the slower return exists for the catalog's "avoid letting the weight yank your arms", not for growth.
- Check: `controlled-return`, a return of at least 1.5 s that is no quicker than the pull.
- **Changed:** every pull ran the engine's default tempo, a 1.8 s pull and a 1.5 s return, so the rep fell back faster than it was pulled. Phase labels now read Pull / Squeeze / Return / Stretch. A 1.2 s pull tripped the engine's `too-fast` limit (about 265°/s at the elbow on a min-jerk path), so the pull takes 1.5 s.

## Cable lat pulldowns (wide, overhand, underhand)

| Point | Form | Rep (start / peak) | Check |
|---|---|---|---|
| Grip, wide | 1.5–2× biacromial; catalog "about 50% further apart than shoulder width" [Andersen 2014] | hands ±0.31 m (shoulder joints ±0.19) | — |
| Grip, overhand / underhand | Just outside shoulder width / near shoulder width | ±0.25 / ±0.22 m | — |
| Seat | Thighs snug under the pad, feet flat, knees about 90° | knees 86°, feet ≤3 mm off the floor | `feet-flat` |
| Torso | A slight backward lean held still: 10–30° by coaching consensus, "slight" in the catalog | 7–17° allowed, held | `lean` |
| Top | Elbows straight, arms overhead and slightly forward of vertical | elbows 5°, arms 12–14° forward | `arms-up` |
| Bottom | Bar at the upper chest, in front of the face [Sperandei 2009] | 2 cm from the upper chest | `bar-to-chest` |
| Elbows | Drive down to the sides; elbows end well below the shoulders | elbows 139°, 31 cm below the shoulders | `elbows-down` |
| Shoulder blades | Depress as the bar comes down, rise again with the arms | 27° lower at the bottom | `scapulae-down` |
| Forearms, wide | Stacked under the hands seen from the front, so they pull along the cable and the arms open into the catalog's "Y" | ≤4.5 cm off the line | `forearms-under-bar` (new) |
| Elbows, underhand | In line with the wrists, not flared | ≤5.1 cm | `elbows-over-wrists` |

Faults a good rep avoids: rocking back to start the pull, pulling behind the neck, shrugging at the bottom, stopping short of the chest, letting the stack yank the arms up.

- **Changed:** the wide grip now keeps its forearms under the hands. Without that it measured 6.6 cm off, with the elbows tucked inside the hands' line. The tempo change applies too. Everything else already matched.
- **Left alone, with the reason:** seen from the side, the forearms slant back about 30° at the bottom. That is right: the bar finishes on the chest while the elbows sit at the sides of the ribcage, so the forearm can't follow the cable's vertical line, as on any front pulldown. The overhand rep's `muscle-mismatch` warning (triceps 42% against 61–64% for the lats) follows from this. Signorile 2002 measured the triceps long head at about 60% on the wide front pulldown, so the reading matches the literature; that grip's measured entry in `src/measured.ts` lists it, but the overhand and underhand entries don't. Holding the overhand forearms to the line too made the chest flicker, so that grip, whose hands sit just outside the shoulders and whose elbows rightly come to the sides, keeps its earlier pose.
- **Catalog conflicts:** none.

## Neutral grip cable row (V-bar)

- Setup: feet on the plates, knees mildly bent (catalog: mild to moderately mild). The rep holds 34–36° inside a 10–45° check.
- Torso: upright, still, with the hips and lower back holding position [Fenwick 2009]. Lean ≤6°; knees, hips and lumbar spine move ≤4.6° over the rep.
- Reach: elbows straight (8°), shoulder blades protracted, a stretch [Gill, SBS]. Pull: elbows tucked (≤1.8 cm out from the shoulder), finishing 2 cm behind the torso, the handles 13 cm in front of the belly, and the blades drawn back 20°.
- A narrow tucked row favours the lats [Padovan 2025]; the seated row is where the middle traps and rhomboids work hardest [Lehman 2004].
- **Changed:** tempo only. The pose already matched.

## Neutral grip plate-loaded machine row

- Chest stays on the pad (≤0.3 cm off it), feet flat, shoulders about level with the handles (6.5 cm below them at full reach).
- Arms straight with the blades protracted at full reach (10°), retracted 19° at the finish. Elbows tucked (≤6 cm out), finishing level with the torso.
- **Changed:** tempo only.

## Chest-supported overhand grip T-bar row

- Chest stays on the pad and the soles flat on the ramp. The top of the pad sits at the collarbones (the rep is 4.5 cm off).
- Overhand grip a little outside shoulder width, palms back. Arms straight at the bottom with the blades apart (10°), blades together at the top (20°), elbows level with the torso.
- Flare: the catalog asks for "a fairly even balance between fully tucked and fully flared", i.e. about 45°, where shoulder extension and horizontal extension share the work [Gill, SBS].
- **Changed:** the rep flared 30°, the tucked edge of its 30–60° range, because least effort takes the cheapest end. The end pose now holds 40–50° and reads 40°. A new check, `flare-balanced` (35–55°), joins the existing `flare-moderate` (25–65°). Tempo changed too.

## Chest-supported dumbbell row (elbows-out)

- Bench at about 30°, chest on the pad, balls of the feet on the floor, dumbbells clear of the floor.
- Hybrid grip (forearms 20–70° pronated). At the bottom the point of each elbow faces diagonally out and back, about 45°, which is the direction of the row.
- Elbows flare about 45° and finish level with the torso; forearms within about 12° of vertical. The dumbbells arc back toward the hips (17 cm of travel), and the blades go from 11° apart to 35° drawn back.
- **Changed:** the rep sat at the low edges of its ranges: elbows pointing 30° out and flaring 38°. The key poses now hold 38–52° and 41–50° (the rep reads 38° and 41°), the elbow-point check tightens from 20–70° to 30–60°, and the flare check from ±15° to ±8° of 45°. Tempo changed too.

## Straight-arm lat pulldowns (bar, rope)

- Setup: high pulley, a step back until the stack lifts, a hip hinge with the torso moderately inclined and held still (36–38° forward, ≤1.3° of change), back flat, knees soft.
- Top: arms in line with the cable and the trunk (153–156° at the shoulder). Bottom: hands by the thighs, 2–6 cm in front of them.
- Elbows straight throughout (≤8°). Bar about shoulder width, overhand; rope palms in. The lats and the triceps long head do the work [Muyor 2022].
- **Changed:** tempo only.
- **Left alone:** the load stays at 10 kg. A trained lifter works with 20 kg or more (Muyor measured at about 22 kg), but at 15 kg the bar rep's centre of pressure leaves the feet by 8 cm, and at 20 kg by 19 cm. The rep is posed from its cues rather than by least effort, so the hips can't sit further back to counter a heavier cable. That is an engine limit, reported below. The hip hinge is the catalog's form ("moderately incline your torso") and stays. The warnings from master remain: the front delts holding the arms at the top, and hamstrings and lower back working to hold the hinge.

## Single arm dumbbell row (elbow-in)

Catalog id `1a55c6f170d88031b658c6e278a82a88`. In the library since the shoulder's torque is solved whole (`docs/decisions/exercise-motion.md`): the elbow no longer has to pass a few centimetres out of the shoulder's line, and the rep passes every check with no warnings. Opens from the working arm's side, a little ahead: the dumbbell's arc to the hip, the flat back, and the hand and knee on the bench.

- Setup: the knee and hand on the far side on a flat bench (hand under the shoulder, elbow straight), working-side foot on the floor behind the dumbbell, torso near parallel to the floor, lower back flat.
- Grip neutral, palm facing in, the point of the elbow facing back.
- Pull: the elbow drives back and up in an arc toward the hip, tucked by the side (0–30° flare, extension-dominant, lats and teres major [Gill, SBS]). The forearm stays near vertical, and the elbow finishes level with or slightly behind the torso. The dumbbell travels back as well as up, not straight up.
- Trunk: braced and mostly still. A little rotation is fine; a twisting cheat row is the fault. An unsupported one-arm row loads the trunk in torsion [Fenwick 2009].
- Bottom: the weight pulls the shoulder blade forward, so the working shoulder sits slightly lower than the other.
- Tempo: as for every pull.

## Engine limits found

- **Straight-arm pulldowns can't carry a realistic load:** a posed-from-cues standing spec has no way to shift its hips back for balance, so anything over about 10 kg tips the lifter.
- **Measured EMG is missing the triceps long head for the overhand and underhand pulldowns:** `src/measured.ts` should carry Signorile 2002's triceps reading for those grips, which would retire the overhand rep's `muscle-mismatch` warning on evidence. Not changed here, since `src/` outside `exercises/` is out of scope.

## Opening cameras

What each rep opens on, which is all the app's tiles and inline player show (azimuth from straight in front, negative toward the lifter's right; `render-3d --app`).

- **Wide, overhand and underhand pulldowns** (`_pulldown.ts`): Back, azimuth -145°, elevation 12°. Seen from behind-right, so the lats, both arms and the bar's path to the chest are clear of the column, which stays behind the lifter.
- **Neutral grip cable row**: Back, -130°, 18°, zoom 1.08. Behind-right shows the shoulder blades drawing together and the tucked elbows, with the V-bar, cable and footplates in view and the stack behind.
- **Chest-supported T-bar row**: Side, -125°, 35°, zoom 1.05. From above and behind-right, so the back and the moderate elbow flare show over the pad, with the handles and footplate in frame.
- **Neutral grip plate-loaded machine row**: Back, -145°, 15°, zoom 0.92. Behind-right shows the blades and the tucked elbows. Zoomed out a little so the lever's plate horn stays in frame at the peak.
- **Chest-supported dumbbell row (elbows-out)**: Side, -125°, 42°, zoom 1.08. High behind-right, so the 45° flare and both dumbbells show past the bench.
- **Bar and rope straight-arm pulldowns** (`_straight-arm-pulldown.ts`): Side, -115°, 8°. Just behind the side, so the arm's arc from overhead to the thighs and the held hinge read clearly, with the pulley and cable in frame and both arms visible.
