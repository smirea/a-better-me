# Form: shoulder isolation and core

The form each rep in this family is held to, with sources. Angles are the rep's own measures (`batch-qa --explain`); "QA" values are what the shipped rep measures. Where the catalog's text and the sources disagree, the rep follows the catalog and the conflict is listed.

## All nine: tempo

| Point | Form | Rep |
|---|---|---|
| Lift | 1 to 2 s | 1.5 s (lateral raise 1.4 s) |
| Lowering | Controlled, no faster than the lift, 1.5 to 3 s | 2.0 s (lateral raise 1.8 s) |
| Pause | Short, where the working muscle is shortest | 0.4 s |

Hypertrophy is alike across 0.5 to 8 s a rep, so a moderate controlled tempo is a presentation choice, not a growth one ([Schoenfeld, Ogborn & Krieger 2015](https://pubmed.ncbi.nlm.nih.gov/25601394/)); [ACSM's 2009 position stand](https://pubmed.ncbi.nlm.nih.gov/19204579/) asks for 1 to 2 s each way for hypertrophy. Every catalog entry here asks for a controlled return.

**Changed:** eight of the nine reps ran the engine's default tempo, which lifts in 1.8 s and lowers in 1.5 s, faster down than up. They now lift in 1.5 s, pause 0.4 s and lower in 2 s (`src/exercises/_tempo.ts`). Check `controlled-lowering` on all nine.

## Standing dumbbell lateral raise

| Point | Form | Rep (QA) |
|---|---|---|
| Plane | Scapular plane, the arm 15 to 30° forward of straight out | 12° forward |
| Top | Upper arm at shoulder height, about 90° from hanging | 86° (was 80°) |
| Upper-arm rotation | Neutral: the slight elbow bend points the hands forward. Turned in shifts work to the rear delts, turned out to the front delts | hinge within 12° of forward |
| Elbows | Slightly bent, held | 8 to 20° |
| Torso | Slight hip hinge, held | 11° throughout |

Sources: [Coratella et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819) (EMG of raise variations in bodybuilders); scapular plane 30 to 45° forward of the frontal plane ([scaption](https://en.wikipedia.org/wiki/Scaption)).

**Changed:** "close to parallel" now allows 6° short of level, not 12°; least effort had stopped every rep 10° short. New check `neutral-rotation`. **Measured EMG:** 7 of 9 muscle pairs in order, unchanged.

**Camera:** front three-quarter from the right (−28°, 12° up, 1.15× closer), so both arms rise level and the slight forward plane shows.

## Cable front raise

| Point | Form | Rep (QA) |
|---|---|---|
| Top | Arms about parallel to the floor | 85° from straight down |
| Elbows | Straight | under 10° bend |
| Bottom | Hands just in front of the thighs, cable taut | 3 cm in front |
| Torso, legs | Still; very mild hip hinge | under 1° sway |

Sources: [ExRx cable bar front raise](https://exrx.net/WeightExercises/DeltoidAnterior/CBBarFrontRaise) (to or just past horizontal); [Coratella et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819). **Changed:** tempo only.

**Camera:** three-quarter from the right, nearer the side (−62°, 10° up), so the straight-armed arc reads almost in profile, with the tower behind the lifter, clear of him.

## Cable face pull and low pulley cable face pull

| Point | Form | Rep (QA) |
|---|---|---|
| Finish | Upper arms level and out to the sides (a T), hands beside the head above the elbows, elbows about 90° | arms 86° up (was 80°), 8° off the side line, elbows 1° from 90°, hands 33 cm above the elbows |
| Rope height at finish | Toward the eyes or forehead | 6 cm from eye level |
| Shoulder blades | Spread forward at the start, pulled together at the finish | 4° to −22° of protraction |
| Start grip | Palms down, hands close, stoppers between the fists | 20 cm between grip centres |
| Pause | Brief hold at the finish | 0.4 s |

Sources: [NSCA Kinetic Select, face pull](https://www.nsca.com/education/articles/kinetic-select/face-pull-machine); [Reinold et al. 2004](https://pubmed.ncbi.nlm.nih.gov/15296366/) (posterior deltoid and infraspinatus peak in prone horizontal abduction with external rotation, the face pull's finish).

**Start grip:** 20 cm is right. With palms down and the index fingers against each stopper's flat face, the two stoppers sit between the fists: fist width plus two stoppers puts the grip centres 16 to 20 cm apart.

**Changed:** "approximately parallel" upper arms now 86 to 95°, not 80 to 95°; least effort sat at 80. **Catalog conflict:** the catalog sets the high pulley "near chest height" (the rep's is 1.30 m); coaching sources put it at forehead height or above, so the cable pulls up and back rather than level.

**Camera:** both face pulls from behind-right (−135°, 15° up). From the side the fists hid behind the head at the finish; from here the T, the hands above the elbows and the shoulder blades show, with the tower ahead.

## Overhand grip cable rear delt fly

| Point | Form | Rep (QA) |
|---|---|---|
| Arm height | Upper arms about level through the rep | within 8° of level |
| Start | Arms crossed in an X, hands past the midline | 12 cm past, 54 cm in front of the chest |
| Finish | Arms in a T with the shoulders | 94° up, 8° off the side line |
| Elbows | Slightly bent, fixed | 4 to 30° |
| Torso | Upright, still | under 5° tilt |

Sources: [Schoenfeld et al. 2013](https://pubmed.ncbi.nlm.nih.gov/23302754/) (reverse fly: neutral grip beat pronated for posterior deltoid). **Catalog conflict:** the catalog's variant is overhand; that study found a neutral grip activates the rear delts more. **Changed:** tempo only. The four `asymmetric` warnings are on master too: the X has one arm over the other.

**Camera:** behind-right (−150°, 12° up), between the columns. Shows the crossed X and the T with both cables; from straight behind the crossed start hid behind the back.

## Cable shoulder external rotation with arm at side

| Point | Form | Rep (QA) |
|---|---|---|
| Elbow | At the side, slightly forward, 90°, the fixed pivot | 87 to 98°, 3.3 cm of travel |
| Range | From the forearm across the abdomen out past forward, through the shoulder's range: a healthy shoulder turns 60 to 90° outward at the side | 59° in to 45° out (was 25° out) |
| Forearm | Level, sweeping like a clock hand | within 8.5° of level |
| Station | Coaching sources stand side-on to the stack, pulley at elbow height | 95° round from the chest (was 110°) |

Sources: [Reinold et al. 2004](https://pubmed.ncbi.nlm.nih.gov/15296366/); [ExRx standing external rotation](https://exrx.net/WeightExercises/Infraspinatus/CBStandingExternalRotation) (elbow against the side at 90°); [Strengthlog](https://www.strengthlog.com/cable-external-shoulder-rotation/) (stand sideways to the stack); AAOS reference of 90° external rotation, and lower measured norms in people without shoulder complaints ([BMC Musculoskeletal Disorders 2020](https://link.springer.com/article/10.1186/s12891-020-03665-9)).

**Changed:** at 110° the cable from the turning hand runs into the abdomen past 25° outward, so the rep stopped barely past forward. Standing 95° round lets it turn 45° out with the cable clear. New check `turns-past-forward` (40 to 75° out). The elbow's place is held harder (it drifted 6 cm at the start once the cable stopped pulling it back), and the forearm may start up to 34° forward of straight across, inside "close to contacting your abdomen". The forearm `muscle-mismatch` warning on master is gone.

**Catalog conflict:** the catalog says to face about 135° away from the station. From a hand in front of the abdomen, a cable that far behind runs through the flank, and the turn can't pass forward. **Couldn't:** reach 60° or more outward; the cable meets the abdomen.

**Camera:** front-right, looking down (−20°, 30° up, 1.1×), so the forearm's sweep across the waist reads as a clock hand, with the cable clear to the station.

## Cable shoulder internal rotation with arm at side

| Point | Form | Rep (QA) |
|---|---|---|
| Elbow | As the external rotation | 2.8 cm of travel |
| Range | From turned out to the forearm against the abdomen, palm back | 30° out to 67° in, forearm 3.5 cm off the abdomen |
| Station | Side-on in coaching sources; the catalog says 135° | 50° round, in front of side-on |

Sources: [ExRx standing internal rotation](https://exrx.net/WeightExercises/Subscapularis/CBStandingInternalRotation); [Decker et al. 2003](https://pubmed.ncbi.nlm.nih.gov/12531769/) (subscapularis in internal rotation at 0° abduction). **Left as is** apart from tempo. **Catalog conflict:** 135° and side-on both send the cable from the finish across the abdomen back along the forearm and through the elbow; only a station in front of side-on clears it. **Couldn't:** start further turned out: with the station in front, the cable then lines up with the forearm and stops loading it.

**Camera:** front-left, looking down (15°, 30° up, 1.1×), so the forearm's sweep into the abdomen shows. The station stays out of the frame: from its side it fills the foreground.

## Kneeling cable crunch

| Point | Form | Rep (QA) |
|---|---|---|
| Facing | The station, the rope beside the head, kneeling a forearm's length or two back | facing, hands beside the head |
| Torso | About 45° from upright at the start | 38° |
| Hips | Still: the spine flexes, the hips don't | 6° of hip movement |
| Spine | From slightly arched to the whole back rounded, inside a comfortable part of lumbar flexion (young adults reach about 70°) | 10° arched to 56° rounded, 66° of travel |
| Hands | Fixed against the head | 1.1 cm of travel |

Sources: [ExRx kneeling cable crunch](https://exrx.net/WeightExercises/RectusAbdominis/CBKneelingCrunch); [Troke et al. 2005](https://research.brighton.ac.uk/en/publications/a-normative-database-of-lumbar-spine-ranges-of-motion/) (lumbar flexion 73 to 40° across adult ages). **Facing the station is right:** ExRx and the catalog photos both kneel facing it. **Catalog conflict:** the text says "stand under the rope with your back facing the cable station" before kneeling. **Changed:** tempo only. **Engine:** lats, biceps and hip flexors read 38 to 45% against abs at 57% (`muscle-mismatch`), as on master: the arms hold the rope against the cable through the shoulders.

**Camera:** right side, slightly forward (−70°, 10° up), so the spine's curl and the still hips read in profile, with the rope beside the head.

## Hanging knee raise

| Point | Form | Rep (QA) |
|---|---|---|
| Hang | Thighs down, torso vertical, elbows straight | thighs 7° off down, torso 6° |
| Top | Knees up toward the chest, the pelvis curled under (lower back rounds) | hips 115°, lower back rounds 46° |
| Lowering | Controlled, no swing back past the hang | 0° past the start |
| Torso | Not leaning back | 14° at most |

Sources: [Escamilla et al. 2006](https://pubmed.ncbi.nlm.nih.gov/16649890/) (hanging knee-up among the highest rectus abdominis and oblique activity). **Changed:** tempo, and check `no-back-swing`. **Engine:** lats and upper back read above the abs (`muscle-mismatch`), as on master: a dead hang loads the shoulders.

**Camera:** front three-quarter from the right (−35°, 5° up). From the side, the dip station's handle crossed the hips; from here the knees rise beside it, clear.

## Standing cable crunch (draft, research only)

Not shipped (`src/exercises/_drafts/`). What the rep should do:

| Point | Form |
|---|---|
| Station | Back to a high pulley, standing a short step forward of it so the cable runs down in front of the face to the hands; the catalog has the buttocks against the column |
| Hands | Rope ends beside the ears or temples, held there; the hands don't pull |
| Stance | Near shoulder width, knees slightly bent, a mild hip hinge (20 to 40°) held through the set |
| Motion | Spinal flexion only, ribs toward the pelvis, chest pointing toward the feet; hips still. The hinge that comes back each rep is the common fault |
| Load | Light compared with the kneeling version; the forward-leaning torso adds its own flexion load |

Sources: [ExRx standing cable crunch](https://exrx.net/WeightExercises/RectusAbdominis/CBStandingOverheadCrunch); [Rep Fitness, cable crunches](https://repfitness.com/blogs/training/cable-crunches) (spinal flexion, not a hinge). **For the orchestrator:** with the pulley right above the buttocks, the cable runs close in front of the spine and bends it little, which is why the abs stay idle and the solve moves the hands. Standing 30 to 50 cm forward of the pulley moves the cable's line in front of the face, which loads the spine; the catalog's buttocks-on-the-beam cue rules that out, so the draft's fix is either that stance (a catalog conflict) or a goal that pins the hands to the head harder than effort can trade.
