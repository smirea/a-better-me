import { SIDES, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { leverRowDyMachine } from "../machines";
import { deg } from "../math";
import { seatedRow } from "./_g21-seated-rows";

/** The D.Y. row's chest pad runs this far up from its low edge (`docs/machines/row-assist-machines.md`). */
const PAD_LENGTH = 0.3;

/**
 * The seated D.Y. row (`lever-row-dy`): the mid and lower chest on the pad with the upper chest above its top edge, the
 * handles arcing about an axle over the shoulder from forward at shoulder height back and down to the hips, palms
 * angled up. `single` rows the right arm with the left hand on the centre handle.
 */
export function dyRow(variant: { id: string; catalogId: string; name: string; defaultLoadKg: number; single?: boolean }) {
  const one = variant.single === true;
  const sides: Side[] = one ? ["R"] : [...SIDES];
  const your = (two: string, single: string) => (one ? single : two);
  const still = leverRowDyMachine();
  const pad = still.surfaces!.chest;
  const padTop = pad.origin[1] + pad.up[1] * PAD_LENGTH;
  const checks: FormCheck[] = [
    {
      id: "upper-chest-above-pad",
      label: "Upper chest just above the pad's top",
      cue: "It is generally appropriate to situate the seat where your upper chest can be positioned slightly above the top of the chest pad, while your middle and lower chest contact the pad once you are seated.",
      // The dossier's reading: the pad's top 3–8 cm below the sternal notch, between the collarbones' inner ends.
      evaluate: ({ body, frames }) => {
        const notch = (frames[0].pos[body.index.clavicle_L].y + frames[0].pos[body.index.clavicle_R].y) / 2;
        const above = (notch - padTop) * 100;
        return { pass: above >= 3 && above <= 8, measured: `sternal notch ${above.toFixed(1)} cm above the pad's top edge` };
      },
    },
    {
      id: "rounded-forward",
      label: "Shoulders fully rounded forward at full reach",
      cue: your(
        "If your machine has an adjustable chest pad, set it to a position that lets you grasp the handles with straight elbows only when your shoulders are fully rounded forward.",
        "If your machine has an adjustable chest pad, set it to a position that lets you grasp the handle with a straight elbow only when your shoulder is fully rounded forward.",
      ),
      evaluate: ({ angles, top }) => {
        const prot = Math.min(...sides.map((side) => deg(angles[top][`clavicle_${side}.prot`])));
        return { pass: prot >= 12, measured: `shoulder blades protracted ${prot.toFixed(0)}° at full reach` };
      },
    },
    {
      id: "elbows-tucked",
      label: "Elbows tucked by the sides",
      cue: your(
        "Move your elbows through a path that feels comfortable to you, which will typically involve keeping them tucked fairly close to your sides with this machine rather than notably flaring your elbows away from your sides.",
        "Move your elbow through a path that feels comfortable to you, which will typically involve keeping it tucked fairly close to your side with this machine rather than notably flaring your elbow out away from your side.",
      ),
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => Math.max(...sides.map((side) => (side === "L" ? 1 : -1) * (frame.pos[context.body.index[`elbow_${side}`]].x - frame.pos[context.body.index[`shoulder_${side}`]].x))) * 100,
          10,
          " cm of elbow out from the shoulder",
        ),
    },
  ];
  return seatedRow({
    id: variant.id,
    catalogId: variant.catalogId,
    name: variant.name,
    defaultLoadKg: variant.defaultLoadKg,
    loadUnit: one ? "total" : "perSide",
    machine: leverRowDyMachine,
    handle: "handle",
    load: "plates",
    seatZ: -0.27,
    single: one ? "R" : undefined,
    start: {
      "clavicle.prot": 20,
      "shoulder.elev": 85,
      "shoulder.plane": 90,
      "shoulder.twist": -5,
      "elbow.flex": 5,
      "forearm.pron": -55,
    },
    end: { "clavicle.prot": -18, "shoulder.elev": 30, "shoulder.plane": -80, "shoulder.twist": 0, "elbow.flex": 95 },
    startElev: [75, 95],
    startProt: [14, 25],
    endElbow: [85, 110],
    // "Your elbows being slightly behind your torso": past it, not level with it.
    endBehind: [0.015, 0.07],
    endFlare: [0, 28],
    endClavicle: [-8, 8],
    checks,
    cue: {
      chest: "Keep your chest in contact with the chest pad throughout the set.",
      feet: "Sit down with your chest resting snugly against the chest pad and your feet resting on the foot bar or the floor.",
      reach: your(
        "Reach fully forward and firmly grasp the handles with straight elbows and your palms angled upward.",
        "With the side you are going to train, reach forward and firmly grasp the handle with an underhand grip as your palm faces up.",
      ),
      apart: your(
        "To row through your full range of motion, ideally place the chest pad far enough back that you have to push your shoulder blades forward and apart to grasp the handles with your elbows fully straight.",
        "To row through your full range of motion, ideally place the chest pad far enough back that you have to push your shoulder blades forward and apart to grasp the handle with your elbow fully straight.",
      ),
      together: your(
        "Pull the handles back toward the sides of your torso by driving your elbows backward while simultaneously pulling your shoulder blades together.",
        "Pull the handle back toward your side by driving your elbow backward while bending it. Simultaneously pull your shoulder blade fully back.",
      ),
      finish: your(
        "Pull through your full range of motion, which will typically result in your elbows being slightly behind your torso at the end of the lifting phase.",
        "Pull through your full range of motion, which will typically result in your elbow finishing slightly behind your torso.",
      ),
      back: your(
        "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arms forward in an uncontrolled fashion.",
        "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arm forward in an uncontrolled fashion.",
      ),
    },
  });
}
