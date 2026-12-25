import type { PropDef } from "../equipment";
import { canonicalProp } from "./existing-equipment-props";

/** A hex dumbbell with a 57 mm fat-grip sleeve on its handle (`grip`, radius 0.0285 m). */
export const fatGripDumbbellProp = (id: string): PropDef => canonicalProp(id, "prop-dumbbell-fat");
