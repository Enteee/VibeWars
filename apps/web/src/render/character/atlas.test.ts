import { describe, expect, it } from "vitest";

import { EMBLEM_GRID, packEmblem } from "@vibewars/game-protocol";

import { project } from "../camera.js";
import { REST_FRAME } from "../attack-clock.js";
import { AVERAGE_BODY } from "../figure-body.js";
import { HELD_ITEMS, heldPhysique, heldSprites } from "../held-pose.js";
import {
  CAPE_STATES,
  STACK_BAKED_HEADINGS,
  STACK_EMBLEM_HEADINGS,
  STACK_HEADINGS,
  STACK_POSES,
  bucketFacing,
} from "../sprite-stack.js";
import { discPath, groupsBounds } from "./geometry.js";
import { posedAnchors, turned, type AnchorId } from "./anchors.js";
import { assemble } from "./assemble.js";
import {
  bakeCharacterBody,
  bakeCharacterCreature,
  bakeCharacterCape,
  characterCapeFrame,
  type CapeEmblem,
  characterGrip,
  characterLayers,
  characterLyingFrame,
  characterTones,
  creatureTones,
  characterView,
  hangsCharacterCape,
  heldAtGrips,
  unarmedCharacter,
} from "./atlas.js";
import type { CharacterDefinition } from "./definition.js";
import { RIG_VIEWS, rigHeading } from "./components/rig.js";
import { ASSASSIN } from "./definitions/assassin.js";
import { DERVISH } from "./definitions/dervish.js";
import { ELEMENTALIST } from "./definitions/elementalist.js";
import { GHOSTLY_HERO, GHOST_ALPHA } from "./definitions/ghostly-hero.js";
import { GUARD } from "./definitions/guard.js";
import { GUILD_LORD } from "./definitions/guild-lord.js";
import { PRIEST } from "./definitions/priest.js";
import { MESMER } from "./definitions/mesmer.js";
import { WARRIOR } from "./definitions/warrior.js";
import { MONK } from "./definitions/monk.js";
import { NECROMANCER } from "./definitions/necromancer.js";
import { PARAGON } from "./definitions/paragon.js";
import { RITUALIST } from "./definitions/ritualist.js";
import { CHARACTER_DEFINITIONS, weaponDrawing } from "./registry.js";
import { Recorder } from "./recorder.test-support.js";

const TONES = { ...DERVISH.palette, team: "#59c2ff", trim: "#59c2ff" };
/** The stacker's bake: 21 px a body radius. */
const PX = 21;

describe("characterView", () => {
  it("shows the front towards the camera, the rear away, the side east, mirrored west", () => {
    // The world's y runs down the screen: a quarter turn faces the camera.
    expect(characterView(DERVISH, 4)).toEqual({ direction: "h000", mirrored: false });
    expect(characterView(DERVISH, 12)).toEqual({ direction: "h180", mirrored: false });
    expect(characterView(DERVISH, 0)).toEqual({ direction: "h090", mirrored: false });
    expect(characterView(DERVISH, 8)).toEqual({ direction: "h090", mirrored: true });
    expect(characterView(DERVISH, 2)).toEqual({ direction: "h045", mirrored: false });
    expect(characterView(DERVISH, 6)).toEqual({ direction: "h045", mirrored: true });
    expect(characterView(DERVISH, 10)).toEqual({ direction: "h135", mirrored: true });
  });

  it("maps the 16 buckets onto the 9 directions, b and 8 - b the same one mirrored", () => {
    const ids = new Set<string>();
    for (let b = 0; b < STACK_HEADINGS; b++) {
      const one = characterView(DERVISH, b);
      const other = characterView(DERVISH, (8 - b + STACK_HEADINGS) % STACK_HEADINGS);
      ids.add(one.direction);
      expect(other.direction).toBe(one.direction);
      if (b !== 4 && b !== 12) expect(other.mirrored).toBe(!one.mirrored);
    }
    expect([...ids].sort()).toEqual([...RIG_VIEWS].sort());
  });
});

describe("characterLayers", () => {
  it.each(STACK_BAKED_HEADINGS.flatMap((b) => CAPE_STATES.map((s) => [b, s] as const)))(
    "bucket %i, %s: the figure and its cape are the whole assembly, nothing twice",
    (bucket, state) => {
      const { body, cape, over } = characterLayers(DERVISH, bucket, "stand", state);
      const whole = assemble(DERVISH, characterView(DERVISH, bucket).direction, "stand", state);
      expect(cape.map((g) => g.id)).toEqual(["cape"]);
      expect([...body, ...cape].map((g) => g.id).sort()).toEqual(whole.map((g) => g.id).sort());
      // What draws over the cape is what the assembly draws after it.
      const after = whole.slice(whole.findIndex((g) => g.id === "cape") + 1).map((g) => g.id);
      expect(over.map((g) => g.id)).toEqual(after);
    },
  );

  it("leaves the hood and its tail over the cape facing away (#5010)", () => {
    const { over } = characterLayers(DERVISH, 12, "stand", "hang");
    expect(over.map((g) => g.id)).toEqual(expect.arrayContaining(["hood", "hood-tail"]));
  });

  it("works a frame out once and hands it back after (#5067)", () => {
    const once = characterLayers(DERVISH, 5, "pass-a", "lift");
    expect(characterLayers(DERVISH, 5, "pass-a", "lift")).toBe(once);
    expect(characterLayers(DERVISH, 5, "pass-a", "trail")).not.toBe(once);
    expect(characterLayers(DERVISH, 5, "pass-b", "lift")).not.toBe(once);
  });

  it("keeps each definition's frames its own: another profession's, and the unarmed body's (#5067)", () => {
    const others = [...Object.values(CHARACTER_DEFINITIONS)].filter((d) => d !== DERVISH);
    expect(others.length).toBeGreaterThan(0);
    const dervish = characterLayers(DERVISH, 4, "stand", "hang");
    for (const other of others) {
      expect(characterLayers(other, 4, "stand", "hang")).not.toBe(dervish);
      const armed = characterLayers(other, 4, "stand", "hang");
      const unarmed = characterLayers(unarmedCharacter(other), 4, "stand", "hang");
      expect(unarmed).not.toBe(armed);
      expect(unarmed.body.length).toBeLessThan(armed.body.length);
    }
  });

  it("keeps a mirrored heading apart from the one it mirrors (#5067)", () => {
    // Bucket 2 and its mirror image across the screen's vertical, as "characterView" pairs them.
    const one = characterLayers(DERVISH, 2, "stand", "hang");
    const twin = characterLayers(
      DERVISH,
      (8 - 2 + STACK_HEADINGS) % STACK_HEADINGS,
      "stand",
      "hang",
    );
    expect(twin).not.toBe(one);
    expect(twin.mirror).toBe(!one.mirror);
  });
});

describe("bakeCharacterCape", () => {
  it("draws the cape, then cuts out what lies over it, inside one frame", () => {
    const recorder = new Recorder();
    bakeCharacterCape(recorder, 100, 100, DERVISH.bounds, PX, DERVISH, 12, "hang", TONES);
    const fills = recorder.calls.filter((call) => call.startsWith("fill"));
    const drawn = fills.findLastIndex((call) => !call.endsWith("erase"));
    // Cuts after the last drawn fill: the hole goes through the whole cape.
    expect(drawn).toBeLessThan(fills.length - 1);
    expect(fills.slice(drawn + 1).every((call) => call.endsWith("erase"))).toBe(true);
    // And the canvas is back to drawing over what it holds.
    expect(recorder.globalCompositeOperation).toBe("source-over");
  });

  it("cuts nothing out of a cape the scene lays under the figure", () => {
    const recorder = new Recorder();
    bakeCharacterCape(recorder, 100, 100, DERVISH.bounds, PX, DERVISH, 4, "hang", TONES);
    expect(recorder.calls.some((call) => call.endsWith("erase"))).toBe(false);
  });

  it("mirrors a bucket facing left of the screen about the feet", () => {
    const recorder = new Recorder();
    bakeCharacterCape(recorder, 100, 100, DERVISH.bounds, PX, DERVISH, 8, "hang", TONES);
    expect(recorder.calls.slice(0, 4)).toEqual([
      "save",
      "translate 100 0",
      "scale -1 1",
      "translate -100 0",
    ]);
  });
});

describe("characterLyingFrame", () => {
  it("holds the figure lying at every baked heading, its middle at the frame's centre", () => {
    const frame = characterLyingFrame(DERVISH, STACK_BAKED_HEADINGS, "average", PX);
    expect(frame.width).toBe(2 * frame.feetX);
    expect(frame.height).toBe(2 * frame.feetY);
    // Lying across the screen: wider than tall, and wider than standing.
    expect(frame.width).toBeGreaterThan(frame.height);
    expect(frame.width).toBeGreaterThan(DERVISH.bounds.width);
  });
});

/** A bake's calls without its colours: the shapes it draws. */
const shapes = (calls: readonly string[]): string[] =>
  calls.filter((call) => !call.startsWith("fill") && !call.startsWith("stop"));

describe("the Dervish's costume cape (#4919, Q307)", () => {
  it("draws with no cosmetic cape worn, and a worn one recolours the same shape", () => {
    const bare = new Recorder();
    bakeCharacterCape(
      bare,
      100,
      100,
      DERVISH.bounds,
      PX,
      DERVISH,
      4,
      "hang",
      characterTones(DERVISH, 0x59c2ff),
    );
    const worn = new Recorder();
    bakeCharacterCape(
      worn,
      100,
      100,
      DERVISH.bounds,
      PX,
      DERVISH,
      4,
      "hang",
      characterTones(DERVISH, 0x203040),
    );
    expect(bare.calls.some((call) => call.startsWith("fill"))).toBe(true);
    expect(shapes(worn.calls)).toEqual(shapes(bare.calls));
    expect(worn.calls).not.toEqual(bare.calls);
  });
});

describe("hangsCharacterCape (#5089)", () => {
  it("hangs the Dervish's costume cape always, every other definition's only while one is worn", () => {
    expect(hangsCharacterCape(DERVISH, false)).toBe(true);
    expect(hangsCharacterCape(DERVISH, true)).toBe(true);
    for (const definition of Object.values(CHARACTER_DEFINITIONS)) {
      if (definition !== DERVISH) {
        expect([definition.id, hangsCharacterCape(definition, false)]).toEqual([
          definition.id,
          false,
        ]);
        expect([definition.id, hangsCharacterCape(definition, true)]).toEqual([
          definition.id,
          true,
        ]);
      }
    }
  });
});

describe("characterTones (#4919)", () => {
  it("keeps the definition's own accent with no secondary", () => {
    expect(characterTones(DERVISH, 0x59c2ff)).toEqual(TONES);
  });

  it("lays a secondary's accent over the definition's, and only that tone", () => {
    const tones = characterTones(DERVISH, 0x59c2ff, 0x40d0b8);
    expect(tones).toEqual({ ...TONES, accent: "#40d0b8" });
    const own = new Recorder();
    bakeCharacterBody(own, 100, 100, PX, DERVISH, 4, "stand", TONES);
    const marked = new Recorder();
    bakeCharacterBody(marked, 100, 100, PX, DERVISH, 4, "stand", tones);
    // The hem band and the sash change colour; the figure keeps its shape.
    expect(shapes(marked.calls)).toEqual(shapes(own.calls));
    expect(marked.calls).not.toEqual(own.calls);
  });
});

describe("characterGrip (#4919)", () => {
  /**
   * The Dervish with a dot at each grip anchor, drawn in every view where
   * that anchor rests: `assemble` carries it wherever the pose moves it.
   */
  const probed = (anchor: AnchorId): CharacterDefinition => {
    const rest = posedAnchors(DERVISH.attachments, {});
    const at = rest.get(anchor) ?? { x: 0, y: 0, z: 0 };
    return {
      ...DERVISH,
      components: [
        ...DERVISH.components,
        {
          id: "probe",
          slot: "decoration",
          geometry: Object.fromEntries(
            RIG_VIEWS.map((view) => {
              const p = project(turned(at, rigHeading(view)));
              return [
                view,
                [{ id: "dot", path: discPath(p.x, p.y, 0.01), depth: 0, normal: "flat" }],
              ];
            }),
          ),
          material: DERVISH.components[0]?.material ?? "",
          anchor,
          depth: 0,
          layer: "weapon",
        },
      ],
    };
  };

  it("is each hand's anchor as the figure draws it, in all 16 headings and every pose, mirrored ones too", () => {
    for (const [hand, anchor] of [
      ["r", "weapon-grip"],
      ["l", "offhand-grip"],
    ] as const) {
      const definition = probed(anchor);
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
        for (const pose of STACK_POSES) {
          const { body, mirror } = characterLayers(definition, bucket, pose, "hang");
          const dot = body.find((g) => g.id === "probe")?.shapes[0]?.path ?? [];
          const xs = dot.flatMap((c) => (c.op === "close" ? [] : [c.x]));
          const ys = dot.flatMap((c) => (c.op === "close" ? [] : [c.y]));
          const x = (Math.min(...xs) + Math.max(...xs)) / 2;
          const y = (Math.min(...ys) + Math.max(...ys)) / 2;
          const grip = characterGrip(DERVISH, bucket, pose, hand);
          expect(grip.dx, `${hand} ${String(bucket)} ${pose}`).toBeCloseTo(mirror ? -x : x, 6);
          expect(grip.dy, `${hand} ${String(bucket)} ${pose}`).toBeCloseTo(-y, 6);
        }
      }
    }
  });

  it("mirrors across the screen with the frame: b and 8 - b hold at mirrored grips", () => {
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      if (bucket === 4 || bucket === 12) continue;
      const other = (8 - bucket + STACK_HEADINGS) % STACK_HEADINGS;
      const one = characterGrip(DERVISH, bucket, "stand", "r");
      const mirrored = characterGrip(DERVISH, other, "stand", "r");
      expect(mirrored.dx).toBeCloseTo(-one.dx, 9);
      expect(mirrored.dy).toBeCloseTo(one.dy, 9);
      expect(mirrored.front).toBe(one.front);
    }
  });

  it("holds the near hand's grip over the figure facing the camera, under it facing away", () => {
    expect(characterGrip(DERVISH, 4, "stand", "r").front).toBe(true);
    expect(characterGrip(DERVISH, 12, "stand", "r").front).toBe(false);
  });

  it("is kept: a second ask allocates nothing new", () => {
    expect(characterGrip(DERVISH, 3, "cast", "l")).toBe(characterGrip(DERVISH, 3, "cast", "l"));
  });

  it("holds a sword and shield, or a bow, at the grips in every heading, no scythe baked", () => {
    for (const [weaponId, offhandId] of [
      ["sword", "shield"],
      ["longbow", undefined],
    ] as const) {
      const holder = { profession: "dervish" as const, weaponId, offhandId };
      expect(weaponDrawing(holder, CHARACTER_DEFINITIONS)).toBe("mark");
      const baked = unarmedCharacter(DERVISH);
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
        const { body } = characterLayers(baked, bucket, "stand", "hang");
        expect(body.some((g) => g.id === "scythe")).toBe(false);
        const sprites = heldSprites(
          HELD_ITEMS,
          {
            weaponId,
            offhandId,
            physique: heldPhysique(AVERAGE_BODY),
            facing: bucketFacing(bucket),
            casting: false,
          },
          REST_FRAME,
        );
        expect(sprites.map((sprite) => sprite.item)).toEqual(
          offhandId === undefined ? [weaponId] : [weaponId, offhandId],
        );
        for (const sprite of heldAtGrips(sprites, DERVISH, bucket, "stand")) {
          expect(sprite).toMatchObject(characterGrip(DERVISH, bucket, "stand", sprite.hand));
        }
      }
    }
  });
});

describe("the Dervish's hem (#5034)", () => {
  /**
   * The widest the stacker's slices reached either side of the feet
   * facing the camera, standing without a cape, in body radii: a legacy
   * robe's, wider than the legacy Warrior's plate (0.86). Measured
   * before #5194 deleted the slices.
   */
  const LEGACY_HALF_WIDTH = 0.8934;

  it("reads no wider on screen at heading 000 than the legacy Warrior's plate or a legacy robe", () => {
    // Bucket 4 faces the camera: the Dervish's h000, not mirrored.
    const bucket = 4;
    expect(characterView(DERVISH, bucket)).toEqual({ direction: "h000", mirrored: false });
    // A character unit is a body radius, already projected: the slices' scale.
    const { body } = characterLayers(DERVISH, bucket, "stand", "hang");
    const robe = groupsBounds(body.filter((g) => g.id === "robe"));
    expect(Math.max(-robe.minX, robe.maxX)).toBeLessThanOrEqual(LEGACY_HALF_WIDTH);
  });
});

describe("the Monk (#5066)", () => {
  it("bakes unarmed with neither its wand nor its focus, its sash and beads still on", () => {
    const ids = (definition: CharacterDefinition): string[] =>
      definition.components.map((c) => c.id);
    expect(ids(MONK)).toEqual(expect.arrayContaining(["wand", "focus", "sash", "beads"]));
    const baked = ids(unarmedCharacter(MONK));
    expect(baked).not.toContain("wand");
    expect(baked).not.toContain("focus");
    expect(baked).toEqual(expect.arrayContaining(["sash", "sash-ends", "beads"]));
  });

  it("holds its wand and focus inside its frame in every standing pose and heading", () => {
    // A character unit is `PX` px in the bake; the frame reaches `feetY`
    // above the feet, the rest below, and `feetX` either side.
    const { width, height, feetX, feetY } = MONK.bounds;
    for (const { id: pose } of MONK.poses.filter((p) => p.id !== "lying")) {
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
        const { body } = characterLayers(MONK, bucket, pose, "hang");
        const held = body.filter((g) => g.id === "wand" || g.id === "focus");
        expect(held.map((g) => g.id).sort(), `${pose} ${String(bucket)}`).toEqual([
          "focus",
          "wand",
        ]);
        const b = groupsBounds(body);
        const where = `${pose} ${String(bucket)}`;
        expect(b.minX * PX, where).toBeGreaterThanOrEqual(-feetX);
        expect(b.maxX * PX, where).toBeLessThanOrEqual(width - feetX);
        expect(b.maxY * PX, where).toBeLessThanOrEqual(feetY);
        expect(b.minY * PX, where).toBeGreaterThanOrEqual(feetY - height);
      }
    }
  });

  it("shows its team from the front, on the bodice's facing and the sleeves' linings, the facing never from behind (#5092)", () => {
    const team = (view: string): string[] =>
      assemble(MONK, view, "stand")
        .flatMap((g) => g.shapes)
        .filter((s) => s.fill?.tone === "team")
        .map((s) => s.id);
    expect(team("h000")).toEqual(expect.arrayContaining(["wrap", "sleeve-lining"]));
    const behind = assemble(MONK, "h180", "stand").flatMap((g) => g.shapes);
    expect(behind.map((s) => s.id)).not.toContain("wrap");
    // The Dervish shares the wide sleeve, never its lining.
    const dervish = DERVISH.components.flatMap((c) => Object.values(c.geometry).flat());
    expect(dervish.map((s) => s.id)).toContain("sleeve");
    expect(dervish.map((s) => s.id)).not.toContain("sleeve-lining");
  });
});

describe("the Necromancer (#5083)", () => {
  it("bakes unarmed with neither its wand nor its focus, its belt and spiked shoulders still on", () => {
    const ids = (definition: CharacterDefinition): string[] =>
      definition.components.map((c) => c.id);
    expect(ids(NECROMANCER)).toEqual(
      expect.arrayContaining(["wand", "focus", "belt", "arm-r", "arm-l"]),
    );
    const baked = unarmedCharacter(NECROMANCER).components;
    expect(baked.map((c) => c.id)).not.toContain("wand");
    expect(baked.map((c) => c.id)).not.toContain("focus");
    expect(baked.map((c) => c.id)).toEqual(expect.arrayContaining(["belt", "arm-r", "arm-l"]));
    const shapes = baked
      .filter((c) => c.id === "arm-r")
      .flatMap((c) => Object.values(c.geometry).flat());
    expect(shapes.map((s) => s.id)).toEqual(expect.arrayContaining(["spike-out", "spike-mid"]));
  });

  it("holds its wand, focus and shoulder spikes inside its frame in every standing pose and heading", () => {
    const { width, height, feetX, feetY } = NECROMANCER.bounds;
    for (const { id: pose } of NECROMANCER.poses.filter((p) => p.id !== "lying")) {
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
        const { body } = characterLayers(NECROMANCER, bucket, pose, "hang");
        const where = `${pose} ${String(bucket)}`;
        const held = body.filter((g) => g.id === "wand" || g.id === "focus");
        expect(held.map((g) => g.id).sort(), where).toEqual(["focus", "wand"]);
        const b = groupsBounds(body);
        expect(b.minX * PX, where).toBeGreaterThanOrEqual(-feetX);
        expect(b.maxX * PX, where).toBeLessThanOrEqual(width - feetX);
        expect(b.maxY * PX, where).toBeLessThanOrEqual(feetY);
        expect(b.minY * PX, where).toBeGreaterThanOrEqual(feetY - height);
      }
    }
  });
});

describe("a worn cape's trim and emblem (#5121)", () => {
  /** An emblem of two blocks, the left in magenta, the right in cyan. */
  const pixels = Array.from({ length: EMBLEM_GRID * EMBLEM_GRID }, (_, i) => {
    const column = i % EMBLEM_GRID;
    return column < 4 ? 1 : column >= EMBLEM_GRID - 4 ? 2 : 0;
  });
  const EMBLEM: CapeEmblem = {
    emblem: packEmblem(pixels),
    palette: [0xff00ff, 0x00ffff],
    frame: undefined,
  };
  const LEFT = "#ff00ff";
  const RIGHT = "#00ffff";

  const baked = (bucket: number, emblem: CapeEmblem = EMBLEM): Recorder => {
    const recorder = new Recorder();
    bakeCharacterCape(
      recorder,
      100,
      100,
      WARRIOR.bounds,
      PX,
      WARRIOR,
      bucket,
      "hang",
      TONES,
      emblem,
    );
    return recorder;
  };
  const fills = (recorder: Recorder, colour: string): number =>
    recorder.calls.filter((call) => call.startsWith(`fill ${colour} `)).length;
  /** Where the first quad filled in `colour` starts across the canvas. */
  const startX = (recorder: Recorder, colour: string): number => {
    const at = recorder.calls.findIndex((call) => call.startsWith(`fill ${colour} `));
    const move = recorder.calls.slice(0, at).findLast((call) => call.startsWith("M "));
    return Number(move?.split(" ")[1]);
  };

  it("hems the cape with its trim tone from the front, the side and behind", () => {
    for (const view of ["h000", "h090", "h180"]) {
      const shapes = assemble(WARRIOR, view, "stand").flatMap((group) => group.shapes);
      expect(shapes.find((shape) => shape.id === "cape-trim")?.fill?.tone).toBe("trim");
    }
    expect(characterTones(WARRIOR, 0x203040, undefined, 0xc0a060).trim).toBe("#c0a060");
  });

  it("paints the emblem on the back facing away, never facing the camera or side on", () => {
    expect(fills(baked(12), LEFT)).toBeGreaterThan(0);
    expect(fills(baked(12), RIGHT)).toBeGreaterThan(0);
    for (const bucket of [0, 2, 4, 6, 8]) {
      expect(fills(baked(bucket), LEFT)).toBe(0);
    }
  });

  it("never draws the field it lays the emblem on", () => {
    for (const view of RIG_VIEWS) {
      const { cape } = characterLayers(WARRIOR, RIG_VIEWS.indexOf(view) + 4, "stand", "hang");
      expect(cape.flatMap((group) => group.shapes).some((s) => s.id === "emblem-field")).toBe(
        false,
      );
    }
  });

  it("reads the emblem left to right on a mirrored back as on an unmirrored one", () => {
    // 10 is drawn mirrored, 14 is its twin unmirrored, 12 faces straight away.
    for (const bucket of [10, 12, 14]) {
      const recorder = baked(bucket);
      expect(startX(recorder, LEFT)).toBeLessThan(startX(recorder, RIGHT));
    }
  });

  it("frames the emblem in the frame's colour, four sides and, with studs, four corners", () => {
    const frame = (studs: boolean): CapeEmblem => ({
      ...EMBLEM,
      frame: { colour: 0x00ff00, studs },
    });
    expect(fills(baked(12, frame(false)), "#00ff00")).toBe(4);
    expect(fills(baked(12, frame(true)), "#00ff00")).toBe(8);
    expect(fills(baked(4, frame(true)), "#00ff00")).toBe(0);
  });
});

describe("the Mesmer (#5088)", () => {
  it("bakes unarmed with neither its wand nor its focus, its mask and collar still on", () => {
    const ids = (definition: CharacterDefinition): string[] =>
      definition.components.map((c) => c.id);
    expect(ids(MESMER)).toEqual(expect.arrayContaining(["wand", "focus", "mask", "collar"]));
    const baked = ids(unarmedCharacter(MESMER));
    expect(baked).not.toContain("wand");
    expect(baked).not.toContain("focus");
    expect(baked).toEqual(expect.arrayContaining(["mask", "collar"]));
  });

  it("holds its wand, focus, collar and coat tails inside its frame in every standing pose and heading", () => {
    const { width, height, feetX, feetY } = MESMER.bounds;
    for (const { id: pose } of MESMER.poses.filter((p) => p.id !== "lying")) {
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
        const { body } = characterLayers(MESMER, bucket, pose, "hang");
        const where = `${pose} ${String(bucket)}`;
        const held = body.filter((g) => g.id === "wand" || g.id === "focus");
        expect(held.map((g) => g.id).sort(), where).toEqual(["focus", "wand"]);
        const b = groupsBounds(body);
        expect(b.minX * PX, where).toBeGreaterThanOrEqual(-feetX);
        expect(b.maxX * PX, where).toBeLessThanOrEqual(width - feetX);
        expect(b.maxY * PX, where).toBeLessThanOrEqual(feetY);
        expect(b.minY * PX, where).toBeGreaterThanOrEqual(feetY - height);
      }
    }
  });
});

describe("characterCapeFrame (#5088)", () => {
  const EMBLEM: CapeEmblem = {
    emblem: packEmblem(Array.from({ length: EMBLEM_GRID * EMBLEM_GRID }, () => 1)),
    palette: [0xff00ff],
    frame: { colour: 0xffd700, studs: true },
  };
  /** A frame nothing a cape draws reaches the edge of. */
  const OPEN = { width: 400, height: 400, feetX: 200, feetY: 200 };
  const BUCKETS = [...STACK_BAKED_HEADINGS, ...STACK_EMBLEM_HEADINGS];
  const caped = [...Object.values(CHARACTER_DEFINITIONS)].filter((d) =>
    hangsCharacterCape(d, true),
  );

  /** A box, px: what a path covers, or what a clip lets through. */
  interface Box {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  }

  /**
   * How far from the feet, px, what `recorder` painted reaches: every
   * path filled or stroked, a stroke's half width round it, mirrored
   * where the bake mirrors and cut to the clip it paints in. What it
   * erases, or paints at no alpha, is no part of it.
   */
  const painted = (recorder: Recorder, feetX: number, feetY: number): Box => {
    const OPEN_BOX: Box = { minX: -Infinity, minY: -Infinity, maxX: Infinity, maxY: Infinity };
    let a = 1;
    let b = 0;
    let clip = OPEN_BOX;
    const saved: [number, number, Box][] = [];
    let points: [number, number][] = [];
    const reach: Box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    const pathBox = (margin: number): Box => ({
      minX: Math.max(clip.minX, Math.min(...points.map(([x]) => x)) - margin),
      maxX: Math.min(clip.maxX, Math.max(...points.map(([x]) => x)) + margin),
      minY: Math.max(clip.minY, Math.min(...points.map(([, y]) => y)) - margin),
      maxY: Math.min(clip.maxY, Math.max(...points.map(([, y]) => y)) + margin),
    });
    const take = (margin: number): void => {
      const box = pathBox(margin);
      reach.minX = Math.min(reach.minX, box.minX - feetX);
      reach.maxX = Math.max(reach.maxX, box.maxX - feetX);
      reach.minY = Math.min(reach.minY, box.minY - feetY);
      reach.maxY = Math.max(reach.maxY, box.maxY - feetY);
    };
    for (const call of recorder.calls) {
      const [op = "", ...rest] = call.split(" ");
      const values = rest.map(Number);
      const alpha = values.at(-1) ?? 0;
      if (op === "begin") points = [];
      else if (op === "save") saved.push([a, b, clip]);
      else if (op === "restore") [a, b, clip] = saved.pop() ?? [1, 0, OPEN_BOX];
      else if (op === "translate") b += a * (values[0] ?? 0);
      else if (op === "scale") a *= values[0] ?? 1;
      else if (op === "clip") clip = pathBox(0);
      else if (op === "rect") {
        const [x = 0, y = 0, w = 0, h = 0] = values;
        points.push([a * x + b, y], [a * (x + w) + b, y + h]);
      } else if (op === "M" || op === "L" || op === "Q" || op === "C") {
        // The curve itself, sampled: its control points pull, they are not drawn.
        const from = points.at(-1) ?? [0, 0];
        const xs = [from[0], ...values.filter((_, i) => i % 2 === 0).map((x) => a * x + b)];
        const ys = [from[1], ...values.filter((_, i) => i % 2 === 1)];
        const steps = op === "M" || op === "L" ? 1 : 32;
        for (let s = 1; s <= steps; s++) {
          const u = s / steps;
          // De Casteljau over the segment's points.
          const x = [...xs];
          const y = [...ys];
          for (let k = x.length - 1; k > 0; k--) {
            for (let i = 0; i < k; i++) {
              x[i] = (1 - u) * (x[i] ?? 0) + u * (x[i + 1] ?? 0);
              y[i] = (1 - u) * (y[i] ?? 0) + u * (y[i + 1] ?? 0);
            }
          }
          points.push([x[0] ?? 0, y[0] ?? 0]);
        }
      } else if (op === "fill" && !call.endsWith(" erase") && alpha > 0) take(0);
      else if (op === "stroke" && alpha > 0) take((values[0] ?? 0) / 2);
    }
    return reach;
  };

  it.each(caped.map((d) => [d.id, d] as const))(
    "%s: the cape's box is smaller than the body's, and holds every cape frame unclipped",
    (_, definition) => {
      const frame = characterCapeFrame(definition, BUCKETS, PX);
      expect(frame.width).toBe(2 * frame.feetX);
      expect(frame.width).toBeLessThan(definition.bounds.width);
      expect(frame.height).toBeLessThan(definition.bounds.height);
      for (const bucket of BUCKETS) {
        for (const state of CAPE_STATES) {
          const recorder = new Recorder();
          const tones = characterTones(definition, 0x203040, undefined, 0xc0c0c0);
          bakeCharacterCape(recorder, 200, 200, OPEN, PX, definition, bucket, state, tones, EMBLEM);
          const reach = painted(recorder, 200, 200);
          const where = `${String(bucket)} ${state}`;
          expect(reach.minX, where).toBeGreaterThanOrEqual(-frame.feetX);
          expect(reach.maxX, where).toBeLessThanOrEqual(frame.width - frame.feetX);
          expect(reach.minY, where).toBeGreaterThanOrEqual(-frame.feetY);
          expect(reach.maxY, where).toBeLessThanOrEqual(frame.height - frame.feetY);
        }
      }
    },
  );
});

describe("the Elementalist (#5156)", () => {
  it("bakes unarmed with neither its wand nor its focus, its floating eye still on", () => {
    const ids = (definition: CharacterDefinition): string[] =>
      definition.components.map((c) => c.id);
    expect(ids(ELEMENTALIST)).toEqual(expect.arrayContaining(["wand", "focus", "eye", "skirt"]));
    const baked = ids(unarmedCharacter(ELEMENTALIST));
    expect(baked).not.toContain("wand");
    expect(baked).not.toContain("focus");
    expect(baked).toEqual(expect.arrayContaining(["eye", "skirt"]));
  });

  it("holds its wand, focus, eye and robe panels inside its frame in every standing pose and heading", () => {
    const { width, height, feetX, feetY } = ELEMENTALIST.bounds;
    for (const { id: pose } of ELEMENTALIST.poses.filter((p) => p.id !== "lying")) {
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
        const { body } = characterLayers(ELEMENTALIST, bucket, pose, "hang");
        const where = `${pose} ${String(bucket)}`;
        const ids = body.map((g) => g.id);
        expect(ids, where).toEqual(expect.arrayContaining(["wand", "focus", "eye", "skirt"]));
        const b = groupsBounds(body);
        expect(b.minX * PX, where).toBeGreaterThanOrEqual(-feetX);
        expect(b.maxX * PX, where).toBeLessThanOrEqual(width - feetX);
        expect(b.maxY * PX, where).toBeLessThanOrEqual(feetY);
        expect(b.minY * PX, where).toBeGreaterThanOrEqual(feetY - height);
      }
    }
  });

  it("floats its eye clear of the head, a pixel or more above it, at every standing heading", () => {
    for (const { id: pose } of ELEMENTALIST.poses.filter((p) => p.id !== "lying")) {
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
        const { body } = characterLayers(ELEMENTALIST, bucket, pose, "hang");
        const eye = groupsBounds(body.filter((g) => g.id === "eye"));
        const head = groupsBounds(body.filter((g) => g.id === "head"));
        // Up is +y: the eye's lowest point clears the hair's highest.
        expect((eye.minY - head.maxY) * PX, `${pose} ${String(bucket)}`).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("lays its eye just off the head when lying, not where the head stood", () => {
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      const { body } = characterLayers(ELEMENTALIST, bucket, "lying", "hang");
      const eye = groupsBounds(body.filter((g) => g.id === "eye"));
      const head = groupsBounds(body.filter((g) => g.id === "head"));
      const where = String(bucket);
      // Clear of the head, by no more than the head is wide.
      const apart = Math.max(
        head.minX - eye.maxX,
        eye.minX - head.maxX,
        head.minY - eye.maxY,
        eye.minY - head.maxY,
      );
      expect(apart * PX, where).toBeGreaterThan(0);
      expect(apart, where).toBeLessThanOrEqual(head.maxX - head.minX);
    }
  });
});

describe("the Assassin (#5171)", () => {
  it("bakes unarmed with neither of its daggers, its mask and cowl still on", () => {
    const ids = (definition: CharacterDefinition): string[] =>
      definition.components.map((c) => c.id);
    expect(ids(ASSASSIN)).toEqual(
      expect.arrayContaining(["dagger", "dagger-off", "mask", "cowl", "torso"]),
    );
    const baked = ids(unarmedCharacter(ASSASSIN));
    expect(baked).not.toContain("dagger");
    expect(baked).not.toContain("dagger-off");
    expect(baked).toEqual(expect.arrayContaining(["mask", "cowl", "torso"]));
  });

  it("holds both daggers, its mask and its guise inside its frame in every pose and heading", () => {
    const { width, height, feetX, feetY } = ASSASSIN.bounds;
    for (const { id: pose } of ASSASSIN.poses.filter((p) => p.id !== "lying")) {
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
        const { body } = characterLayers(ASSASSIN, bucket, pose, "hang");
        const where = `${pose} ${String(bucket)}`;
        const held = body.filter((g) => g.id === "dagger" || g.id === "dagger-off");
        expect(held.map((g) => g.id).sort(), where).toEqual(["dagger", "dagger-off"]);
        expect(
          body.map((g) => g.id),
          where,
        ).toContain("torso");
        const b = groupsBounds(body);
        expect(b.minX * PX, where).toBeGreaterThanOrEqual(-feetX);
        expect(b.maxX * PX, where).toBeLessThanOrEqual(width - feetX);
        expect(b.maxY * PX, where).toBeLessThanOrEqual(feetY);
        expect(b.minY * PX, where).toBeGreaterThanOrEqual(feetY - height);
      }
    }
  });

  it("keeps both daggers when lying, neither one lost", () => {
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      const { body } = characterLayers(ASSASSIN, bucket, "lying", "hang");
      const held = body.filter((g) => g.id === "dagger" || g.id === "dagger-off");
      expect(held.map((g) => g.id).sort(), String(bucket)).toEqual(["dagger", "dagger-off"]);
    }
  });
});

describe("the Ritualist (#5176)", () => {
  it("bakes unarmed with neither its wand nor its focus, its headwrap and bangles still on", () => {
    const ids = (definition: CharacterDefinition): string[] =>
      definition.components.map((c) => c.id);
    // The bangles are the arms' own rings, not a part of their own.
    const bangles = (definition: CharacterDefinition): string[] =>
      definition.components
        .filter((c) => c.slot === "arms")
        .flatMap((c) => Object.values(c.geometry).flat())
        .map((shape) => shape.id)
        .filter((id) => id.startsWith("bangle-"));
    expect(ids(RITUALIST)).toEqual(expect.arrayContaining(["wand", "focus", "headwrap"]));
    expect(bangles(RITUALIST)).toHaveLength(6);
    const unarmed = unarmedCharacter(RITUALIST);
    expect(ids(unarmed)).not.toContain("wand");
    expect(ids(unarmed)).not.toContain("focus");
    expect(ids(unarmed)).toContain("headwrap");
    expect(bangles(unarmed)).toEqual(bangles(RITUALIST));
  });

  it("holds its wand, focus, headwrap and bangles inside its frame in every standing pose and heading", () => {
    const { width, height, feetX, feetY } = RITUALIST.bounds;
    for (const { id: pose } of RITUALIST.poses.filter((p) => p.id !== "lying")) {
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
        const { body } = characterLayers(RITUALIST, bucket, pose, "hang");
        const where = `${pose} ${String(bucket)}`;
        expect(
          body.map((g) => g.id),
          where,
        ).toEqual(expect.arrayContaining(["wand", "focus", "headwrap"]));
        expect(
          body.flatMap((g) => g.shapes.map((shape) => shape.id)),
          where,
        ).toEqual(expect.arrayContaining(["bangle-0", "bangle-1", "bangle-2"]));
        const b = groupsBounds(body);
        expect(b.minX * PX, where).toBeGreaterThanOrEqual(-feetX);
        expect(b.maxX * PX, where).toBeLessThanOrEqual(width - feetX);
        expect(b.maxY * PX, where).toBeLessThanOrEqual(feetY);
        expect(b.minY * PX, where).toBeGreaterThanOrEqual(feetY - height);
      }
    }
  });

  it("keeps its headwrap on, and its wand and focus by its hands, when lying", () => {
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      const { body } = characterLayers(RITUALIST, bucket, "lying", "hang");
      expect(
        body.map((g) => g.id),
        String(bucket),
      ).toEqual(expect.arrayContaining(["wand", "focus", "headwrap"]));
    }
  });
});

describe("the Paragon (#5178)", () => {
  it("bakes unarmed with neither its spear nor its shield, its crest still on", () => {
    const ids = (definition: CharacterDefinition): string[] =>
      definition.components.map((c) => c.id);
    expect(ids(PARAGON)).toEqual(expect.arrayContaining(["spear", "shield", "crest"]));
    const unarmed = unarmedCharacter(PARAGON);
    expect(ids(unarmed)).not.toContain("spear");
    expect(ids(unarmed)).not.toContain("shield");
    expect(ids(unarmed)).toContain("crest");
  });

  it("holds its spear, shield and crest inside its frame in every standing pose and heading", () => {
    const { width, height, feetX, feetY } = PARAGON.bounds;
    for (const { id: pose } of PARAGON.poses.filter((p) => p.id !== "lying")) {
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
        const { body } = characterLayers(PARAGON, bucket, pose, "hang");
        const where = `${pose} ${String(bucket)}`;
        expect(
          body.map((g) => g.id),
          where,
        ).toEqual(expect.arrayContaining(["spear", "shield", "crest"]));
        const b = groupsBounds(body);
        expect(b.minX * PX, where).toBeGreaterThanOrEqual(-feetX);
        expect(b.maxX * PX, where).toBeLessThanOrEqual(width - feetX);
        expect(b.maxY * PX, where).toBeLessThanOrEqual(feetY);
        expect(b.minY * PX, where).toBeGreaterThanOrEqual(feetY - height);
      }
    }
  });

  it("keeps its crest on, and its spear and shield by its body, when lying", () => {
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      const { body } = characterLayers(PARAGON, bucket, "lying", "hang");
      expect(
        body.map((g) => g.id),
        String(bucket),
      ).toEqual(expect.arrayContaining(["spear", "shield", "crest"]));
    }
  });
});

describe("the Guild Lord's figure (#5192)", () => {
  it("holds its sword, crest and swinging cape inside its frame in its 8 headings as it stands and walks", () => {
    const { width, height, feetX, feetY } = GUILD_LORD.bounds;
    const walk = [
      ["stand", "hang"],
      ["contact-a", "swing-left"],
      ["contact-b", "swing-right"],
    ] as const;
    for (const [pose, state] of walk) {
      // A creature turns in 8 headings: every other one of a body's 16.
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 2) {
        const { body, cape, over } = characterLayers(GUILD_LORD, bucket, pose, state);
        const where = `${pose} ${String(bucket)}`;
        expect(
          [...body, ...over].map((g) => g.id),
          where,
        ).toEqual(expect.arrayContaining(["sword", "crest"]));
        expect(cape.length, where).toBeGreaterThan(0);
        const b = groupsBounds([...body, ...cape, ...over]);
        expect(b.minX * PX, where).toBeGreaterThanOrEqual(-feetX);
        expect(b.maxX * PX, where).toBeLessThanOrEqual(width - feetX);
        expect(b.maxY * PX, where).toBeLessThanOrEqual(feetY);
        expect(b.minY * PX, where).toBeGreaterThanOrEqual(feetY - height);
      }
    }
  });
});

describe("the Priest's figure (#5193)", () => {
  it("holds its staff, hood and hem inside its frame in its 8 headings as it stands and walks", () => {
    const { width, height, feetX, feetY } = PRIEST.bounds;
    for (const pose of ["stand", "contact-a", "contact-b"] as const) {
      // A creature turns in 8 headings: every other one of a body's 16.
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 2) {
        const { body, cape, over } = characterLayers(PRIEST, bucket, pose, "hang");
        const where = `${pose} ${String(bucket)}`;
        expect(
          [...body, ...over].map((g) => g.id),
          where,
        ).toEqual(expect.arrayContaining(["staff", "hood"]));
        const b = groupsBounds([...body, ...cape, ...over]);
        expect(b.minX * PX, where).toBeGreaterThanOrEqual(-feetX);
        expect(b.maxX * PX, where).toBeLessThanOrEqual(width - feetX);
        expect(b.maxY * PX, where).toBeLessThanOrEqual(feetY);
        expect(b.minY * PX, where).toBeGreaterThanOrEqual(feetY - height);
      }
    }
  });
});

describe("the Ghostly Hero's figure (#5194)", () => {
  it("holds its axe and helm inside its frame in its 8 headings as it stands and walks", () => {
    const { width, height, feetX, feetY } = GHOSTLY_HERO.bounds;
    for (const pose of ["stand", "contact-a", "contact-b"] as const) {
      // A creature turns in 8 headings: every other one of a body's 16.
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 2) {
        const { body, cape, over } = characterLayers(GHOSTLY_HERO, bucket, pose, "hang");
        const where = `${pose} ${String(bucket)}`;
        expect(
          [...body, ...over].map((g) => g.id),
          where,
        ).toEqual(expect.arrayContaining(["axe", "helm"]));
        expect(cape, where).toEqual([]);
        const b = groupsBounds([...body, ...cape, ...over]);
        expect(b.minX * PX, where).toBeGreaterThanOrEqual(-feetX);
        expect(b.maxX * PX, where).toBeLessThanOrEqual(width - feetX);
        expect(b.maxY * PX, where).toBeLessThanOrEqual(feetY);
        expect(b.minY * PX, where).toBeGreaterThanOrEqual(feetY - height);
      }
    }
  });
});

describe("bakeCharacterCreature's alpha (#5194)", () => {
  const bake = (definition: CharacterDefinition): string[] => {
    const recorder = new Recorder();
    bakeCharacterCreature(
      recorder,
      40,
      60,
      PX,
      definition,
      4,
      "stand",
      "hang",
      creatureTones(definition),
    );
    return recorder.calls;
  };

  it("draws the ghost opaque, then keeps 0.75 of every pixel in its frame, outline and all", () => {
    const calls = bake(GHOSTLY_HERO);
    const keeps = calls.filter((call) => call.endsWith(" keep"));
    expect(keeps).toEqual([`fill #000000 ${String(GHOST_ALPHA)} keep`]);
    // The last thing drawn, over the frame's whole box and clipped to it.
    const { width, height, feetX, feetY } = GHOSTLY_HERO.bounds;
    const box = `rect ${[40 - feetX, 60 - feetY, width, height].join(" ")}`;
    const at = calls.lastIndexOf(keeps[0] ?? "");
    expect(calls.slice(at - 4, at + 1)).toEqual([box, "clip", "begin", box, keeps[0]]);
    expect(
      calls.slice(at + 1).every((call) => !call.startsWith("fill") && !call.startsWith("stroke")),
    ).toBe(true);
    // Everything before it is drawn at full strength: the parts never double up.
    expect(calls.slice(0, at).some((call) => /^(fill|stroke) .* 0\.75$/.test(call))).toBe(false);
  });

  it("lays an opaque creature down as drawn", () => {
    expect(bake(GUARD).some((call) => call.endsWith(" keep"))).toBe(false);
  });
});
