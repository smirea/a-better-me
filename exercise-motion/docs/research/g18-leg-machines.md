# Leg machines: seated and 45° leg press, leg extension, seated leg curl (built); hack squat, belt squat, sissy squat, standing and lying leg curl (new)

The group has 63 exercises in 16 families. 27 run on machines that are already built: `leg-press-45`, `seated-leg-press`, `leg-extension` and `seated-leg-curl` (families 1, 2, 5 except the horizontal hack calf raise, 6 and 7). The catalog also maps the two vertical leg presses to `seated-leg-press`, which is the wrong shape (family 3). The rest need machines the library doesn't have. The catalog's `hack-squat` cluster is the hard part. It holds at least seven visibly different machines: a 45° linear hack sled, a pendulum or lever back-pad squat, a V-squat, a selectorized squat, shoulder-pad leverage squats you stand facing, body-moving horizontal and seated hack presses, a lunge machine, a step-up machine and a "power runner". The `belt-squat` cluster is two machines, a lever arm and a pulley with a weight trolley, and both need a belt prop that doesn't exist yet. The movements themselves are mostly two-key reps, with five exceptions:

- the accentuated-eccentric variants (lift with two legs, lower with one) need waypoints
- the calf "jumps" need an asymmetric tempo
- the leverage-machine lunge alternates legs and steps
- the power-runner exercises have no authoritative description I could find
- the step-up machine has no instructions and no source for how it loads the lifter

**Engine gaps that matter here:**

- Several machines carry the lifter's own support on a driven node: a hack squat's back pad, a pendulum pad, the carriage of a horizontal or seated hack press. `restBackOnPad`, `sitOnSeat` and `required` contacts on a moving pad have to ride the node, the way feet already ride a sled through `carried`.
- A belt load pulls at the pelvis toward a point between the feet.
- The calf raises put the ball of the foot on the edge of a moving footplate.

**Web tools.** I had web search, which returns result snippets, and no page fetcher. Numbers taken from search-result summaries of a source are cited to that source's URL. Numbers marked **estimate** come from the reference or equipment photos and are mine.

## Sources

- **[Catalog]** The app catalog's instructions, read through `bun exercise-motion/scripts/exercise-brief.ts --concise`, with its reference photos (`app-ios/Assets/ExerciseImages/`) and equipment photos (`app-ios/Assets/EquipmentImages/`). It defines every variant.
- **[Escamilla 1998]** Escamilla RF, Fleisig GS, Zheng N, Barrentine SW, Wilk KE, Andrews JR. Biomechanics of the knee during closed kinetic chain and open kinetic chain exercises. *Med Sci Sports Exerc* 30(4):556–569. https://pubmed.ncbi.nlm.nih.gov/9565938/ — squat, leg press and knee extension at a 12RM. Quadriceps activity peaks near full flexion in the squat and leg press and near full extension in the knee extension. The squat works the hamstrings about twice as hard as the leg press or knee extension.
- **[Wilk 1996]** Wilk KE, Escamilla RF, et al. A comparison of tibiofemoral joint forces and electromyographic activity during open and closed kinetic chain exercises. *Am J Sports Med* 24(4):518–527, as quoted in the Escamilla 1998 search summary. https://pubmed.ncbi.nlm.nih.gov/9565938/ — in the leg press, the quadriceps run at 39 to 52% of a maximal isometric contraction and the hamstrings stay minimal.
- **[Escamilla 2001]** Escamilla RF, et al. Effects of technique variations on knee biomechanics during the squat and leg press. *Med Sci Sports Exerc* 33(9):1552–1566. https://pubmed.ncbi.nlm.nih.gov/11528346/ — how stance width and foot height change the leg press.
- **[Martín-Fuentes 2020]** Martín-Fuentes I, Oliva-Lozano JM, Muyor JM. Evaluation of the lower limb muscles' electromyographic activity during the leg press exercise and its variants: a systematic review. *IJERPH* 17:4626. https://pmc.ncbi.nlm.nih.gov/articles/PMC7369968/ — studies run the leg press from about 90 to 120° of knee bend to 0°. Feet high on the plate raise gluteus maximus activity and feet low raise the quadriceps' (Da Silva 2008). Already cited in `docs/form/squats.md`.
- **[Alkner 2000]** Alkner BA, Tesch PA, Berg HE. Quadriceps EMG/force relationship in knee extension and leg press. *Med Sci Sports Exerc* 32(2):459–463. https://read.qxmd.com/read/10694132/quadriceps-emg-force-relationship-in-knee-extension-and-leg-press — at a 90° knee, the quadriceps' EMG-to-force relationship is the same in the knee extension and the leg press. The vastus lateralis tracks force best.
- **[Hip angle 2025]** The effects of hip flexion angle on quadriceps femoris muscle hypertrophy in the leg extension exercise. *J Sports Sci* (online December 2024). https://pubmed.ncbi.nlm.nih.gov/39699974/ — 22 men trained leg extensions at 40° against 90° of hip flexion. The rectus femoris grew more at 40°; the vastus lateralis grew the same at both.
- **[Bampouras 2017]** The role of agonist and antagonist muscles in explaining isometric knee extension torque variation with hip joint angle. *Eur J Appl Physiol*. https://pubmed.ncbi.nlm.nih.gov/28803367/ — seated (hip flexed) against supine knee extension: voluntary torque is the same, and voluntary activation is lower with the rectus femoris lengthened.
- **[Maeo 2021]** Maeo S, Huang M, Wu Y, et al. Greater hamstrings muscle hypertrophy but similar damage protection after training at long versus short muscle lengths. *Med Sci Sports Exerc* 53(4):825–837. https://pmc.ncbi.nlm.nih.gov/articles/PMC7969179 — seated against prone leg curl, one leg each, 5×10 at 70% of a 1RM for 12 weeks. The hamstrings grew 14% seated against 9% prone; the hip-flexed seat lengthens the biarticular hamstrings.
- **[Bourne 2017]** Bourne MN, Williams MD, Opar DA, et al. Impact of exercise selection on hamstring muscle activation. *Br J Sports Med* 51(13):1021–1028. https://read.qxmd.com/read/27467123/impact-of-exercise-selection-on-hamstring-muscle-activation — knee-flexion exercises (Nordic, leg curl) recruit the semitendinosus most. In the leg curl, the biceps femoris works less relative to the medial hamstrings than in any other exercise studied.
- **[Signorile 2002]** Signorile JE, Applegate B, Duque M, Cole N, Zink A. Selective recruitment of the triceps surae muscles with changes in knee angle. *J Strength Cond Res* 16(3):433–439. https://pubmed.ncbi.nlm.nih.gov/12173959/ — knee angle shifts calf work between the soleus and the gastrocnemius heads; the tibialis anterior stays low.
- **[Hébert-Losier 2012]** Influence of knee flexion angle and age on triceps surae muscle activity during heel raises. *J Strength Cond Res*. https://pubmed.ncbi.nlm.nih.gov/22190157/ — gastrocnemius activity falls with the knee bent while the soleus keeps working. This applies to the bent-knee start of the calf jump.
- **[Clark 2019]** Clark DR, Lambert MI, Hunter AM. Trunk muscle activation in the back and hack squat at the same relative loads. *J Strength Cond Res*. https://pubmed.ncbi.nlm.nih.gov/28704312/ — the hack squat allows a heavier 1RM than the back squat and works the trunk muscles less.
- **[Belt 2019]** Comparison of muscle activation between back squats and belt squats. *J Strength Cond Res* 33:S52–S59 (Kennesaw State). https://digitalcommons.kennesaw.edu/facpubs/4485 — 31 lifters. Gluteus maximus activity is lower in the machine belt squat (about 0.70 against 0.85 normalized); the quadriceps don't differ.
- **[Belt 2020]** Activity of trunk and lower extremity musculature: comparison between parallel back squats and belt squats. *J Hum Kinet* 72 (2020). https://johk.pl/wp-content/uploads/2023/03/10078-72-2020-v72-2020-21.pdf — on a Wenning belt squat, the quadriceps, hamstrings and plantarflexors work as hard as in a back squat; the lumbar erectors and glutes work less.
- **[Gulick 2015]** Hip belt squat against barbell back squat. *Isokinetics Exerc Sci*. https://journals.sagepub.com/doi/10.3233/IES-150570 — 13 lifters; no significant difference in muscle activity between devices.
- **[LF Hack]** Life Fitness, Hammer Strength Plate-Loaded Hack Squat: 216 × 155 × 153 cm, 229 kg, 45° press angle. https://www.lifefitness.com/en-gb/catalog/strength-training/plate-loaded/hack-squat — and the Linear Hack Squat (eight 20 kg plates per rod, 350 kg maximum): https://gymstore.com/Hammer-Strength-Hack-Squat
- **[LF V-Squat]** Life Fitness, Hammer Strength Plate-Loaded V-Squat: 247 × 107 × 205 cm, 241 kg, six 20 kg plates per arm, 24.5 kg starting resistance, counterbalanced. https://lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-v-squat — and the Reverse V-Squat, where the user faces into the machine as a front-squat variation: https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/reverse-v-squat
- **[Rogers PSP]** Rogers Athletic Pendulum Power Squat Pro: 57 × 71 × 56 in (145 × 180 × 142 cm), 229 kg, per dealer listings; the "floating yoke". https://progymsupply.com/p/rogers-athletic-pendulum-power-squat-pro/ — and the Power Squat XT Pro: https://performaxx.com.au/product/rogers-athletic-power-squat-xt-pro-pendulum/
- **[Nautilus Pendulum]** Nautilus Pendulum Squat product sheet. https://www.corehandf.com/cdn/shop/files/Pendulum_Squat_Nautilus_Product_Sheet_EN.pdf — and the Precor Pendulum Squat Pro sell sheet: https://static.precor.com/sell-sheet/all/GPL/GPL0609-Pendulum-Squat-Pro-NA.pdf
- **[HS Belt]** Life Fitness, Hammer Strength Plate-Loaded Belt Squat: 198 × 160 × 132 cm. https://lifefitness.com/en-us/catalog/strength-training/plate-loaded/hammer-strength-plate-loaded-belt-squat
- **[Titan Belt]** Titan Fitness belt squat (lever arm): 83 in wide, 52 in deep, 38.5 in high; footplate 49 × 24 in (1.24 × 0.61 m); 16.5 in weight post. https://www.garagegymreviews.com/titan-fitness-belt-squat-machine-released — and Fringe Sport's Mammoth lever arm, adjustable from 39 to 48.75 in (0.99 to 1.24 m): https://www.fringesport.com/collections/our-best-sellers/products/mammoth-belt-squat — and Primal Strength's Performance Series (202 × 120 cm, 8 lever-arm positions): https://www.primalstrength.com/products/primal-strength-commercial-v2-belt-squat-machine
- **[LF Lying]** Life Fitness Insignia (prone) Leg Curl SS-LC: footprint 159 × 106 × 148 cm, stack 85 or 100 kg. https://lifefitness.com.au/wp-content/uploads/2020/07/LF-Insignia-Sell-Sheet-2025.pdf — and Hammer Strength's Plate-Loaded Iso-Lateral Leg Curl (prone, two independent levers): 175 × 145 × 104 cm. https://www.lifefitness.com.au/commercial/iso-lateral-leg-curl-illc
- **[HS Kneeling]** Hammer Strength Plate-Loaded Iso-Lateral Kneeling Leg Curl IL-KLC: 102 × 137 × 124 cm, 114 kg. https://www.lifefitness.com.au/commercial/iso-lateral-kneeling-leg-curl-ilklc
- **[Standing curl]** Rogue Westside Standing Leg Curl: 114 × 109 × 91 cm (H × W × D), self-aligning roller and thigh pad. https://www.roguefitness.com/ca/westside-standing-leg-curl — Perform Better Signature plate-loaded standing leg curl: 143 × 104 × 120 cm, thigh pad and contoured supports. https://www.performbetter.com/Signature-Series-Plate-Loaded-Standing-Leg-Curl/ — Legend standing leg curl, with a hip pad, handgrips and a diamond-plate platform: https://www.legendfitness.com/product/standing-leg-curl/
- **[Titan Sissy]** Titan Fitness Sissy Squat Machine: 18 in wide, 46 in deep (0.46 × 1.17 m). Calf pad 11 × 18 × 2 in, set at 16 to 20 in. Foot rollers 7 in long and 4 in across, set at 5 to 8 in. https://titan.fitness/products/sissy-squat-machine — the setup ("calf pad on the calf just below the knee, feet under the foot pads, lean the calves back into the pad, shins near vertical"): https://sweat.com/exercises/sissy-squat and https://gymplus.com.au/collections/sissy-squat-machine
- **[Vertical LP]** Body-Solid GVLP Vertical Leg Press: 135 × 157 × 183 cm. https://bodysolid.com/content/GVLP_PDS_1124.pdf — Gym80 Pure Kraft Vertical Leg Press 4354: https://beyondthebasicsfitness.com/products/Gym80+Pure+Kraft+Vertical+Leg+Press/600
- **[Lunge machines]** Precor Glutebuilder Glute Lunge (an angled platform on two guide rods; adjustable ankle and calf pads): https://www.precor.com/en-US/strength/glutebuilder/glute-lunge — and Hammer Strength's Plate-Loaded Squat Lunge (discontinued): https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-squat-lunge
- **[ExRx LP]** ExRx, Lever 45° Leg Press. https://exrx.net/WeightExercises/Quadriceps/LV45LegPress — set the back support so the hips can flex nearly fully without bending at the waist, keep the knees pointing with the feet, and don't let the heels rise.
- **[ACSM 2009]** and **[Schoenfeld 2015]**: tempo, as in `docs/form/machines.md`.

**Searched for and not found:** a description or spec sheet of any "Power Runner" machine (Gym80, Rogers Athletic, Ntaifitness; only marketing pages turned up, e.g. https://www.ntaifitness.com/en/power-runner), and an authoritative description of a "step-up machine". No EMG study of the hack squat's quadriceps, the pendulum squat, the V-squat or the sissy squat machine turned up either.

## Equipment

Coordinates follow the library: metres, +Y up, the lifter facing +Z, his left at +X.

### Existing machines: the state each family needs

| Machine | Anchors today (`src/machines/anchors.json`) | State the families need | Gaps |
|---|---|---|---|
| `leg-press-45` | Seat origin (0, 0.42, −0.40); back pad reclined, normal (0, 0.87, 0.5); sled footplate 0.72 m wide, along 0 to 0.62; rail at 45°, travel 0 to 0.62 m; handles (±0.30, 0.50, −0.36), neutral | `sledTravel` as the extra. The heels' height up the plate (`HEEL_ALONG`) varies by variant: 0.12 low (quad), 0.24 middle, 0.36 high (glute). The calf raises put the balls of the feet on the plate's lower edge (along 0.02 to 0.05) | The safety-stop handles aren't modelled; the fixed handles stand in. The seat recline isn't adjustable, and the catalog's "most reclined" setting is the only one. |
| `seated-leg-press` | Seat top 0.48 at z 0; back pad 25° off vertical, normal (0, 0.42, 0.91); footplate 0.58 m wide, along 0 to 0.56, leaning back 20° (normal (0, 0.34, −0.94)); travel 0 to 0.48 m along +Z; stack on the lifter's left, lifted 1:1; handles (±0.30, 0.44, 0.04) | `sledTravel` as the extra, with 0 meaning the stack on its pin. The calf raises need the sled out about 0.40 m (knees straight) | The seat-to-plate distance isn't adjustable. The catalog's seat setting ("knees about 90° with the stack down", "45° for the calf jump") comes out as where the sled sits, not where the seat sits. It also stands in for the plate-loaded horizontal and leverage leg presses, which have no stack (see family 2). |
| `leg-extension` | Seat top 0.50 at z −0.12; back pad 10° recline; knee pivot (0, 0.57, 0.34), axis X; ankle pad bind at (0, 0.17, 0.372), so the shin hangs straight down at bind; thigh pad at y 0.69; handles (±0.27, 0.45, 0.03), neutral | `extensionDeg` from −5° at the bottom (knee about 95°) to 90° (knee about 5°). The lever follows the shin through `handOnLever`-style tracking, or as an extra | Single lever and pad, so the accentuated-eccentric variant works. There is no separate plate-loaded model: the plate variants keep this GLB with a horn load (family 6). The back pad's recline isn't adjustable. |
| `seated-leg-curl` | Same seat and back as the extension (back 12°); knee pivot (0, 0.57, 0.34); calf pad bind at (0, 0.413, 0.697), 24° below horizontal from the pivot; thigh pad at y 0.695, z 0.20; lever −5° to 110° | `curlDeg` 0 to about 100 | **Start can't be straight.** With the thigh level on the seat, the calf pad's bind puts the knee about 24° bent, and the lever stops at −5°, about 19° bent. The catalog says "knees fully straightened" to start, and the photos show the seat tilted thighs-up about 15° with straight legs. Extend the lever's lower stop to about −30°, or move the calf pad's bind up to about 5° below the knee axis's level. |

### New machines

Twelve canonical models would cover every exercise here; six already have ids in `equipment-map.ts`. In priority order (exercises each unblocks):

1. **`hack-squat` (linear 45° sled): 3 exercises.** Catalog labels: "Hack squat" (`hack-squat`, `pause-hack-squat`). The equipment photo (`19e5c6f170d880d3914cc4c2631393cd.webp`) and the reference photos show a Hammer-Strength-style 45° hack.
   - **Size.** 216 × 155 × 153 cm (L × W × H), 45° press angle [LF Hack]. Eight 20 kg plates a horn, 350 kg maximum [LF Hack]. The carriage weighs about 45 kg on its own [Catalog].
   - **Moving part.** One node, `carriage`: the back pad, the shoulder pads, the fixed handles and two plate horns. It slides up and down 45° rails, about 0.65 m of travel (**estimate**), and its bottom stop is the safety.
   - **Back pad.** About 0.30 m wide and 0.85 m long; its lower end sits at the back of the hips when the carriage is down (**estimate**).
   - **Shoulder pads.** Two pads about 0.10 × 0.22 m, sitting on the shoulders' tops either side of the neck, 0.20 to 0.24 m apart centre to centre (**estimate**). They push down the rail onto the `shoulderTop_L/R` anchors.
   - **Handles.** Fixed handles beside the shoulder pads, pointing forward along the rail; the hands hold them with the elbows high and the fists beside the ears, as in the reference photos.
   - **Footplate.** Fixed, about 0.75 m wide and 0.55 m long (**estimate**). Its angle adjusts on many machines; the catalog says to angle it nearer level if the heels lift. Model it as 20 to 30° toes-up from level (**estimate**), default 25°.
   - **Lifter.** Stands on the plate facing down the rail, back on the pad. The rails rise toward his back, so the carriage climbs up and back as he stands.
2. **`pendulum-squat` (back pad on an arc): 3 exercises.** Catalog labels: "Pendulum squat", "V-squat" and "Pin-loaded squat" (`pendulum-squat`, `machine-v-squat`, `pin-loaded-machine-squat`). One lever-arm squat model would cover all three, with the pivot's place, the loading and the arm's length as parameters. They're visibly different machines, though, so the honest count is three variants of one factory:
   - **Pendulum.** Pivot high and in front of the lifter, beyond the footplate. The arm runs back and down to a back pad and shoulder pads with horns behind the pad; the reference photos (`1a25c6f170d8800b8768c160b4808e67`) show the lifter in a three-sided frame. As the arm swings down, the pad moves down and forward, so the knees travel well past the toes and the trunk stays upright or leans back. Footprint 145 × 180 × 142 cm [Rogers PSP]. Pivot about 1.6 m up and 0.9 m in front of the pad, arm about 1.0 m, swing about 40° (**estimates** from the photos). Footplate inclined 15 to 25° toes-up (**estimate**).
   - **V-squat.** Pivot low and behind the lifter; shoulder pads and a back pad on the lever, with a counterweight. 247 × 107 × 205 cm, six 20 kg plates an arm, 24.5 kg to start [LF V-Squat].
   - **Pin-loaded squat.** A selectorized tower (equipment photo `3c85c6f170d8808f88fde7aabc5fa9af`): back and shoulder pads on an arm pivoting at the tower, with a flat footplate. No instructions or source; geometry from the photo only.
3. **`belt-squat` plus `prop-belt`: 6 exercises.** Two visibly different machines.
   - **Lever arm** ("Lever-arm belt squat"; `lever-arm-machine-belt-squat` and the two lever-arm Romanian deadlifts). A raised platform 1.24 × 0.61 m; overall 2.1 m wide, 1.3 m deep, 0.98 m high [Titan Belt]; the Hammer Strength version is 198 × 160 × 132 cm [HS Belt].
     - The lever pivots low at the front of the platform and runs back between the feet, about 1.0 to 1.25 m long [Titan Belt]. Its free end (the belt chain's hook) sits under the lifter's hips at the midline, with a plate horn near the end.
     - A safety arm holds the lever at rest.
     - A handlebar in front at about chest height, gripped about shoulder width [Catalog].
     - Platform height about 0.2 m (**estimate**).
     - Nodes: `lever` (about 0 to 30° of swing), `safety_arm`.
     - **Load.** Plates on the horn. The pull on the belt runs along the chain, close to vertical; the lever's arc moves the hook forward and back a few centimetres.
   - **Pulley** ("Pulley belt squat"; `pulley-machine-belt-squat` and the two pulley Romanian deadlifts). An upright frame with the platform over a weight trolley. The cable comes up through a hole in the platform's centre, straight up between the feet [Catalog].
     - Handles on the uprights; a safety horn under the trolley.
     - Nodes: `trolley` (travels with the cable 1:1, **estimate**).
     - Equipment photo `2685c6f170d880648f67d1ece3a70bb2`.
   - **Belt** (`prop-belt`, in `equipment-map.ts` but not built). A padded hip belt resting on top of the buttocks, with two chain ends at the front of the hips joined by a carabiner [Catalog].
     - Load anchor: the midpoint of the front of the pelvis, slightly low (`pelvisFront`), pulling toward the hook.
   - **The Romanian deadlifts** hang a straight bar (`prop-straight-bar` or `prop-lat-bar`) or a V-bar (`prop-v-bar`) from the same chain or cable instead of the belt.
4. **`lying-leg-curl`: 4 exercises.** Catalog labels: "Lying pin-loaded leg curl" and "Lying plate-loaded leg curl". Two models:
   - **Pin-loaded.** Insignia-style: footprint 159 × 106 × 148 cm, stack 85 to 100 kg [LF Lying], the stack at the leg end (reference photos `1a35c6f170d8800bab2dca0110e26c4a`).
   - **Plate-loaded iso-lateral.** Hammer-Strength-style: 175 × 145 × 104 cm, two independent levers each with its own roller and plate horn [LF Lying] (reference photos `1a35c6f170d8805d8db1ecd651309719`).
   - **Body pad (both models).** Humped: the hips sit on the crest about 0.70 m up and the chest pad slopes down about 20° toward handles under its front end, so the hips are flexed about 20 to 35° (**estimate** from the photos).
   - **Knee axis.** Just past the pad's knee end, at about pad height.
   - **Lever and roller.** The roller sits on the Achilles just above the heels with the knees straight (lever at about 0°), and swings to about 130° of knee bend, where the pad nears the buttocks [Catalog].
   - **Handles.** Two neutral grips under the front of the chest pad, about 0.45 m apart (**estimate**); forearm pads on some models.
   - **Nodes.** `lever_arm` (or `lever_L` / `lever_R`), and `stack`.
   - **Lifter.** Prone, head toward the handles, facing down.
5. **`standing-leg-curl`: 4 exercises.** Two visibly different models:
   - **Standing** (pin-loaded: equipment photo `25a5c6f170d880adb79afbd373c30d6c`; plate-loaded: `25a5c6f170d880dd8002d5ad9670ad2c`). The lifter stands on a footplate.
     - A vertical thigh pad presses on the front of the working thigh just above the knee [Catalog].
     - A hip or chest pad leans the trunk forward 10 to 25°.
     - Handles about chest height, and a roller on the Achilles.
     - The knee axis is level with the knee, about 0.50 m up (**estimate**).
     - Footprint 114 × 109 × 91 cm [Standing curl, Rogue] to 143 × 104 × 120 cm [Standing curl, Perform Better].
     - Nodes: `lever_arm` (0 to about 120°) and, pin-loaded, `stack`.
   - **Kneeling** (Hammer Strength IL-KLC: 102 × 137 × 124 cm [HS Kneeling]; equipment photos `3065c6f170d880b9a838d409e2e025cd` and `3065c6f170d88098bed9d683b7898904`).
     - The non-working knee rests on a knee pad about 0.45 m up (**estimate**).
     - The working thigh lies against an inclined thigh pad.
     - The forearms rest on forearm pads about 1.0 m up and 0.45 m in front of the knees, hands on grips (**estimate**).
     - The trunk leans forward 40 to 60° from vertical (**estimate**).
     - The roller is on the Achilles; the knee axis is at the working knee.
     - Iso-lateral levers carry horns; the pin-loaded version has a stack.
6. **`sissy-squat`: 2 exercises.**
   - **Frame.** A platform about 0.46 × 1.17 m in footprint, with a post at one end [Titan Sissy].
   - **Calf pad.** 0.28 m tall, 0.46 m wide and 0.05 m thick, set 0.41 to 0.51 m up, behind the upper calves just below the knees [Titan Sissy; Catalog].
   - **Foot rollers.** A pair 0.18 m long and 0.10 m across, set 0.13 to 0.20 m up over the tops of the feet just in front of the ankles [Titan Sissy; Catalog].
   - **Lifter.** Faces away from the post with his calves against the pad. The machine is static, with no nodes. For the weighted variant, the existing `prop-kettlebell`, held in a goblet grip.
7. **`horizontal-hack` (body-moving press): 3 exercises.** Catalog labels: "Horizontal pin-loaded hack squat" and "Seated hack squat" (`horizontal-hack-squat`, `horizontal-hack-squat-calf-raise`, `seated-hack-squat`). In both, the footplate is fixed and the lifter rides a carriage. The equipment photos `3575c6f170d880d9bbd6f988ea55aba3` and `2f65c6f170d880b4ba50fbd9b02ab069` show two variants of one factory:
   - **Horizontal.** The back pad is fully reclined, 0 to 15° from level, on a carriage with shoulder pads on level or slightly inclined rails. The footplate stands at the end near vertical, with a stack behind it. Carriage travel about 0.5 m (**estimates**).
   - **Seated.** A seat and back pad on a carriage that slides up and back along rails inclined about 30°; the footplate is fixed low in front, with plate horns on the carriage (**estimates**).
8. **`vertical-leg-press`: 2 exercises.** Catalog label "Vertical leg press"; today it maps to `seated-leg-press`, which is the wrong shape.
   - **Lifter.** Lies on his back on a pad at about 0.3 m up, with his hips under a footplate that rides vertical rails overhead.
   - **Size.** 135 × 157 × 183 cm [Vertical LP, Body-Solid].
   - **Nodes.** `sled` (vertical travel about 0.5 m, plates on its horns), plus a safety stop.
9. **`leverage-squat` (shoulder-pad lever, lifter facing the pivot): 5 exercises.** Catalog labels: "Leverage squat" (the squat, the good morning and the lunge), "V-squat" used facing in (`reverse-v-squat`) and "Power squat pro" (`pro-power-squat`).
   - **Leverage squat.** Titan-style (equipment photo `2fc5c6f170d8809a90dddd5c9867f948`; 62 in tall): a column at the front with a lever pivoting low on it, running up and back to a yoke of two shoulder pads above the lifter's shoulders, with handles on the yoke and a horn. The lifter stands on a footplate facing the column, so as the yoke comes down it moves down and back on its arc. The hips sit back and the trunk leans forward, as in a free squat.
   - **Reverse V-squat.** The V-squat's frame, but the lifter faces in, chest toward the pad: a front-squat-like position [LF V-Squat].
   - **Power Squat Pro.** Rogers' pendulum machine with a floating yoke [Rogers PSP]. Which way the lifter faces isn't confirmed. The catalog lists lower back as a secondary muscle, as it does for the other forward-lean variants, so treat it like the leverage squat.
10. **`lunge-machine` and `step-up-machine`: 2 exercises.**
    - **Lunge machine** (equipment photo `3aa5c6f170d88041afb0fd81d2c0f5ce`). A fixed front platform and a rear footplate gliding on rails. Two lever arms carry low neutral handles (below mid-shin when standing), linked together, with horns [Catalog]. Optional calf pad and front-foot roller. The Precor Glute Lunge is similar: an angled platform on two guide rods [Lunge machines].
    - **Step-up machine** (equipment photo `3015c6f170d88054b676e6fd25ba8963`). A selectorized tower with a raised step platform. How the load reaches the lifter isn't documented anywhere I could find.
11. **`power-runner`: 3 exercises.** Equipment photo `3aa5c6f170d880539a0fef486e9143e0`: a plate-loaded frame with two independent lever arms carrying pads. No authoritative description found; see "Not feasible".
12. **`leverage-leg-press` (optional): 2 exercises.** The plate-loaded leverage leg press (equipment photo `3105c6f170d880578cb1eb08794ed431`) carries its footplate on a lever arm swinging an arc, with no stack. Today it maps to `seated-leg-press`. The posture is the same, so the existing machine is acceptable until this is built.

## Families

Sixteen families. Angles use the engine's conventions (AUTHORING.md): `hip.flex` (−20 to 125), `knee.flex` (0 to 150), `ankle.dorsi` (−45 to 35, positive toward the shin). Numbers marked **estimate** come from the reference photos or from geometry, not from a source.

### 1. 45° leg press (3)

**Movement.** Seated, reclined about 45° against the back pad, the lifter presses a sled up 45° rails with both feet flat on the footplate [Catalog; ExRx LP].
- **Start (top).** Knees straight or just short of it: 0 to 10° [Catalog: "fully straightened or ever so slightly bent"]. Hips about 40 to 55° flexed against the reclined back (**estimate** from the photos).
- **Bottom.** As deep as the hips stay on the pad and the heels stay down [Catalog]. Glute-biased reaches knee 80 to 95° with hip 115 to 125°; quad-biased reaches knee 100 to 115° with hip 105 to 120° and ankle dorsi 25 to 30°. The existing spec's 92 to 115° covers both.
- **Single-leg.** The free foot rests on the floor beside the seat with the knee about 90° [Catalog], or on the frame. The working foot sits at hip width, about x ±0.10.
- **Tempo.** The existing `hypertrophyTempo` fits.

**Engine notes.**
- Copy `45-deg-leg-press.ts`. The variants change only `HEEL_ALONG`, stance x, toe-out, the bottom knee window and the load.
- Single-leg: plant one foot with `plantFootOnPlate` (one side of `plantBothFeetOnPlate`), and place the free foot with a floor contact.
- The bottom's knee-to-trunk clearance limits glute-biased depth: at hip 125° (the engine's limit) the thighs press the belly. Let `effort` find the bottom with the hip within 110 to 125°.

**Form points.**

| Point | Check | Source |
|---|---|---|
| Lower back stays on the pad at the bottom | `lumbar.flex` within ±8° of the start's (the support holds the lumbar passive) | [Catalog] |
| Whole foot planted, heels down | heel and forefoot both on the plate at both keys | [Catalog] |
| Knees track over the second or third toe | `kneeOffFootLine` ≤ 0.04 m | [Catalog; ExRx LP] |
| Controlled lowering, no lock-snap | `checkControlledLowering`; knee ≥ 0° at lockout, never hyperextended | [Catalog; ACSM 2009] |
| Hands on the handles | `holdGrasp` both | [Catalog] |
| Glute-biased: feet high and wide, toes out | heels along ≥ 0.32; stance x ≥ 0.20; toe-out 0.4 to 0.55 rad | [Catalog; Martín-Fuentes 2020] |
| Quad-biased: feet low, about shoulder width | heels along ≤ 0.16; stance x 0.14 to 0.18; toe-out 0.15 to 0.3 rad | [Catalog; Martín-Fuentes 2020] |

**Muscles.** Quadriceps, gluteus maximus and adductor magnus [Catalog]. Feet high on the plate raise gluteus maximus activity and feet low raise the quadriceps' [Martín-Fuentes 2020, citing Da Silva 2008]; Escamilla 2001 studied stance width and foot height, but the snippet I could read doesn't give its EMG result, so I make no claim about stance width. Quadriceps activity peaks near the deepest knee bend [Escamilla 1998]; the hamstrings stay minimal [Wilk 1996].

**Clipping and realism risks.**
- At the glute-biased bottom, the thighs reach the belly and ribs. Give the knees room with the stance width.
- The single-leg free leg against the sled's underside or the rails. Keep it on the floor outside the seat.
- The heels slip off the bottom edge at the low (quad) placement. Keep `HEEL_ALONG` ≥ 0.10.
- The hands and handles against the hips. Keep the existing handle grasp.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `45-deg-glute-biased-leg-press` | Heels along about 0.36; stance x about 0.22 (1.2 to 1.4 × shoulder width); toes out about 30°; bottom knee 80 to 95°, hip 115 to 125° | 100 |
| `45-deg-quad-biased-leg-press` | Heels along about 0.12; stance x about 0.16 (shoulder width); toes out about 15°; bottom knee 100 to 115°, ankle dorsi 25 to 30° | 100 |
| `single-leg-45-deg-leg-press` | One foot centred at x about ±0.10, toes straight; free foot on the floor with the knee about 90°. Mirror for the other side | 50 |

### 2. Seated (horizontal) leg press on `seated-leg-press` (7)

**Movement.** Upright-seated, the back reclined about 25°, the lifter presses a footplate away along a near-horizontal path. The weight stack rises 1:1.
- **Start (bottom).** The stack rests on its pin; the knees are about 90° or more [Catalog: "set the sled so your knees are bent about 90° when the weights rest on the stack"]. The existing spec puts the bottom knee at 80 to 110°.
- **Top.** Knees 0 to 10°.
- **Leverage and plate-loaded horizontal presses.** The same posture. On a leverage press the footplate moves on an arc (lever), and on a plate-loaded horizontal press the seat or sled may move. The catalog's instructions for both match the pin press's in posture.

**Engine notes.**
- Copy `pin-loaded-leg-press.ts`. The variants change foot height, stance and load.
- **Conflict.** `equipment-map.ts` maps "Plate-loaded leverage leg press" and "Plate-loaded horizontal leg press" to `seated-leg-press`, so a pin stack visibly lifts. The catalog's machine for these has horns, not a stack. Follow the catalog's posture and accept the stack for now; a `leverage-leg-press` model (Equipment, item 12) would fix it.
- Load: `support.contacts` with share 1/−normal.z, as in the pin press.

**Form points.**

| Point | Check | Source |
|---|---|---|
| Stack touches down lightly at the bottom, never slams | `sledTravel` ≈ 0 at the bottom key; `checkControlledLowering` | [Catalog] |
| Lower back and hips stay on the back pad | `lumbar.flex` steady; `restBackOnPad` holds | [Catalog] |
| Whole foot on the plate | heel and forefoot contacts at both keys | [Catalog] |
| Knees over the toes | `kneeOffFootLine` ≤ 0.04 m | [Catalog] |
| Lockout soft or straight, never snapped | knee 0 to 10° at the top | [Catalog] |
| Hands on the side handles | `holdGrasp` | [Catalog] |

**Muscles.** As family 1: quadriceps, glutes, adductors [Catalog]. At a 90° knee the quadriceps' EMG-to-force relationship matches the knee extension's [Alkner 2000]; foot height shifts the emphasis as in family 1 [Martín-Fuentes 2020].

**Clipping and realism risks.**
- The knees against the chest at the bottom on glute-biased settings.
- The single-leg free foot against the footplate's edge or the stack. Rest it on the frame's foot peg or the floor.
- The feet sliding off the top edge of the plate (only 0.56 m tall) at the high placement. Keep heels along ≤ 0.30.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `pin-loaded-glute-biased-leg-press` | Heels along about 0.26; stance x about 0.21; toes out about 30°; bottom knee 80 to 95° | 80 |
| `pin-loaded-quad-biased-leg-press` | Heels along about 0.08; stance x about 0.15; toes out about 15°; bottom knee 95 to 110°, ankle dorsi 20 to 30° | 80 |
| `single-leg-pin-loaded-leg-press` | One foot at x about ±0.10, mid-plate; free foot on the floor or frame. Mirror | 40 |
| `leverage-leg-press` | Neutral stance (the existing spec's 0.17 and 0.14). Catalog machine: plate-loaded leverage press; see the conflict above | 120 |
| `single-leg-leverage-leg-press` | Single-leg on the same | 60 |
| `plate-loaded-horizontal-leg-press` | Neutral stance. Catalog machine: plate-loaded horizontal press; see the conflict | 120 |
| `single-leg-plate-loaded-horizontal-leg-press` | Single-leg on the same | 60 |

### 3. Vertical leg press (2)

**Movement.** Lying on the back on a low pad with the hips under a footplate that rides straight up and down overhead [Vertical LP]. The catalog has no instructions for either slug.
- **Top.** The legs reach up; knees 0 to 10°, hips about 85 to 95° flexed (thighs vertical).
- **Bottom.** The plate comes down toward the chest; knees about 90 to 100°, hips 120 to 125° (the engine's limit) (**estimates**). The lower back stays on the pad, as in every leg press [ExRx LP, by analogy].
- The hands hold handles beside the hips.

**Engine notes.**
- Needs a `vertical-leg-press` model (Equipment, item 8). Today the catalog maps the label to `seated-leg-press`, which is a different machine; following it would make this a copy of family 2.
- **Conflict.** The catalog maps the label to the seated press. If the vertical model isn't built, the honest fallback is to leave these out rather than show a seated press under this name.
- Root: lying supine (`root.pitch` about −90°), pelvis on the pad.
- Load: the sled's weight plus plates act straight down; share 1 along the shin's line.

**Form points.**

| Point | Check | Source |
|---|---|---|
| Hips and lower back stay on the pad | `pelvisBottom`/`sacrum` contact at both keys; `lumbar.flex` steady | [ExRx LP, by analogy] |
| Feet flat, about shoulder width | heel and forefoot on the plate | [ExRx LP, by analogy] |
| Knees over the toes | `kneeOffFootLine` ≤ 0.04 m | [ExRx LP, by analogy] |
| No snapping into lockout | knee ≥ 0 at the top | [ExRx LP, by analogy; ACSM 2009] |

**Muscles.** Quadriceps, glutes, adductors [Catalog]. No EMG found for this machine.

**Clipping and realism risks.** The knees against the chest at the bottom; the sled's frame against the shins; the head against the frame's base.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `vertical-leg-press` | Both feet, about shoulder width | 80 |
| `single-leg-vertical-leg-press` | One foot centred; the free leg bent with the foot resting on the pad or held back. Mirror | 40 |

### 4. Body-moving presses (2)

**Movement.** The footplate is fixed and the lifter rides a carriage away from it.
- **Horizontal hack squat.** Lying with the backrest fully reclined, the shoulders under shoulder pads, the feet on a fixed platform near shoulder width with the toes slightly out. The lifter pushes the carriage, and himself, away from the platform; the stack lifts with the carriage [Catalog]. Bottom: as deep as the lower back stays flat, knees typically 90 to 110° (**estimate**). Top: knees straight or slightly bent.
- **Seated hack squat.** Sitting on a seat carriage on inclined rails, the lower back on the backrest, feet in the middle of a fixed platform, shoulder width, toes slightly out. The lifter unlocks the safety, lowers by bending the knees and hips (the carriage slides down toward the plate) to at least 90° of knee bend, and presses back [Catalog].

**Engine notes.**
- Needs the `horizontal-hack` factory (Equipment, item 7): a carriage node that carries the back pad, seat or shoulder pads, with the foot platform fixed to the world.
- **Engine gap: pad contacts on a driven node.** The lifter's pelvis and back rest on the moving carriage. `restBackOnPad` and the seat contact would need `carried(machine.carrier("carriage"), ctx.live)`, as `plantBothFeetOnPlate` already does for the sled. If that isn't supported, pose the lifter in the carriage's frame and move the root with `extras`.
- The feet plant on a world-fixed plate; the root (the pelvis) travels.
- Load: the horizontal one through the shoulder pads along the rail (stack 1:1); the seated one through the seat and back pad along a rail inclined about 30°, so the load share is sin 30° (**estimate**).

**Form points.**

| Point | Check | Source |
|---|---|---|
| Back and hips stay on the backrest | `restBackOnPad`; `lumbar.flex` steady | [Catalog] |
| Whole foot planted, pressing evenly | heel and forefoot on the plate | [Catalog] |
| Knees over the second or third toe | `kneeOffFootLine` ≤ 0.04 m | [Catalog] |
| Hands on the fixed handles | `holdGrasp` | [Catalog] |
| Horizontal: stack lightly contacts at the bottom | carriage travel ≈ 0 at the bottom key | [Catalog] |
| Seated: buttocks stay on the seat, knee ≥ 90° at the bottom | seat contact; knee ≥ 90 | [Catalog] |

**Muscles.** Horizontal: quadriceps, with glutes and adductors secondary [Catalog]. Seated: quadriceps, glutes and adductors as primary [Catalog].

**Clipping and realism risks.** The knees against the chest at the bottom; the shoulder pads against the neck and ears; the carriage's frame against the feet.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `horizontal-hack-squat` | Reclined 0 to 15° from level; shoulder pads; pin stack | 90 |
| `seated-hack-squat` | Upright seat carriage on a rail inclined about 30°; plate-loaded | 100 |

### 5. Calf raises and calf jumps on presses (7)

**Movement.** The balls of the feet sit on the bottom edge of the footplate with the heels hanging off [Catalog].
- **Calf raise.** Knees straight or near straight (0 to 10°), held still. The ankles go from a full stretch (dorsi +15 to +20°) to as far as they point (dorsi −35 to −40°) [Catalog]; the plate travels about 0.12 to 0.14 m (geometry: a ball-of-foot lever of about 0.13 to 0.15 m through about 55°). Pause briefly at the stretch [Catalog].
- **Calf jump.** The same foot contact. The knees start mildly bent (45° on the pin press [Catalog], "mildly bent" on the 45° press [Catalog]). The lift straightens the knees and points the feet in one quick push; the lowering is controlled. The balls of the feet never leave the plate, despite the name [Catalog].
- **45° press.** The safety stoppers stay locked for the calf exercises [Catalog].
- **Single-leg.** One foot hip width from the centre; the other leg rests off the plate.

**Engine notes.**
- Reuse the press builders with the ball of the foot on the plate's edge: `plantFootOnEdge` or `plantFootOnToeBreak`. **Engine gap:** these may not take `carry`; on a moving sled, the edge contact has to ride the sled the way `plantBothFeetOnPlate` does. Confirm before building.
- `extras.sledTravel` small: about 0.40 to 0.54 on the pin press (knees near straight), about 0.35 to 0.50 on the 45° press (**estimates**; from the leg's length).
- Calf jump: knee 45° → 0 together with ankle +10 → −35; tempo lift 0.6 to 0.8 s, lowering 1.5 to 2 s. `hypertrophyTempo`'s 1.5 s lift is too slow, so it needs a custom tempo; that's a timing change, not extra waypoints.
- Horizontal hack calf raise: the lifter rides the carriage (family 4's gap) and the ankles move the body, not the plate.

**Form points.**

| Point | Check | Source |
|---|---|---|
| Balls of the feet on the bottom edge, heels off | `ballIn` on the edge; `heel` below the plate's surface line | [Catalog] |
| Knees still (raise) | `lockAngle` knee within ±3° | [Catalog] |
| Full stretch, full point | dorsi ≥ +15 at the stretch, ≤ −30 at the top | [Catalog] |
| Feet don't slide on the plate | ball-of-foot contact steady across keys | [Catalog] |
| Jump: knees and ankles extend together; contact kept | knee 45 → 0 and dorsi → −35 in the same phase | [Catalog] |
| Hands on the handles, back on the pad | `holdGrasp`; `restBackOnPad` | [Catalog] |

**Muscles.** Gastrocnemius (both heads) and soleus [Catalog]. With the knees straight the gastrocnemius works at a longer length and contributes more; bending the knee shifts work toward the soleus [Hébert-Losier 2012; Signorile 2002].

**Clipping and realism risks.**
- The heels through the plate's lower edge or frame at the stretch.
- The 45° press's sled sliding back onto the locked stoppers (they must sit below the calf's range).
- The toes past the plate's edge; the foot's plantar surface floating off the edge at the top.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `45-deg-leg-press-calf-raise` | 45° press; knees straight, safety stoppers locked | 100 |
| `single-leg-45-deg-leg-press-calf-raise` | One foot; mirror | 40 |
| `45-deg-leg-press-calf-jump` | 45° press; knees "mildly bent" (about 30 to 45°) to straight, fast lift | 80 |
| `pin-loaded-leg-press-calf-raise` | Seated press; knees straight | 80 |
| `single-leg-pin-loaded-leg-press-calf-raise` | One foot; mirror | 40 |
| `pin-loaded-leg-press-calf-jump` | Seated press; knees 45° to straight, fast lift | 70 |
| `horizontal-hack-squat-calf-raise` | Horizontal hack (missing machine); the body rides the carriage | 80 |

### 6. Leg extension (6)

**Movement.** Seated, back against the back pad, knees aligned with the machine's pivot, the shin pad slightly above the front of the ankles, the thigh pad snug on the lower thighs, hands on the side handles [Catalog].
- **Start.** The greatest knee bend the lever allows: about 90 to 100° (the lever's furthest-back setting) [Catalog]. On the existing machine the bind puts the knee at about 90°, and `extensionDeg` −5 gives about 95°.
- **Top.** The knees fully straightened: 0 to 5° [Catalog].
- The thighs stay on the seat and the rest of the body is still [Catalog]. Hip about 80° flexed (the back pad's 10° recline); ankle neutral.
- **Single-leg.** One leg kicks up; the resting knee stays bent so that leg doesn't touch the pad [Catalog].
- **Accentuated eccentric.** Both legs kick the pad up; one knee then fully bends to pull its leg away from the pad (under the seat); the other leg lowers the pad alone; the sides alternate rep by rep, or a set per side [Catalog].

**Engine notes.**
- Use the existing `leg-extension` machine; no leg-extension spec exists yet. Track the lever to the shin: `extensionDeg` = 90 − knee.flex + offset, with the shin pad as a contact on `shinFront` above the ankles.
- Load: pin-loaded uses `leverLoad` (the cam gives near-constant moment). Plate-loaded uses `hornLoad` on the lever; its moment is largest when the lever is horizontal, i.e. near the top (**estimate**, from the horn's geometry). The plate variants have no GLB of their own; keep the pin machine's GLB and add horns only if a plate model is built.
- Single-leg: the free leg's knee held about 90 to 110°, its foot behind the pad's line.
- Accentuated eccentric: four keys, start → both up → free leg tucked (knee 120 to 130°) → working leg down alone. The catalog says the sides alternate each rep; one side per rep fits a "mirrored" loop. See "Not feasible as a two-pose rep".

**Form points.**

| Point | Check | Source |
|---|---|---|
| Knees aligned with the pivot | knee joint within 0.03 m of the pivot's axis | [Catalog] |
| Thighs stay on the seat | `pelvisBottom` and thigh contacts steady; hip flex within ±3° | [Catalog] |
| Full extension at the top | knee ≤ 5° | [Catalog] |
| Full bend at the start | knee ≥ 85° | [Catalog] |
| Controlled kick, no swing | lift ≥ 1 s; `checkControlledLowering` | [Catalog] |
| Hands on the handles, back on the pad | `holdGrasp`; `restBackOnPad` | [Catalog] |
| Single-leg: resting leg stays off the pad | resting shin ≥ 0.05 m behind the pad | [Catalog] |

**Muscles.** Vastus medialis, lateralis and intermedius, and rectus femoris [Catalog]. The squat works the hamstrings about twice as hard as the knee extension, so the hamstrings stay quiet here [Escamilla 1998]. Voluntary activation is lower with the rectus femoris lengthened (hip flexed) [Bampouras 2017]. The rectus femoris grows more when trained with the hip less flexed (reclined) [Hip angle 2025]; the catalog's upright back setting is fine for the default. Quadriceps EMG and force peak near full extension in open-chain work, the opposite of the leg press [Escamilla 1998].

**Clipping and realism risks.**
- The shin pad sliding up the shin as the lever swings (pivot misalignment).
- The thigh pad pressing into the thighs; the hands against the seat.
- Accentuated eccentric: the tucked free leg's foot through the seat's front or the lever's base.
- The single-leg free shin through the shin pad.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `leg-extension` | Both legs; pin-loaded | 50 |
| `plate-loaded-leg-extension` | Both legs; plate-loaded lever (`hornLoad`) | 40 |
| `single-leg-leg-extension` | One leg; resting knee bent off the pad. Mirror | 25 |
| `single-leg-plate-loaded-leg-extension` | Same, plate-loaded | 20 |
| `accentuated-eccentric-leg-extension` | Up with two legs, down with one; pin-loaded; waypoints | 30 |
| `accentuated-eccentric-plate-loaded-leg-extension` | Same, plate-loaded | 25 |

### 7. Seated leg curl (5)

**Movement.** Seated, back against the back pad, knees aligned with the pivot, lower legs resting on top of the lower leg pad just above the heels (on the Achilles), the thigh pad pressing down on the lower thighs, hands on the handles [Catalog].
- **Start.** Knees fully straightened [Catalog].
- **Ankles.** Pulled up toward the shins (dorsiflexed) and held for the whole set [Catalog]; about +10 to +20°.
- **End.** Heels driven down and back under the thighs as far as the machine allows: at least 90°, typically 100 to 120° [Catalog].
- **Single-leg.** The free knee stays fully straight [Catalog]; with the pad under the working leg only, the free leg is held out straight, above or beside the pad.
- **Accentuated eccentric.** Both legs curl; one knee then fully straightens to lift its leg off the pad; the other leg returns the pad alone; alternate [Catalog].

**Engine notes.**
- Use `seated-leg-curl`. No spec exists yet.
- **Machine gap (see Equipment).** The calf pad's bind leaves the knee about 20° bent at the lever's lowest stop, but the catalog starts with the knees "fully straightened". Fix the machine (lower stop to about −30°, or a raised calf pad) rather than accept a bent start.
- Load: `leverLoad` for pin; `hornLoad` for plate (the moment peaks where the lever is horizontal, mid-curl; **estimate**).
- `lockAngle` the ankle dorsi through the rep.
- Single-leg: the free leg's knee 0 to 5°, its heel held just above the pad's line, hip as the working leg's.

**Form points.**

| Point | Check | Source |
|---|---|---|
| Knees straight at the start | knee ≤ 5° | [Catalog] |
| Ankles dorsiflexed and held | dorsi +10 to +20, `lockAngle` ±3° | [Catalog] |
| Knees bend at least 90° | knee ≥ 90 at the end key | [Catalog] |
| Thighs pinned under the thigh pad; body still | hip flex within ±3°; `restBackOnPad` | [Catalog] |
| Hands on the handles | `holdGrasp` | [Catalog] |
| Controlled return | `checkControlledLowering` (toStart) | [Catalog] |

**Muscles.** All hamstrings, sartorius and gracilis, with the calves secondary [Catalog]. Seated curls (hips flexed, hamstrings lengthened) build more hamstring size than lying curls [Maeo 2021]. The knee-flexion curl recruits the semitendinosus most [Bourne 2017]. Holding the ankles dorsiflexed lengthens the gastrocnemius so it helps less with knee flexion; the catalog's note says this increases curl strength.

**Clipping and realism risks.**
- The calf pad moving along the calves (the pivot misaligned).
- The heels through the seat's front at the end.
- The single-leg free leg through the pad or the lever.
- The thighs lifting through the thigh pad.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `seated-hamstring-curl` | Both legs; pin-loaded | 45 |
| `seated-plate-loaded-hamstring-curl` | Both legs; plate-loaded lever | 40 |
| `seated-single-leg-hamstring-curl` | One leg; the other straight off the pad. Mirror | 22 |
| `seated-single-leg-plate-loaded-hamstring-curl` | Same, plate-loaded | 20 |
| `seated-accentuated-eccentric-hamstring-curl` | Curl with two legs, return with one; waypoints | 28 |

### 8. Lying leg curl (4)

**Movement.** Prone on the body pad, the knees just off the pad's edge at the pivot, the lower leg pad slightly above the heels (on the Achilles). The thighs, hips and torso stay on the pad; lower back and neck neutral; hands on the handles, forearms on the forearm pads where present [Catalog].
- **Start.** Knees straight; no hyperextension [Catalog].
- **Ankles.** Pulled up toward the shins and held [Catalog].
- **End.** Heels driven toward the buttocks through the full range, typically until the pad touches the buttocks or upper thighs [Catalog]: knee about 120 to 130° (**estimate**).
- Hips stay down; no lower-back arching [Catalog].
- **Hip.** Most machines put the hips about 20 to 35° flexed over the pad's hump (**estimate** from the photos).
- **Single-leg.** The resting leg lies straight on or beside the pad.

**Engine notes.**
- Needs `lying-leg-curl` (Equipment, item 4). Root prone: `root.pitch` about +90°, face down.
- Support: chest, pelvis and thighs on the pad (kind "supported", passive lumbar, thoracic and neck); forearms on the forearm pad.
- Lever tracks the shin; `leverLoad` (pin) or two `hornLoad` levers (plate iso-lateral; both move together in the two-leg variant).
- Neck neutral with the face clear of the pad: some machines have a face gap; on others the head turns or lifts slightly. Keep `neck.flex` within ±10° of neutral.

**Form points.**

| Point | Check | Source |
|---|---|---|
| Knees at the pivot, just off the pad | knee joint within 0.03 m of the pivot | [Catalog] |
| Knees straight at the start, not hyperextended | knee 0 to 5° | [Catalog] |
| Ankles dorsiflexed and held | dorsi +10 to +20, `lockAngle` ±3° | [Catalog] |
| Hips stay on the pad | `pelvisFront` contact; hip flex within ±5° across keys | [Catalog] |
| No lower-back arching | `lumbar.flex` within ±5° | [Catalog] |
| Full curl | knee ≥ 110 at the end key | [Catalog] |
| Hands on the handles, forearms on the pads | `holdGrasp` | [Catalog] |

**Muscles.** All hamstrings, with the calves secondary [Catalog]. The prone curl trains the hamstrings at a shorter length than the seated curl [Maeo 2021]; it recruits the semitendinosus more than the biceps femoris long head [Bourne 2017].

**Clipping and realism risks.**
- The roller through the buttocks at the end; stop the curl when the pad meets the buttocks.
- The hips rising off the pad (a form fault to avoid).
- The face through the pad.
- The iso-lateral plate machine's two levers crossing the resting leg in the single-leg variant.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `lying-hamstring-curl` | Both legs; pin-loaded | 40 |
| `lying-plate-loaded-hamstring-curl` | Both legs; plate-loaded iso-lateral levers moving together | 40 |
| `lying-single-leg-hamstring-curl` | One leg; the other straight on the pad. Mirror | 20 |
| `lying-single-leg-plate-loaded-hamstring-curl` | One lever; the other leg straight. Mirror | 20 |

### 9. Standing and kneeling leg curl (4)

**Movement.**
- **Standing.** Standing in front of the lower leg pad with the backs of the lower legs against it and the thighs against the thigh pad; leaning forward at the hips to grasp the handles, resting the torso on a torso pad if present. Knees straight and aligned with the pivot; lower back and neck neutral [Catalog]. The working ankle is pulled up and held; the heel drives toward the buttock as far as possible without moving the other leg, then returns under control [Catalog]. End knee about 110 to 130° (**estimate**; the catalog says some machines stop short). The standing leg stays straight on the footplate.
- **Kneeling.** The non-working leg kneels on the knee pad with that thigh against its thigh pad; the working thigh lies against the other thigh pad with the back of the lower leg against the roller [Catalog]. Leaning forward at the hips, hands on the handles, forearms on the forearm pads, knee aligned with the pivot [Catalog]. Ankle pulled up and held; the heel drives toward the buttock without moving the thigh [Catalog].
  - Trunk about 40 to 60° forward of vertical; working thigh about 20 to 40° forward of vertical; kneeling thigh about vertical (all **estimates** from the photos).

**Engine notes.**
- Needs `standing-leg-curl` (two models; Equipment, item 5). Nearest builder: `standing-cable-leg-curl.ts`, whose checks (thigh vertical, hips level, standing knee straight) carry over.
- Standing: support kind "standing" on one foot plus the thigh pad (pushing −Z on the front of the thigh) and the torso pad. Kneeling: support on the kneeling knee and shin, the forearms, and the working thigh.
- Load: `leverLoad` (pin) or `hornLoad` (plate).
- Both are single-leg; mirror for the other side.

**Form points.**

| Point | Check | Source |
|---|---|---|
| Thigh stays against the thigh pad | working hip flex within ±3° across keys | [Catalog] |
| Knee at the pivot | knee joint within 0.03 m of the pivot | [Catalog] |
| Knee straight at the start | knee ≤ 5° | [Catalog] |
| Ankle dorsiflexed and held | dorsi +10 to +20, `lockAngle` ±3° | [Catalog] |
| Standing: other leg straight and still | standing knee ≤ 5°, `lockAngle` | [Catalog] |
| No lower-back arching | `lumbar.flex` within ±5° | [Catalog] |
| Hands on the handles; kneeling: forearms on the pads | `holdGrasp` | [Catalog] |

**Muscles.** All hamstrings, calves secondary [Catalog]. The standing curl's hip angle (near 0 to 20°) makes it closer to the prone curl than the seated one in hamstring length [Maeo 2021, by analogy; no study of these machines found].

**Clipping and realism risks.**
- The roller through the buttock or hamstring at the end.
- The kneeling knee through the knee pad.
- The working foot through the floor or frame at the start (standing).
- The torso pad through the belly.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `standing-pin-loaded-hamstring-curl` | Standing machine, stack | 20 |
| `standing-plate-loaded-hamstring-curl` | Standing machine, plate lever | 20 |
| `kneeling-pin-loaded-hamstring-curl` | Kneeling machine, stack | 25 |
| `kneeling-plate-loaded-hamstring-curl` | Kneeling iso-lateral machine, plate lever | 20 |

### 10. Back-pad hack and pendulum squats (5)

**Movement.** Standing on a footplate with the back and the back of the hips against a back pad and the shoulders snugly under shoulder pads; neck neutral; feet on the middle of the plate, near shoulder width, toes slightly out; knees slightly bent at the start so the safety can be released [Catalog]. The lifter squats down by bending the knees and hips, the pad riding with him, then drives back up through the whole foot.
- **Bottom.** As deep as the back stays flat on the pad and the heels stay down [Catalog]; typically knee 105 to 120°, hip 100 to 120° (**estimates**; the catalog says "at least 90°" for comparable machines).
- **Top.** Knees straight or slightly bent [Catalog].
- **Footplate.** Angled toes-up; the catalog says to angle it nearer level if the heels lift [Catalog].
- **Hack squat.** The pad rides 45° rails; the shins tilt forward and the trunk stays at the rail's 45°, so the ankle dorsiflexes about 25 to 35° at the bottom relative to the plate (**estimate**).
- **Pendulum.** The pad swings down and forward on an arc; the trunk stays nearly upright or leans back, the knees travel far forward, and the bottom is deeper than a hack's: knee 120 to 135° (**estimate** from the photos; the Nautilus and Precor sheets [Nautilus Pendulum] were found but their text wasn't readable).
- **V-squat.** The same back-pad posture on a lever pivoting behind; the pad travels down and slightly back [LF V-Squat].
- **Pin-loaded squat.** No instructions; posture as the V-squat from the equipment photo.
- **Pause hack squat.** The hack squat with a 1 to 2 s hold at the bottom [Catalog].

**Engine notes.**
- Needs `hack-squat` and `pendulum-squat` (Equipment, items 1 and 2). One rail model and one lever-arc factory.
- **Engine gap: pad contacts on a driven node** (as family 4). The back pad and shoulder pads ride the carriage or lever, so the back's contact must be carried. Alternative: drive the carriage from the root's pose (the pad follows the back) and attach the pad contacts in the world frame per key.
- The feet plant on a fixed, inclined plate: `plantBothFeetOnPlate` without `carry`.
- Load: through the shoulder pads along the rail (hack: plates × sin 45° plus the carriage, about 45 kg × sin 45°) or along the arc's tangent (pendulum, V-squat: `leverLoad`-like with the arm's geometry).
- Hands on the fixed handles beside the shoulder pads.
- Pause: a held bottom key of 1 to 2 s; the tempo changes, the poses don't.

**Form points.**

| Point | Check | Source |
|---|---|---|
| Back and hips stay on the pad | `restBackOnPad` at both keys; `lumbar.flex` within ±8° | [Catalog] |
| Shoulders snug under the pads | `shoulderTop` contacts at both keys | [Catalog] |
| Whole foot planted, heels down | heel and forefoot on the plate | [Catalog] |
| Knees over the second or third toe | `kneeOffFootLine` ≤ 0.04 m | [Catalog] |
| Neck neutral | `neck.flex` within ±10° | [Catalog] |
| Depth | knee ≥ 90 at the bottom | [Catalog] |
| Controlled descent; no lock-snap | `checkControlledLowering`; knee ≥ 0 at the top | [Catalog] |

**Muscles.** Vastus medialis, lateralis and intermedius primary; glutes and adductors secondary [Catalog]. The hack squat allows a heavier 1RM than the back squat and works the trunk muscles less [Clark 2019]. No EMG study of the quadriceps on these machines turned up.

**Clipping and realism risks.**
- The shoulder pads through the neck or the clavicles.
- The hands and handles against the head.
- The thighs against the belly at depth.
- The pendulum's frame against the shoulders as it swings.
- The heels lifting off the plate at depth (a form fault).

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `hack-squat` | Linear 45° sled | 100 in plates (sled about 45 extra) |
| `pause-hack-squat` | Same with a 1 to 2 s bottom pause | 80 |
| `pendulum-squat` | Pendulum arc; upright trunk, deeper knee | 60 |
| `machine-v-squat` | V-squat lever pivoting behind | 80 |
| `pin-loaded-machine-squat` | Selectorized lever squat; no instructions, posture from the photo | 80 |

### 11. Facing-in shoulder-pad leverage squats (3)

**Movement.** Standing on the footplate facing the machine's base with the shoulders under the shoulder pads, near shoulder width, toes slightly out [Catalog]. The lifter stands to lift the lever off the stopper, releases the stopper, holds the fixed handles, and squats down by bending at the hips and knees with the chest up and lower back flat [Catalog].
- Unlike family 10, there's no back pad: the trunk leans forward as in a free back squat (about 30 to 45° at the bottom; **estimate**), which is why the catalog lists lower back as secondary.
- Bottom: thighs about parallel; knee 100 to 120°, hip 100 to 115° (**estimates**).
- **Reverse V-squat.** No instructions. On the V-squat frame facing the pad, the lifter's chest toward the pads: a front-squat-like position with a more upright trunk (**estimate** [LF V-Squat]).
- **Pro power squat.** No instructions. Rogers' Power Squat Pro [Rogers PSP]; facing direction unconfirmed. The catalog's secondary lower back points to a forward lean like the leverage squat.

**Engine notes.**
- Needs `leverage-squat` (Equipment, item 9). The yoke rides a lever pivoting low at the front: as the lifter descends, the pads move down and back on an arc of about 1.2 m radius (**estimate**).
- Shoulder-pad contacts carried by the lever (the driven-node gap again).
- Nearest builder: a barbell back squat with the bar replaced by the yoke on `traps` and the hands on fixed handles.
- Load: `leverLoad` through the shoulder pads, its direction perpendicular to the arm.

**Form points.**

| Point | Check | Source |
|---|---|---|
| Chest up, lower back flat | `lumbar.flex` within ±8° of standing | [Catalog] |
| Whole foot planted | heel and forefoot contacts | [Catalog] |
| Knees track over the feet | `kneeOffFootLine` ≤ 0.04 m | [Catalog] |
| Shoulders stay under the pads | `traps`/`shoulderTop` contacts | [Catalog] |
| Hands on the fixed handles | `holdGrasp` | [Catalog] |
| Controlled descent | `checkControlledLowering` | [Catalog] |

**Muscles.** Glutes, quads and adductors primary; lower back secondary [Catalog].

**Clipping and realism risks.** The yoke through the neck; the knees against the machine's column at depth; the hands against the yoke's frame.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `leverage-machine-squat` | Leverage squat; facing the base | 80 |
| `reverse-v-squat` | V-squat frame, facing the pad; more upright trunk; no instructions | 80 |
| `pro-power-squat` | Rogers Power Squat Pro; no instructions; facing direction unconfirmed | 80 |

### 12. Belt squat (2)

**Movement.** Standing on the raised platform with a belt around the hips, its back resting on top of the buttocks, connected at the front to the lever's attachment point or the cable; the attachment sits between the middle of the feet [Catalog]. Feet near shoulder width or a little wider, toes somewhat out; arms raised to grasp the handle near shoulder width [Catalog]. The lifter squats down through the full range and stands back up; the hands steady the body but don't pull.
- Bottom: knee 100 to 120°, hip 90 to 110°, trunk leaning 10 to 25°, ankle dorsi 25 to 35° (**estimates** from the photos; with the load at the hips rather than the shoulders the trunk needs less lean, which I infer and haven't seen measured).
- The cable or chain pulls straight down between the feet; on the lever machine, slightly forward or back with the arc [Catalog].

**Engine notes.**
- Needs `belt-squat` (two models) and `prop-belt` (Equipment, item 3).
- **Engine gap: belt load at the pelvis toward a point.** The load acts on the pelvis toward the attachment, not on the hands or shoulders. If the engine can't apply a load at a body anchor along a direction, approximate with a vertical load at `pelvisFront`.
- The handle is a fixed world grasp; hands hold, no load share.
- The platform is raised about 0.2 m; the feet plant on it.

**Form points.**

| Point | Check | Source |
|---|---|---|
| Attachment between the middle of the feet | the chain's line passes within 0.05 m of the feet's midpoint | [Catalog] |
| Whole foot planted | heel and forefoot contacts | [Catalog] |
| Knees track over the toes | `kneeOffFootLine` ≤ 0.04 m | [Catalog] |
| Lower back neutral | `lumbar.flex` within ±8° | [Catalog] |
| Hands hold the handle without pulling | `holdGrasp`; no hand load share | [Catalog] |
| Depth | knee ≥ 90 at the bottom | [Catalog] |

**Muscles.** Quads primary; glutes and adductors secondary [Catalog]. Against the back squat, the belt squat works the quadriceps as hard and the gluteus maximus less [Belt 2019; Belt 2020], with less lumbar erector activity [Belt 2020]; one smaller study found no significant difference [Gulick 2015].

**Clipping and realism risks.** The chain or cable through the thighs or the groin at the bottom (keep the stance wide); the lever arm between the feet against the ankles; the belt through the pelvis.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `lever-arm-machine-belt-squat` | Lever-arm machine | 80 |
| `pulley-machine-belt-squat` | Pulley machine; cable straight up through the platform | 80 |

### 13. Machine hip hinge (5)

**Movement.**
- **Romanian deadlifts on the belt-squat machines.** A straight bar or V-bar attached to the lever or cable in place of the belt; standing on the platform with the attachment between the middle of the feet, hip width [Catalog]. Elbows straight throughout [Catalog]. From standing with the bar, the lifter hinges: the hips go back, the knees soften slightly, the bar slides down the thighs to about mid-shin or as far as the hamstrings allow with a flat back, then stands back up by thrusting the hips forward [Catalog].
  - Hip 0 to 80 to 95°; knee 10 to 25°; shins near vertical; lumbar neutral (**estimates** consistent with `barbell-romanian-deadlift.ts`).
- **B-stance.** The same with the feet staggered: the rear foot's toes about level with the lead heel, the lead foot carrying most of the load [Catalog].
- **Good morning on the leverage squat.** Shoulders under the pads, hip to shoulder width, knees slightly bent; the lifter hinges by "sitting back" to bring the torso toward horizontal, then stands back up [Catalog]. Hip 0 to 70 to 90° (**estimate**).

**Engine notes.**
- Nearest builders: `barbell-romanian-deadlift.ts` and `smith-machine-good-morning.ts`.
- The bar hangs from the chain or cable; the load acts on the hands toward the attachment (nearly straight down).
- Machines: `belt-squat` (two models) and `leverage-squat`, both missing.
- B-stance: the rear foot on its ball, the lead foot flat; `mirrored` for the sides.

**Form points.**

| Point | Check | Source |
|---|---|---|
| Back flat, never rounded | `lumbar.flex` within ±8° | [Catalog] |
| Elbows straight | elbow flex ≤ 10° | [Catalog] |
| Hips go back, shins near vertical | hip flex ≥ 70 at the bottom; shin within 15° of vertical | [Catalog] |
| Knees slightly bent | knee 10 to 25° | [Catalog] |
| Bar or pads stay close | the hands within 0.10 m of the thighs or shins | [Catalog] |
| B-stance: rear toes level with the lead heel | rear `ballIn` z within 0.05 m of lead `heel` z | [Catalog] |

**Muscles.** Hamstrings, glutes and adductor magnus primary; forearms, lower back and upper back secondary for the Romanian deadlifts; lower back and upper back for the good morning [Catalog].

**Clipping and realism risks.** The bar through the knees on the way down; the chain through the shins; the yoke against the neck in the good morning.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `lever-arm-belt-squat-machine-romanian-deadlift` | Lever-arm machine; bar or V-bar | 80 |
| `lever-arm-belt-squat-machine-b-stance-romanian-deadlift` | Staggered stance. Mirror | 50 |
| `pulley-belt-squat-machine-romanian-deadlift` | Pulley machine | 80 |
| `pulley-belt-squat-machine-b-stance-romanian-deadlift` | Staggered stance. Mirror | 50 |
| `leverage-squat-machine-good-morning` | Leverage squat, shoulder pads | 40 |

### 14. Machine lunge and step-up (3)

**Movement.**
- **Leverage squat lunge.** On the leverage squat, hip width, toes straight, shoulders under the pads. One foot stays planted on the footplate while the other steps back, landing on the forefoot; the knees bend to lower the body, ideally until the rear knee nearly touches the floor; the lifter returns and alternates [Catalog]. Hips level; chest up; knees over the feet [Catalog].
- **Machine lunge.** Facing away from the machine's base, front foot on the fixed platform and the rear foot's forefoot on the gliding footplate; grasping low handles with straight elbows, palms in; the lifter drives through the front leg to stand up, finishing with a soft knee bend, then lowers back down [Catalog]. The handles carry the load (the lever arms move with the hands).
- **Step-up.** No instructions; no source found for how the load is applied.

**Engine notes.**
- Leverage lunge: the step back and alternation make it multi-stage. See "Not feasible".
- Machine lunge: two keys, top and bottom, with the rear foot's sliding plate carried along. Nearest builders: `smith-machine-split-squat.ts` and `dumbbell-bulgarian-split-squat.ts`. Load on the hands, through the lever handles (`leverLoad`-like).
- Both need missing machines: `leverage-squat` and `lunge-machine`.

**Form points (machine lunge).**

| Point | Check | Source |
|---|---|---|
| Front foot fully planted | heel and forefoot contacts | [Catalog] |
| Rear foot on its forefoot on the slider | `ballIn` contact | [Catalog] |
| Elbows straight, palms in | elbow ≤ 10°; neutral grasp | [Catalog] |
| Chest up, back flat | `lumbar.flex` within ±8° | [Catalog] |
| Soft knee at the top | front knee 5 to 15° | [Catalog] |
| Hips level | pelvis roll within ±5° | [Catalog] |

**Muscles.** Glutes, quads and adductors primary; forearms secondary for the machine lunge; abductors for the step-up [Catalog].

**Clipping and realism risks.** The rear knee through the floor; the rear foot against the base frame (the catalog warns of this); the handles against the thighs.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `leverage-squat-machine-lunge` | Leverage squat; alternating step-back lunge | 40 |
| `machine-lunge` | Lunge machine; front foot fixed, rear on a slider, hands on lever handles. Mirror | 40 |
| `machine-step-up` | Step-up machine; no instructions or source | 40 |

### 15. Sissy squat (2)

**Movement.** Standing on the foot plate, hip width, toes straight; upper calves against the leg pad just below the knees; the foot roller snug over the tops of the feet in front of the ankles [Catalog]. Arms crossed on the chest or held straight out in front (bodyweight), or a weight held against the chest (weighted) [Catalog].
- The lifter bends the knees and hips to squat down with the torso vertical and the calves on the pad, until the thighs are parallel to the floor, knees and hips about 90° [Catalog].
- The shoulders stay stacked over the hips; no forward lean [Catalog].
- The soles stay flat on the plate [Catalog].

**Engine notes.**
- Needs `sissy-squat` (Equipment, item 6). Static machine.
- Support: feet on the plate, calf pad pushing +Z on `shinBack`, roller on the instep. With the torso vertical and the shins held back, the centre of mass drifts behind the feet; the calf pad and roller keep the lifter from falling backward. The balance check must count those contacts.
- Weighted: `prop-kettlebell` in a goblet grip at the chest.

**Form points.**

| Point | Check | Source |
|---|---|---|
| Torso vertical; shoulders over the hips | trunk within 10° of vertical | [Catalog] |
| Calves on the pad | `shinBack` contact | [Catalog] |
| Thighs parallel at the bottom | knee and hip about 90° | [Catalog] |
| Soles flat | heel and forefoot contacts | [Catalog] |
| Knees over the feet | `kneeOffFootLine` ≤ 0.04 m | [Catalog] |
| Arms stay put | arm angles `lockAngle` | [Catalog] |

**Muscles.** Quadriceps [Catalog]. Rectus femoris is stretched across both joints as the hip extends while the knee flexes; no EMG source found for the machine version.

**Clipping and realism risks.** The kettlebell against the thighs at the bottom; the shins through the calf pad; the feet through the roller.

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `bodyweight-machine-sissy-squat` | Arms straight out in front or crossed | 0 |
| `weighted-machine-sissy-squat` | Kettlebell held at the chest | 16 |

### 16. Power runner (3)

**Movement.** No catalog instructions and no authoritative source found [see "searched for and not found" in Sources]. The equipment photo shows two independent pad levers; the names suggest a squat, a single-leg kickback and an alternating running motion.

**Engine notes.** Not buildable with confidence. See "Not feasible".

**Muscles.** Glutes, quads and adductors [Catalog].

**Variants.**

| Slug | What changes | Load (kg, total) |
|---|---|---|
| `power-runner-squat` | Unsourced | 60 if built |
| `power-runner-kickback` | Unsourced | 30 if built |
| `power-runner-running` | Unsourced; cyclic | 40 if built |

## Not feasible as a two-pose rep

| Slug | Why | Recommendation |
|---|---|---|
| `power-runner-squat`, `power-runner-kickback`, `power-runner-running` | No instructions, no source for how the machine is used; "running" is cyclic | Leave out |
| `machine-step-up` | No instructions or source; how the load reaches the lifter is unknown; stepping up is multi-stage | Leave out until a source turns up |
| `accentuated-eccentric-leg-extension`, `accentuated-eccentric-plate-loaded-leg-extension` | Up with two legs, down with one: four waypoints, alternating sides | Build with waypoints, one side per loop |
| `seated-accentuated-eccentric-hamstring-curl` | Same pattern for the curl | Build with waypoints |
| `45-deg-leg-press-calf-jump`, `pin-loaded-leg-press-calf-jump` | Two poses are fine; the fast lift and slow lowering need a custom tempo | Build with a custom tempo |
| `leverage-squat-machine-lunge` | Stepping back and alternating sides | Build with waypoints or leave out |

## Coverage check

| # | Slug | Family |
|---|---|---|
| 1 | `45-deg-glute-biased-leg-press` | 1 |
| 2 | `45-deg-quad-biased-leg-press` | 1 |
| 3 | `single-leg-45-deg-leg-press` | 1 |
| 4 | `pin-loaded-glute-biased-leg-press` | 2 |
| 5 | `pin-loaded-quad-biased-leg-press` | 2 |
| 6 | `single-leg-pin-loaded-leg-press` | 2 |
| 7 | `leverage-leg-press` | 2 |
| 8 | `single-leg-leverage-leg-press` | 2 |
| 9 | `plate-loaded-horizontal-leg-press` | 2 |
| 10 | `single-leg-plate-loaded-horizontal-leg-press` | 2 |
| 11 | `vertical-leg-press` | 3 |
| 12 | `single-leg-vertical-leg-press` | 3 |
| 13 | `horizontal-hack-squat` | 4 |
| 14 | `seated-hack-squat` | 4 |
| 15 | `45-deg-leg-press-calf-jump` | 5 |
| 16 | `45-deg-leg-press-calf-raise` | 5 |
| 17 | `single-leg-45-deg-leg-press-calf-raise` | 5 |
| 18 | `pin-loaded-leg-press-calf-jump` | 5 |
| 19 | `pin-loaded-leg-press-calf-raise` | 5 |
| 20 | `single-leg-pin-loaded-leg-press-calf-raise` | 5 |
| 21 | `horizontal-hack-squat-calf-raise` | 5 |
| 22 | `leg-extension` | 6 |
| 23 | `plate-loaded-leg-extension` | 6 |
| 24 | `single-leg-leg-extension` | 6 |
| 25 | `single-leg-plate-loaded-leg-extension` | 6 |
| 26 | `accentuated-eccentric-leg-extension` | 6 |
| 27 | `accentuated-eccentric-plate-loaded-leg-extension` | 6 |
| 28 | `seated-hamstring-curl` | 7 |
| 29 | `seated-plate-loaded-hamstring-curl` | 7 |
| 30 | `seated-single-leg-hamstring-curl` | 7 |
| 31 | `seated-single-leg-plate-loaded-hamstring-curl` | 7 |
| 32 | `seated-accentuated-eccentric-hamstring-curl` | 7 |
| 33 | `lying-hamstring-curl` | 8 |
| 34 | `lying-plate-loaded-hamstring-curl` | 8 |
| 35 | `lying-single-leg-hamstring-curl` | 8 |
| 36 | `lying-single-leg-plate-loaded-hamstring-curl` | 8 |
| 37 | `standing-pin-loaded-hamstring-curl` | 9 |
| 38 | `standing-plate-loaded-hamstring-curl` | 9 |
| 39 | `kneeling-pin-loaded-hamstring-curl` | 9 |
| 40 | `kneeling-plate-loaded-hamstring-curl` | 9 |
| 41 | `hack-squat` | 10 |
| 42 | `pause-hack-squat` | 10 |
| 43 | `pendulum-squat` | 10 |
| 44 | `machine-v-squat` | 10 |
| 45 | `pin-loaded-machine-squat` | 10 |
| 46 | `leverage-machine-squat` | 11 |
| 47 | `reverse-v-squat` | 11 |
| 48 | `pro-power-squat` | 11 |
| 49 | `lever-arm-machine-belt-squat` | 12 |
| 50 | `pulley-machine-belt-squat` | 12 |
| 51 | `lever-arm-belt-squat-machine-romanian-deadlift` | 13 |
| 52 | `lever-arm-belt-squat-machine-b-stance-romanian-deadlift` | 13 |
| 53 | `pulley-belt-squat-machine-romanian-deadlift` | 13 |
| 54 | `pulley-belt-squat-machine-b-stance-romanian-deadlift` | 13 |
| 55 | `leverage-squat-machine-good-morning` | 13 |
| 56 | `leverage-squat-machine-lunge` | 14 |
| 57 | `machine-lunge` | 14 |
| 58 | `machine-step-up` | 14 |
| 59 | `bodyweight-machine-sissy-squat` | 15 |
| 60 | `weighted-machine-sissy-squat` | 15 |
| 61 | `power-runner-squat` | 16 |
| 62 | `power-runner-kickback` | 16 |
| 63 | `power-runner-running` | 16 |
