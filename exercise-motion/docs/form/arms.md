# Form: biceps curls and triceps extensions

What a good rep of each arm isolation exercise looks like, measured, with sources. A rep is held to these by its `FormCheck`s. The catalog's instructions define the variant; research fills in what they leave open. Angles follow `src/body.ts`: `elbow.flex` 0 is straight; `clavicle.elev` positive is a shrug and `clavicle.prot` positive rolls the shoulder blades forward round the ribs. The shared form lives in `src/exercises/_arms.ts`.

## Sources

- **[Maeo 2023]** Maeo S, Wu Y, Huang M, et al. Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position. *Eur J Sport Sci* 23(7):1240–50. https://pubmed.ncbi.nlm.nih.gov/35819335/ — 12 weeks of cable extensions, one arm overhead and one at the side (pushdown): the long head grew 1.5× and the whole triceps 1.4× more overhead.
- **[Stasinaki 2018]** Stasinaki AN, Zaras N, Methenitis S, et al. Triceps brachii muscle strength and architectural adaptations with resistance training exercises at short or long fascicle length. *J Funct Morphol Kinesiol* 3(2):28. https://www.mdpi.com/2411-5142/3/2/28 — pushdown against overhead extension for 6 weeks in novices: alike. The one study that disagrees with Maeo 2023.
- **[Kholinne 2018]** Kholinne E, Zulkarnain RF, Sun YC, et al. The different role of each head of the triceps brachii muscle in elbow extension. *Acta Orthop Traumatol Turc* 52(3):201–5. https://pubmed.ncbi.nlm.nih.gov/29503079/ — with the arm at the side the long head leads; from 90° of elevation up the medial head does. Every head works in every arm position.
- **[Oliveira 2009]** Oliveira LF, Matta TT, Alves DS, Garcia MA, Vieira TM. Effect of the shoulder position on the biceps brachii EMG in different dumbbell curls. *J Sports Sci Med* 8(1):24–9. https://pmc.ncbi.nlm.nih.gov/articles/PMC3737788/ — the incline and standing curls load the biceps across the whole range, peaking near the top; the lowering reads well below the lift.
- **[Pedrosa 2023]** Pedrosa GF, Simões MG, Figueiredo MOC, et al. Training in the initial range of motion promotes greater muscle adaptations than at final in the arm curl. *Sports* 11(2):39. https://pmc.ncbi.nlm.nih.gov/articles/PMC9960616/ — curls in the 0–68° half (from straight) grew the distal elbow flexors more than in the 68–135° half. Later work in trained lifters found smaller or no differences, so the case is for using the stretched end, not only it.
- **[Kleiber 2015]** Kleiber T, Kunz L, Disselhorst-Klug C. Muscular coordination of biceps brachii and brachioradialis in elbow flexion with respect to hand position. *Front Physiol* 6:215. https://pmc.ncbi.nlm.nih.gov/articles/PMC4526813/ — the biceps reads alike in the supinated and neutral grips; the brachioradialis takes more of the work as the forearm turns over.
- **[Marcolin 2018]** Marcolin G, Panizzolo FA, Petrone N, et al. Differences in electromyographic activity of biceps brachii and brachioradialis while performing three variants of curl. *PeerJ* 6:e5165. https://peerj.com/articles/5165 — dumbbell, straight-bar and EZ-bar curls at 65% 1RM: the biceps and brachioradialis work through the full range in all three.
- **[Soucie 2011]** Soucie JM, Wang C, Forsyth A, et al. Range of motion measurements: reference values and a database for comparison studies. *Haemophilia* 17(3):500–7. https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html — healthy adults' passive elbow flexion is about 145–150°; a muscular arm under load reaches less, so "fully flexed" is 130° and up here.
- **[Schoenfeld 2015]** Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/ — reps lasting 0.5 to 8 s grow muscle alike.
- **[Wilk 2021]** Wilk M, Zajac A, Tufano JJ. The influence of movement tempo during resistance training on muscular strength and hypertrophy responses: a review. *Sports Med* 51(8):1629–50. https://pmc.ncbi.nlm.nih.gov/articles/PMC8310485/ — the most favourable tempo for hypertrophy pairs a slower lowering with a faster lift.
- Coaching consensus on the pushdown (ACE exercise library, [triceps pressdown](https://www.acefitness.org/resources/everyone/exercise-library/185/triceps-pushdowns/); Human Kinetics, [cable push-down](https://us.humankinetics.com/blogs/excerpt/cable-push-down)): elbows pinned at the sides, wrists straight, only the forearms move; the faults are elbows drifting forward (the lats take over), a big lean over the bar, and shoulders shrugging or rolling forward to finish the press. The same is said of every curl: upper arms still at the sides, wrists straight, no shrug, no swing.

## Every arm exercise

| Point | Form | Rep | Check |
|---|---|---|---|
| Tempo | Lift about 1.3 s, lower about 2 s, a 0.3 s pause at each end [Wilk 2021; Schoenfeld 2015] | 1.3 / 0.3 / 2.0 / 0.35 s (`LIFT_FIRST`, `LOWER_FIRST`) | `controlled-lowering`: at least 1.5 s and slower than the lift |
| Shoulder girdle | Set: no shrug, no rolling forward to finish, no pinching back | `clavicle.elev` −6..10°, `clavicle.prot` −14..8° (`SHOULDERS_SET`) | `shoulders-set` |
| Wrists | In line with the forearm, neither bent back under the load nor curled | ≤20° of flexion or extension | `wrists-neutral`, or the catalog's own wrist check |

- **Changed:** every pushdown, the overhead extension and both cable curls ran the engine's default tempo, a 1.8 s first phase and a 1.5 s return. Their first phase is the lift, so the weight came down faster than it went up. They now lift in 1.3 s and lower in 2 s, and their phases are labelled (Push / Lockout / Return / Stretch, Press / … for the overhead, Curl / Top / Lower / Bottom). The dumbbell curls (1.4 s up, 1.8 s down) and the skull crusher (1.8 s down, 1.5 s up) were already right and now share the same numbers.

## Triceps pushdowns: rope, straight bar, single-arm underhand

| Point | Form | Rep: rope / bar / single-arm | Check |
|---|---|---|---|
| Stance | One step back from a high pulley, a slight forward hinge held still (catalog) | 14° / 15° / 14°, held | `lean-held` |
| Upper arms | At the sides and still; a few degrees forward of the torso is fine, elbows beside the ribs | 13° forward, moving <1° | `arms-at-sides` |
| Start | Elbows close to fully bent, hands in front of the chest (catalog) | 139° / 138° / 135° | `start-bent` (≥130°, was ≥110°) |
| Finish | Elbows straight; the rope's hands by the outer thighs and spread, the bar in front of the thighs, the handle by the side (catalog) | 6–7° | `elbows-straight`, `hands-by-thighs`, `bar-at-thighs`, `handle-by-side` |
| Grip | Rope palms in, bar overhand, single-arm underhand (catalog) | as listed | `neutral-grip`, `overhand`, `underhand` |
| Wrists | Straight | ≤15° / ≤16° / ≤15° | `wrists-neutral`, `wrist-straight` |
| Shoulders | No shrug or roll over the handle at lockout | see below | `shoulders-set` |

- **Changed:**
  - The straight-bar rep bent its wrists back 45° at lockout; it now holds them within 15°. Its elbows sat a centimetre inside the shoulders' line, which pressed the upper arms into the ribs: they now sit beside them.
  - The rope rep shrugged 18° and rolled its shoulders forward 21° to finish each press, with its wrists 30° off straight. It now finishes with the shoulders down (≤8° of elevation, ≤14° of protraction) and the wrists within 15°.
  - The single-arm rep started at 128° of elbow bend against 140° for the two-handed ones; it now starts at 135°.
  - The start-bent checks asked for only 110°; "close to fully bent" is 130° and more [Soucie 2011].
- **Could not get:** the rope rep still draws its shoulder blades back about 25° in the first third of the push and lets them forward again by lockout. Held as tightly as on the bar, the solve crossed the forearms as the fists parted (hands, forearms and rope strands through each other), so the rope's `shoulders-set` allows −27° of retraction. Its forearms read 66–67% against 82% for the triceps (`muscle-mismatch`), and the single-arm rep's chest reads 60% against 75%: the cable pulls at the palm, which the engine change on `master` addresses; not tuned around here.

## Cable rope overhead triceps extension

| Point | Form | Rep | Check |
|---|---|---|---|
| Stance | Staggered, slight forward hinge, held (catalog) | front heel 18 cm ahead, lean 22° | `staggered-lean` |
| Upper arms | Raised beside the head and still: the overhead position is what stretches the long head and grows it more than a pushdown [Maeo 2023; Kholinne 2018]. The catalog says how high depends on mobility; healthy shoulder flexion reaches about 165° [Soucie 2011] | 144° from the trunk's line, turning ≤9° | `arms-overhead` (≥140°, new), `elbows-high` |
| Stretch | Elbows as fully bent as possible behind the head (catalog) | 139° | `deep-stretch` |
| Lockout | Elbows straight, rope above the head (catalog) | 6° | `elbows-straight` |
| Wrists | Straight under the rope | ≤15° | `wrists-neutral` (new) |

- **Changed:** the upper arms sat 137° from the trunk; they now sit at 144° and are held there. The wrists bent back 30°; now ≤15°. The rep now declares its staggered stance, which clears six `asymmetric` warnings on the legs.
- **Not reached:** arms near Maeo's ~180°. Least effort settles at the 140° floor the check sets (144°), and the spec caps elevation at 162° to keep the shoulder out of its gimbal straight overhead; the cable also has to pass behind the head. The shoulder blades still swing −24..21° of protraction through the rep.
- **Catalog conflict:** none. Stasinaki 2018 found no difference in novices over 6 weeks, so the overhead benefit is likely but not settled.

## EZ-bar skull crusher

| Point | Form | Rep | Check |
|---|---|---|---|
| Grip | Angled inner grips, shoulder width or mildly closer (catalog) | 79% of shoulder width | `grip-width` |
| Upper arms | Vertical seen from the side, still; only the forearms move (catalog) | ≤4° off vertical, shoulders moving 7° against 135° at the elbows | `upper-arms-vertical`, `elbows-only` |
| Bottom | Bar just before the forehead (catalog) | 3 cm | `before-forehead` |
| Top | Elbows straight, bar over the shoulders (catalog) | 4°, 3 cm toward the head | `lockout` |
| Wrists | Reasonably straight, bar on the heels of the palms (catalog) | ≤20° of extension | `straight-wrists` |
| Tempo | Lowering under control, especially near the head (catalog) | 2 s down, 1.3 s up | `controlled-lowering` (new) |

- **Changed:** the tempo only. Everything else already matched.
- **Catalog conflict:** many coaches angle the upper arms 10–20° back toward the head to keep tension at lockout and lengthen the long head. The catalog asks for vertical upper arms, so the rep keeps them vertical.
- **Left:** the upper arms press 0.9 cm into the bench's back pad at mid-rep (`equipment-clip` warning, on `master` too).

## Standing dumbbell curls: underhand and hammer

| Point | Form | Rep: underhand / hammer | Check |
|---|---|---|---|
| Stance | Upright; shoulder width / hip width (catalog) | heels 33 / 24 cm apart, ≤4° lean | `upright-stance`, `stance-width` |
| Grip | Palms forward / palms in, held (catalog) | inside the grip every frame | `grip` |
| Upper arms | At the sides, still; a few degrees forward is normal | 4–7° forward, swinging ≤3° | `upper-arms-fixed`, `arms-at-sides` |
| Bottom | Elbows fully straight: the stretched end grows the arm most [Pedrosa 2023; Oliveira 2009] | ≤7° | `elbows-extended` (≤8°, was ≤12°) |
| Top | Fully flexed, forearm against the biceps (catalog) [Soucie 2011] | 131° | `full-flexion` (≥130°) |
| Shoulders | Down and still: no shrugging the weight up | elevation 8°, protraction −12..6° | `shoulders-set` (new) |
| Wrists | Straight | ≤9° | goal only |

- **Changed:** both curls held their shoulders shrugged up to 32° (the hammer curl shrugged from 9° to 32° as it curled); they now stay down. The underhand curl stopped 10° short of straight at the bottom; both now reach 3–7°. Firmer foot planting keeps the heels from sliding 1.4 cm, which the new bottom pose otherwise caused.
- **The hammer curl's front delts:** at 51% on `master` they read as a fault, but the upper arm hanging 4–7° forward is not one. With the forearm level the dumbbell sits about 30 cm in front of the shoulder, and the shoulder's flexors have to hold that. With the shoulders now set, the warning is gone. The forearms (brachioradialis) read 75% against 73% for the listed muscles: the hammer grip moves work to the brachioradialis [Kleiber 2015], which the catalog files under the biceps but the body map shows on the forearm.

## Incline dumbbell biceps curl

| Point | Form | Rep | Check |
|---|---|---|---|
| Bench | About 45° (catalog), as in Oliveira 2009 | 45°, seat flat | — |
| Body | Upper back and head on the bench, feet flat (catalog) | ≤1.0 cm off the pads | `on-bench`, `feet-flat` |
| Upper arms | Hanging plumb behind the torso, still: the shoulder extension stretches the long head [Oliveira 2009] | −3° from plumb, swinging ≤1° | `upper-arms-fixed`, `arms-at-sides` |
| Bottom / top | Straight / fully flexed | 3° / 127° | `elbows-extended`, `full-flexion` (≥125°) |
| Shoulders | Stay on the bench: no rolling forward at the top | protraction −12..7° (was up to 16°) | `shoulders-set` (new) |

- **Changed:** the shoulders rolled 16° forward off the pad at the top; they now stay back. The dumbbells' clearance from the trunk is held harder, since the new shoulder position brought their inner heads 0.5 cm into the belly and thigh mid-rep.

## Cable straight-bar biceps curl

| Point | Form | Rep | Check |
|---|---|---|---|
| Setup | Low pulley, shoulder-width underhand grip, a small step back so the cable runs mildly diagonal (catalog) | grip ±0.2 m | `underhand` |
| Upper arms | Slightly in front of the body to keep the elbows straight against the diagonal cable, then fixed (catalog) | 7° forward, moving 0° | `arms-forward`, `arms-fixed` |
| Bottom / top | Elbows straight / fully flexed (catalog) | 6° / 130° | `starts-extended`, `full-curl` |
| Torso | Upright, no swing | ≤6° | `upright` |
| Wrists | Straight | ≤16° (was 21° bent back at the top) | `wrists-neutral` (new) |
| Shoulders | Set | protraction ≤7° (was 12° at the top) | `shoulders-set` (new) |

- **Left:** upper arms 0.8 cm into the chest and forearms 1.1 cm into the belly at the top, and lats, rear delts and triceps working hardest at the top rest (`self-collision`, `muscle-mismatch` warnings, all on `master` too). At the top the cable runs from in front of the feet up to hands at the chest, so it pulls the hands toward the body and the shoulder extensors hold the arms forward against it: a real cost of this variant.

## Low-pulley dual cable biceps curl

| Point | Form | Rep | Check |
|---|---|---|---|
| Cables | 30–45° back from straight out to the sides (catalog) | 34–35° | `cable-angle` |
| Stance | Staggered, hip width, knees mildly bent (catalog) | front heel 17 cm ahead, heels 22 cm apart | `staggered` |
| Torso | Upright, shoulder blades back, chest up (catalog) | ≤8° lean, protraction ≤−6° | `proud-chest` |
| Shoulders | Back and down, not shrugged | elevation ≤8° (was up to 29°) | `shoulders-down` (new) |
| Upper arms | Still, elbows pointing toward the stations (catalog) | turning ≤6° | `arms-still` |
| Bottom / top | Elbows straight / forearms against the biceps (catalog) | 8° / 132° | `full-extension`, `full-curl` |
| Wrists | Mostly straight (catalog) | ≤16° | `wrists-straight` |

- **Changed:** the shoulders shrugged up to 29° as the arms curled; they now stay down. The rep declares its staggered stance, clearing three `asymmetric` warnings. Tempo as above.

## Opening cameras

The app's tiles and inline player show only the camera a rep opens on (`cameraHint`), so each is set to keep the working elbow, the load's path and the hands on the equipment in view for the whole rep. Azimuth is measured round the lifter from straight in front, negative toward his right.

- **Pushdowns (rope, bar, single-arm):** front-right three-quarter (azimuth −60°, 12° up, zoom 1.2). A side view hides the far arm and the rope's spread and leaves the tower's column filling half the frame; from here the tower stands behind the hands, and both elbows, the rope or bar and the feet stay in frame.
- **Overhead extension:** front-right three-quarter (−45°, 10° up, zoom 1.15). Shows the arms overhead, the rope behind the head, the cable back to the low pulley and the staggered feet; the tower sits off to the side instead of behind the lifter.
- **Skull crusher:** near side, a little above (−75°, 15° up, zoom 1.15). The side shows the upper arms staying vertical and the bar arcing to the forehead; turning 15° off it brings the far arm into view, and the bench reads as a bench.
- **Cable straight-bar curl:** front-right three-quarter (−60°, 12° up, zoom 1.12). Shows the bar's arc, the diagonal cable and the elbows in front of the hips; the low pulley stays in frame.
- **Low-pulley dual cable curl:** nearly front-on (−20°, 8° up, zoom 1.1). Both cables, both handles and the elbows pointing back toward the stations are what this curl is about; a little turn gives the arms depth.
- **Standing dumbbell curls:** front-right three-quarter (−40°, 10° up, zoom 1.15). Both dumbbells and both elbows show; a side view stacked one arm behind the other.
- **Incline curl:** near side, a little above (−70°, 15° up, zoom 1.1). Shows the arm hanging behind the torso, which is the point of the incline, with the bench and the dumbbell at the bottom in frame.
