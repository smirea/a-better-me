# Plate- and pin-loaded machines: proper form

What each machine rep is held to, with sources. "Check" names the `FormCheck` id that guards a point; points without one are met by the rep but not guarded. The machine fixes much of the path, so most points here are setup (seat height, where the handles meet the body) and what the lifter keeps still. The catalog's instructions define each variant; research fills in what they leave open. Angles follow `src/body.ts`.

## Sources

- **[ACSM 2009]** American College of Sports Medicine. Progression models in resistance training for healthy adults. *Med Sci Sports Exerc* 41(3):687–708. https://pubmed.ncbi.nlm.nih.gov/19204579/ — moderate 1 to 2 s lifting and lowering for hypertrophy.
- **[Schoenfeld 2015]** Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/ — reps of 0.5 to 8 s grow muscle alike.
- **[Rocha Júnior 2007]** Rocha Júnior VA, et al. Comparison among the EMG activity of the pectoralis major, anterior deltoid and triceps brachii during the bench press and peck deck exercises. *Rev Bras Med Esporte* 13(1):51–4. https://scielo.br/j/rbme/a/wZB7qVqH98pXGzH9p4kyg5Q/?lang=en — the pec deck works the pectoralis major and front delts as much as a bench press; the triceps far less, since the elbow doesn't move.
- **[Botton 2013]** Botton CE, et al. Electromyographical analysis of the deltoid between different strength training exercises. *Medicina Sportiva* 17(2):67–71. https://lida.sport-iat.de/ta/Record/4029334 — ten-rep maximum: reverse pec deck posterior deltoid about 90% of maximum, middle deltoid about 48%; pec deck anterior deltoid about 50%.
- **[Franke 2015]** Franke RA, et al. Analysis of anterior, middle and posterior deltoid activation during single and multijoint exercises. *J Sports Med Phys Fitness* 55(7–8):714–21. https://pubmed.ncbi.nlm.nih.gov/24947920/ — the reverse pec deck works the posterior deltoid more than a seated row or an inclined pulldown.
- **[Contreras 2013]** Contreras B, et al. Effect of hand position on EMG activity of the posterior shoulder musculature during a horizontal abduction exercise. Nova Southeastern University. https://scholars.nova.edu/en/publications/effect-of-hand-position-on-emg-activity-of-the-posterior-shoulder/ — on a reverse fly machine the neutral grip works the posterior deltoid and infraspinatus more than the pronated grip.
- **[Muyor 2023]** Muyor JM, et al. (2023). https://pmc.ncbi.nlm.nih.gov/articles/PMC10203828 — machine chest press at 60% of a one-rep maximum: pectoralis major 25 to 29%, anterior deltoid 23%, triceps long head 13%.
- **[Coratella 2022]** Coratella G, et al. Front vs back and barbell vs machine overhead press: an electromyographic analysis. *Front Physiol* 13:825880. https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2022.825880/full — machine and barbell overhead presses at 80% of a one-rep maximum: anterior deltoid and triceps lead; lateral deltoid, upper pectoralis and upper trapezius follow.
- **[Saeterbakken 2013]** Saeterbakken AH, Fimland MS. Effects of body position and loading modality on muscle activity and strength in shoulder presses. *J Strength Cond Res* 27(7):1824–31. https://pubmed.ncbi.nlm.nih.gov/23096062/ — a backrest steadies a seated press.
- **[Rodríguez-Ridao 2020]** Rodríguez-Ridao D, Antequera-Vique JA, Martín-Fuentes I, Muyor JM. Effect of five bench inclinations on the electromyographic activity of the pectoralis major, anterior deltoid, and triceps brachii during the bench press exercise. *IJERPH* 17(19):7339. https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505/ — the upper chest works hardest near 30°; past 45° the front delts take over.
- **[Oliveira 2009]** Oliveira LF, Matta TT, Alves DS, Garcia MA, Vieira TM. Effect of the shoulder position on the biceps brachii EMG in different dumbbell curls. *J Sports Sci Med* 8(1):24–9. https://pmc.ncbi.nlm.nih.gov/articles/PMC3737788/ — the preacher curl works the biceps hardest near full extension and little at the top, where the forearm stands over the elbow.
- **[Pedrosa 2023]** Pedrosa GF, Simões MG, Figueiredo MOC, et al. Training in the initial range of motion promotes greater muscle adaptations than at final in the arm curl. *Sports* 11(2):39. https://pmc.ncbi.nlm.nih.gov/articles/PMC9960616/ — preacher curls through the extended half grew the elbow flexors more: use the bottom of the range.
- **[McKenzie 2022]** McKenzie A, et al. Bench, bar, and ring dips: do kinematics and muscle activity differ? *IJERPH* 19(20):13211. https://pmc.ncbi.nlm.nih.gov/articles/PMC9603242/ — every dip is led by the triceps; the more the shoulder extends behind the trunk, the more the front of the shoulder is stretched, which is why the depth is set by comfortable shoulder mobility.
- **[Sundstrup 2012]** Sundstrup E, et al. Swiss ball abdominal crunch with added elastic resistance is an effective alternative to training machines. *Int J Sports Phys Ther* 7(4):372–80. https://pmc.ncbi.nlm.nih.gov/articles/PMC3414069 — seated crunch machine at a ten-rep maximum: rectus abdominis 84%, rectus femoris 65% of maximum; the machine lets the hip flexors help far more than a free crunch.
- **[Escamilla 2006]** Escamilla RF, et al. Electromyographic analysis of traditional and nontraditional abdominal exercises. *Phys Ther* 86(5):656–71. https://pubmed.ncbi.nlm.nih.gov/16649890/ — the curl of the spine (crunch) loads the rectus abdominis; hip flexion loads the rectus femoris instead.
- **[Troke 2005]** Troke M, et al. A normative database of lumbar spine ranges of motion. *Man Ther* 10(3):198–206. https://research.brighton.ac.uk/en/publications/a-normative-database-of-lumbar-spine-ranges-of-motion/ — young adults flex the lumbar spine about 70°.

## Shared by the family

| Point | Form | Source | Check |
|---|---|---|---|
| Tempo | Lift in 1.5 s, a 0.4 s squeeze, lower in 2 s, a 0.3 s pause at the stretch (`hypertrophyTempo`, `src/exercises/_tempo.ts`): the lowering at least as slow as the lift and 1.5 to 3 s. | ACSM 2009; Schoenfeld 2015 | `controlled-lowering` |
| Seat and back | Hips and back on the backrest, feet flat, the neck near neutral | Catalog | `feet-planted`, `neutral-neck`, the backrest checks |
| Load | A pin-loaded arm lifts its stack at a fixed rate per radian, so it resists with the same moment at every angle. Plates on a horn resist with their weight times how far out from the axle they hang, which turns with the arm (`src/lever-force.ts`). | Mechanics | engine |

## Pec deck fly

| Point | Form | Rep | Check |
|---|---|---|---|
| Seat | Upper arms level or a little lower while holding the handles | 72 to 90° of elevation | `arms-level` |
| Start | A T, as far back as mobility allows, slight elbow bend | 4° forward of the shoulders' line, elbows 8 to 25° | `t-position`, `elbows-soft` |
| Finish | Handles just about to touch | 0.4 cm between the hands | `handles-meet` |
| Shoulder blades | Pulled back and held | 9° of retraction at least | `blades-back` |

Research agrees: the pec deck works the chest and front delts as hard as a bench press, the triceps far less [Rocha Júnior 2007; Botton 2013]. No study measures it in units the model compares by rank with more than one muscle, so it has no measured tiers. **Changed:** tempo only. **Camera:** −30°, 18° up: from the front quarter and a little above, so both arms sweep in front of the chest and the handles meet in view.

## Neutral grip machine rear delt fly

| Point | Form | Rep | Check |
|---|---|---|---|
| Grip | Neutral, palms in; it works the posterior deltoid more than palms down | neutral | grasp |
| Start | Hands close together, elbows slightly bent and held | 3 cm apart | `hands-close`, `elbows-soft` |
| Finish | Arms and torso in a T | 6° off the shoulders' line | `t-shape` |
| Upper arms | Level or a little lower | inside | `arms-level` |

Measured [Botton 2013]: rear delts lead (90%), side delts moderate (48%); the model agrees on order (68% against 39%). **Left:** the abdomen sits 1.1 cm past the chest pad's allowance, a warning: the chest pad carries the trunk and the soft belly gives. **Changed:** tempo only. **Camera:** −150°, 30° up: from behind the right shoulder and above, so the shoulder blades and rear delts face the camera and the hands stay in view in front of the body at the start.

## Pin-loaded machine chest press

| Point | Form | Rep | Check |
|---|---|---|---|
| Seat | Handles level with the lower half of the chest | 99 cm, band 90 to 100 cm | `handles-lower-chest` |
| Elbows | Level with the handles through the press | 5.3 cm at most | `elbows-level` |
| Start | Elbows as far behind the torso as is comfortable | in line with the chest | `elbows-back` |
| Lockout | Elbows straight | 4° | `lockout-L/R` |
| Wrists, blades | Mostly straight; blades pulled back | 22°; 24° retracted | `wrists-straight`, `blades-back` |

Measured [Muyor 2023]: chest and front delts lead. The model has them at 27% and 26%; the triceps, measured at 13% on its long head alone, reads 41%. **Changed:** tempo only. **Camera:** −25°, 28° up: in front and above, so both arms, the handles and the elbows' height read; from the side the near arm's lever crossed the hand.

## Neutral grip pin-loaded and plate-loaded machine shoulder presses

| Point | Form | Rep: neutral / plate | Check |
|---|---|---|---|
| Seat | Handles slightly above (neutral) / near (plate) shoulder level at the bottom | 5.3 / 5.5 cm above | `handle-height` |
| Elbows | Stacked under the handles, forearms vertical | 5.6 / 5.9 cm at most | `elbows-under` |
| Lockout | Elbows straight | 4° | `lockout-L/R` |
| Back | Back and hips on the backrest, spine neutral; a backrest steadies the press [Saeterbakken 2013] | on the pad | `back-on-pad`, `flat-back` |

Measured [Coratella 2022]: front delts and triceps lead, chest, side delts and upper traps follow. The model agrees on 9 and 8 of 11 pairs; it puts the triceps at 15 to 19%, under the shoulders, as on the seated dumbbell press (`presses.md`): the elbow's share of a press is the model's open question, not the pose's. **Changed:** tempo; the plate-loaded machine now loads each arm with half the plates on its horn, turning with the arm, where it had a fixed share. **Camera:** −30°, 10° up: front quarter, so both arms press clear of the levers, which run behind the lifter; from the side a lever hid the near arm.

## Seated plate-loaded machine incline press

| Point | Form | Rep | Check |
|---|---|---|---|
| Seat | Handles level with the middle to upper chest | 99 cm, band 91 to 102 cm | `handles-chest` |
| Forearms | 30 to 45° to the floor at the start, in line with the press | 45°; 15° off the path | `forearm-angle`, `forearms-on-line` |
| Press angle | About 30 to 45° above horizontal; the upper chest works hardest near 30° [Rodríguez-Ridao 2020] | machine | spec setting |
| Lockout, blades, back | Elbows straight; blades back; back on the pad | 5°; 8° retracted | `lockout-L/R`, `blades-back`, `back-on-pad` |

**Left:** forearms read 70% and biceps 45% against the front delts' 59% (`muscle-mismatch`, down from 78% and 54% on the earlier branch): at lockout the plates push the handle across the line of the forearm and the wrist holds it straight, as the catalog asks. **Changed:** tempo, and half the plates on each arm's horn. **Camera:** −30°, 15° up, zoomed out to 0.8: the plates on their horns stay in the frame through the press, and both arms show between the levers.

## Plate-loaded machine preacher curl

| Point | Form | Rep | Check |
|---|---|---|---|
| Seat and pad | Backs of the upper arms and elbows on the pad, the top of the pad near the armpits | on the pad within 0.6 cm | `arms-on-pad` |
| Elbows | In line with the lever's pivot | 1.3 cm from the axle | `elbows-on-axle` |
| Grip | About shoulder width, palms angled up | 36 cm, 0.89 shoulder widths | `grip-width`, `palms-up` |
| Range | From fully straight elbows to fully bent; the stretched end matters most for growth [Pedrosa 2023] | 2° to 139° | `straight-L/R`, `full-curl-L/R` |
| Body | Stationary, wrists mostly straight, shoulders set | trunk 1.8 cm | `body-still`, `wrists-neutral`, `shoulders-set` |
| Tempo | Lower slowly | 1.5 s up, 2 s down | `controlled-lowering` |

The plates hang on a horn 0.20 m out along the forearm, so the resistance peaks with the forearm level and fades toward the top, as a dumbbell preacher curl's does; the biceps works hardest near extension [Oliveira 2009]. No study measures the machine with more than the biceps, so it has no measured tiers. **Built:** the machine's axle moved up the pad to 0.19 m from its top, so a 0.31 m upper arm lying on the pad puts the elbow on it with the shoulders behind the top edge; its arm pad slimmed to a 5 cm lip the armpits tuck over; the handles reach 0.36 m from the axle, this lifter's grip from the elbow; the pad moved forward and the seat toward it so the lifter sits upright behind it. **Left:** the backs of the upper arms slide 1.6 cm along the pad (`contact-slides`): the upper arm turns a little as the elbow bends. **Camera:** −20°, 30° up: from the front and above, so both forearms curl toward the camera over the pad, with the elbows on it and the plate in view; from the side the frame's upright crossed the arm at the top.

## Seated plate-loaded machine triceps dip

| Point | Form | Rep | Check |
|---|---|---|---|
| Seat | Handles near the lower chest or slightly lower at the start | inside the band | `handles-lower-chest` |
| Start | Elbows bent 90° or more, behind the torso, no further than comfortable mobility [McKenzie 2022] | 117°, 19 cm behind the shoulder | `start-bent-L/R` |
| Finish | Elbows straight, arms pointing down by the sides | 10°; 15° from hanging | `lockout-L/R`, `arms-down` |
| Elbows | Tucked behind the wrists | 2.1 cm past at most | `elbows-tucked` |
| Torso, shoulders, wrists | Upright on the pad; no shrug or roll forward; mostly straight wrists | 1.7°; set; 23° | `upright`, `shoulders-set`, `wrists-neutral` |

The triceps lead every dip [McKenzie 2022]; no study measures the seated machine in normalized units, so it has no measured tiers. **Built:** the grips tilt nose-up 55° and sit 2 cm further in. The forearm turns from pointing back at the bottom to plumb at lockout, and a level grip held the wrist at its deviation limit at the bottom; tilted to the middle of the sweep it stays inside the range at both ends. The grips seat in the heel of the hand, as the catalog asks. **Left:** forearms read 78% against the triceps' 73% at the bottom (`muscle-mismatch`): there the plates push the grip straight up while the forearm points back, and the wrist holds that push across it. A palm rolled toward the top of the grip took the twist off the forearm but put the wrist past its range; a shallower start broke the grasp. The back pad slides 1.5 cm, the trunk settling as the arms drive down. **Camera:** −55°, 15° up: right front quarter, where the near arm drives down beside the torso in front of its lever; the plates stay in frame.

## Machine crunch (with overhead handles)

| Point | Form | Rep | Check |
|---|---|---|---|
| Start | Back on the pad, lower back comfortably arched | 5° arched | `arched` |
| Finish | The whole back rounded, ribs toward the hips; inside comfortable lumbar flexion (about 70° in young adults [Troke 2005]) | curls 57° to 52° rounded | `curled` |
| Hips | The spine curls, the hips barely bend; hip flexion moves the work to the rectus femoris [Escamilla 2006] | hips −10° against 57° of curl | `hips-still` |
| Arms | Only transmit the push; not pulling down | 15° of joint movement at most | `arms-still` |
| Laser | The chest points toward the knees | from 54° to 6° off | `laser` |
| Elbows | On the elbow pads | 0.6 cm | `elbows-on-pads` |
| Neck | Near neutral throughout | 0.6° | `neutral-neck` |

Measured [Sundstrup 2012]: abs 84%, hip flexors 65%; the model agrees on order (59% against 37%). **Built:** the machine's pads and handles were fitted to the seated lifter: elbows on the pads a little below the shoulders, forearms near plumb up to grips beside the head (they had sat 6 cm out of reach of both). The stack's moment goes 70% through the elbows on their pads and 30% through the hands, so the arms pass the trunk's push on; with all of it in the hands, the triceps and forearms out-worked the abs' helpers. **Left:** the seat contact slides 2.9 cm as the pelvis rolls back under the curling lower back. **Camera:** −30°, 10° up: front quarter, where the abs, the elbows on their pads and the hands at the head show through the curl; from the side the frame's arm crossed the belly.

## Catalog conflicts

None that change a rep. The catalog and the sources agree on every point the reps are held to; the sources add the tempo and the load profiles.
