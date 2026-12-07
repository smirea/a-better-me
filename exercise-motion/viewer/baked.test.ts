import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pickDefaultSource } from "../scripts/r2-source";
import { decodeBakedEquipment, decodeBakedRep } from "./baked";

const EXPORT_DIR = join(import.meta.dir, "../../app-ios/Assets/ExerciseMotion");

describe("baked motion wire format and source selection", () => {
  test("pickDefaultSource selects whichever of local and R2 is newer and falls back to local when R2 is unavailable", () => {
    expect(pickDefaultSource(1000, { available: true, updatedAt: 2000 })).toBe("r2");
    expect(pickDefaultSource(2000, { available: true, updatedAt: 1000 })).toBe("local");
    expect(pickDefaultSource(2000, { available: true, updatedAt: 2000 })).toBe("local");
    expect(pickDefaultSource(1000, { available: false, updatedAt: 9999 })).toBe("local");
    expect(pickDefaultSource(1000, { available: true, updatedAt: null })).toBe("local");
    expect(pickDefaultSource(null, { available: true, updatedAt: 1000 })).toBe("r2");
  });

  test("decodeBakedRep and decodeBakedEquipment decode exported binary containers without corrupting tracks or normals", async () => {
    const repBytes = readFileSync(join(EXPORT_DIR, "reps/19f5c6f170d8808bb424e98de4472a7e.bin"));
    const rep = await decodeBakedRep(
      repBytes.buffer.slice(repBytes.byteOffset, repBytes.byteOffset + repBytes.byteLength),
    );
    expect(rep.id).toBe("barbell-bench-press");
    expect(rep.frames).toBeGreaterThan(20);
    expect(rep.joints).toBeGreaterThan(20);
    expect(rep.fingers.length).toBe(30);
    expect(rep.rotations.length).toBe(rep.frames * rep.joints * 4);
    expect(rep.translations.length).toBe(rep.frames * rep.joints * 3);
    expect(rep.engagement.length).toBe(rep.frames * rep.plates);
    expect(rep.stretch.length).toBe(rep.frames * rep.plates);
    // Every decoded joint rotation stays close to unit length after second-difference reconstruction.
    for (let f = 0; f < rep.frames; f += Math.max(1, Math.floor(rep.frames / 6))) {
      for (let j = 0; j < rep.joints; j++) {
        const at = (f * rep.joints + j) * 4;
        const len = Math.hypot(
          rep.rotations[at],
          rep.rotations[at + 1],
          rep.rotations[at + 2],
          rep.rotations[at + 3],
        );
        expect(len).toBeGreaterThan(0.95);
        expect(len).toBeLessThan(1.05);
      }
    }

    const asset = rep.instances.find((inst) => inst.asset)?.asset;
    expect(asset).toBeDefined();
    const eqBytes = readFileSync(join(EXPORT_DIR, `equipment/${asset}.bin`));
    const eq = await decodeBakedEquipment(
      eqBytes.buffer.slice(eqBytes.byteOffset, eqBytes.byteOffset + eqBytes.byteLength),
    );
    expect(eq.buckets.length).toBeGreaterThan(0);
    for (const bucket of eq.buckets) {
      expect(bucket.positions.length).toBeGreaterThan(0);
      expect(bucket.normals.length).toBe(bucket.positions.length);
      expect(bucket.indices.length % 3).toBe(0);
      const nLen = Math.hypot(bucket.normals[0], bucket.normals[1], bucket.normals[2]);
      expect(nLen).toBeGreaterThan(0.98);
      expect(nLen).toBeLessThan(1.02);
    }
  });
});
