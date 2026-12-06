# Upper-body machines already modelled: chest press, pec deck, press machines (shoulder, incline, decline, dip), ab crunch machine, preacher bench

The group holds 68 exercises in 18 families: seated, standing and lying chest presses; seated incline and reclined incline presses; seated decline presses; seated dips; seated shoulder presses and a standing Viking press; seated pec deck flyes, incline flyes and standing flyes; rear-delt flyes; preacher curls with an EZ bar or dumbbells, and one standing curl with the back against a pad; seated crunch machines, a lever crunch bench, seated back extensions, and kneeling ab-coaster and sliding core-trainer crunches. Ten machine models exist that fit some of these (`chest-press-machine`, `pec-deck`, `shoulder-press-machine`, `plate-loaded-shoulder-press`, `plate-loaded-incline-press`, `seated-dip-machine`, `ab-crunch-machine`, `preacher-bench`, plus `preacher-curl-machine` and `back-extension-bench`, which fit none here), and there are specs to copy for the chest press, pec deck fly, rear-delt fly, both shoulder presses, the incline press, the triceps dip, the overhead-handle crunch and the plate-loaded preacher curl. The preacher-curl family can be built on what exists today, except the fat-grip variants. Most of the other families either need a missing handle pair, plate horns or a weight stack on an existing model, or need a machine that does not exist yet: a lying (supine) press, a standing chest press, a standing pec fly, an incline fly, a seated decline press, a reclined incline press, a Viking press, seated back extension and front-handle crunch machines, an ab coaster and a sliding core trainer. There are three hard parts. The first is the machines that are missing. The second is the single-arm variants, where one machine arm moves and the other sits on its stop. The third is the kneeling ab coaster, whose rep is a carriage riding a curved rail, which the engine models like a leg-press sled.

Conventions: joint angles follow `src/body.ts` and `AUTHORING.md` (`shoulder.plane` 0 = arm out to the side, 90 = forward, −90 = straight back; `shoulder.twist` + = internal rotation; `forearm.pron` + = overhand, 0 = neutral, − = underhand). The reference lifter is 1.78 m with a biacromial width of about 0.405 m (`docs/form/machines.md`, preacher curl: 36 cm = 0.89 shoulder widths). Machine coordinates are read from `src/machines/anchors.json`, with Y up, the lifter facing +Z and his left at +X. "Unsourced" marks a number I estimated without a source.

## Sources

Tempo and shared machine form
- **[ACSM 2009]** American College of Sports Medicine. Progression models in resistance training for healthy adults. *Med Sci Sports Exerc* 41(3):687–708. https://pubmed.ncbi.nlm.nih.gov/19204579/ — moderate 1–2 s lifting and lowering for hypertrophy (`hypertrophyTempo`).
- **[Schoenfeld 2015]** Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/ — 0.5–8 s reps grow muscle alike.
- **[Wilk 2021]** Wilk M, Zajac A, Tufano JJ. The influence of movement tempo during resistance training on muscular strength and hypertrophy responses. *Sports Med* 51(8):1629–50. https://pmc.ncbi.nlm.nih.gov/articles/PMC8310485/ — slower lowering than lifting (`LIFT_FIRST`/`LOWER_FIRST` in `_arms.ts`).

Presses
- **[Muyor 2023]** Muyor JM et al. (2023). https://pmc.ncbi.nlm.nih.gov/articles/PMC10203828/ — machine chest press at 60% 1RM: pectoralis major 25–29%, anterior deltoid 23%, triceps long head 13%. Already in `measured.ts`, through `pin-loaded-machine-chest-press`.
- **[Schick 2010]** Schick EE et al. A comparison of muscle activation between a Smith machine and free weight bench press. *J Strength Cond Res* 24(3):779–84. https://pubmed.ncbi.nlm.nih.gov/20093960/ — pectoralis major and anterior deltoid activation hardly change when the bar path is guided; the middle deltoid (a stabilizer) drops. Used here to carry free-weight pressing EMG over to guided machines.
- **[Rodríguez-Ridao 2020]** Rodríguez-Ridao D, Antequera-Vique JA, Martín-Fuentes I, Muyor JM. Effect of five bench inclinations on the electromyographic activity of the pectoralis major, anterior deltoid, and triceps brachii during the bench press exercise. *IJERPH* 17(19):7339. https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505/ — at 0/15/30/45/60°, the upper pectoralis peaks at 30°, the middle and lower pectoralis at 0°, and the anterior deltoid keeps rising to 60° (significantly from 45° up). This is the basis for the incline and super-incline press angles.
- **[Lauver 2016]** Lauver JD, Cayot TE, Scheuermann BW. Influence of bench angle on upper extremity muscular activation during bench press exercise. *Eur J Sport Sci* 16(3):309–16. https://pubmed.ncbi.nlm.nih.gov/25799093/ — at −15°, 0°, 30° and 45°, the lower pectoralis reads 100% MVIC at −15° against 72% at 45°: a decline keeps the sternal pectoralis working.
- **[Saeterbakken 2017]** Saeterbakken AH, Mo DA, Scott S, Andersen V. The effects of bench press variations in competitive athletes on muscle activity and performance. *J Hum Kinet* 57:61–71. https://pmc.ncbi.nlm.nih.gov/articles/PMC5504579/ — flat, +25° and −25° 6RM presses: the sternal pectoralis is about as active in the decline as on the flat; the incline shifts work to the anterior deltoid.
- **[Glass 1997]** Glass SC, Armstrong T. Electromyographical activity of the pectoralis muscle during incline and decline bench presses. *J Strength Cond Res* 11(3):163–7. Cited via the discussion in Rodríguez-Ridao 2020 (URL above); I could not reach the original — at +30° against −15°, the lower pectoralis is greater in the decline and the upper pectoralis is alike in both.
- **[Coratella 2022]** Coratella G et al. Front vs back and barbell vs machine overhead press: an electromyographic analysis. *Front Physiol* 13:825880. https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2022.825880/full — machine overhead press: anterior deltoid and triceps lead; lateral deltoid, upper pectoralis and upper trapezius follow.
- **[Saeterbakken 2013]** Saeterbakken AH, Fimland MS. Effects of body position and loading modality on muscle activity and strength in shoulder presses. *J Strength Cond Res* 27(7):1824–31. https://pubmed.ncbi.nlm.nih.gov/23096062/ — a backrest steadies a seated press; standing raises the trunk stabilizers.
- **[McKenzie 2022]** McKenzie A et al. Bench, bar, and ring dips: do kinematics and muscle activity differ? *IJERPH* 19(20):13211. https://pmc.ncbi.nlm.nih.gov/articles/PMC9603242/ — the triceps lead every dip; depth is set by how far the shoulder extends behind the trunk.
- **[ExRx dip]** ExRx.net, Lever Triceps Dip. https://exrx.net/WeightExercises/Triceps/LVTriDip — "allow lever bar to raise with elbows pointing back until shoulders are slightly stretched".

Flyes
- **[Rocha Júnior 2007]** Rocha Júnior VA et al. Comparison among the EMG activity of the pectoralis major, anterior deltoid and triceps brachii during the bench press and peck deck exercises. *Rev Bras Med Esporte* 13(1):51–4. https://scielo.br/j/rbme/a/wZB7qVqH98pXGzH9p4kyg5Q/?lang=en — the pec deck works the pectoralis major and anterior deltoid as hard as the bench press; the triceps barely.
- **[Solstad 2020]** Solstad TEJ et al. A comparison of muscle activation between barbell bench press and dumbbell flyes in resistance-trained males. *J Sports Sci Med* 19(4):645–51. https://pmc.ncbi.nlm.nih.gov/articles/PMC7675616 — the free-weight fly works the pectoralis less than a bench press at 6RM; the biceps works more in the fly (elbow held bent). Its review cites the pec deck as comparable to the bench press.
- **[Botton 2013]** Botton CE et al. Electromyographical analysis of the deltoid between different strength training exercises. *Medicina Sportiva* 17(2):67–71. https://lida.sport-iat.de/ta/Record/4029334 — reverse pec deck at 10RM: posterior deltoid about 90%, middle deltoid about 48%; pec deck anterior deltoid about 50%.
- **[Franke 2015]** Franke RA et al. Analysis of anterior, middle and posterior deltoid activation during single and multijoint exercises. *J Sports Med Phys Fitness* 55(7–8):714–21. https://pubmed.ncbi.nlm.nih.gov/24947920/ — the reverse pec deck works the posterior deltoid more than a row or a pulldown.
- **[Contreras 2013]** Contreras B et al. Effect of hand position on EMG activity of the posterior shoulder musculature during a horizontal abduction exercise. https://scholars.nova.edu/en/publications/effect-of-hand-position-on-emg-activity-of-the-posterior-shoulder/ — on a reverse fly machine, a neutral grip works the posterior deltoid and infraspinatus more than a pronated (overhand) grip.

Curls
- **[Oliveira 2009]** Oliveira LF et al. Effect of the shoulder position on the biceps brachii EMG in different dumbbell curls. *J Sports Sci Med* 8(1):24–9. https://pmc.ncbi.nlm.nih.gov/articles/PMC3737788/ — the preacher curl loads the biceps hardest near extension and little at the top, where the forearm stands over the elbow; the standing and incline curls peak near the top.
- **[Pedrosa 2023]** Pedrosa GF et al. Training in the initial range of motion promotes greater muscle adaptations than at final in the arm curl. *Sports* 11(2):39. https://pmc.ncbi.nlm.nih.gov/articles/PMC9960616/ — preacher curls in the extended half (0–68°) grew the elbow flexors more, so use the stretched end.
- **[Marcolin 2018]** Marcolin G et al. Differences in electromyographic activity of biceps brachii and brachioradialis while performing three variants of curl. *PeerJ* 6:e5165. https://peerj.com/articles/5165 — dumbbell, straight-bar and EZ-bar curls at 65% 1RM: the biceps and brachioradialis work through the full range in all three; the EZ bar's semi-supinated grip shifts some work to the brachioradialis.
- **[Kleiber 2015]** Kleiber T, Kunz L, Disselhorst-Klug C. Muscular coordination of biceps brachii and brachioradialis in elbow flexion with respect to hand position. *Front Physiol* 6:215. https://pmc.ncbi.nlm.nih.gov/articles/PMC4526813/ — the biceps reads alike supinated and neutral; the brachioradialis takes over as the forearm pronates (reverse and hammer curls).
- **[Coratella 2023]** Coratella G et al. Biceps brachii and brachioradialis excitation in biceps curl exercise: different handgrips, different synergy. *Sports* 11(3):64. https://pubmed.ncbi.nlm.nih.gov/36976950/ — the supinated grip excites the biceps most; pronated (reverse) and neutral grips excite the brachioradialis more.
- **[Krings 2021]** Krings BM et al. Impact of fat grip attachments on muscular strength and neuromuscular activation during resistance exercise. *J Strength Cond Res* 35(Suppl 1):S152–7. https://pubmed.ncbi.nlm.nih.gov/30694963/ — Fat Gripz raised forearm EMG on pulls; on the concentration curl, EMG did not differ.
- **[Soucie 2011]** Soucie JM et al. Range of motion measurements: reference values. *Haemophilia* 17(3):500–7. https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html — passive elbow flexion is about 145–150°; under load, "fully bent" means 130° or more.

Trunk
- **[Sundstrup 2012]** Sundstrup E et al. Swiss ball abdominal crunch with added elastic resistance is an effective alternative to training machines. *Int J Sports Phys Ther* 7(4):372–80. https://pmc.ncbi.nlm.nih.gov/articles/PMC3414069 — seated crunch machine at 10RM: rectus abdominis 84%, rectus femoris 65% of maximum.
- **[Escamilla 2006]** Escamilla RF et al. Electromyographic analysis of traditional and nontraditional abdominal exercises. *Phys Ther* 86(5):656–71. https://pubmed.ncbi.nlm.nih.gov/16649890/ — curling the spine loads the rectus abdominis; hip flexion loads the rectus femoris and psoas instead; devices that raise the knees (Ab Revolutionizer, hanging knee-up) show high rectus femoris activity.
- **[Stenger 2013]** Stenger LM. *Electromyographic comparison of a variety of abdominal exercises to the traditional crunch.* MS thesis, University of Wisconsin–La Crosse. https://minds.wisconsin.edu/handle/1793/67303 ; ACE summary: https://acefitness.org/certifiednews/images/article/pdfs/ACE%20AbsStudy.pdf — of the devices tested, which included the Ab Coaster, none beat the crunch for the upper or lower rectus abdominis. The ACE summary singles out the Ab Coaster and Ab Straps for higher rectus femoris (hip flexor) activity. It is an unpublished thesis, so weak evidence.
- **[Troke 2005]** Troke M et al. A normative database of lumbar spine ranges of motion. *Man Ther* 10(3):198–206. https://research.brighton.ac.uk/en/publications/a-normative-database-of-lumbar-spine-ranges-of-motion/ — young adults flex the lumbar spine about 70° and extend it about 25–30°.
- **[San Juan 2005]** San Juan JG et al. Effects of pelvic stabilization on lumbar muscle activity during dynamic exercise. *J Strength Cond Res* 19(4):903–7. https://wp.wwu.edu/junsanjuan/files/2015/10/San-Juan-2005-Effects-of-pelvic-stabilization-on-lumbar-muscle-activity-during-dynamic-exercise-15ox5o2.pdf — on a lumbar extension machine, the lumbar multifidus works more when the pelvis is held (thigh and foot restraints), and the hamstrings less.
- **[Graves 1994]** Graves JE et al. Pelvic stabilization during resistance training: its effect on the development of lumbar extension strength. *Arch Phys Med Rehabil* 75(2):210–5. https://digitalcommons.usm.maine.edu/sportscience/66 — without a pelvic restraint, a seated back extension is mostly hip extension: this is the catalog's "move at the spine, not the hips".

Machines (dimensions and descriptions)
- **[HS Horizontal Bench]** Hammer Strength Plate-Loaded Iso-Lateral Horizontal Bench Press. https://lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-horizontal-bench-press — 153 × 175 × 146 cm (L × W × H), 109 kg, a 5° angled seat, 4 horns, up to 5 × 20 kg per arm. Reference for the lying press.
- **[HS Decline]** Hammer Strength Plate-Loaded Iso-Lateral Decline Chest Press. https://lifefitness.com/en-us/catalog/strength-training/plate-loaded/iso-lateral-decline-chest-press — 145 × 170 × 173 cm; seat set so the handles sit slightly below mid-chest; seat belt.
- **[HS Super Incline]** Hammer Strength Plate-Loaded Iso-Lateral Super Incline Press. https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-super-incline-press — "a slightly steeper angle and a forward motion" than the HS incline press, combining shoulder press and incline press. No angle is published.
- **[HS Seated Dip]** Hammer Strength Plate-Loaded Seated Dip. https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-seated-dip — the reference for the existing `seated-dip-machine`.
- **[HS Select Back Ext]** Hammer Strength Select Back Extension (selectorized, seated). https://www.lifefitness.com/en-gb/catalog/strength-training/selectorized/hammer-strength-select-back-extension — a seated back extension with a roller pad on a lever behind the upper back.
- **[LF Oblique Crunch]** Life Fitness Plate-Loaded Abdominal/Oblique Crunch. https://www.lifefitness.com/en-eu/catalog/strength-training/plate-loaded/plate-loaded-abdominal-oblique-crunch — a plate-loaded seated crunch with overhead handles, where the seat and leg lever move.
- **[Cybex Ion]** Cybex Ion Series Pectoral Fly / Rear Deltoid. https://www.lifefitness.com/en-nl/catalog/cybex/cybex-products/cybex-ion-series-pectoral-fly-rear-deltoid — 155 × 191 × 206 cm; articulating arms adjust to forearm length. A combined pec deck / rear delt with arm pads.
- **[Ab Coaster CS3000]** The Abs Company AbCoaster CS3000 data sheet. https://strengthwarehouseusa.com/cdn/shop/files/The_Abs_Company_AbCoaster_CS3000_Data_Sheet.pdf and sell sheet https://www.banditfitness.com/cdn/shop/files/Ab_Coaster_CS3000_Sell_Sheet_2023.pdf — 61–69" L × 28–33" W × 58" H (155–175 × 71–84 × 147 cm; the two sheets disagree); a curved rail and a knee carriage that swivels; plate horn on the carriage.
- **[Total Gym Core]** Total Gym ELEVATE Core ADJ. https://totalgym.com/products/adjustable-core-trainer — an inclined aluminium rail with a sliding knee carriage, a fixed front frame with forearm pads and handles, and 7 incline levels. The reference for the "incline sliding core trainer"; the catalog's alternative name "Total Gym Core Trainer Scrunch" names it.
- **[Strength Shop Viking]** Strength Shop Viking Press (strongman shoulder press machine). https://www.strengthshop.co.uk/collections/strongman/products/viking-press-strongman-shoulder-press-machine — standing, lever arms hinged at the floor at the front, handle height adjustable over 13 settings from 93 to 154 cm.
- **[Gymleco Viking]** Gymleco 038 Viking Press. https://www.gymleco.com/wp-content/uploads/2022/05/038_Gymleco_Viking_Press.pdf — standing shoulder press machine with two handle shapes (neutral and pronated).
- **[EXCEED Viking]** Bench Fitness EXCEED Viking Press spec sheet. https://cdn.shopify.com/s/files/1/2716/9828/files/EXCEED_Viking_Press-_Spec_sheet.pdf — dual adjustable knurled handles; adjustable range of motion.

No web source gave pivot positions, pad sizes or lever lengths for any missing machine. Where the dossier gives those numbers, they come from the photos the catalog ships, scaled to the 1.78 m lifter and to the existing canonical machines. They are marked as estimates.

## Equipment

### What exists, and the state each family needs

Read from `src/machines/anchors.json` and the factories. Seat heights are the seat top at `seatOffset` 0.

| Machine (factory) | Geometry that matters | Moving nodes and state | Fits families |
|---|---|---|---|
| `chest-press-machine` (`chestPressMachine`) | Seat top 0.46 m at z 0.14, rail −0.06..+0.14. Back pad reclined 8° from vertical (normal [0, 0.139, 0.99]), origin z −0.03. Overhead pendulum arms on axles at (±0.33, 1.86, 0.40). Two handle pairs per arm: `handle_L/R` horizontal press grips at (±0.26, 1.00, 0.20), 0.14 m long, palms down and turned 10°; `neutral_L/R` vertical grips at (±0.33, 0.98, 0.13), 0.15 m long. Each handle sits 0.88 m from its axle. Stack: 0.42 m of lift per radian, 0.94 m of travel. | `pressDeg` / `pressDegL` / `pressDegR` −10..40°, `seatOffset`. The stack follows the mean of both arms. | Seated chest press (all 7). The pin-loaded spec runs `seatOffset` 0.04. Plate-loaded variants draw a stack, not horns (see below). |
| `pec-deck` (`pecDeckMachine`) | Seat top 0.45 m, rail −0.08..+0.12. Back pad vertical, origin (0, 0.63, −0.10), 0.28 × 0.40 m. Axles vertical over the shoulders at (±0.19, 1.97, 0.01); handles hang to y 1.00 at radius 0.62 m. Handles are vertical neutral grips only (axis [0,1,0], 0.22 m long). Stack 1.04 m. | `openDeg` (−30..215°, 0 = straight ahead of the pad), `openDegL/R`, `restDeg` (where the pins stop the arms), `seatOffset`. For flyes, `restDeg` 95; for rear-delt flyes, `yawDeg` 180 and `restDeg` 192. | Pec deck fly (5) and rear-delt fly (4). It lacks horizontal (overhand) handles, elbow and forearm pads, and plate horns. |
| `shoulder-press-machine` (`shoulderPressMachine`) | Seat top 0.44, back reclined 10°. Rear axles at (±0.42, 1.36, −0.92). Neutral handles angled forward (axis [0, −0.342, 0.94]) at (±0.27, 1.07, −0.08). Stack 0.30 m per radian. | `pressDeg` (−12..60°), `seatOffset`. The existing spec runs 0.05. | Shoulder press: the neutral pin-loaded rep exists. The overhand pin-loaded rep needs overhand handles. |
| `plate-loaded-shoulder-press` | Same frame and axles as above. Overhand handles out to the sides (axis X) at (±0.29, 1.07, −0.10), 0.20 m long. Horns at (±0.47, 1.23, −0.55). No stack. | Same. | Shoulder press: the overhand plate rep exists. The neutral plate rep needs neutral handles. |
| `plate-loaded-incline-press` | Seat top 0.44. Back reclined 15° from vertical (normal [0, 0.259, 0.966]), pad 0.86 m long. High rear axles at (±0.44, 1.92, −0.70). Overhand handles at (±0.29, 0.96, −0.07), palms down and forward (palmNormal [0, −0.906, 0.423]). Horns. No stack. | `pressDeg` (−8..40°), `seatOffset`. | Seated incline press and super incline. The reclined, lying incline presses need a backrest at 35–45° from horizontal (see below). Pin-loaded variants lack a stack. |
| `seated-dip-machine` | Seat top 0.44, back reclined 4°, short pad 0.52 m. See-saw arms on axles behind the seat at (±0.37, 0.68, −0.90). Grips beside the torso at (±0.24, 0.94, −0.03), tilted 55° nose-up, 0.175 m long. Horns at the back at (±0.42, 0.555, −1.33). | `dipDeg` (−12..40°), `seatOffset`. | Seated dips (3). Pin-loaded variants lack a stack. There is no grip-width setting, no outward-rotated grips for the chest dip, and no thigh pad. |
| `ab-crunch-machine` | Seat top 0.44, back pad 0.46 m reclined 4°, origin z −0.13. The `arm` frame turns on side axles at (0, 0.76, −0.06), carrying neutral handles beside the head at (±0.165, 1.32, 0.15) and elbow pads at (±0.19, 0.99, 0.315). Stack 0.35 m per radian. | `crunchDeg` (−5..50°), `seatOffset`. | Only the overhead-handle crunch. No chest pad, no front handles, no foot rollers, no moving seat. |
| `preacher-bench` | Seat top 0.52 at z −0.41, fixed. Arm pad 0.60 × 0.40 m at 45°: surface origin (0, 0.96, 0.00), normal [0, 0.707, 0.707], top edge about 0.948 m. Bar rests (hooks) at (±0.32, 0.704, 0.39). Nothing articulated. | None. Seat height is fixed (see open questions). | All preacher curls (12). Too short for the back-supported standing curl. |
| `preacher-curl-machine` | Lever machine. | — | Not used in this group. |
| `back-extension-bench` | The 45° hyperextension bench. | — | Not used: the group's back extensions are seated machines. |

**Loading on existing machines.** A plate-loaded variant on a machine that only has a stack (chest press, pec deck) can use `leverLoad` with the stack's share, which moves the same moment profile as a pin-loaded arm. That is a depiction compromise: the rep then shows a stack where the catalog says plates. Doing it properly means the GLB gets plate horns (`points.horn_L/R`) and the spec uses `hornLoad` plus `hornPlates`, as the incline press and shoulder press do. The other way round (a pin-loaded variant on a horn machine: incline press, dip, shoulder press handles) means adding a stack tower and `lift` to the factory, as `leverPress("shoulder-press-machine", 0.3)` does. I recommend fixing the machine rather than the spec in both cases, because the load profile differs: a horn's moment rises and falls with the arm angle, while a stack's is constant (`docs/form/machines.md`, "Load").

**Single-arm variants.** Every lever factory in this group takes per-arm angles (`pressDegL/R`, `openDegL/R`, `dipDegL/R`). The idle arm sits at its stop (`restDeg`, or press 0) and the factory's stack lift uses the mean of the two arms. That mean is wrong for one arm: one arm turning through θ lifts the stack by `lift·θ/2`, so the same weight lifts half as far. Keep `SHARE` as the per-arm share. The stack visual then rises at half speed, which is right for an iso-lateral plate machine (each arm carries its own plates) and close enough for a single selector stack.

### Missing machines and parts

Each item lists what it is, the catalog labels it stands for, dimensions, moving parts, where the lifter is, what he touches, and which exercises need it.

#### 1. Handle and pad additions to existing models (cheap, unblocks 10 exercises)

- **`pec-deck`: overhand horizontal handles.** Add a second grip per arm: a horizontal bar at the bottom of each vertical arm, pointing toward the midline when the arms are at the T, 0.20 m long, 30–33 mm across, about 0.04 m below the neutral grip's lower end. That puts it at y ≈ 0.90 m at `seatOffset` 0 (estimate, from the reference photos `app-ios/Assets/ExerciseImages/1a05c6f170d880cfb83be785c3640967_*` and `1a15c6f170d88061a160d397574438af_*`, where the overhand handle is the bottom crossbar of the arm's "L"). Name it `overhand_L/R`, `grip: "press"`. Used by `overhand-grip-pec-deck-fly`, `overhand-grip-machine-rear-delt-fly` and `single-arm-machine-rear-delt-fly`.
- **`pec-deck`: arm pads (the "Nautilus pec deck").** Two vertical pads per arm, 0.10 m wide × 0.35 m tall (estimate), their faces 0.30–0.34 m from the axle on the side toward the lifter, from just above elbow height (≈ seat + 0.50 m) up to forearm length, with a short horizontal handle at the top. The forearm lies on the pad with the elbow bent 90°, and the pad carries the push at the elbow and forearm, not the hand. That is a different moment arm from the handle on the 0.62 m radius. Used by `machine-fly-with-arm-pads` and `single-arm-machine-fly-with-arm-pad`. The Cybex Ion pec fly/rear deltoid (155 × 191 × 206 cm) is a reference machine [Cybex Ion].
- **`pec-deck`: plate-loaded version.** Plate-loaded pec decks put a horn on each arm behind the pivot. Rather than a new frame, add `horn_L/R` points on the arms opposite the handles, at about 0.25 m radius and 1.85 m up (estimate), and drop the stack visual, or add a `plate-loaded-pec-deck` GLB sharing the frame. Used by `seated-plate-loaded-machine-chest-fly`, `single-arm-plate-loaded-machine-chest-fly`, `plate-loaded-machine-rear-delt-fly` and `single-arm-plate-loaded-pec-deck-rear-delt-fly`. Until then, use the stack with `leverLoad` (the depiction compromise above).
- **`shoulder-press-machine` + `plate-loaded-shoulder-press`: the missing handle pair.** Copy the other machine's handles onto each, as `chest-press-machine` carries both `handle_*` and `neutral_*`. The pin machine gets `overhand_L/R` at (±0.29, 1.07, −0.10) with axis X; the plate machine gets `neutral_L/R` at (±0.27, 1.07, −0.08) with axis [0, −0.342, 0.94]. The pivots are identical, so the reach from axle to handle is identical. Used by `pin-loaded-machine-shoulder-press` and `neutral-grip-plate-loaded-machine-shoulder-press`.
- **Stacks on horn machines.** `plate-loaded-incline-press` and `seated-dip-machine` need pin-loaded twins. The cheapest route is a factory option that adds the `stack_tower` part and a `lift`, like `leverPress(id, lift)`. Lift per radian: incline press about 0.30 m (as the shoulder press); dip about 0.35 m (estimate). Used by `seated-pin-loaded-machine-incline-press`, the two reclined pin incline presses, `seated-pin-loaded-machine-chest-dip` and `seated-pin-loaded-machine-triceps-dip`.
- **`plate-loaded-incline-press`: adjustable backrest.** The reclined ("lie down on the back pad") incline presses need the backrest at 35–45° above horizontal, with the handles at mid-to-upper chest and the press going straight up, perpendicular to the floor. That is the Hammer Strength Iso-Lateral Incline Press and the "multi-press at its incline setting". The canonical incline press has its backrest fixed at 75° above horizontal (15° from vertical), which suits the seated incline. Either add a `backrest` node (like `adjustable-bench`, 0–85°) with axles that move with it, or build a separate `incline-bench-press-machine` (estimate: backrest 40° above horizontal, seat 0.44 m, axles low behind the head at about (±0.45, 0.70, −0.95) so the handles' arc near lockout runs within 10° of vertical, horns on the arms). Used by `plate-loaded-machine-incline-bench-press`, `single-arm-plate-loaded-machine-incline-bench-press`, `reclined-pin-loaded-machine-incline-press` and `reclined-neutral-grip-pin-loaded-machine-incline-press`.
- **`seated-dip-machine`: grip width.** The chest dip's handles are "rotated outward" (wider) and the triceps dip's inward. Add `wide_L/R` grips 0.06 m further out (x ±0.30, estimate) on the same arms, or accept `at: ±0.04` along the existing 0.175 m grip.

#### 2. `lying-chest-press`: supine plate- and pin-loaded press (7 exercises)

- **What it is.** A flat bench with two lever arms that press straight up over the chest. The Hammer Strength Iso-Lateral Horizontal Bench Press is plate-loaded, 153 × 175 × 146 cm, with a 5° angled seat and four horns [HS Horizontal Bench]. Pin-loaded lying presses put a stack at the head end. The catalog labels are "Horizontal pin-loaded chest press" and "Horizontal plate-loaded chest press", which `equipment-map.ts` wrongly maps to the upright `chest-press-machine`. The decline version is "Lying decline press machine", currently `press-machine`.
- **Dimensions (estimates scaled from the HS footprint and a 1.78 m lifter).** Bench pad 0.30 m wide, 1.20 m long, top at 0.45 m, running along Z with the head end at −Z. Head-end uprights carry the axles 0.90–1.00 m above the floor and about 0.30 m behind the head end of the pad, x ±0.45 m. Arms run forward over the lifter to handles 0.40–0.45 m above the pad (bind, arms on the stops), over the lower-to-middle chest at about 0.45 m from the head end of the pad. Handles: horizontal overhand grips 0.20 m long at x ±0.25–0.32, plus vertical neutral grips 0.15 m long at x ±0.30 for the neutral variants. Horns behind the axles at the head end, or a 0.9 m stack tower at the head end for the pin machine.
- **Moving parts.** `arm_L/R` turn about X at the axles over about 0–45°. The handle rises 0.30–0.35 m from the stop to lockout, along an arc whose tangent at mid-press is within 10° of vertical, which a head-end axle 0.6–0.7 m from the handle gives. Plus `stack`, or horns.
- **Lifter.** Supine, head toward −Z, face up, and here the engine's "facing +Z" convention breaks: the lifter's head points along −Z, so `root.pitch` ≈ −90 with the feet toward +Z. Feet flat on the floor either side of the bench (`plantBothFeet` at z ≈ pad foot end − 0.1), or, for `lying-feet-up-plate-loaded-machine-chest-press`, legs straight, together and off the floor, thighs on the pad (`hip.flex` ≈ 0–10, `knee.flex` ≈ 0–10). Upper back, buttocks and head on the pad.
- **Decline variant.** Pad declined 15–20° head-down (unsourced; the decline benches studied were −15° [Lauver 2016; Glass 1997] and −25° [Saeterbakken 2017]), with an ankle and foot roller at the high (foot) end that the lifter hooks his feet under. The axles move with the decline so the handles still sit over the lower chest. One GLB with a `decline` state (0 or about −18°) serves both, but the roller only appears in the decline state. The existing `decline-bench` (free-weight, 1.21 × 1.27 × 1.61 m) has a foot roller that could be copied.
- **Exercises.** `lying-pin-loaded-machine-chest-press`, `lying-plate-loaded-machine-chest-press`, `lying-neutral-grip-pin-loaded-machine-chest-press`, `lying-neutral-grip-plate-loaded-machine-chest-press`, `lying-single-arm-plate-loaded-machine-chest-press`, `lying-feet-up-plate-loaded-machine-chest-press` (flat) and `lying-machine-decline-press` (decline). Two models (pin with a stack, plate with horns) or one with both are acceptable. One frame with a stack/horn option is the cheapest.

#### 3. `standing-chest-press` (2 exercises)

- **What it is.** "Standing chest press": a plate-loaded standing machine. The lifter stands on a footplate with his back against a tall upright back pad. Two lever arms pivot low behind and below him and carry long vertical handles (or several pairs of horizontal handles at different heights) beside his chest. The catalog mentions a "range limiter", a "safety arm" the arms rest on and a "foot pedal" that re-engages it. The arms "arc mildly downward during the lowering phase", which means the pivot is below the handles. Both catalog entries share the label, and `equipment-map.ts` sends them to `chest-press-machine`, which is wrong (no seat; the lifter stands).
- **Dimensions (estimates; no spec sheet found).** Footplate 0.60 × 0.45 m at y 0.10. Back pad 0.30 × 1.10 m, vertical, from y ≈ 0.75 to 1.85 m. Axles at about (±0.40, 0.35, −0.45), behind and below the lifter. Arms 1.0–1.1 m long, rising forward past the hips to handles at the lower chest, about 1.25–1.35 m high at the bottom of the rep and z ≈ +0.05..+0.15 (beside the chest). Vertical neutral handles 0.30–0.40 m long (to cover lifter heights) for the neutral variant; horizontal overhand handle pairs at 1.20, 1.30 and 1.40 m for the other. Horns on the arms behind the axles. A safety arm and a foot pedal near the footplate (non-moving in the rep).
- **Moving parts.** `arm_L/R` about X: press 0–40°. The handles move forward about 0.40 m and rise about 0.05–0.10 m over the press (a low pivot gives an arc that rises forward).
- **Lifter.** Standing on the plate, feet hip to shoulder width, back, hips and head on the pad, facing +Z. Support `standing`, plus a rest contact on `upperBack`.
- **Exercises.** `standing-plate-loaded-machine-chest-press`, `standing-neutral-grip-plate-loaded-machine-chest-press`.

#### 4. `seated-decline-press` (3 exercises)

- **What it is.** "Seated pin-loaded decline press" and "Seated plate-loaded decline press": a seated chest press whose handles travel forward and down. Examples are the Hammer Strength Iso-Lateral Decline Chest Press, 145 × 170 × 173 cm [HS Decline], and two-stack pin-loaded decline presses ("This style of machine normally has two weight stacks", catalog). The existing `chest-press-machine` cannot stand in for it, because its pendulum arc runs from 13° downward to about 25° upward over its press, a flat press overall.
- **Required path.** From the lower chest (handles level with or slightly below the bottom of the sternum, about 1.00–1.05 m at a 0.46 m seat), the handles travel 0.35–0.45 m forward along a line 15–25° below horizontal, which matches the decline benches studied at −15° and −25° [Lauver 2016; Saeterbakken 2017]. A single pivot whose arc stays within ±10° of that line over a 35–40° swing needs about 0.6 m of radius, from axles above and in front of the shoulders (estimate: (±0.40, 1.95, 0.60) for handles at (±0.28, 1.02, 0.20)), or from axles low behind the seat with arms rising forward. HS uses high pivots. Overhand handles out to the sides (the catalog says "palms facing down", "moderately outside shoulder width"). Seat belt or thigh pad optional. Back pad near vertical (5–10° recline). Two stacks for the pin version, horns for the plate version.
- **Exercises.** `pin-loaded-machine-decline-press`, `plate-loaded-machine-decline-press`, `single-arm-plate-loaded-machine-decline-press`.

#### 5. `viking-press` (1 exercise)

- **What it is.** "Viking press machine": standing, two lever arms (linked or independent) hinged near the floor in front of the lifter, whose free ends carry handles at shoulder height. The lifter stands between or behind them and presses up. The arc runs up and slightly back toward the lifter at lockout, because the hinge is in front [Strength Shop Viking; Gymleco Viking; EXCEED Viking]. Handle height is adjustable from 93 to 154 cm over 13 settings [Strength Shop Viking]. Grips are neutral or pronated (Gymleco has both shapes).
- **Dimensions (estimates).** Platform 1.0 × 0.8 m at y 0.05. Hinge axle at (0, 0.15, +0.90), in front of the lifter's feet, across X. One lever frame (or two) 1.0–1.2 m long, rising back toward the lifter to a crossbar with handle pairs at x ±0.22 (neutral, pointing forward) and ±0.30 (pronated, along X), about 1.45 m high at the bottom of the rep for a 1.78 m lifter (front-deltoid height). Horn at the top of the lever or at the hinge end.
- **Moving parts.** `lever` turns about X over about 0–40°. The handles rise about 0.45–0.50 m to about 1.95–2.00 m at lockout, and move about 0.15 m toward the lifter.
- **Lifter.** Standing, facing +Z (toward the hinge), feet hip width, slight forward lean of the trunk (5–10°) to stay under the arc. Support `standing`.
- **Exercise.** `machine-viking-press` (no catalog instructions and no photos; see its family).

#### 6. `incline-fly-machine` (2 exercises)

- **What it is.** "Plate-loaded incline fly": a reclined bench (35–45° above horizontal) with two fly arms whose axles are tilted perpendicular to the backrest, above the shoulders, so the hands sweep up and together over the upper chest. `pec-deck` cannot do this, because its axles are vertical.
- **Dimensions (estimates).** Seat 0.44 m. Backrest 40° above horizontal, 0.30 × 0.85 m. Axles above each shoulder joint, along the backrest normal, at about 0.10 m in front of the shoulder. Handles at 0.60 m radius, vertical-ish (neutral, palms toward each other at the finish). Horns on the arm opposite the handle. The catalog notes horns close together that cannot take full 20 kg plates.
- **Moving parts.** `arm_L/R` about the tilted axles, from the arms out to the sides (about 0° = arm in the plane of the backrest) to the hands nearly touching over the chest (about 90°).
- **Lifter.** Reclined on the backrest, buttocks on the seat, feet flat, head on or just off the pad.
- **Exercises.** `incline-machine-fly`, `single-arm-incline-machine-fly`.

#### 7. `standing-pec-fly` (2 exercises)

- **What it is.** "Standing pec fly": a dedicated standing pec fly, or a "multi flight" (Cybex), with two lever arms on pivots at shoulder height on either side of a footplate. The lifter stands facing the machine ("facing toward the machine with the handles slightly in front of your torso"), holds horizontal handles at or above shoulder height with palms down, and sweeps them "downward and inward" until they nearly touch in front of the hips or lower chest. The pivots must align with the shoulders ("align the machine's pivot points with the height of your shoulders"), and the axles point forward (along Z), so the arms swing in the frontal plane, adducting.
- **Dimensions (estimates).** Footplate 0.70 × 0.50 m at y 0.10, adjustable or not. Two uprights at x ±0.55 with axles (along Z, or tilted 10–20° down toward the front) at the lifter's shoulder height, about 1.45 + 0.10 = 1.55 m above the floor on the footplate, z ≈ 0 to −0.05. Arms 0.55–0.65 m long to horizontal handles 0.20 m long. Stack behind (pin-loaded). Handles start near shoulder height, out to the sides and slightly in front.
- **Moving parts.** `arm_L/R` about their Z-axles, from about 90° (horizontal, out to the sides) to about 20° from vertical (handles together in front of the lower chest or hips).
- **Lifter.** Standing on the footplate, slight hip hinge (trunk 10–20° forward, "sitting your buttocks slightly backward with a slight knee bend"), chest up.
- **Exercises.** `standing-machine-chest-fly`, `standing-single-arm-machine-pec-fly`. A `cable-crossover` high-to-low fly is the nearest existing depiction, but it is a different exercise, so I don't recommend it.

#### 8. `seated-back-extension` with front handles: the ab/back combination machine (3 exercises)

- **What it is.** "Seated pin-loaded back extension" and "Plate-loaded back extension" (seated). Photos `1a45c6f170d8801cbc4de021fccb0fd8_*` show a Precor/Cybex-style machine: a seat, a lower-back (hip) pad, a foot bar in front, a weight stack beside, and a roller pad on a lever behind the upper back that pivots at about the lifter's lumbosacral level. The lifter sits upright-to-rounded with arms crossed on the chest and pushes the roller back by extending the spine. Hammer Strength Select Back Extension is a selectorized example [HS Select Back Ext]. The pin-loaded "crunch with front handles / straight elbows" machine is the same frame turned round: "combination machines that allow you to perform a back extension (if the handles are situated further forward) or a crunch". One GLB can serve both with a lever carrying the back roller and, on the other side, a pair of front handles. `equipment-map.ts` maps "back extension" to `ab-crunch-machine`, which has no back roller.
- **Dimensions (estimates from the photos, scaled to the lifter).** Seat 0.40 × 0.35 m, top at 0.50 m (higher than a press seat; the feet go on a bar). Foot bar (or two) at 0.20–0.30 m high, 0.45–0.55 m in front of the seat front, adjustable along Z by about ±0.10 m. Lower-back/hip pad 0.30 × 0.20 m behind the sacrum at seat + 0.10..0.30 m. Lever axle across X at about seat height + 0.10 m, beside the hips, at the lifter's L5–S1 (estimate (±0.30, 0.60, −0.05)). Roller pad, 0.40 m wide and 0.12 m in diameter, on the lever at about 0.45–0.50 m radius from the axle (behind the shoulder blades). For the crunch side, handles 0.12 m long, neutral, on arms reaching forward to about 0.55 m in front of the shoulders at shoulder height. Stack to the lifter's right; horn on the lever for the plate version.
- **Moving parts.** `lever` about X: roughly 35–40° of travel. Back extension: from the trunk rounded forward (roller ~30° forward of vertical) to about 5–10° behind vertical. Crunch: the handles move about 0.25–0.30 m down and forward. Plus `stack` or horn, and the foot bar's Z setting.
- **Lifter.** Seated, facing +Z, feet on the foot bar, hips against the low pad, knees at 80–100°.
- **Exercises.** `machine-back-extension`, `plate-loaded-machine-back-extension`, `machine-crunch-with-straight-elbows`.

#### 9. Crunch machine variants (4 exercises; 2 parts on `ab-crunch-machine`, 2 new)

- **Chest-pad crunch (pin and plate): a `chest_pad` arm on `ab-crunch-machine`.** "Pin-loaded crunch (with chest pad)" and "Plate-loaded crunch (with chest pad)": the arm frame carries a padded roller or rectangular pad in front of the chest instead of overhead handles and elbow pads. The lifter hooks his arms under a cylindrical pad, or rests his upper arms on a rectangular one with his hands crossed on his shoulders. Seat height: "neither ... contacts your abdomen nor ... contacts your throat", so the pad centre sits at the sternum's mid-height. Foot pegs or a footplate, a seat belt optional, and a "hip pad" behind the sacrum. Estimate: pad 0.35 m wide × 0.12 m in diameter, on the existing `arm` frame at about 0.55 m from the side axles, at sternum height (≈ seat + 0.45 m) and z ≈ +0.15. It moves on the same `crunchDeg`. The plate version swaps the stack for a horn on the frame.
- **Plate-loaded crunch with overhead handles (`plate-loaded-ab-crunch`).** Photos `1a35c6f170d880f6bb05c7fcf46c4aa9_*` and [LF Oblique Crunch]: overhead handles fixed to a tall back frame behind the head. The seat and foot-roller assembly is a lever pivoting near the front of the seat, with the plate horn ahead of the knees, so curling lifts the knees and feet toward the elbows ("This action will naturally prompt your knees and feet to lift upward"). This is a different mechanism from the canonical `ab-crunch-machine`, where the handle frame turns. Estimates: back pad reclined about 10°; handles at (±0.12, 1.55, −0.05), neutral, beside the head (photo frame 3); seat lever axle across X at about (0, 0.45, +0.20); seat and foot rollers on that lever; horn at about z +0.55, y 0.45. Lever travel 0–25°. A cheaper option is to animate it on `ab-crunch-machine` (handles moving with the frame, feet fixed), but the catalog says the knees and feet rise, so that would be a different depiction.
- **Plate-loaded bench ab crunch: no catalog instructions, no photos.** "Plate-loaded ab crunch bench" is, by the common designs, a flat or slightly declined bench, the lifter supine with feet hooked under rollers at the foot end. A padded lever arm comes over the chest or shoulders from an axle beside the bench at about chest height, with a horn on the lever. The lifter crunches the lever up (trunk flexion of about 30–45° at the thoracolumbar spine), hands on the lever's handles or on the pad. I found no manufacturer page describing it precisely, so this is my reading of the label (unsourced). Estimate: bench top 0.45 m, lever axle at (±0.35, 0.60, at the lifter's T12 level), chest pad 0.30 m wide on a 0.35 m lever, travel 0–40°.

#### 10. `ab-coaster` and `sliding-core-trainer` (3 exercises)

- **Ab Coaster** ("Ab coaster machine"). A curved rail (concave up), about 1.2 m long, rising toward the front. A knee carriage rides the rail and swivels about a vertical axis (±45°) for the oblique version, with a plate horn on the carriage. The front frame carries two forearm pads and handles at chest height. Overall 155–175 × 71–84 × 147 cm [Ab Coaster CS3000]. The lifter kneels tall on the carriage (shins on its pad), forearms on the arm pads and hands on the handles, and drives the knees forward and up the curve (hip flexion plus posterior pelvic tilt) while the chest stays put. Estimates: arm pads at 1.15–1.25 m, horizontal, 0.30 m long, 0.35 m apart; the carriage's knee pad at 0.55 m at the rail's rear (start) rising to about 0.85 m at the front (top of the rep); carriage travel along the rail about 0.45 m.
- **Incline sliding core trainer** (Total Gym Core Trainer and its "core glider" siblings [Total Gym Core]). A straight rail inclined 10–30° up toward the front (adjustable), a knee carriage sliding on it, and a fixed front frame with forearm pads and handles at its top. The lifter starts in a forearm plank-like or kneeling position with knees back down the rail, and pulls the knees up the rail toward the elbows (a "scrunch": knee tuck plus spinal flexion), then lowers under control. Estimates: rail 1.3 m, incline 20°; forearm pads 0.95–1.05 m high; knee carriage at 0.35 m at the bottom of the rail; carriage travel about 0.40–0.50 m.
- **Moving parts, both.** `carriage` slides along its rail (`sledTravel`-style extra) and `swivel` (yaw) on the Ab Coaster. Horn on the Ab Coaster carriage. The sliding core trainer is bodyweight only ("Metrics: reps").
- **Exercises.** `ab-coaster-exercise`, `ab-coaster-oblique-exercise` (Ab Coaster), `incline-sliding-core-trainer-crunch` (core trainer).

#### 11. Props

- **Fat grip on the dumbbell.** `prop-dumbbell`'s handle is r = 0.016 m. A Fat Gripz-style sleeve is about 2.25 in (57 mm) across, r ≈ 0.029 m (common product size; unsourced here). The engine needs either a `prop-dumbbell-fat` GLB (or a sleeve prop carried with the dumbbell) whose `grip` radius is 0.029 m, or a grasp radius override. A closed `neutral` hand on a 57 mm handle opens the fingers about 13 mm more per side, so `holdGrasp` must take the radius from the handle. Used by `fat-grip-dumbbell-preacher-hammer-curl` and `single-arm-fat-grip-dumbbell-preacher-hammer-curl`.
- **EZ bar grip angles.** `prop-ez-bar` has angled (cambered) grips only on the inner pair (`inner_L/R` at x ±0.155, axis 28.5° off X), while `outer_L/R` (x ±0.235, 0.07 m long) are straight. A real EZ bar cambers both. The catalog's EZ preacher curl wants "approximately a shoulder width semi-underhand grip" (0.40 m between hands): the straight outer grips give 0.47 m but full supination, and the angled inner grips give 0.31 m (0.77 shoulder widths). See the preacher family's variants table for the per-exercise choice, and the open question about cambering the outer grips.
- **Tall back pad** for `standing-back-supported-dumbbell-biceps-curl`: the catalog wants "a sufficiently tall preacher curl bench, glute ham developer, or similar object" whose pad reaches the upper back of a standing lifter (pad top about 1.35–1.45 m; the triceps lie on it from about 1.05 to 1.40 m). `preacher-bench`'s pad tops out at 0.95 m and `ghd` at about 1.0 m (hip pad), so neither works. A tall standing preacher stand (pad 0.40 × 0.40 m at 1.20–1.45 m, vertical or tilted 10° back) would do it.

## Families

Shared by every family unless it says otherwise:
- **Tempo.** `hypertrophyTempo("toEnd")` with `checkControlledLowering(cue, "toEnd")` (`src/exercises/_tempo.ts`): lift 1.5 s, 0.4 s squeeze, lower 2 s, 0.3 s pause, from [ACSM 2009; Schoenfeld 2015]. The curls use `LOWER_FIRST`/`LIFT_FIRST` from `_arms.ts` [Wilk 2021].
- **Seated machine base.** Root from the seat anchor: `"root.y": seat.origin[1] + 0.085`, `"root.z": back.origin[2] + 0.11..0.13`. `restOnPlane` (or `sitOnSeat`) for the pelvis, `restBackOnPad(body, back, { sacrumAlong: null, weight: 200 })`, and `plantBothFeet(body, 0.16..0.17, seat.origin[2] + 0.30..0.33, 0.10..0.12, 0, 80)`. Support `{ kind: "seated", passive: ["hip", "knee", "ankle"], contacts: [{ kind: "rest", anchors: ["upperBack"], normal: back.normal }] }`. Required contacts: seat, back pad, and both heels and inner balls on the floor. Checks `checkFeetPlanted`, `checkNeutralNeck`, and the blades-back check (`clavicle.prot` ≤ −6° every frame) where the catalog says "proud chest".
- **Lever arms.** The angle is read from the hand with `handOnLever(body, grasp, pivot, bindHandle)` (`src/levers.ts`), so no extra is needed. Load is `leverLoad(g, share, pivot, sign, "press")` for a stack and `hornLoad(g, 0.5, pivot, hornAt(side), bindHandle, "press")` plus `hornPlates(machine, kg/2)` for horns. A pin stack's per-handle share is `lift / radius / 2` (the chest press: 0.42 / 0.88 / 2).
- **Load column in the variants tables.** These are estimates for an 80 kg trained lifter doing about 10 controlled reps, as the logged number: the pin stack or the total plates. `total` means the sum of both arms; `perSide` means each dumbbell or the single working arm's plates. None is sourced; they are set against the existing specs' defaults (chest press 70, pec deck 50, rear delt 35, shoulder presses 60, incline 60, dip 60, preacher machine 30, crunch 40).

### Family: Seated lever chest press (7 exercises; nearest builder or spec: `src/exercises/pin-loaded-machine-chest-press.ts`)

**Movement.** The lifter sits upright against a back pad reclined 8°, feet flat. Handles sit level with the lower half of the chest (lower sternum to mid-chest, about 0.90–1.00 m at seat offset +0.04). The elbows start level with the handles and "as far behind your torso as is comfortable". The press runs forward on the overhead pendulum arms until the elbows are straight, then returns under control until the stack nearly touches.
- Start, overhand: `shoulder.elev` 78–85, `shoulder.plane` −8..−1 (elbows in line with or just behind the chest), `shoulder.twist` 35–45, `elbow.flex` 95–105, `forearm.pron` 80, `clavicle.prot` −14 (retracted), `wrist.flex` within ±22.
- End, overhand: `shoulder.elev` 80–85, `shoulder.plane` 70–80, `shoulder.twist` 15–25, `elbow.flex` 4–12, `clavicle.prot` −8.
- Neutral grip (vertical handles, palms in): the elbows tuck, so the upper arms sit about 30–45° from the trunk in the frontal view. Start `shoulder.elev` 50–60, `shoulder.plane` −35..−20 (elbows behind and close to the sides), `shoulder.twist` −10..+10, `forearm.pron` 0, `elbow.flex` 100–115. End `shoulder.elev` 75–82, `shoulder.plane` 82–90, `elbow.flex` 4–12.
- Wide grip: hands clearly outside shoulder width, at 1.4–1.6 shoulder widths (0.57–0.65 m between grip centres) against about 1.3 for the standard grip. Start `shoulder.elev` 82–90, `shoulder.plane` −12..−2, `shoulder.twist` 40–50; end `shoulder.plane` 60–70 (the hands stay wide, so the arms do not reach straight ahead). The catalog describes a semi-pronated handle ("palms angled downward and inward"); on the canonical horizontal grip, use `forearm.pron` 60–70 if the handle allows it, else 80.
- What stays still: pelvis, back on the pad, head, feet; the blades stay retracted.

**Engine notes.**
- Machine and grasps. `chestPressMachine({ seatOffset: 0.04 (lowest-chest variants 0.06..0.08), drive })`. Grasps `machine.grasp(side, "handle_L")` with `holdGrasp(... { style: "overhand", at: ∓0.04 })` (inner end, clear of the neutral grip, as the existing spec does). Neutral: `machine.grasp(side, "neutral_L")`, `style: "neutral"`, `at` 0. Wide: `handle_*` at the outer end, `at: ±0.05..0.06` (0.14 m grip; check the hand stays on it).
- Load. Pin-loaded: `leverLoad(g, 0.42/0.88/2, pivot, 1, "press")`. Plate-loaded: today the same stack share (the depiction compromise); later `hornLoad` once the GLB has horns.
- Single arm. Drive only the working arm: `pressDegL: -deg(left(frame)), pressDegR: 0` (on its stop). One grasp. Load on that hand only with the full one-arm share `0.42/0.88/2`, which, logged as `perSide`, is the plate weight on that arm. Drop `mirrored`. The free hand rests on the thigh (`braceHandOnSurface` on `thighFront`, or `grips` relaxed in the lap) or holds the idle handle without moving it (catalog: "Some people like to grasp the non-working side's handle without moving it during the set"). I recommend the idle handle, because it keeps the trunk square and is a grasp QA can measure. The working side is the lifter's right (camera −25° azimuth puts the right arm toward the camera). Add `lumbar.twist`/`thoracic.twist` within ±5°: "your torso should not be twisted".
- Rep. Two-key: start at the stretch, end at lockout, `progress` = `press_L.z`. No extras.
- Gaps. Plate horns on `chest-press-machine` (5 exercises are plate-loaded). The machine's 8° back recline and pendulum arc stay a fair stand-in for a Hammer Strength–style converging plate press, but the catalog's "converging" path (hands come inward at lockout) is not reproduced; the canonical arms swing parallel. The machine-catalog notes this ("Converging plate-loaded presses that pivot low behind the seat are a separate Tier-2 `press-machine`").

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Seat | "Adjust the machine's seat to a height that situates the handles level with the lower half of your chest": the handle centres between the lower sternum (thorax frame y 0.06) and mid-chest (y 0.17), at the start. Single-arm neutral: "near the lowest part of your chest", y 0.04–0.10. | Catalog; existing `handles-lower-chest` |
| Elbows | "your elbows should remain level with your wrists and the handles when viewed from the side": elbow height within ±5–7 cm of the handle, every frame. Neutral: "Position your elbows directly behind the handles". | Catalog; `elbows-level` |
| Start depth | "elbows to start as far behind your torso as is comfortable": `shoulder.plane` ≤ 0 at the start (neutral ≤ −15). | Catalog |
| Lockout | "Press the handles forward until you have straightened your elbows": `elbow.flex` 0–12 at the peak, each side. | Catalog |
| Wrists | "Hold the handles on top of the bases of your palms … with mostly straight wrists": \|`wrist.flex`\| ≤ 25 every frame. | Catalog |
| Blades | "Pull your shoulder blades back together … Maintain this posture throughout": `clavicle.prot` ≤ −6 every frame. | Catalog |
| Forearm line | "While keeping your forearms aligned with the angle at which you are pressing" (single-arm, wide): forearm within 15° of the handle's tangent. | Catalog |
| Grip width | Wide: "hands clearly outside shoulder width" ≥ 1.4 shoulder widths between grips. Standard single-arm: "moderately outside shoulder width" 1.1–1.35. | Catalog |
| Feet, neck | "Your feet should be flat on the ground"; neutral neck within 18°. | Catalog |
| Tempo | Lowering ≥ 1.5 s and ≥ the lift. | ACSM 2009 |

**Muscles.** Catalog: chest primary; triceps and front delts secondary (joint actions: horizontal flexion for overhand, shoulder flexion for neutral). Measured [Muyor 2023] (machine chest press, 60% 1RM): pectoralis major 25–29%, anterior deltoid 23%, triceps long head 13%. The chest and front delts lead, and the triceps clearly works. The neutral grip shifts the action to shoulder flexion; no machine study separates it, but a tucked elbow raises the anterior deltoid's share relative to the sternal pectoralis (unsourced in this group). The wide grip raises horizontal flexion and lowers elbow extension (less triceps), by analogy with wide-grip bench press studies (not fetched; treat as unsourced).

**Clipping and realism risks.** The neutral grip hangs behind the outer end of the horizontal grip. The existing spec keeps the overhand hand at the inner end (`at` ∓0.04) for that reason, and the neutral hand must not hit the horizontal grip either. Elbows tucked at the neutral start pass within 3–5 cm of the ribs, so add `keepApart` on the upper arm and thorax capsules. A wide grip at the stretch puts the elbow behind the back pad's edge (pad 0.28 m wide, elbows at x ±0.40): fine, but check the forearm against the arm tube. Single arm: the idle arm's handle stays in front of the free hand; the trunk must not rotate toward the working arm.

**Variants.**

| slug | what differs (exact settings) | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `neutral-grip-pin-loaded-machine-chest-press` | `neutral_*` grips, `style: "neutral"`; elbows tucked (start `shoulder.plane` ≤ −15); seat 0.04 | 65 total | base | — | The catalog's foot-pedal variant is not depicted (setup only). |
| `seated-plate-loaded-machine-chest-press` | overhand `handle_*`, `at` ∓0.04; seat 0.04; horn load (stack until horns exist) | 60 total | base | — | Machine has no horns yet. |
| `seated-neutral-grip-plate-loaded-machine-chest-press` | as the neutral pin variant, plates | 60 total | base | — | horns |
| `seated-single-arm-plate-loaded-machine-chest-press` | overhand, one arm; idle arm on its stop; hand "moderately further out to your side than your shoulder" (`at` +0.02 outward); seat 0.04 | 30 perSide | base | Right arm works; the left holds the idle handle still. | horns |
| `seated-neutral-grip-single-arm-plate-loaded-machine-chest-press` | neutral, one arm; seat raised to 0.07 ("handles near the lowest part of your chest") | 30 perSide | base | Right works; left holds the idle neutral grip. | horns |
| `plate-loaded-machine-wide-chest-press` | overhand at the grip's outer end (`at` ±0.05); ≥1.4 shoulder widths; end `shoulder.plane` 60–70; seat 0.04 | 50 total | base | — | The catalog's semi-pronated handle differs from the canonical horizontal grip. |
| `single-arm-plate-loaded-machine-wide-grip-chest-press` | wide, one arm | 25 perSide | base | Right works; left holds the idle handle. | horns |

### Family: Standing lever chest press (2 exercises; nearest builder or spec: `pin-loaded-machine-chest-press.ts` for the arm logic, `_smith.ts`/`_standing-cable.ts` for standing support; machine missing)

**Movement.** The lifter stands on the footplate, feet hip to shoulder width, with his back (and head and hips if the pad allows) on a vertical back pad. Handles start at the lower chest, beside it, and he presses forward to straight elbows; the "lever arms arc mildly downward during the lowering phase" (the handle drops about 5–10 cm going back). The first press, off the safety arm, is setup, not a rep.
- Start: hip and knee straight (`hip.flex` 0–5, `knee.flex` 0–8), `root.pitch` 0. Overhand: `shoulder.elev` 70–80, `shoulder.plane` −10..0, `shoulder.twist` 35–45, `elbow.flex` 100–110, `forearm.pron` 80. Neutral: `shoulder.elev` 45–55, `shoulder.plane` −30..−15, `forearm.pron` 0.
- End: `shoulder.plane` 75–90, `shoulder.elev` 80–90 (the handles end slightly higher than they start), `elbow.flex` 4–12.

**Engine notes.** Support `standing` with a rest contact on `upperBack` against the pad normal (as the seated presses do), and `restBackOnPad(..., { sacrumAlong: null })`. Both feet `plantBothFeet` on the footplate (y 0.10, use the plate's surface). Grasps on the arms' handles: neutral vertical handles 0.30–0.40 m long, so the hand position along them sets the lower-chest height (`at` chosen so the hand is level with the lower chest at the start). Overhand handles: pick the pair nearest the lower chest. Plates on horns: `hornLoad`. Two-key rep. The safety arm and foot pedal are static. Not buildable today: the `standing-chest-press` machine is missing (Equipment §3).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stance | "stand upright in a hip-width to shoulder-width stance with your back fully against the back pad": ankle spacing 0.25–0.40 m; `upperBack` within 1.5 cm of the pad every frame. | Catalog |
| Handle height | "near the height of your lower chest" (neutral) / "close to level with your lower chest at the bottom of each rep" (overhand): grip centre between thorax y 0.04 and 0.17 at the start. | Catalog |
| Elbows | "Position your elbows directly behind the handles … elbows being level with the handles": elbow height within ±7 cm of the grip every frame. | Catalog |
| Lockout | "Finish with your elbows fully straightened": `elbow.flex` ≤ 12 at the peak. | Catalog |
| Back, blades | "continue keeping your shoulder blades pulled back together, back snugly against the back pad, and feet planted on the footplate": `clavicle.prot` ≤ −6; back on the pad; feet planted. | Catalog |
| Spine | "lower back near a neutral position": `lumbar.flex` −10..+5, change ≤ 10. | Catalog |

**Muscles.** Catalog: chest primary; triceps and front delts secondary. Standing presses raise trunk-stabilizer demand when unsupported [Saeterbakken 2013], but here the back pad carries the trunk, so expect the seated chest-press pattern [Muyor 2023].

**Clipping and realism risks.** Long vertical handles beside the chest: the forearm and the handle's lower part pass the hip and thigh, so keep a 3 cm gap. The elbow behind the trunk at the stretch passes the back pad's edge; a pad 0.30 m wide keeps it clear. The feet must stay flat on the plate (no heel lift as the arms come back).

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `standing-plate-loaded-machine-chest-press` | horizontal overhand handles at chest height, "moderately outside shoulder width" (1.1–1.35 shoulder widths) | 50 total | base | — | Machine missing. |
| `standing-neutral-grip-plate-loaded-machine-chest-press` | long vertical handles, palms in, "slightly outside shoulder width" | 50 total | base | — | Machine missing; the footplate's foot pedal and safety arm are scenery. |

### Family: Lying lever chest press, flat and decline (7 exercises; nearest builder or spec: `pin-loaded-machine-chest-press.ts` for the arm logic, `barbell-bench-press.ts` / `smith-machine-bench-press.ts` for the supine body; machine missing)

**Movement.** Supine on the bench pad, head, upper back and buttocks on it, the lower-to-middle chest under the handles. The lifter grips with the elbows stacked directly under the handles (forearms vertical seen from the side), presses straight up to straight elbows, and lowers until the arms "lightly tap the machine's arms against the stoppers".
- Body (flat): `root.pitch` −88..−90; `hip.flex` 30–45 and `knee.flex` 80–95 with the feet flat on the floor, or for the feet-up variant `hip.flex` 0–15 and `knee.flex` 0–10 with the legs together off the floor; `lumbar.flex` −10..0 (natural arch, not excessive); neck neutral on the pad.
- Start, overhand: `shoulder.elev` 65–80 (elbows 15–25° below the bench line is not possible on a pad; the stoppers set the depth), `shoulder.plane` −10..+5 relative to the trunk (elbows level with or slightly below the chest's sides), `shoulder.twist` 35–50, `elbow.flex` 85–100, forearms vertical, `forearm.pron` 80. Hands 1.2–1.5 shoulder widths apart ("moderately outside shoulder width").
- End: `shoulder.plane` 80–90, `shoulder.elev` 80–90 (arms perpendicular to the trunk, over the lower chest), `elbow.flex` 4–12.
- Neutral (parallel handles): start `shoulder.elev` 45–60, `shoulder.plane` −10..+10, `forearm.pron` 0, elbows tucked about 30–45° from the trunk ("the appropriate degree of elbow tuck").
- Decline: bench declined about 18° head-down; feet hooked under the ankle pad (`ankle.dorsi` 10–20, front of the ankle against the roller). The handles sit over the lower chest. The path stays perpendicular to the floor in the room, so relative to the trunk the press ends about 18° toward the feet: end `shoulder.elev` 68–75.
- What stays still: trunk, head, legs (on the floor, held up, or hooked).

**Engine notes.**
- Body and support. Support `lying` with `passive` hip/knee/ankle and the pad as a rest contact under `upperBack` and `sacrum` (as the bench press does). For the feet-up variant, add the legs to the pad (`thighBack` on the pad; calves may or may not reach, per the catalog) with a hip flexion hold of about 5–10°: a held isometric, the hip flexors working.
- Grasps and load. Grasps on the lever handles with `style: "overhand"` or `"neutral"`; `handOnLever` per arm. Pin: `leverLoad(share = lift/radius/2)`. Plate: `hornLoad(0.5)`.
- Single arm. Drive one arm; the other stays on its stopper. The catalog allows the free hand to hold the idle handle or rest on the body. Recommend the hand on the idle handle, still.
- Camera. Angle or Side, elevated (the press is vertical).
- Not buildable today: the machine is missing (Equipment §2).
- Engine risk. A supine lifter with his head toward −Z is already handled by the bench specs; reuse `POSTURE_HINTS.supineFlat`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Position | "Position yourself so that your lower-to-middle chest is aligned with the handles" (pin overhand: "lower chest"): at the start, grip centre between thorax y 0.04 and 0.17 (lower sternum to mid-chest) along the trunk. | Catalog |
| Forearms | "Position your elbows directly under the handles, resulting in your forearms being in a vertical position", and "your elbows should remain stacked under your wrists and the handles when viewed from the side": elbow-to-grip horizontal offset ≤ 7 cm along the bench axis, every frame. | Catalog |
| Lockout | "Press the handles upward until you have straightened your elbows": `elbow.flex` ≤ 12. | Catalog |
| Contact | "continue keeping your shoulder blades pulled back together, back and buttocks snugly against the pad": `upperBack` and `sacrum` on the pad (≤ 1.5 cm), `clavicle.prot` ≤ −6. | Catalog |
| Lumbar | "Rather than excessively arching your lower back, maintain the natural curvature": `lumbar.flex` ≥ −12. | Catalog |
| Feet | Flat on the floor under the knees (pin, neutral); legs straight and together off the floor (feet-up: `knee.flex` ≤ 10, ankles ≤ 10 cm apart); hooked under the ankle pad (decline). | Catalog |
| Grip width | Overhand "moderately outside shoulder width", 1.15–1.5 shoulder widths. | Catalog |
| Bottom | "lightly tap the machine's arms against the stoppers": the arms reach their stop at the start. | Catalog |

**Muscles.** Catalog: chest primary; triceps and front delts secondary. Measured, by analogy with guided horizontal presses [Muyor 2023; Schick 2010]: the pectoralis and anterior deltoid lead, the triceps works. Decline: the lower (sternal) pectoralis stays as active as on the flat and above an incline [Lauver 2016: 100% MVIC at −15° against 72% at 45°; Glass 1997; Saeterbakken 2017]; the anterior deltoid works less than on the flat. The feet-up version adds a static hip-flexor and abdominal load (brace).

**Clipping and realism risks.** Elbows at the bottom pass the pad's edge (0.30 m pad, elbows below the pad top), so the forearm or upper arm must clear the pad and the arm tubes. Overhand hands near the arm tubes. Decline: shins against the roller (3–4 cm soft tissue). Feet-up: heels must not sink into the bench end, and the legs must hold still (no flicker in the hip flexors).

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `lying-pin-loaded-machine-chest-press` | flat, pin stack, overhand, handles over the lower chest, feet on the floor | 60 total | base | — | Lying pin-loaded press machine missing. |
| `lying-plate-loaded-machine-chest-press` | flat, horns, overhand, lower-to-middle chest | 60 total | base | — | missing |
| `lying-neutral-grip-pin-loaded-machine-chest-press` | parallel handles, `style: "neutral"`, lower chest, elbows tucked | 55 total | base | — | missing; the catalog says "multi-press machine … set the back pad to its horizontal position", so a multi-press with an adjustable backrest serves both this and the reclined incline. |
| `lying-neutral-grip-plate-loaded-machine-chest-press` | parallel handles, horns, lower-to-middle chest | 55 total | base | — | missing |
| `lying-single-arm-plate-loaded-machine-chest-press` | one arm, overhand; idle arm on its stopper | 30 perSide | base | Right works; the left hand holds the idle handle. | missing |
| `lying-feet-up-plate-loaded-machine-chest-press` | legs straight, together and off the floor (`hip.flex` 5–15, `knee.flex` ≤ 10) through the set; core braced | 50 total | base | — | missing; held legs make the hip flexors work isometrically (not a listed muscle; QA may warn). |
| `lying-machine-decline-press` | bench declined about 18°, ankles hooked under the foot/ankle pad, lower chest under the handles; overhand or neutral by machine (use overhand) | 60 total | base | — | missing (decline state); the catalog warns not all body types fit it. |

### Family: Incline lever press, seated and reclined (7 exercises; nearest builder or spec: `src/exercises/seated-plate-loaded-machine-incline-press.ts`)

Two settings of one movement: **seated incline**, with an upright back pad 15° from vertical, handles at the middle-to-upper chest, forearms 30–45° above horizontal and a press forward and up; and **reclined incline**, lying back on a pad 35–45° above horizontal, forearms vertical and a press straight up in the room. The super incline is the seated geometry with a steeper path (pressing mostly upward, "a greater degree of vertical motion than horizontal motion").

**Movement.**
- Seated incline (existing spec hints). Start `root.pitch` −14, `shoulder.elev` 55–65, `shoulder.plane` −5..+5, `shoulder.twist` 25–35, `elbow.flex` 100–115, forearm rise 30–45° above level. End `shoulder.elev` 115–125, `shoulder.plane` 70–80, `shoulder.twist` 5–15, `elbow.flex` 4–12. The handles travel about 0.40 m along a line 30–45° above horizontal. The existing machine's arc (axles at (±0.44, 1.92, −0.70)) gives that path.
- Super incline. Start with the handles at the upper chest (just under the collarbones, thorax y 0.22–0.28), forearms 55–70° above horizontal (unsourced; the catalog says only "angling diagonally upward and forward"). End `shoulder.elev` 140–155, `shoulder.plane` 60–75, elbows straight. The path is 55–65° above horizontal: between an incline (30–45°) and an overhead press (about 80–90°) [HS Super Incline: "steeper angle … forward motion", "mirror a front military press"]. On the existing machine that needs the handles lower and further back on the arc. Use `seatOffset` −0.04..−0.08 so the handles meet the upper chest, and start the arc with `pressDeg` near its low end (−8). The local arc then runs steeper. Check: the arc's tangent at the start is about 50° and at lockout about 65°. If it does not get there, this exercise needs its own axle position (open question).
- Reclined incline. `root.pitch` −50..−55 (backrest 35–40° above horizontal; the trunk lies on it), `hip.flex` 45–60, `knee.flex` 80–95, feet flat. Start: handles at mid-chest (pin) or middle-to-upper chest (plate), elbows under the wrists (forearms vertical in the room), `shoulder.elev` 75–90, `shoulder.plane` −10..+5, `elbow.flex` 85–100. End: arms vertical in the room, so relative to a trunk 40° above horizontal, `shoulder.elev` ≈ 130 (see the derivation in the engine notes), `shoulder.plane` 80–90, `elbow.flex` 4–12.
- What stays still: trunk on the pad, buttocks on the seat, feet planted; the blades are retracted.

**Engine notes.**
- Seated incline. `plateLoadedInclinePressMachine({ seatOffset: 0 })`; copy the existing spec (`forearmRise`, the chest band, `hornLoad`).
- Pin-loaded seated and reclined. The machine lacks a stack. Either add the stack option (Equipment §1) or, as a compromise, use `leverLoad` with a share and no stack visual (not recommended: the horns would be shown empty).
- Reclined. Needs the reclined backrest (Equipment §1), not buildable on today's 75° pad. Shoulder elevation at vertical arms: on a trunk inclined at angle α above horizontal, the trunk's foot-ward axis points α below horizontal, so a vertical arm makes 90 + α with it. At α = 40°, that is 130°.
- Neutral (reclined neutral pin). Needs neutral handles on the incline machine: vertical-ish grips at (±0.27, …), palms in.
- Single arm. Drive one arm (`pressDegL` from the hand, `pressDegR: 0`); `hornLoad(g, 1, …)` with `hornPlates` on that arm only (`kg` on one horn). The idle hand holds the idle handle still. No `mirrored`.
- Rep. Two-key. `progress` along the press line.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Seat (seated) | "situates the handles level with your middle-to-upper chest": grip centre between thorax y 0.13 and 0.25 at the start (existing `handles-chest`). Seated pin: the same. Super: "approximately level with your upper chest": y 0.20–0.28. | Catalog |
| Seat (reclined) | "approximately level with your middle chest once you are seated" (pin) / "middle-to-upper chest" (plate): y 0.10–0.22 / 0.13–0.25. | Catalog |
| Forearm angle (seated) | "position your elbows so that your forearms form approximately 30-45 degree angles with the ground": forearm rise 30–45° at the start (existing `forearm-angle`). | Catalog |
| Forearm line | "While keeping your forearms aligned with the angle at which you are pressing": forearm within 15° of the press path every frame (existing `forearms-on-line`). | Catalog |
| Forearms vertical (reclined) | "Position your elbows directly under your wrists such that your forearms are in a vertical position when viewed from the side": elbow-to-wrist horizontal offset ≤ 7 cm (along Z) every frame. | Catalog |
| Lockout | "press the handles forward and upward until you have straightened your elbows" / "press the handle upward": `elbow.flex` ≤ 12. | Catalog |
| Blades, back | "continue keeping your shoulder blades pulled back together, buttocks on the seat, back against the back pad, and feet planted on the ground": `clavicle.prot` ≤ −6; `upperBack` on the pad ≤ 1.5 cm. | Catalog |
| Lumbar | "Rather than excessively arching your lower back": `lumbar.flex` ≥ −12. | Catalog |
| Head | Super: "rest your head against the back pad or keep it just in front of the pad with your neck near a neutral position": neck within 18°. | Catalog |
| Slump | Super: "avoid letting your shoulders round forward into a slumped posture": `clavicle.prot` ≤ +5 at lockout. | Catalog |

**Muscles.** Catalog: chest and front delts primary, triceps secondary (super incline: front delts primary, triceps and chest secondary). Measured [Rodríguez-Ridao 2020]: the upper pectoralis peaks at a 30° incline, middle and lower fall from 0°, and the anterior deltoid rises with inclination and is significantly higher above 45°. So the super incline (about 55–60° path) should read the front delts above the chest, and the incline press the chest and front delts close together. The existing incline spec's `muscle-mismatch` (forearms 70%, biceps 45% against front delts 59%; `docs/form/machines.md`) will recur in these variants, so expect it.

**Clipping and realism risks.** Hands near the face at the super incline's start (the handles at the upper chest pass within 10 cm of the chin), so keep a gap from the head. The levers come down from above and behind the head: the arms' tubes pass close to the shoulders, so check `upperArmBack` against the tube at the start. Single arm: the idle lever hangs beside the head. Reclined: the elbows at the bottom fall below the backrest's edges.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `seated-pin-loaded-machine-incline-press` | seated geometry, overhand, forearms 30–45°; stack | 50 total | base | — | Needs a stack on the incline machine. |
| `seated-single-arm-plate-loaded-machine-incline-press` | seated geometry, one arm, "palm angled down", forearm 30–45°; horns on that arm only | 25 perSide | base | Right works; the left holds the idle handle. | The photos (`2cc5c6f170d8800798eddcf4b873de4c_*`) show a Hammer-style machine with arms from above and behind: it matches the canonical one. |
| `machine-super-incline-press` | seated, path 55–65°, handles at the upper chest, grip "mildly outside shoulder width" (1.05–1.25 shoulder widths); seat −0.04..−0.08 | 40 total | base | — | Plate-loaded label. The existing arc may be too shallow; it may need its own axle position. |
| `plate-loaded-machine-incline-bench-press` | reclined (backrest 35–40°), "lie down on the machine's back pad", forearms vertical, press straight up; handles at the middle-to-upper chest; neutral or overhand by machine (use overhand) | 50 total | base | — | Needs the reclined backrest. |
| `single-arm-plate-loaded-machine-incline-bench-press` | reclined, one arm, forearm vertical; "Let your elbow naturally flare out" | 25 perSide | base | Right works; the left holds the idle handle. | Same. |
| `reclined-pin-loaded-machine-incline-press` | reclined (multi-press at its incline setting), horizontal overhand handles, mid-chest, forearms vertical; stack | 50 total | base | — | Needs the reclined backrest and a stack. |
| `reclined-neutral-grip-pin-loaded-machine-incline-press` | as above with parallel handles, palms in, elbows tucked (start `shoulder.elev` 50–65) | 45 total | base | — | Needs the reclined backrest, a stack and neutral handles. |

### Family: Seated decline press (3 exercises; nearest builder or spec: `pin-loaded-machine-chest-press.ts`; machine missing)

**Movement.** Seated upright (back pad 5–10° from vertical), feet flat or on a foot bar, handles level with the lower chest, overhand, hands moderately outside shoulder width, elbows level with the handles (pin) or with the wrists (plate), seen from the side. The lifter presses forward and down along the machine's line (15–25° below horizontal) to straight elbows, and returns until the arms tap their stoppers.
- Start: `shoulder.elev` 70–80, `shoulder.plane` −10..0, `shoulder.twist` 35–45, `elbow.flex` 95–105, `forearm.pron` 80.
- End: `shoulder.elev` 60–72 (the arms point 15–25° below horizontal), `shoulder.plane` 78–88, `elbow.flex` 4–12.
- What stays still: trunk upright on the pad, blades retracted, feet stationary.

**Engine notes.** As the seated chest press, on the missing `seated-decline-press` machine (Equipment §4): `handOnLever` per arm; two stacks (`leverLoad`, each arm its own stack, so the per-arm share is `lift/radius`, not halved) or horns. Single arm: one arm moves and the other rests on its stopper; the free hand holds the idle handle. Not buildable today.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Seat | "situates the handles level with your lower chest": grip centre at thorax y 0.02–0.12 at the start; not near the shoulders, not at the abdomen. | Catalog; HS Decline "slightly below mid-chest" |
| Elbows | Pin: "Position your elbows directly behind the handles, resulting in your elbows being level with the handles": ±7 cm. Plate: "keeping your elbows level with your wrists when viewed from the side". | Catalog |
| Forearm line | "keeping your forearms aligned with the angle at which you are pressing": within 15° of the path. | Catalog |
| Grip | "hands moderately outside shoulder width": 1.15–1.45 shoulder widths. | Catalog |
| Lockout | "press the handles forward until you have straightened your elbows": `elbow.flex` ≤ 12. | Catalog |
| Blades, back | "continue keeping your shoulder blades pulled back together, back snugly against the back pad, and feet stationary". | Catalog |
| Path | Handle path 15–25° below horizontal (machine). | Lauver 2016; Saeterbakken 2017 (decline angles) |

**Muscles.** Catalog: chest primary; triceps and front delts secondary. Measured: decline keeps the sternal and lower pectoralis at least as active as flat, with less anterior deltoid [Lauver 2016; Glass 1997; Saeterbakken 2017].

**Clipping and realism risks.** The hands end low in front of the abdomen and must clear the thighs and knees: at the end the hands sit about 0.25–0.30 m above the thighs, fine. The elbows pass the ribs at the start. On a single-arm rep, the idle arm sits at its stop in front of the shoulder.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `pin-loaded-machine-decline-press` | two stacks; feet on the floor or a foot bar (use the floor) | 70 total | base | — | Machine missing. |
| `plate-loaded-machine-decline-press` | horns; elbows level with the wrists | 70 total | base | — | Machine missing. |
| `single-arm-plate-loaded-machine-decline-press` | one arm | 35 perSide | base | Right works; left holds the idle handle. | Machine missing. The catalog text has a stray `****` in "drive the handle forward"; harmless. |

### Family: Seated lever dip, chest and triceps (3 exercises; nearest builder or spec: `src/exercises/seated-plate-loaded-machine-triceps-dip.ts`)

**Movement.** Seated, hands on grips beside the torso. The lifter pushes the grips down to straight elbows with the arms pointing down, and lets them rise with the elbows bending and moving back behind the torso until the front of the shoulders is slightly stretched.
- Triceps dip (existing spec). Torso upright on the pad (`root.pitch` −4..0), elbows tucked "close to being directly behind your wrists". Start `shoulder.elev` 40–50, `shoulder.plane` −85..−70 (straight back), `elbow.flex` 100–117. End `shoulder.elev` 10–15, `shoulder.plane` −30..−10, `elbow.flex` 4–10.
- Chest dip. "Mildly lean forward at your hips while keeping your back flat": `root.pitch` +8..+18 (hips bend about 100°, `hip.flex` 95–105) with the back off the pad. Elbows flared "less than 45 degrees" from straight back: `shoulder.plane` −60..−45 at the start (−90 = straight back, so 45° of flare = −45). `elbow.flex` 85–100 ("reasonably close to 90 degrees"), `shoulder.elev` 40–55. End: elbows straight, "in front of your sides rather than being directly by your sides": `shoulder.plane` −10..+15, `shoulder.elev` 15–30.
- What stays still: trunk (at its lean), feet planted, no shrug (`clavicle.elev` ≤ 10) and no rolling forward (`clavicle.prot` ≤ 8).

**Engine notes.**
- Machine. `seatedDipMachine({ seatOffset: 0, drive: dipDegL/R })`; `hornLoad` with plates at the back. Pin-loaded variants need a stack (Equipment §1); compromise as above.
- Chest-dip support. Chest dip: support `seated` without the back-pad rest contact (the trunk leans away from the pad), `passive` hip/knee/ankle; the lean is a held `steady` quantity or a `within` on `root.pitch` 8–18. A thigh pad or seat belt is optional ("Certain machines lack a thigh pad"); without one, the push down on the grips sends a reaction up through the body that the seat cannot hold. With a 70 kg stack at the grips the lifter would lift off. Real machines hold the lifter with the thigh pad or simply by bodyweight above the load. Recommend adding a thigh-pad part (a roller above the thighs at seat + 0.16 m) to `seated-dip-machine` and a `rest` contact on `thighFront_L/R`. Check whether the existing triceps dip handles this (it carries 60 kg at 0.44 handle-arm ratio; read its support before copying).
- Grip. Wider grip for the chest dip (Equipment §1), tucked for the triceps dip. Grasp style `press` as existing.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Seat | "places the handles near your lower chest or slightly lower once you are seated": at the start, grip centre between thorax y −0.10 and 0.12 (existing `handles-lower-chest`). | Catalog |
| Lean (chest) | "Mildly lean forward at your hips while keeping your back flat": trunk 8–18° forward of vertical, `lumbar.flex` −5..+10, held. | Catalog |
| Upright (triceps) | "keeping your torso fully upright": trunk within 5° of the pad (existing `upright`). | Catalog |
| Flare (chest) | "Aiming to flare your elbows less than 45 degrees": `shoulder.plane` ≤ −45 at the start, and visibly flared (≥ −70). | Catalog |
| Tuck (triceps) | "Position your elbows close to being directly behind your wrists" / "Keep your elbows tucked": elbow lateral to the grip by ≤ 3 cm (existing `elbows-tucked`). | Catalog |
| Start bend | Chest: "bending them reasonably close to 90 degrees": `elbow.flex` 80–105. Triceps: "bending them by at least 90 degrees": ≥ 90. | Catalog |
| Finish | "Push the handles down until you have fully straightened your elbows": `elbow.flex` ≤ 12. Triceps: "finish with your elbows close to your sides and your arms directed down". Chest: "elbows in front of your sides". | Catalog |
| Shoulders | "Avoid letting your shoulders shrug up or roll forward": `clavicle.elev` ≤ 10, `clavicle.prot` ≤ 8 (existing `shoulders-set`). | Catalog |
| Depth | Shoulder extension to "a stretching sensation in the front of your shoulders", no further; depth set by mobility. | McKenzie 2022; ExRx dip |
| Wrists | "Hold the handles with mostly straight wrists": ≤ 25°. | Catalog |

**Muscles.** Catalog. Chest dip: chest primary, triceps and front delts secondary. Triceps dip: triceps primary, chest and front delts secondary. Measured [McKenzie 2022]: the triceps lead every dip; the more the shoulder extends behind the trunk, the more the anterior shoulder (anterior deltoid, clavicular pectoralis) is stretched and loaded. A forward lean with flare shifts the work toward the pectoralis (catalog description; no machine EMG). Expect a `muscle-mismatch` for the chest dip if the triceps out-reads the chest. That is plausibly real, since McKenzie found the triceps leading even on chest-style dips. Record it rather than tune it away.

**Clipping and realism risks.** Elbows behind the trunk pass the back pad's edges (pad 0.30 m wide) and, with the chest-dip lean, the upper arms pass close to the ribs. Hands near the hips at lockout: the grips end about 0.10–0.15 m above the seat beside the hips, so keep the forearms clear of the thighs. The existing spec's wrist-deviation note (grips tilted 55° nose-up) applies.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `seated-plate-loaded-machine-chest-dip` | horns; lean 8–18°; flare 45–60° (`shoulder.plane` −60..−45 at the start); wide grips (outward setting); thigh pad | 60 total | base | — | No wide grips or thigh pad on the canonical machine yet. |
| `seated-pin-loaded-machine-chest-dip` | as above with a stack; tap the stack at the bottom | 70 total | base | — | Needs a stack. |
| `seated-pin-loaded-machine-triceps-dip` | the existing triceps dip with a stack; upright; tucked; inward grips | 70 total | base | — | Needs a stack; otherwise copy `seated-plate-loaded-machine-triceps-dip.ts`. |

### Family: Seated lever shoulder press (2 exercises; nearest builder or spec: `src/exercises/_machine-shoulder-press.ts` (`seatedLeverShoulderPress`))

**Movement.** As the builder: the lifter sits with back and hips on the backrest (10° recline), handles at or slightly above shoulder level at the bottom, elbows stacked under the handles (vertical forearms), and presses overhead to straight elbows.
- Start: `shoulder.elev` 55–65, `shoulder.plane` 35–45 (overhand: the elbows out to the sides, 20–35) / 45–55 (neutral, elbows forward), `shoulder.twist` −30, `elbow.flex` 100–115. `forearm.pron` 75 (overhand) / 0 (neutral).
- End: `shoulder.elev` 155–165, `shoulder.plane` 45–55, `clavicle.elev` 15–20 (scapulohumeral rhythm), `elbow.flex` 4–12.

**Engine notes.**
- Overhand pin. `pin-loaded-machine-shoulder-press`: `seatedLeverShoulderPress({ machine: shoulderPressMachine, load: { stackShare }, style: "overhand", handleHeight: { lo: −0.04, hi: 0.08, cue: "…near shoulder level…" } })`. That needs the overhand handle pair on `shoulder-press-machine`: the builder reads `handle_*`, so add a `handles` option (handle key prefix) to the builder.
- Neutral plate. `neutral-grip-plate-loaded-machine-shoulder-press`: `machine: plateLoadedShoulderPressMachine, load: { plates: true }, style: "neutral", handleHeight: { lo: 0.02, hi: 0.14, cue: "…slightly above shoulder level…" }`, with the neutral handle pair added.
- Buildable today only by swapping machines. You could use the plate machine's overhand handles under a stack load, or the neutral pin machine's handles with horns (`hornPlates` needs `points.horn_*`, which `shoulder-press-machine` lacks). Neither looks right. Recommend adding the handle pairs (Equipment §1).

**Form points.** Copy the builder's checks with the catalog's cues: "Adjust the machine's seat to a height that places the handles near shoulder level" (pin: handle centre −4..+8 cm above the shoulder joint) / "slightly above shoulder level" (neutral plate: +2..+14 cm); "Position your elbows directly under the handles, resulting in your forearms being vertical when viewed from the side" (elbow-to-handle Z offset ≤ 7 cm every frame); "Press the handles up overhead until you have straightened your elbows" (`elbow.flex` ≤ 12); "continue keeping your back snuggly against the backrest and your feet planted on the ground" (≤ 1.5 cm off the pad); mostly straight wrists (≤ 25°); natural lumbar curve (`checkFlatBack`); neck neutral. Neutral plate adds: "your elbows driving up in front of your body rather than being excessively flared out away from your sides" (elbow lateral to the hand by −4..+10 cm, as the builder holds it). Pin: "finish the lowering phase with the handles near shoulder level, as your elbows are lower than your shoulders" (elbow below the shoulder joint at the start).

**Muscles.** Catalog: front delts primary; side delts, triceps, upper traps and serratus secondary. Measured [Coratella 2022]: anterior deltoid and triceps lead; lateral deltoid, upper pectoralis and upper trapezius follow. The overhand grip with elbows out raises the lateral deltoid relative to the neutral grip (catalog joint actions: abduction primary for overhand, flexion for neutral).

**Clipping and realism risks.** Hands pass the head at mid-press, and the elbows pass the backrest's top corners (pad 0.26 m wide). The levers run behind the lifter's shoulders. The existing specs' camera (−30°, 10°) keeps both arms clear of the levers.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `pin-loaded-machine-shoulder-press` | stack, overhand handles out to the sides, `forearm.pron` 75, elbows out (start `shoulder.plane` 20–35), handles near shoulder level, seat 0.05 | 50 total | base | — | Needs overhand handles on `shoulder-press-machine`. |
| `neutral-grip-plate-loaded-machine-shoulder-press` | horns, neutral forward-angled handles ("semi-neutral" allowed), elbows forward, handles slightly above the shoulders, seat 0.05 | 60 total | base | — | Needs neutral handles on `plate-loaded-shoulder-press`. Photos `1a15c6f170d88076b7f5e24347a8d8a0_*` show neutral handles angled forward on an arm from behind: it matches the canonical geometry. |

### Family: Standing Viking press (1 exercise; nearest builder or spec: `smith-machine-overhead-press.ts` for the standing press body; machine missing)

**Movement.** No catalog instructions and no photos; this follows the lever Viking press machines [Strength Shop Viking; Gymleco Viking; EXCEED Viking]. The lifter stands facing the machine's hinge, feet hip width on the platform, between the lever's handles. Handles start at shoulder height (the handle height is set "to shoulder height", adjustable 93–154 cm [Strength Shop Viking]), palms in (neutral) or forward. He presses up to straight elbows; the arc carries the handles slightly back over the head as they rise. Then he lowers back to the shoulders.
- Start: `root.pitch` +5..+10 (slight forward lean to stay under the arc), `hip.flex` 5–10, `knee.flex` 5–15, `shoulder.elev` 55–70, `shoulder.plane` 50–70 (neutral: elbows forward), `elbow.flex` 100–120, `forearm.pron` 0 (neutral) / 75 (pronated).
- End: `shoulder.elev` 155–170, `shoulder.plane` 50–70, `clavicle.elev` 15–20, `elbow.flex` 4–12.

**Engine notes.** `standing` support, both feet planted on the platform. Grasps on the lever's handles (one lever, two handles: `handOnLever` from one hand and hold the other with the same angle, as the preacher machine does). `hornLoad` with plates on the lever. Two-key. Not buildable today: the `viking-press` machine is missing (Equipment §5).

**Form points.** These cues are from common lever overhead press coaching, not the catalog; mark each one as researched form. Feet hip width (ankles 0.20–0.30 m apart), planted; handles start at shoulder height (grip centre within ±5 cm of the acromion height); press to straight elbows (`elbow.flex` ≤ 12); torso braced, no lean back (`lumbar.flex` ≥ −10, trunk lean ≤ 12°); wrists stacked over the elbows (forearm within 15° of vertical through the press). Source for the standing press's trunk demand: Saeterbakken 2013.

**Muscles.** Catalog: front delts primary; side delts, triceps, upper traps, upper back and serratus secondary. Measured by analogy with the machine overhead press [Coratella 2022]: anterior deltoid and triceps lead.

**Clipping and realism risks.** The lever crossbar passes in front of the face at mid-press, so keep the head behind the handles' line (≥ 8 cm). The hands overhead must not hit the lever's horn.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `machine-viking-press` | standing on the platform, neutral handles at shoulder height, press up and slightly back | 40 total | base | — | No catalog instructions or photos; Viking press machine missing; handle choice (neutral vs pronated) is open (use neutral). |

### Family: Seated pec deck fly (5 exercises; nearest builder or spec: `src/exercises/pec-deck-fly.ts`)

**Movement.** The lifter sits with his back on the vertical pad, upper arms level or a little below the shoulders, arms spread back into a T "through your available range of motion" with a slight elbow bend. He sweeps the handles together in front of the chest ("as if you were hugging a thick barrel") until they nearly touch, then opens back to the T under control.
- Handle variants (overhand, neutral). Start `shoulder.elev` 72–90, `shoulder.plane` −8..+4 (the T, slightly behind the shoulders' line at full stretch), `elbow.flex` 8–25. Neutral: `shoulder.twist` −85, `forearm.pron` 5 (palms forward). Overhand: `shoulder.twist` −10..+10, `forearm.pron` 75–85 (palms down). End `shoulder.plane` 82–90 (hands together in front of the chest), `shoulder.twist` −10 (neutral) / 0..+15 (overhand).
- Arm-pad variant ("Machine fly with arm pads"). Elbows bent about 90°, upper arms level, forearms vertical against the pads, hands on short handles at the pad tops. Start `shoulder.elev` 78–90, `shoulder.plane` −10..0, `shoulder.twist` −80..−90 (forearm up: external rotation; within 10° of the −100 limit), `elbow.flex` 85–95. End: "once your elbows are directly in front of your shoulders or once you lightly tap the lever arms", `shoulder.plane` 80–90 with the twist held. The catalog says "Maintain the same degree of elbow bend throughout".
- Single arm. One arm moves and the other is still. Catalog for the plate single arm: the working arm "outstretched in front of your chest" at the finish (`shoulder.plane` ≈ 85–95). Arm pads: "until it is directly in front of your shoulder" (plane ≈ 85–90).
- What stays still: trunk on the pad, blades retracted (the plate version allows "shoulder blades to move slightly forward" as the hands meet: `clavicle.prot` up to +5 at the finish), feet flat.

**Engine notes.**
- Machine. `pecDeckMachine({ seatOffset: −0.02, restDeg: 95, drive: openDegL/R })` from the existing spec. Overhand: grasp the new `overhand_L/R` (Equipment §1) with `style: "overhand"`. The handle's axis is horizontal, so at the T it lies along X toward the midline, and at the finish the two bars point at each other. `handleGap` reads the hands' gap.
- Arm pads. The pad carries the push at the forearm and elbow, not the hand. Add `rest` contacts of `forearmMid_*` and `elbowTip_*` against the arm-pad surfaces (part `pec-deck.arm_pad_*`), and a lever load applied at the forearm's mid-point, with the hand's grasp only light. The engine's `leverLoad` acts at the grasp. For a pad-driven lever, split the moment between the pad and the hand as the crunch spec does ("70% through the elbows on their pads and 30% through the hands"; `docs/form/machines.md`): about 80% pad, 20% hand. Twist near −90 sits within 10° of its limit, so QA may warn "joint at its limit most of the rep". Lower the forearm 5–10° forward of vertical if needed (pads usually tilt). The catalog also allows a machine without handles: then the forearms only rest on the pads and `grips` stay relaxed (no grasp).
- Plate-loaded. Horns on the arms (Equipment §1) with `hornLoad`; the moment varies with the arm angle. Until then, use the stack.
- Single arm. Drive one arm (`openDegL` from the hand, `openDegR: restDeg`). The free hand rests on the thigh or holds the idle handle. The catalog says "Place your non-working arm into a comfortable position" and "your torso should not be twisted toward one side when beginning your set". Recommend the free hand on the thigh (`braceHandOnSurface` on `thighFront`), since holding the idle arm at its stop behind the T would pull the trunk round. Trunk twist within ±5°.
- Rep. Two-key: start at the T, end with the hands together. `progress` = −opening.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Seat | "Adjust the height of the seat so that your upper arms can be parallel with the floor or a little lower": `shoulder.elev` 70–92 every frame (existing `arms-level`). Plate chest fly: "so that the middle points of the handles will be level with your mid-chest": grip centre at thorax y 0.10–0.20 at the start. | Catalog |
| Start | "spread your arms backward into a 'T-position' through your available range of motion": `shoulder.plane` ≤ +8 at the start (existing `t-position`). Plate: "People with normal shoulder mobility are able to spread their arms back until their elbows are slightly behind their shoulders": plane −10..0. | Catalog |
| Elbows | Handles: "with a slight bend in your elbows" / "mildly bent", held: `elbow.flex` 5–30 every frame (existing `elbows-soft`). Arm pads: "With your elbows bent by about 90 degrees … Maintain the same degree of elbow bend": 80–100, varying ≤ 10. | Catalog |
| Finish | "until they are just about to contact each other or until they lightly contact each other": hand gap ≤ 3 cm (existing `handles-meet`). Arm pads: "once your elbows are directly in front of your shoulders": elbow X within ±5 cm of the same-side shoulder joint at the finish (or the pads touching). | Catalog |
| Grip | Overhand: "grasp the horizontal handles with an overhand grip (i.e., palms facing down)": `forearm.pron` ≥ 60. Plate: "with your palms facing forward". | Catalog |
| Blades | "Pull your shoulder blades back together. Keep your shoulder blades in this tucked back position throughout": `clavicle.prot` ≤ −6 (overhand; existing `blades-back`). Plate and arm pads: "avoid letting your shoulders round forward into a slouched posture": ≤ +5 at the finish. | Catalog |
| Torso (single) | "your torso should not be twisted toward one side": \|`thoracic.twist`\| + \|`lumbar.twist`\| ≤ 8. | Catalog |

**Muscles.** Catalog: chest primary, front delts secondary. Measured: the pec deck works the pectoralis major and anterior deltoid like a bench press, the triceps barely [Rocha Júnior 2007]; pec deck anterior deltoid about 50% at 10RM [Botton 2013]. A fly holds the elbow bent, so the biceps carries some load [Solstad 2020]. The arm-pad version takes the elbow flexors out (the forearm rests on the pad), so expect the biceps lower than on the handle versions.

**Clipping and realism risks.** Hands meet in front of the sternum: fingers wrapped round the handles collide before the handles do, which is why the existing spec reads the gap between hands. Arm-pad finish: the pads touch, with forearms vertical and close together in front of the face (8–12 cm from the nose), so check the head. At the T the elbows pass the back pad's side edges, and the arm tube passes above the shoulder. Single arm: the idle arm parked at `restDeg` 95 sits beside the free shoulder, so the free hand on the thigh must clear it.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `overhand-grip-pec-deck-fly` | overhand horizontal handles (`forearm.pron` 75–85, twist ≈ 0); otherwise `pec-deck-fly.ts` | 50 total | base | — | Needs `overhand_*` handles. Photos `1a05c6f170d880cfb83be785c3640967_*`: the T with horizontal handles, palms down. |
| `seated-plate-loaded-machine-chest-fly` | palms forward (neutral vertical handles), handle mid-points at mid-chest, horns | 40 total | base | — | Plate horns on the pec deck. |
| `single-arm-plate-loaded-machine-chest-fly` | one arm, palm forward; finish "outstretched in front of your chest"; seat "approximately level with your mid-chest" | 20 perSide | base | Right works; left hand on the left thigh. | Horns. |
| `machine-fly-with-arm-pads` | arm pads: elbows 90°, forearms on the pads, short handles; finish with the elbows in front of the shoulders or the pads tapping; lever arms set "just behind the arm pads" in the T | 50 total | base | — | Arm pads missing; twist near its limit. |
| `single-arm-machine-fly-with-arm-pad` | one arm on its pad; elbow to "directly in front of your shoulder" | 25 perSide | base | Right works; left hand on the thigh. | Arm pads missing. |

### Family: Incline machine fly (2 exercises; nearest builder or spec: `pec-deck-fly.ts` for the fly logic, `low-incline-dumbbell-press.ts` / `_bench.ts` for the inclined body; machine missing)

**Movement.** The lifter lies back on an incline pad (back and the back of the hips on it, buttocks on the seat, feet flat). He grasps the handles with the arms flared about 90° from the sides (or a little lower) and elbows mildly bent, and sweeps "upward and in toward each other until they are just about to touch". Then he opens back "through the full range of motion that is comfortable".
- Body: `root.pitch` −50..−55 on a 35–40° pad, `hip.flex` 45–60, `knee.flex` 80–95.
- Start: `shoulder.elev` 70–90 (flared about 90°, or a little lower; or arms at mid-to-lower chest height, which lowers the flare to 60–75), `shoulder.plane` −10..0, `shoulder.twist` −70..−85, `elbow.flex` 10–25.
- End: `shoulder.plane` 85–90, `shoulder.elev` 80–95 (hands over the upper chest), `elbow.flex` held.

**Engine notes.** Missing `incline-fly-machine` (Equipment §6). Lever arms on tilted axles: `handOnLever` works with any axle direction if the pivot's `axis` is the tilted one (confirmed: `handOnLever` turns the arm with `leverAngle(pivot.origin, pivot.axis, …)` and `leverLoad`/`hornLoad` take `pivot.axis` as given). Horns with `hornLoad`. Support `lying` (or `seated` with the pad as rest) like the incline dumbbell press. Single arm: the free hand rests on the torso or holds the idle handle ("reach across the body and hold the torso with the free hand"); keep the back "positioned symmetrically on the pad". Not buildable today.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Seat | "set it to a level that aligns your shoulders or chest with the handles": at the start, grip centre between the shoulder joint and the lower chest (thorax y 0.04–0.30) along the trunk. | Catalog |
| Flare | "grasp the handles with your arms flared out about 90 degrees from your sides or a little lower": `shoulder.elev` 65–92 at the start. | Catalog |
| Elbows | "keep your elbows mildly bent throughout": `elbow.flex` 5–30, change ≤ 10; "resist letting them bend any further". | Catalog |
| Finish | "until they are just about to touch": hand gap ≤ 3 cm. Single: "finish when your elbow is aligned with your shoulder … when viewed from the front": elbow X within ±5 cm of the shoulder joint. | Catalog |
| Blades | "Maintain this 'proud chest' posture throughout"; "avoid letting your shoulders excessively round forward": `clavicle.prot` ≤ +5 at the finish, ≤ −6 at the start. | Catalog |
| Contact | Back and hips on the pad; feet flat; neck neutral. | Catalog |

**Muscles.** Catalog: chest primary, front delts secondary ("all regions of your pec major"). Measured: no incline machine fly study found. The upper pectoralis peaks at about a 30° incline in pressing [Rodríguez-Ridao 2020], so expect the clavicular pectoralis to read well, with the anterior deltoid close behind.

**Clipping and realism risks.** At the finish the hands meet over the upper chest about 0.5 m above it, clear of the face. The arms swing past the pad's edges at the stretch. The horns sit close together (catalog: "position their loading sleeves close enough together that you avoid loading them with full-diameter weight plates"), so use 10–15 kg plate props.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `incline-machine-fly` | both arms; handles at shoulder to mid-chest height | 30 total | base | — | Machine missing. |
| `single-arm-incline-machine-fly` | one arm; finish with the elbow over the shoulder; free hand holds the idle handle or the torso | 15 perSide | base | Right works; left hand holds the idle handle still. | Machine missing. |

### Family: Standing pec fly machine (2 exercises; nearest builder or spec: `horizontal-cable-fly.ts` for the standing fly body; machine missing)

**Movement.** The lifter stands on the footplate facing the machine, with the shoulders aligned with the arms' pivots. Slight hip hinge: trunk 10–20° forward, "sitting your buttocks slightly backward with a slight knee bend", chest up. Elbows slightly bent, palms down on horizontal handles at or above shoulder height, out to the sides. He sweeps the arms "downward and inward to drive the handles together until they are close to touching in front of you", then lets them rise and spread under control.
- Start: `root.pitch` +10..+20, `hip.flex` 15–25, `knee.flex` 10–20; `shoulder.elev` 85–110 (handles near or above shoulder height), `shoulder.plane` −5..+15, `shoulder.twist` 0..+15, `forearm.pron` 75–85, `elbow.flex` 10–25.
- End: `shoulder.elev` 25–45 (hands together low in front of the lower chest or hips), `shoulder.plane` 70–90, elbows held. This is shoulder adduction plus horizontal flexion (catalog joint actions).

**Engine notes.** Missing `standing-pec-fly` machine (Equipment §7). Arms about axes along Z (frontal-plane swing): `handOnLever` per arm; stack `leverLoad`. Support `standing` with feet on the plate. Steady trunk lean (`steady` on the trunk's pitch). Single arm: no catalog instructions; same machine, one arm moving, the other at its stop; the free hand on the hip; brace with a slight lean away. Not buildable today.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Pivots | "align the machine's pivot points with the height of your shoulders": shoulder joint within 8 cm of the axle (Y and X) at the start. | Catalog |
| Handles | "set the handles near shoulder height … somewhat higher if your shoulders feel comfortable": grip centre −10..+20 cm relative to the shoulder at the start. | Catalog |
| Elbows | "While keeping your elbows slightly bent": `elbow.flex` 5–30, held. | Catalog |
| Finish | "until they are close to touching in front of you": hand gap ≤ 5 cm. | Catalog |
| Trunk | "Keep your torso and lower body stationary throughout": trunk pitch varies ≤ 5°; feet planted. | Catalog |
| Shoulders | "Avoid letting your shoulders round forward into a slumped position or shrugging your shoulders excessively up toward your ears": `clavicle.elev` ≤ 12; `clavicle.prot` ≤ +8. | Catalog |

**Muscles.** Catalog: chest primary, no secondary ("emphasis on the middle and lower regions"). Measured: no study of the machine. A downward and inward fly (shoulder adduction) shifts work to the sternal and costal pectoralis, by analogy with decline pressing [Lauver 2016; Glass 1997].

**Clipping and realism risks.** Hands meet in front of the hips or lower belly: keep the fingers and handles clear of the thighs (the trunk lean helps). The arms pass the uprights at the start (arms out to the sides near the axle), and the elbows pass the ribs at the finish.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `standing-machine-chest-fly` | both arms | 40 total | base | — | Machine missing. |
| `standing-single-arm-machine-pec-fly` | one arm; no catalog instructions | 20 perSide | base | Right works; left hand on the hip, the trunk held square. | Machine missing; no instructions: follow the two-arm cues with one arm. |

### Family: Rear-delt machine fly (4 exercises; nearest builder or spec: `src/exercises/neutral-grip-machine-rear-delt-fly.ts`)

**Movement.** The lifter sits facing the pad with the chest on it (the machine at `yawDeg` 180, `restDeg` 192), upper arms level or slightly lower, holding handles close together in front with the elbows slightly bent. He spreads the handles apart and back until the arms and trunk form a T, then returns.
- Start: `shoulder.elev` 72–90, `shoulder.plane` 82–90 (arms forward), `elbow.flex` 8–25. Neutral: `shoulder.twist` −10, `forearm.pron` 0. Overhand: `shoulder.twist` 0..+15, `forearm.pron` 75–85.
- End: `shoulder.plane` −6..+6 (the T), neutral `shoulder.twist` −85 / overhand ≈ 0, `clavicle.prot` −14..−20 (scapular retraction is a listed secondary action).
- Single arm, sideways (catalog's preferred way). The lifter "Sit[s] down sideways on the seat with what will be your working side further away from the chest pad", reaches across the body to the handle (`shoulder.plane` 110–130: horizontal adduction past the midline, the catalog's "arm … situated fully across your body"), and sweeps "outward and across your body" until the arm points straight out to the side (`shoulder.plane` −5..+5). The elbow stays straight or slightly bent.
- What stays still: trunk on the chest pad (symmetric versions), feet flat.

**Engine notes.**
- Machine. Copy the existing spec. Overhand grasps the new `overhand_*` handles (Equipment §1). The handles are "as close as they can be to each other" at the start.
- Plate-loaded. Horns as for the plate pec fly.
- Single arm, recommended depiction: chest on the pad. The catalog allows "you alternatively can set up with your chest symmetrically against the pad if you wish". Use the existing rear-delt setup with one arm driven (`openDeg` of the working side's machine arm; the other at `restDeg`). The free hand rests on the pad's post or the thigh. That keeps the machine's axle over the working shoulder.
- Single arm, sideways (the catalog's primary setup). The lifter sits yawed 90° with his non-working side to the pad, and the machine arm on the far side moves. The hand's arc is centred on the machine's axle, which then sits about 0.2 m away from the working shoulder along Z, so the arm would have to translate as well as rotate: the hand path does not match a pure shoulder rotation. It needs the seat moved or the lifter positioned so the working shoulder sits under the arm's axle. That is solvable but fiddly. I recommend the chest-on-pad depiction and noting the conflict.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Seat | Pin overhand: per the pec-deck family. Plate: "so that your upper arms can be parallel with the floor or a little lower": `shoulder.elev` 70–92. Single pin: "so that the handles are level with your shoulders once you are seated with an upright torso": grip centre within ±5 cm of shoulder height. | Catalog |
| Start | "grasp the handles with your hands as close as they can be to each other": hand gap ≤ 3 cm (existing `hands-close`). | Catalog |
| Elbows | "slightly bend your elbows. Maintain the slight bend in your elbows throughout the set": `elbow.flex` 5–30, change ≤ 10. Single pin: "Without bending your elbow", 0–15. | Catalog |
| Finish | "Spread the handles apart and backward until your arms and torso form a 'T-shape'": `shoulder.plane` −6..+6 (existing `t-shape`). Single: "finish once your arm is directed straight out to the side of your shoulder … half of a 'T-shape'". | Catalog |
| Grip | Overhand: "palms are facing down": `forearm.pron` ≥ 60. Plate: "vertical handles with your palms facing in": `forearm.pron` within ±20. | Catalog |
| Still | "keep the rest of your body stationary": trunk moves ≤ 2 cm. | Catalog |

**Muscles.** Catalog: rear delts primary; side delts, upper traps and upper back secondary. Measured [Botton 2013]: posterior deltoid about 90%, middle deltoid about 48% on the reverse pec deck; [Franke 2015]: the reverse pec deck beats rows and pulldowns for the posterior deltoid. Grip [Contreras 2013]: the neutral grip works the posterior deltoid and infraspinatus more than the overhand (pronated) grip, so expect the overhand variants to read the posterior deltoid a little lower and the middle deltoid and trapezius a little higher.

**Clipping and realism risks.** The existing note applies: the abdomen sits 1.1 cm past the chest pad's allowance. Overhand bars meeting in front of the pad: knuckles against the pad post. At the T the arms pass above the pad's top edge, so check the upper arms against the pad.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `overhand-grip-machine-rear-delt-fly` | overhand horizontal handles (`forearm.pron` 75–85), twist ≈ 0 throughout | 35 total | base | — | Needs `overhand_*` handles. Photos `1a15c6f170d88061a160d397574438af_*`. |
| `plate-loaded-machine-rear-delt-fly` | neutral vertical handles, horns | 30 total | base | — | Horns on the pec deck. |
| `single-arm-machine-rear-delt-fly` | one arm, overhand horizontal handle, straight elbow, handles level with the shoulders; sideways in the catalog, chest-on-pad recommended | 15 perSide | base | Right works; the left hand rests on the thigh. | Needs `overhand_*`. Sideways setup conflicts with the axle position (see engine notes). Photos `2ad5c6f170d8802abf00e4d2809132fa_*` show the sideways setup. |
| `single-arm-plate-loaded-pec-deck-rear-delt-fly` | one arm, neutral (or the horizontal part, overhand; "Which part you hold is up to your preference": use neutral), horns | 12.5 perSide | base | Right works; left hand on the thigh. | Horns; same sideways note. |

### Family: Preacher curl on the preacher bench, EZ bar and dumbbells (12 exercises; nearest builder or spec: `src/exercises/plate-loaded-machine-preacher-curl.ts` for the pad posture and checks, `incline-dumbbell-biceps-curl.ts` / `_standing-curl.ts` / `_dumbbells.ts` for dumbbell carrying, `ez-bar-skull-crusher.ts` for the EZ grasps)

**Movement.** The lifter sits on the preacher bench with the backs of the upper arms and the elbows on the 45° arm pad, the top of the pad near the armpits, feet on the floor. Only the forearms move: from fully straight elbows to fully bent (or until the forearm is vertical, where the biceps stops being loaded), and back.
- Posture (from the plate preacher spec): `root.pitch` +10..+15 (trunk leaning onto the pad), `hip.flex` 95–105, `knee.flex` 80–95, `shoulder.elev` 55–65, `shoulder.plane` 85–90, `shoulder.twist` −5..+5. The upper arm lies along the pad's fall line, 45° below horizontal, so `shoulder.elev` ≈ 45 + the trunk's forward lean.
- Bottom: `elbow.flex` 2–10 ("fully straightened … with the bar no longer in contact with the bench"; dumbbells: "until you have fully straightened your elbows").
- Top: `elbow.flex` 125–140 (fully bent), or stop where the forearm is vertical (catalog: "you can finish the lifting phase after your forearms are vertical"). With the upper arm 45° below horizontal, a vertical forearm is at `elbow.flex` = 180 − 45 − 90 = 135°.
- `forearm.pron`: underhand −80..−85; EZ semi-underhand −55..−60 (on the 28.5° inner camber); hammer (neutral) 0; reverse +75..+85; EZ semi-overhand +55..+60.
- Hand path: the hand travels an arc of radius ≈ the forearm plus half the hand (0.33–0.36 m) about the elbow, from about 0.30 m below and in front of the pad's top edge to above the elbow.
- What stays still: trunk, upper arms on the pad, shoulders set, wrists straight.

**Engine notes.**
- Placement. `preacherBenchMachine()` is fixed, with no state. The seat top is 0.52 m at z −0.41, 0.30 m deep, so its front edge is at z −0.26. The pad surface origin is (0, 0.96, 0) with normal [0, 0.707, 0.707]. Put `pelvisBottom` near the seat's front edge (z −0.30..−0.27), as the preacher machine spec does ("Sitting forward on the seat, close in behind the pad"), and hold `traps` 8–16 cm behind the pad top. For a 1.78 m lifter at a 0.52 m seat, the armpits land at about 1.00–1.05 m, just over the 0.95 m pad top, which is right. There is no seat adjustment, so this is the only setting.
- Support. `seated` with the arm pad as a rest contact on `upperArmBack_L/R` (the plate preacher's support block), with `passive` hip/knee/ankle. Required: the seat, both upper arms on the pad, the feet.
- EZ bar. `loadedEzBar("bar", kg)`, `graspProp(side, "bar", propHandles("prop-ez-bar").inner_L)` (close and standard semi-underhand) or `.outer_L` (wide and reverse), and `keepGraspSpan`. Place the bar with `carryProp`. Loads `{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }` and `support.bars: [["grip_L", "grip_R"]]`. Gravity on a bar held by hands on an arc gives the preacher's own profile (hardest near the bottom, fading at the top) without a lever load [Oliveira 2009].
- Dumbbells. `dumbbellProp("dbL")`, `graspProp(side, "dbL", propHandles("prop-dumbbell").grip)`, `carryProp`. Loads `{ anchor: "grip_*", share: 1, grip: "hang" }`. Keep the dumbbell heads clear of the pad and of each other with the `_dumbbells.ts` goals: underhand heads sit beside each other, about 0.25 m apart at the bottom, so check they don't hit.
- Rep order. The EZ bar starts at the bottom (`LIFT_FIRST`): the catalog has the bar start with straight elbows. The dumbbells start at the top (`LOWER_FIRST`): "lower the dumbbells … until you have fully straightened your elbows" comes first, then "Reverse the movement by bending your elbows".
- Single arm. One dumbbell, right arm. The free left hand "can hold the arm pad … for additional stability": `braceHandOnSurface` on the pad (`palmFlat_L` on the arm pad's top edge) with `grips: "flat-floor"`. No `mirrored`.
- Fat grip. Needs a fat-grip dumbbell (Equipment §11). Without one, a plain dumbbell with the right grip style is the honest fallback. Mark the exercise as a depiction gap rather than fake the grip thickness.
- `holdShouldersSet` and `checkShouldersSet` from `_arms.ts`. `steady` on the upper arm's twist (curls pop otherwise; decisions doc).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Arm pad | "rest your elbows and most of the back of your upper arms (i.e., triceps) on the sloped arm pad"; "the top of the pad being close to your armpits": `upperArmBack` within 1 cm of the pad every frame; armpit (shoulder joint) 3–10 cm above and behind the pad's top edge. | Catalog |
| Bottom | "your elbows should be fully straightened with the bar no longer in contact with the bench": `elbow.flex` ≤ 10 at the bottom, and the bar or dumbbell ≥ 2 cm off the pad and rests. | Catalog |
| Top | "until they are fully bent", or forearms vertical: `elbow.flex` ≥ 125, or forearm within 10° of vertical. | Catalog; Soucie 2011 |
| Still | "the rest of your body should remain stationary throughout your set": trunk moves ≤ 2 cm; `shoulder.elev` varies ≤ 8°. | Catalog |
| Wrists | "Your wrists should be mostly straight" / "your wrists should be straight": \|`wrist.flex`\| ≤ 20 (`checkWristsNeutral`). | Catalog |
| Grip, EZ | Close: "closer than shoulder width" (< 0.95 shoulder widths); standard: "approximately a shoulder width" (0.85–1.2); wide: "wider than shoulder width" (> 1.15). Palms "facing forward and inward" (semi-underhand): `forearm.pron` −70..−40. Reverse: palms "angled backward and in toward each other" (semi-overhand), "about shoulder width": +40..+70. | Catalog |
| Grip, dumbbells | Underhand "palms facing forward" and "avoid rotating your palms" (`forearm.pron` ≤ −65, varying ≤ 10); hammer "palms facing in toward each other", −15..+15; reverse "palms facing backward", ≥ +65. | Catalog |
| Tempo | "lower … in a slow and controlled manner": lowering ≥ 1.5 s and ≥ the lift. | Catalog; Wilk 2021 |
| Shoulders | Set (`clavicle.elev` −6..10, `clavicle.prot` −14..8). | `docs/form/arms.md` |

**Muscles.** Catalog: biceps primary; forearms secondary for the reverse and fat-grip variants. Measured: the preacher curl loads the biceps hardest near extension, little at the top [Oliveira 2009]; the stretched half matters most for growth [Pedrosa 2023]. Grip: supinated excites the biceps most, while neutral (hammer) and pronated (reverse) shift work to the brachioradialis [Kleiber 2015; Coratella 2023]. The EZ bar's semi-supinated grip sits between [Marcolin 2018]. Fat grips raised forearm EMG on pulls but not on the concentration curl [Krings 2021]. Expect the forearm to lead the biceps in the reverse curls, which the catalog's own description allows ("may train your biceps somewhat less effectively").

**Clipping and realism risks.**
- The EZ bar and dumbbells at the bottom hang in front of the pad's lower edge: the plates (0.45 m diameter at 20 kg; use 5–10 kg plates, 0.20–0.30 m) must clear the pad face and the bar-rest hooks at (±0.32, 0.70, 0.39). The bar's lowest point at full extension is about 0.62–0.68 m, close to the hooks' 0.704 m, so the plates may hit the rest uprights. Check with `--closeups`, and if they do, use smaller plates.
- At the top, the hands come up toward the face and shoulders: dumbbells end about 0.15–0.20 m in front of the chin.
- Forearms pass the pad's top edge at the top of the curl.
- Dumbbells, underhand: the inner heads converge (about 0.10–0.15 m apart) at the top.
- Single arm: the free hand on the pad must not sit where the working forearm sweeps.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `ez-bar-preacher-curl` | EZ bar; "approximately a shoulder width semi-underhand grip" | 25 total | `LIFT_FIRST` | — | Inner angled grips are 0.31 m (0.77 shoulder widths); outer straight grips are 0.47 m (1.16) but fully supinated. Recommend the outer grips with `forearm.pron` −70..−75, and camber the outer grips in the prop later (open). |
| `close-grip-ez-bar-preacher-curl` | inner angled grips (0.31 m, 0.77 shoulder widths), semi-underhand `forearm.pron` −55..−60 | 25 total | `LIFT_FIRST` | — | — |
| `wide-grip-ez-bar-preacher-curl` | outer grips at their outer ends (`at` ±0.03; centres about 0.53 m, 1.3 shoulder widths) | 22.5 total | `LIFT_FIRST` | — | The catalog says semi-underhand; the outer grips are straight (full supination). Same open question. |
| `ez-bar-preacher-reverse-curl` | semi-overhand at about shoulder width: outer grips, `forearm.pron` +75..+80 (straight grips) or the inner camber flipped, +55..+60 | 17.5 total | lift first; catalog: "lowering the bar in a slow and controlled manner" | — | Grip angle depends on the prop (open). Photos `29f5c6f170d8804180a6c86ed8986df2_*`. |
| `dumbbell-preacher-curl` | two dumbbells, underhand (`forearm.pron` −80), start at the top | 10 perSide | `LOWER_FIRST` | — | Photos `29f5c6f170d8800f9577c4c1d85c2900_*`. |
| `dumbbell-preacher-hammer-curl` | neutral (`forearm.pron` 0), palms in throughout | 12 perSide | `LOWER_FIRST` | — | — |
| `dumbbell-preacher-reverse-curl` | overhand (`forearm.pron` +80); "palms now facing forward" at the top | 8 perSide | `LOWER_FIRST` | — | — |
| `fat-grip-dumbbell-preacher-hammer-curl` | as the hammer curl with fat grips (r 0.029 m) | 10 perSide | `LOWER_FIRST` | — | Fat-grip prop missing. |
| `single-arm-dumbbell-preacher-curl` | one dumbbell, underhand; free hand on the pad | 12 perSide | `LOWER_FIRST` | Right works; the left palm braces on the pad. | Photos `29d5c6f170d88047a8cfd79892e274d5_*`. |
| `single-arm-dumbbell-preacher-hammer-curl` | one, neutral | 14 perSide | `LOWER_FIRST` | Right works; the left on the pad. | — |
| `single-arm-dumbbell-preacher-reverse-curl` | one, overhand | 9 perSide | `LOWER_FIRST` | Right works; the left on the pad. | — |
| `single-arm-fat-grip-dumbbell-preacher-hammer-curl` | one, neutral, fat grip | 12 perSide | `LOWER_FIRST` | Right works; the left on the pad. | Fat-grip prop missing. |

### Family: Standing back-supported dumbbell curl (1 exercise; nearest builder or spec: `src/exercises/_standing-curl.ts` (`standingCurl`); equipment missing)

**Movement.** The lifter stands upright, facing away from a tall pad, with his upper back against its front. He "walk[s] your feet slightly forward while resting your triceps … against the pad", feet hip to shoulder width, knees straight. Dumbbells hang at the sides, underhand; he curls to fully bent with the upper arms kept against the pad, and lowers to straight.
- Body: `root.pitch` −5..−12 (leaning back onto the pad, feet 0.15–0.25 m in front of it), `hip.flex` 0–5, `knee.flex` 0–5, `lumbar.flex` neutral.
- Upper arm: vertical to 10–20° behind the trunk (`shoulder.plane` −90, `shoulder.elev` 10–20), held against the pad. Like a drag curl, the pad stops the elbows swinging forward.
- Start: `elbow.flex` 5–10, `forearm.pron` −80. End: `elbow.flex` 130–140.

**Engine notes.** `standingCurl` with a rest contact of `upperBack` and `upperArmBack_L/R` on a vertical pad, support `standing` with `leanOnRails`-like help. The back pad carries part of the weight, so declare the rest contact as the presses declare the backrest. Needs a pad whose top reaches about 1.35–1.45 m (Equipment §11). `preacher-bench`'s pad top is 0.95 m, which reaches the lifter's lower back, not the upper back, so it cannot be used. Not buildable today as specified. The catalog allows "a glute ham developer, or similar object"; the canonical `ghd` is no taller.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stance | "setting your feet about hip width to shoulder width apart"; "your knees should be straight": ankles 0.20–0.40 m apart; `knee.flex` ≤ 8. | Catalog |
| Back | "your back should be near a neutral position": `lumbar.flex` −10..+5. | Catalog |
| Arms on pad | "keeping your upper arms in contact with the pad behind you": `upperArmBack` within 1.5 cm of the pad every frame. | Catalog |
| No swing | "avoid swinging your elbows upward through shoulder motion": `shoulder.elev` varies ≤ 8°. | Catalog |
| Range | "fully bending elbows" ≥ 125; "until you have fully straightened your elbows" ≤ 10. | Catalog |
| Grip | Underhand, held: `forearm.pron` ≤ −65. | Catalog |

**Muscles.** Catalog: biceps primary. Measured by analogy: with the upper arm held at or behind the trunk, the biceps' long head is lengthened, as in the incline curl, and the load peaks with the forearm horizontal [Oliveira 2009].

**Clipping and realism risks.** Dumbbells at the bottom hang beside the thighs (`_dumbbells.ts` goals). The elbows against the pad sit behind the trunk's line, so the pad must be wide (≥ 0.45 m) for both arms.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `standing-back-supported-dumbbell-biceps-curl` | standing against a tall pad, upper arms on it, underhand | 12 perSide | `LIFT_FIRST` | — | The catalog lists "Preacher curl bench" as support, but the canonical bench is too short. Needs a tall pad. |

### Family: Seated crunch machines (4 exercises; nearest builder or spec: `src/exercises/machine-crunch-with-overhead-handles.ts`)

**Movement.** The lifter sits with his back on the pad and the lower back "comfortably arched" at the start. He curls the spine, "pull the bottom of your ribs toward the tops of your hip bones", until the whole back is rounded and the chest points at the knees, then uncurls under control back to the arch. The arms only transmit the force.
- Start (existing spec): `lumbar.flex` −8..−3 (arched), `thoracic.flex` −4..0, `root.pitch` −2. End: `lumbar.flex` 30–42, `thoracic.flex` 22–32, `root.pitch` +6. Hips barely move (`hip.flex` change ≤ 10–15 for the pad and front-handle machines). The pelvis may roll back 2–3 cm on the seat.
- Chest pad: the arms hooked under a cylindrical pad, or upper arms resting on a rectangular pad with hands crossed on the shoulders. Hooked: `shoulder.elev` 30–50, `shoulder.plane` 60–80, `elbow.flex` 110–140, hands on the pad's top or on the handles. Crossed: `shoulder.elev` 70–90, `shoulder.plane` 100–130 (across the chest), `elbow.flex` 130–145.
- Straight elbows: hands on front handles, palms in, arms straight forward at about shoulder height: `shoulder.elev` 70–90, `shoulder.plane` 85–95, `elbow.flex` 0–10, `forearm.pron` 0. Feet on a foot bar with knees bent ≥ 90 ("bend your knees to a greater degree … by at least 90 degrees"), the back of the hip bones against a hip pad.
- Overhead handles, plate-loaded: as the existing spec, plus the knees and feet lift as the seat lever turns. Hips flex by 10–25° more as the curl finishes (the catalog allows "intentionally think about driving your knees up … in addition to curling your spine"). The feet hook under rollers.

**Engine notes.**
- Chest pad (both). `abCrunchMachine` with a `chest_pad` part on its `arm` frame (Equipment §9). The trunk pushes the pad at the sternum: a `rest` contact of `chestFront` on the pad, plus a lever load at the pad. That is the crunch spec's "70% through the elbows on their pads" idea, here about 90% at the chest pad and 10% through the hands. The arms hold the pad (hooked forearms: `forearmMid` against the pad's underside; or hands on handles). Seat belt and foot pegs are optional; use the floor for the feet. Plate version: the frame carries a horn, so use `hornLoad` at the pad.
- Straight elbows. The ab/back combo machine (Equipment §8). Hands on the front handles: `holdGrasp(style "neutral")`, `leverLoad` through the hands, since with straight arms the hands carry it all. `angleWithin(elbow.flex, 0, 10)`. Feet on the foot bar (`plantBothFeetOnPlate` on the bar's surface, or `heel`/`ball` on the bar as a footplate), hips against the hip pad (rest contact `sacrum`).
- Overhead handles, plate-loaded. A new `plate-loaded-ab-crunch` machine (Equipment §9) whose seat lever is the driven node. The lever's angle is an extra (the pelvis rides the seat): use `carried(machine.carrier("seat"), ctx.live)` for the pelvis and feet contacts, plus an extra for the lever angle, like a leg-press sled. The two-key rep then needs `keyGoals` seeding the lever (start 0, end about 20°). Fallback: the existing `ab-crunch-machine` with plates instead of a stack; that loses the knees rising.
- All. Two-key, `LIFT_FIRST` order via `hypertrophyTempo("toEnd")`. Checks from the existing spec: `arched`, `curled`, `hips-still` (relaxed for the plate overhead version), `arms-still`, `laser`, `neutral-neck`, `feet-planted`, `controlled-lowering`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Start | "Sit on the seat with the back of your hip bones snugly against the hip pad as your lower back is comfortably arched": `lumbar.flex` ≤ −3 at the start (existing `arched`). | Catalog |
| Curl | "Curl your spine as you pull the bottom of your ribs toward the tops of your hip bones"; "you should be intentionally rounding your entire back": `lumbar.flex` + `thoracic.flex` ≥ 50 at the end, inside the ~70° lumbar range [Troke 2005]. | Catalog; Troke 2005 |
| Hips | "If you finish the movement with your back fairly flat … you most likely are primarily bending at your hips": hip flexion change ≤ ⅓ of the spinal curl (except the plate overhead machine, where the knees rise by design). | Catalog; Escamilla 2006 |
| Arms | Chest pad: "Avoid pulling down with your arms … merely to help keep the chest pad stabilized"; straight elbows: "Keep your elbows straight as you avoid actively pushing the handles": arm joints move ≤ 15° (`elbow.flex` ≤ 12 throughout for straight elbows). | Catalog |
| Laser | "a laser beam … from the middle of your chest … point that closer toward the middle point between your knees": chest normal within 15° of the knee midpoint at the end, ≥ 40° above it at the start. | Catalog |
| Pad | Chest pad: "The seat should neither be too high that the chest pad contacts your abdomen nor too low that the chest pad contacts your throat": pad centre between the sternum's bottom and the clavicles (thorax y 0.05–0.25), `chestFront` on the pad ≤ 1.5 cm. | Catalog |
| Neck | "your neck should be near a neutral position … Maintain this neck position": neck within 20°. | Catalog |
| Feet | "Keep your feet planted in a stationary position" (chest pad); "Keep your feet stationary" on the foot bar (straight elbows). | Catalog |
| Lowering | "Reverse the movement in a controlled manner": lowering ≥ 1.5 s. | Catalog |

**Muscles.** Catalog: abs (rectus abdominis) primary, obliques secondary. Measured [Sundstrup 2012]: seated crunch machine, rectus abdominis 84%, rectus femoris 65%: machines let the hip flexors help. The model agreed on order for the existing crunch (59% against 37%). The plate overhead version with knees rising will read more hip flexor [Escamilla 2006], which the catalog accepts ("While also training your hip flexors").

**Clipping and realism risks.** Chest pad against the chin at the end of the curl: the pad rides down the chest as the trunk rounds, so keep ≥ 5 cm from the throat. Hooked arms under a roller: forearms against the pad's underside. Straight-elbow handles end near the knees: the hands must stay above the thighs. Overhead plate machine: the knees rise toward the elbows, so keep ≥ 5 cm between knee and elbow at the end. The seat contact slides 2–3 cm as the pelvis rolls (accepted on the existing spec).

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `pin-loaded-machine-crunch-with-chest-pad` | chest pad on the `ab-crunch-machine` frame, arms hooked or crossed (use hooked forearms over a cylindrical pad), stack | 40 total | base | — | Chest pad part missing. |
| `plate-loaded-machine-crunch-with-chest-pad` | same, horn on the frame; "letting the machine's lever arm … lightly tap the stopper" | 30 total | base | — | Chest pad and horn missing. |
| `machine-crunch-with-straight-elbows` | front handles, straight elbows, palms in, feet on the foot bar with knees ≥ 90°, hips against the hip pad | 40 total | base | — | Ab/back combo machine missing (shared with the back extensions). |
| `plate-loaded-machine-crunch-with-overhead-handles` | overhead handles fixed to the back frame; the seat and leg lever rises (knees toward elbows); horn ahead of the knees; feet under rollers | 30 total | base | — | `plate-loaded-ab-crunch` missing. Photos `1a35c6f170d880f6bb05c7fcf46c4aa9_*` show this mechanism. Fallback on `ab-crunch-machine` loses the knee rise. |

### Family: Lever crunch bench (1 exercise; nearest builder or spec: `machine-crunch-with-overhead-handles.ts`; machine missing)

**Movement.** No catalog instructions and no photos. My reading of "Plate-loaded ab crunch bench" (unsourced; see Equipment §9): supine on a flat or slightly declined bench, feet hooked under rollers or flat, a padded lever over the upper chest held with both hands. The lifter curls the trunk up against the lever, shoulder blades leaving the bench, about 30–40° of thoracolumbar flexion, the lower back staying on the bench, then lowers under control.
- Start: `root.pitch` −85..−90, `lumbar.flex` −5..0, `thoracic.flex` 0, `hip.flex` 40–60, `knee.flex` 80–100, arms holding the lever's handles beside the chest (`shoulder.elev` 20–40, `elbow.flex` 110–130).
- End: `thoracic.flex` 20–28, `lumbar.flex` 15–25 (the shoulder blades clear the bench by 8–12 cm), hips unchanged.

**Engine notes.** Missing machine. Support `lying` with the pelvis and lumbar on the pad as rest contacts, the upper back's contact released at the end. The lever is driven from the chest pad's contact (a `handOnLever` analogue keyed on `chestFront`, or from the hands). Two-key. Low confidence; see "Not feasible".

**Form points.** Generic crunch cues, not the catalog's: curl the ribs toward the pelvis (spinal flexion ≥ 35 at the end); keep the lower back on the bench (`sacrum` and lumbar on the pad, ≤ 1.5 cm); the neck stays neutral (≤ 20); controlled lowering. Source: Escamilla 2006 (spinal flexion loads the rectus abdominis).

**Muscles.** Catalog: abs primary, obliques secondary.

**Clipping and realism risks.** The lever pad against the chin and throat at the top; the hands at the chest.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `plate-loaded-bench-ab-crunch` | supine lever crunch | 20 total | base | — | No catalog instructions or photos; machine design unconfirmed. Recommend leaving it out until the owner confirms the machine. |

### Family: Seated machine back extension (2 exercises; nearest builder or spec: `machine-crunch-with-overhead-handles.ts` (mirror of it); machine missing)

**Movement.** The lifter sits with the back of the hips against the low pad, feet on the foot bar (knees at about 90° or more), arms crossed on the chest (photos `1a45c6f170d8801cbc4de021fccb0fd8_*`), and the trunk rounded forward so the roller pad touches the upper back. He uncurls the spine, "flaring your ribs up and away from your hip bones", pushing the roller back until the lower back has its natural seated curve or a little more arch, then rounds back down under control. The hips move as little as possible.
- Start: `lumbar.flex` 30–42, `thoracic.flex` 22–32, `root.pitch` +5..+10, `hip.flex` 85–100, `knee.flex` 85–100, `neck.flex` neutral relative to the thorax, `shoulder.plane` 100–130 with `elbow.flex` 130–145 (arms crossed on the chest, hands on the opposite shoulders).
- End: `lumbar.flex` −10..0 ("close to having the mild curvature it naturally has when sitting upright, or … a greater degree of lower back arching"), `thoracic.flex` −5..+5, `root.pitch` −5..0 (pelvis rolled slightly back), `hip.flex` change ≤ 10–15.

**Engine notes.** Missing ab/back combo machine (Equipment §8). The lever is driven by the upper back on the roller: a lever-follows-the-body function keyed on the `upperBack` anchor (as `handOnLever` but for a contact point), and a lever load at the roller contact (`leverLoad`-like, with the anchor `upperBack` and `grip` "press"). The engine's `LoadAttachment.lever` is anchored on a body anchor, so `anchor: "upperBack"` may work directly (verify). Arms crossed: free hands posed with `grips` relaxed on the opposite shoulders, which needs hand goals (`palmFlat_L` near `shoulderTop_R`) and `keepApart` on the forearms. Support `seated`, with the hip pad as a rest contact on `sacrum` and the feet on the bar. Two-key; the rep starts rounded (the stretch), so `hypertrophyTempo("toEnd")`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Start | "Round your lower and middle back through the full range of motion that is comfortable for you. Set the roller pad so that it contacts your upper back in this rounded position": `lumbar.flex` + `thoracic.flex` ≥ 50 at the start; `upperBack` on the roller. | Catalog |
| Spine not hips | "Avoid leaning your torso backward primarily through hip motion": hip extension ≤ ⅓ of the spinal extension over the rep. | Catalog; Graves 1994; San Juan 2005 |
| Finish | "finish the lifting phase once your lower back is close to having the mild curvature it naturally has when sitting upright, or … greater degree of lower back arching": `lumbar.flex` −15..+3 at the end. | Catalog; Troke 2005 (about 25–30° of extension available) |
| Contact | "keep your buttocks on the seat, hip bones snugly against the lower back pad, and feet on the foot bar": seat, hip pad and foot bar contacts every frame. Plate: "Avoid sliding your buttocks". | Catalog |
| Neck | "keep your neck near a neutral position": neck within 18°. | Catalog |
| Seat (plate) | "The proper alignment should place the top of your hip bones slightly above the pivot point": iliac crest 0–5 cm above the lever axle. | Catalog |
| Tempo | "it is recommended to move in a slow and controlled manner": lift ≥ 1.5 s and lower ≥ 1.5 s. | Catalog |

**Muscles.** Catalog: lower back primary. Measured: with the pelvis held, the lumbar multifidus and erector spinae work and the hamstrings less [San Juan 2005]. Without a pelvic restraint, much of the motion becomes hip extension [Graves 1994], so expect the glutes and hamstrings to show. The catalog says so too: "the hip muscles (like your glutes) will inevitably be engaged to at least some degree".

**Clipping and realism risks.** Crossed arms: forearms against each other and the chest. Roller on the upper back against the head when rounded: keep the roller below C7 (≥ 5 cm under the occiput). Feet on the bar: no heel slip.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `machine-back-extension` | pin stack, roller lever, foot bar, hip pad | 50 total | base (slow) | — | Machine missing. |
| `plate-loaded-machine-back-extension` | horn on the lever; lower back aligned with the axle; foot rollers | 40 total | base (slow) | — | Machine missing. |

### Family: Kneeling carriage crunch, Ab Coaster and sliding core trainer (3 exercises; nearest builder or spec: `hanging-knee-raise.ts` for the knee-up spine curl, `45-deg-leg-press.ts` for the carriage extra; machines missing)

**Movement.**
- Ab Coaster. The lifter kneels tall on the knee carriage, shins on its pad, "hips slightly behind your knees", chest up, forearms and elbows on the arm pads, hands on the handles. He drives the knees up and forward along the curved rail while curling the hip bones toward the ribs (posterior pelvic tilt, lumbar flexion), until the knees are "close to level with your hips". The chest and arms stay still. He lowers until the knees are "slightly in front of your hips", without rocking back.
  - Start: `hip.flex` 15–30, `knee.flex` 95–110, `lumbar.flex` −8..0 (natural arch), `thoracic.flex` 0..+5, `shoulder.elev` 50–70, `shoulder.plane` 85–90, `elbow.flex` 80–100 (forearms on the pads).
  - End: `hip.flex` 90–105 (knees level with the hips), `knee.flex` 100–120, `lumbar.flex` 25–40 (curled), `thoracic.flex` 5–15. The trunk's orientation in the room changes ≤ 10° (the chest stays put), so the pelvis rotates under it.
- Ab Coaster, oblique. The carriage is swivelled 30–45° to one side ("twist your torso to swivel the pad toward one side"), so the pelvis is yawed relative to the chest (`lumbar.twist` + `thoracic.twist` ≈ 20–35°; the engine limits `lumbar.twist` to ±10 and `thoracic.twist` to ±35). The knees drive "up across your body" with side bending: `lumbar.bend` 10–20 toward the working side at the end. The rep is per side; "Swivel the pad away from the side that you wish to predominantly train first".
- Incline sliding core trainer. No catalog instructions; from [Total Gym Core] and its siblings. Kneeling on the carriage at the bottom of the inclined rail, forearms on the pads at the top, the body in a kneeling plank (hips extended, knees well behind the hips). The lifter pulls the knees up the rail toward the elbows while rounding the back (the "scrunch"), then slides back down under control.
  - Start: `hip.flex` 0–20, `knee.flex` 80–100, `lumbar.flex` −5..0, trunk 20–35° from horizontal (on the forearms).
  - End: `hip.flex` 100–120, `knee.flex` 110–130, `lumbar.flex` 25–40.

**Engine notes.**
- Carriage. Missing `ab-coaster` and `sliding-core-trainer` machines (Equipment §10). The carriage is a driven node whose travel is an extra unknown, as the leg-press sled (`extras: 1`, `extraStart`, `keyGoals` seeding 0 and about 0.4 m). The knees and shins ride the carriage: `carried(machine.carrier("carriage"), ctx.live)` on knee and shin contacts against the carriage's pad.
- Arms. Forearms on the arm pads as rest contacts (`forearmMid`, `elbowTip`), hands on the handles with a grasp.
- Support. `supported` or `planted`, with the contacts: both knees and shins on the carriage, both forearms on the pads. This is a new support configuration: no feet and no seat. `planted` takes any listed `contacts` (`Support.kind` doc: "the listed `contacts` when planted"), and a `Contact` is just a `rest` over named anchors, so build knee/shin and forearm contacts the way `footContact`/`palmContact` in `src/exercise.ts` do (shin and `forearmMid`/`elbowTip` anchors, normals from the carriage and arm pads). No helper exists for them yet; add `kneeContact`/`forearmContact` beside the others. The carriage contacts must also move with the carriage extra (`carried`), which no `planted` spec does today: treat that as the one real engine risk.
- Load. Ab Coaster: plates on the carriage horn, a weight along the rail (`share` along the rail's tangent, like a sled). Core trainer: bodyweight only, the rail's slope doing the work.
- Oblique. The carriage's `swivel` node at ±35°; the pelvis yawed with it. The rep is unilateral: work the right obliques (swivel the pad to the left).
- Rep. Two-key.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Kneel | "You should be in a tall kneeling position with your chest up and your hips slightly behind your knees, as opposed to sitting your buttocks onto your heels": `hip.flex` 10–35 and `knee.flex` ≤ 115 at the start. Oblique: "hips fairly close to being vertically above your knees". | Catalog |
| Curl | "intentionally rounding your lower back by curling your hip bones closer toward your ribs": `lumbar.flex` ≥ 20 at the end; "If you lift your knees up while keeping your lower back flat … emphasizing your hip flexors". | Catalog; Escamilla 2006 |
| End | "finishing with your knees being close to level with your hips": knee height within ±8 cm of the hip joint at the end. | Catalog |
| Still | "Keep your chest and arms stationary throughout": chest orientation changes ≤ 10°; arm joints move ≤ 15°. | Catalog |
| Return | "until your knees have returned to being slightly in front of your hips"; "your knees should not rock back behind your hips": knee Z ≥ hip Z at the start. Oblique: knees "close to being under your hips". | Catalog |
| Lumbar | "your lower back should not be arched beyond what it normally is when standing": `lumbar.flex` ≥ −10 every frame. | Catalog |
| Laser | "angle this laser beam upward by curling your hip bones": the pelvis's forward axis tilts ≥ 20° up from its start. | Catalog |
| Swivel (oblique) | "laser beams … from your chest and the middle of your waist … should now be angled in different directions": pelvis yaw relative to the thorax 20–40°, held. | Catalog |

**Muscles.** Catalog: abs and hip flexors primary, obliques secondary (oblique version: obliques primary, abs secondary). Measured: no peer-reviewed study; a thesis found the Ab Coaster no better than the crunch for the rectus abdominis, with higher hip-flexor activity [Stenger 2013]. Knee-raising devices load the rectus femoris and psoas heavily [Escamilla 2006]. Expect hip flexors at or above the abs, which the catalog lists as primary, so that is not a mismatch.

**Clipping and realism risks.** Knees against the elbows or arm pads at the top (the knees rise toward the elbows), so keep ≥ 5 cm. Thighs against the belly at full curl. Feet hanging behind the carriage pass the rail. The shins must stay on the carriage pad, not slide.

**Variants.**

| slug | what differs | load | tempo | unilateral | conflicts / open |
|---|---|---|---|---|---|
| `ab-coaster-exercise` | carriage centred; tall kneeling; knees from slightly in front of the hips to hip level | 10 total (plates on the carriage; 0 allowed) | base | — | Machine missing; engine support for kneeling on a moving carriage. |
| `ab-coaster-oblique-exercise` | carriage swivelled 35° left; knees drive up and across; side bend toward the right | 5 total | base | Right obliques (pad swivelled left); the other side is a separate set. | Machine missing; pelvis-chest yaw of 20–40° uses most of the `thoracic.twist` range. |
| `incline-sliding-core-trainer-crunch` | straight inclined rail (20°), kneeling plank start, knees up the rail to the elbows; bodyweight | 0 (bodyweight; catalog metric is reps) | base | — | No catalog instructions or photos; machine missing; Total Gym is the reference. |

## Not feasible as a two-pose rep

None of the 68 is locomotion, ballistic or a complex: every one is a controlled rep between two postures. The ones below are two-pose reps that cannot be built as specified today, or whose definition is too thin to author:

- `plate-loaded-bench-ab-crunch`: **recommend leaving out** until the owner confirms which machine this is. The catalog has no instructions and no photos, and "plate-loaded ab crunch bench" names several unrelated designs (a supine lever bench, a kneeling lever, a seated lever). My depiction in its family section is an unsourced reading. If kept, a two-key supine crunch against a chest lever, as described there.
- `machine-viking-press`: two-key, but the catalog has no instructions or photos and the machine is missing (Equipment §5). Depiction from the manufacturer pages: standing under the lever, neutral handles at shoulder height, press to straight arms overhead. Build it after the `viking-press` machine; low priority.
- `incline-sliding-core-trainer-crunch`: two-key with a carriage extra (the knees slide up the rail), but no catalog instructions or photos; the Total Gym Core is the reference. Build after `sliding-core-trainer` and the carriage contacts.
- `ab-coaster-exercise`, `ab-coaster-oblique-exercise`: two-key, but the knees ride a carriage on a curved rail, so the carriage travel is an extra unknown (like the leg-press sled) and the support is knees plus forearms with no seat or feet. Feasible once the `ab-coaster` machine and the moving `planted` contacts exist. The oblique version uses 20–40° of pelvis-to-chest yaw, most of the trunk's twist range.
- `single-arm-machine-rear-delt-fly`, `single-arm-plate-loaded-pec-deck-rear-delt-fly`: the catalog's sideways setup (one shoulder at the axle, body turned 90°) puts the working shoulder in line with the pec deck's axle, which a model built for two-arm use does not allow without the trunk hitting the frame. Recommended depiction: the standard chest-on-pad posture with one arm working and the free hand on the pad's side handle (see the rear-delt family).
- `standing-back-supported-dumbbell-biceps-curl`: a plain two-key curl, but the only canonical pad (`preacher-bench`, top 0.95 m) is too low for the upper back; it needs a tall pad.
- The two fat-grip preacher curls: two-key and buildable on `preacher-bench`, but without a fat-grip dumbbell the grip thickness, which is the exercise's whole point, cannot be shown.

## Coverage check

All 68 slugs from the group file, each in exactly one family.

| # | slug | family |
|---|---|---|
| 1 | `neutral-grip-pin-loaded-machine-chest-press` | Seated lever chest press |
| 2 | `seated-plate-loaded-machine-chest-press` | Seated lever chest press |
| 3 | `seated-neutral-grip-plate-loaded-machine-chest-press` | Seated lever chest press |
| 4 | `seated-single-arm-plate-loaded-machine-chest-press` | Seated lever chest press |
| 5 | `seated-neutral-grip-single-arm-plate-loaded-machine-chest-press` | Seated lever chest press |
| 6 | `plate-loaded-machine-wide-chest-press` | Seated lever chest press |
| 7 | `single-arm-plate-loaded-machine-wide-grip-chest-press` | Seated lever chest press |
| 8 | `standing-plate-loaded-machine-chest-press` | Standing lever chest press |
| 9 | `standing-neutral-grip-plate-loaded-machine-chest-press` | Standing lever chest press |
| 10 | `lying-pin-loaded-machine-chest-press` | Lying lever chest press, flat and decline |
| 11 | `lying-plate-loaded-machine-chest-press` | Lying lever chest press, flat and decline |
| 12 | `lying-neutral-grip-pin-loaded-machine-chest-press` | Lying lever chest press, flat and decline |
| 13 | `lying-neutral-grip-plate-loaded-machine-chest-press` | Lying lever chest press, flat and decline |
| 14 | `lying-single-arm-plate-loaded-machine-chest-press` | Lying lever chest press, flat and decline |
| 15 | `lying-feet-up-plate-loaded-machine-chest-press` | Lying lever chest press, flat and decline |
| 16 | `lying-machine-decline-press` | Lying lever chest press, flat and decline |
| 17 | `seated-pin-loaded-machine-incline-press` | Incline lever press, seated and reclined |
| 18 | `seated-single-arm-plate-loaded-machine-incline-press` | Incline lever press, seated and reclined |
| 19 | `machine-super-incline-press` | Incline lever press, seated and reclined |
| 20 | `plate-loaded-machine-incline-bench-press` | Incline lever press, seated and reclined |
| 21 | `single-arm-plate-loaded-machine-incline-bench-press` | Incline lever press, seated and reclined |
| 22 | `reclined-pin-loaded-machine-incline-press` | Incline lever press, seated and reclined |
| 23 | `reclined-neutral-grip-pin-loaded-machine-incline-press` | Incline lever press, seated and reclined |
| 24 | `pin-loaded-machine-decline-press` | Seated decline press |
| 25 | `plate-loaded-machine-decline-press` | Seated decline press |
| 26 | `single-arm-plate-loaded-machine-decline-press` | Seated decline press |
| 27 | `seated-plate-loaded-machine-chest-dip` | Seated lever dip, chest and triceps |
| 28 | `seated-pin-loaded-machine-chest-dip` | Seated lever dip, chest and triceps |
| 29 | `seated-pin-loaded-machine-triceps-dip` | Seated lever dip, chest and triceps |
| 30 | `pin-loaded-machine-shoulder-press` | Seated lever shoulder press |
| 31 | `neutral-grip-plate-loaded-machine-shoulder-press` | Seated lever shoulder press |
| 32 | `machine-viking-press` | Standing Viking press |
| 33 | `overhand-grip-pec-deck-fly` | Seated pec deck fly |
| 34 | `seated-plate-loaded-machine-chest-fly` | Seated pec deck fly |
| 35 | `single-arm-plate-loaded-machine-chest-fly` | Seated pec deck fly |
| 36 | `machine-fly-with-arm-pads` | Seated pec deck fly |
| 37 | `single-arm-machine-fly-with-arm-pad` | Seated pec deck fly |
| 38 | `incline-machine-fly` | Incline machine fly |
| 39 | `single-arm-incline-machine-fly` | Incline machine fly |
| 40 | `standing-machine-chest-fly` | Standing pec fly machine |
| 41 | `standing-single-arm-machine-pec-fly` | Standing pec fly machine |
| 42 | `overhand-grip-machine-rear-delt-fly` | Rear-delt machine fly |
| 43 | `plate-loaded-machine-rear-delt-fly` | Rear-delt machine fly |
| 44 | `single-arm-machine-rear-delt-fly` | Rear-delt machine fly |
| 45 | `single-arm-plate-loaded-pec-deck-rear-delt-fly` | Rear-delt machine fly |
| 46 | `close-grip-ez-bar-preacher-curl` | Preacher curl on the preacher bench |
| 47 | `ez-bar-preacher-curl` | Preacher curl on the preacher bench |
| 48 | `wide-grip-ez-bar-preacher-curl` | Preacher curl on the preacher bench |
| 49 | `ez-bar-preacher-reverse-curl` | Preacher curl on the preacher bench |
| 50 | `dumbbell-preacher-curl` | Preacher curl on the preacher bench |
| 51 | `dumbbell-preacher-hammer-curl` | Preacher curl on the preacher bench |
| 52 | `dumbbell-preacher-reverse-curl` | Preacher curl on the preacher bench |
| 53 | `fat-grip-dumbbell-preacher-hammer-curl` | Preacher curl on the preacher bench |
| 54 | `single-arm-dumbbell-preacher-curl` | Preacher curl on the preacher bench |
| 55 | `single-arm-dumbbell-preacher-hammer-curl` | Preacher curl on the preacher bench |
| 56 | `single-arm-dumbbell-preacher-reverse-curl` | Preacher curl on the preacher bench |
| 57 | `single-arm-fat-grip-dumbbell-preacher-hammer-curl` | Preacher curl on the preacher bench |
| 58 | `standing-back-supported-dumbbell-biceps-curl` | Standing back-supported dumbbell curl |
| 59 | `pin-loaded-machine-crunch-with-chest-pad` | Seated crunch machines |
| 60 | `plate-loaded-machine-crunch-with-chest-pad` | Seated crunch machines |
| 61 | `machine-crunch-with-straight-elbows` | Seated crunch machines |
| 62 | `plate-loaded-machine-crunch-with-overhead-handles` | Seated crunch machines |
| 63 | `plate-loaded-bench-ab-crunch` | Lever crunch bench |
| 64 | `machine-back-extension` | Seated machine back extension |
| 65 | `plate-loaded-machine-back-extension` | Seated machine back extension |
| 66 | `ab-coaster-exercise` | Kneeling carriage crunch |
| 67 | `ab-coaster-oblique-exercise` | Kneeling carriage crunch |
| 68 | `incline-sliding-core-trainer-crunch` | Kneeling carriage crunch |
