import { POSTURE_HINTS } from "../postures";
import { hackSquat } from "./_g18-body-moving-press";

/** Carriage travel up the rails at the top, which sets the root's first guess there. */
const TOP_TRAVEL = 0.4;
const SITTING = {
  ...POSTURE_HINTS.seated,
  "shoulder.elev": 22,
  "shoulder.plane": 50,
  "elbow.flex": 20,
  "forearm.pron": 0,
  "clavicle.prot": 0,
  "clavicle.elev": 0,
  "root.pitch": -20,
  "hip.abd": 10,
  "hip.rot": 6,
};

export const spec = hackSquat({
  id: "seated-hack-squat",
  catalogId: "2fe5c6f170d88053bd4dd1f084745107",
  name: "Seated Hack Squat",
  kg: 100,
  kind: "seated",
  heelAlong: 0.18,
  stanceX: 0.17,
  toeOut: 0.15,
  hints: {
    start: { ...SITTING, "root.y": 0.71 + 0.57 * TOP_TRAVEL, "root.z": -0.12 - 0.82 * TOP_TRAVEL, "hip.flex": 55, "knee.flex": 10, "ankle.dorsi": -10 },
    end: { ...SITTING, "root.y": 0.71, "root.z": -0.12, "hip.flex": 105, "knee.flex": 100, "ankle.dorsi": 15 },
  },
  topKnee: 8,
  depth: {
    cue: "People can commonly lower the sled until their knees are bent by at least 90 degrees.",
    lo: 85,
    hi: 125,
  },
  cues: {
    lockout: "Your knees should now be straight or just slightly bent.",
    stop: "If you can descend with good technique until the sled reaches the bottom of the rails, you can lightly tap the sled against the bottom without resting in the bottom position.",
    knees: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
    range: "Bend at your knees and hips to lower the sled toward the platform in a controlled manner.",
    back: "Continue keeping your buttocks firmly planted on the seat and your lower back snugly up against the backrest.",
    neck: "Rather than being rounded in a slouched posture or excessively arched, your back and neck should be near a neutral position, like when you are normally standing upright while looking straight ahead.",
  },
});
