import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  CREATURE_LOOKS,
  IMPLEMENTED_SKILLS,
  vec2,
  type CreatureLook,
  type CreatureTemplate,
} from "@vibewars/game-core";

import { FLAT_STRUCTURE, type MapStructure } from "./arena-snapshot.js";
import { elevationOf } from "./render-order.js";
import {
  isSpellShot,
  MatchClock,
  SHOT_FADE_SECONDS,
  SHOT_GLOW,
  shotFadeAlpha,
  projectileHeading,
  projectileLayer,
  projectilePosition,
  projectileCore,
  projectileTrail,
  SHOT_TRAIL_REACH,
  SPRITE_HEAD,
  SPRITE_TAIL,
  CREATURE_SPRITE,
  PROJECTILE_SPRITES,
  projectileSprite,
  SHOOTING_LOOKS,
  SKILL_SPRITE,
  type RenderableProjectile,
} from "./projectiles.js";
import { signatureOf } from "./skill-signatures.js";

/** Every creature template a skill holds, wherever its effects keep it. */
function templatesIn(value: unknown, into: CreatureTemplate[]): CreatureTemplate[] {
  if (Array.isArray(value)) {
    for (const each of value) {
      templatesIn(each, into);
    }
  } else if (typeof value === "object" && value !== null) {
    if (isTemplate(value)) {
      into.push(value);
    }
    for (const field of Object.values(value)) {
      templatesIn(field, into);
    }
  }
  return into;
}

function isTemplate(value: object): value is CreatureTemplate {
  const look: unknown = Reflect.get(value, "look");
  return "attack" in value && CREATURE_LOOKS.some((each: CreatureLook) => each === look);
}

describe("SHOOTING_LOOKS (#5416)", () => {
  const templates = templatesIn(IMPLEMENTED_SKILLS, []);

  it("holds a look exactly when its template's blow is a shot; a spirit with none never swings", () => {
    const striking = templates.filter(({ attack }) => attack !== undefined);
    expect(striking.length).toBeGreaterThan(0);
    for (const template of striking) {
      expect([template.look, SHOOTING_LOOKS.has(template.look)]).toEqual([
        template.look,
        template.attack?.projectileSpeed !== undefined,
      ]);
    }
  });

  it("gives a sprite only to a look that shoots", () => {
    for (const look of CREATURE_LOOKS.filter((each) => CREATURE_SPRITE[each] !== undefined)) {
      expect(SHOOTING_LOOKS.has(look)).toBe(true);
    }
  });
});

describe("projectileSprite", () => {
  it("gives every bow an arrow, the spear a spear, wand and staff a bolt", () => {
    expect(projectileSprite("flatbow", undefined, undefined)).toBe("arrow");
    expect(projectileSprite("shortbow", undefined, undefined)).toBe("arrow");
    expect(projectileSprite("longbow", undefined, undefined)).toBe("arrow");
    expect(projectileSprite("recurve-bow", undefined, undefined)).toBe("arrow");
    expect(projectileSprite("hornbow", undefined, undefined)).toBe("arrow");
    expect(projectileSprite("spear", undefined, undefined)).toBe("spear");
    expect(projectileSprite("wand", undefined, undefined)).toBe("bolt");
    expect(projectileSprite("staff", undefined, undefined)).toBe("bolt");
  });

  it("gives a melee or unknown weapon a bolt rather than throwing", () => {
    expect(projectileSprite("unarmed", undefined, undefined)).toBe("bolt");
    expect(projectileSprite("sword", undefined, undefined)).toBe("bolt");
    expect(projectileSprite("axe", undefined, undefined)).toBe("bolt");
    expect(projectileSprite("hammer", undefined, undefined)).toBe("bolt");
    expect(projectileSprite("daggers", undefined, undefined)).toBe("bolt");
    expect(projectileSprite("scythe", undefined, undefined)).toBe("bolt");
    expect(projectileSprite("trebuchet", undefined, undefined)).toBe("bolt");
  });

  it("gives a flying spell its own sprite, whatever its caster holds (#535, #1176)", () => {
    expect(projectileSprite("spear", "assassin.disrupting-dagger", undefined)).toBe(
      "thrown-dagger",
    );
  });

  it("gives a bone fiend's shot the bone dart, and any other creature its weapon's sprite (#5416)", () => {
    expect(projectileSprite("unarmed", undefined, "bone-fiend")).toBe("bone-dart");
    expect(projectileSprite("unarmed", undefined, "beast")).toBe("bolt");
    expect(projectileSprite("unarmed", undefined, "vampiric-horror")).toBe("bolt");
  });

  it("gives a skill with no row a bolt", () => {
    expect(projectileSprite("staff", "nobody.nothing", undefined)).toBe("bolt");
  });

  it("has a row or a signature shot for every skill that flies, so a new flying spell needs art", () => {
    const flying = IMPLEMENTED_SKILLS.filter((skill) => skill.projectile !== undefined);
    expect(flying.length).toBeGreaterThan(0);
    for (const skill of flying) {
      expect(isSpellShot(skill.id), skill.id).toBe(true);
    }
  });

  it("draws a signature shot instead of a sprite: never both (#5279)", () => {
    for (const skill of IMPLEMENTED_SKILLS) {
      if (signatureOf(skill.id)?.projectile !== undefined) {
        expect(SKILL_SPRITE[skill.id], skill.id).toBeUndefined();
      }
    }
  });

  it("flies every skill that had a sprite before its signature as a spell, and no attack (#5279)", () => {
    for (const id of [
      ...Object.keys(SKILL_SPRITE),
      "elementalist.fireball",
      "elementalist.flare",
      "elementalist.lava-arrows",
      "elementalist.phoenix",
      // Air Magic's four shots lost their lightning-orb sprite to their signatures (#5287).
      "elementalist.lightning-orb",
      "elementalist.shock-arrow",
      "elementalist.lightning-javelin",
      "elementalist.lightning-bolt",
      // Water Magic's three shots lost their ice-shard and water-trident sprites (#5296).
      "elementalist.shard-storm",
      "elementalist.water-trident",
      "elementalist.ice-spear",
      // Earth Magic's four shots lost their ebon-hawk and stone sprites (#5310).
      "elementalist.ebon-hawk",
      "elementalist.stoning",
      "elementalist.glowstone",
      "elementalist.stone-daggers",
      // Spear of Light lost its spear sprite to its signature (#5331).
      "monk.spear-of-light",
      // Deathly Swarm lost its swarm sprite to its cold motes (#5413).
      "necromancer.deathly-swarm",
    ]) {
      expect(isSpellShot(id), id).toBe(true);
    }
    expect(isSpellShot("warrior.power-attack")).toBe(false);
  });

  it("has a file and a team part's file for every sprite (#4055)", () => {
    const icons = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public/icons");
    for (const sprite of PROJECTILE_SPRITES) {
      expect(fs.existsSync(path.join(icons, "projectile", `${sprite}.svg`)), sprite).toBe(true);
      expect(fs.existsSync(path.join(icons, "projectile-team", `${sprite}.svg`)), sprite).toBe(
        true,
      );
    }
  });
});

describe("projectilePosition", () => {
  const shot: RenderableProjectile = {
    id: 1,
    skillId: undefined,
    attackSkillId: undefined,
    sprite: "arrow",
    from: vec2(0, 0),
    to: vec2(100, 50),
    launchedAt: 10,
    flightSeconds: 2,
    fromLayer: 0,
    toLayer: 0,
    colour: 0,
    spell: false,
  };

  it("flies from its release to its aim point over its flight", () => {
    expect(projectilePosition(shot, 10, FLAT_STRUCTURE, [])).toEqual({ x: 0, y: 0 });
    expect(projectilePosition(shot, 11, FLAT_STRUCTURE, [])).toEqual({ x: 50, y: 25 });
    expect(projectilePosition(shot, 12, FLAT_STRUCTURE, [])).toEqual({ x: 100, y: 50 });
  });

  it("is not drawn once it has landed, and waits at its release before", () => {
    expect(projectilePosition(shot, 12.01, FLAT_STRUCTURE, [])).toBeUndefined();
    expect(projectilePosition(shot, 9, FLAT_STRUCTURE, [])).toEqual({ x: 0, y: 0 });
  });

  it("points the way it flies", () => {
    expect(projectileHeading(shot, FLAT_STRUCTURE, [])).toBeCloseTo(Math.atan2(50, 100), 9);
  });
});

describe("shotFadeAlpha (#238)", () => {
  it("fades an ended shot from full to nothing over 120 ms, then lets it go", () => {
    expect(SHOT_FADE_SECONDS).toBe(0.12);
    expect(shotFadeAlpha(0, 0)).toBe(1);
    expect(shotFadeAlpha(0, 0.06)).toBeCloseTo(0.5, 9);
    expect(shotFadeAlpha(0, 0.12)).toBe(0);
    expect(shotFadeAlpha(0, 0.121)).toBeUndefined();
  });
});

describe("MatchClock", () => {
  it("runs on from the server's clock at real time, a little way", () => {
    const clock = new MatchClock();
    clock.observe(5, 100);
    expect(clock.read(100.1)).toBeCloseTo(5.1, 9);
    // Never far past what the server last said.
    expect(clock.read(105)).toBeCloseTo(5.25, 9);
  });

  it("starts again from each new server time, not from each frame", () => {
    const clock = new MatchClock();
    clock.observe(5, 100);
    clock.observe(5, 100.04);
    expect(clock.read(100.05)).toBeCloseTo(5.05, 9);
    clock.observe(5.05, 100.06);
    expect(clock.read(100.06)).toBeCloseTo(5.05, 9);
  });
});

describe("a shot between layers (#2972)", () => {
  const decked: MapStructure = {
    layerCount: 2,
    biome: "hall",
    ascentAct: null,
    bounds: { kind: "rect" },
    ground: 0,
    pits: [],
    tunnels: [],
    dropOffs: [],
    downDecks: [],
    overhangs: [],
    decor: [],
    decks: [
      {
        layer: 1,
        footprint: { kind: "rect", x: 80, y: -50, width: 100, height: 100 },
        look: "platform",
        switched: null,
      },
    ],
    transitions: [],
    water: [],
    zones: [],
  };
  const shot = {
    id: 1,
    skillId: undefined,
    attackSkillId: undefined,
    sprite: "bolt",
    from: vec2(0, 0),
    to: vec2(100, 0),
    fromLayer: 0,
    toLayer: 1,
    launchedAt: 10,
    flightSeconds: 2,
    colour: 0xffffff,
    spell: true,
  } as const;

  it("starts at the shooter's height and rises evenly to the target's", () => {
    const lift = elevationOf(1, 0);
    expect(projectilePosition(shot, 10, decked, [])).toEqual({ x: 0, y: 0 });
    expect(projectilePosition(shot, 11, decked, [])).toEqual({ x: 50, y: -lift / 2 });
    expect(projectilePosition(shot, 12, decked, [])).toEqual({ x: 100, y: -lift });
  });

  it("casts its shadow on the shooter's layer, then on the landing deck (#3292)", () => {
    expect(projectileLayer(shot, 10)).toBe(0);
    expect(projectileLayer(shot, 10.9)).toBe(0);
    expect(projectileLayer(shot, 11)).toBe(1);
    // Where it lands, it is drawn at the deck's height: its shadow lies under it there.
    expect(projectileLayer(shot, 12)).toBe(1);
    expect(projectilePosition(shot, 12, decked, [])?.y).toBe(-elevationOf(1, 0));
  });
});

describe("projectileTrail (#3292)", () => {
  it.each([0, Math.PI / 3, Math.PI, -2])("trails behind a sprite flying at %s rad", (heading) => {
    for (const sprite of PROJECTILE_SPRITES) {
      const head = SPRITE_HEAD[sprite].radius;
      const trail = projectileTrail(sprite, heading, 1);
      expect(trail.length).toBeGreaterThanOrEqual(3);
      expect(trail.length).toBeLessThanOrEqual(4);
      const ahead = { x: Math.cos(heading), y: Math.sin(heading) };
      let last = SPRITE_TAIL;
      for (const dot of trail) {
        const along = dot.offset.x * ahead.x + dot.offset.y * ahead.y;
        const across = dot.offset.x * ahead.y - dot.offset.y * ahead.x;
        expect(across).toBeCloseTo(0, 9);
        // Behind the sprite's tail, never over the sprite, never bigger than its head.
        expect(-along - dot.radius).toBeGreaterThanOrEqual(SPRITE_TAIL);
        expect(-along).toBeGreaterThan(last);
        expect(dot.radius).toBeLessThanOrEqual(head);
        last = -along;
      }
      expect(last).toBeLessThanOrEqual(SPRITE_TAIL + SHOT_TRAIL_REACH * head + 1e-9);
    }
  });

  it("scales with the sprite as drawn", () => {
    const one = projectileTrail("thrown-dagger", 0, 1);
    const two = projectileTrail("thrown-dagger", 0, 2);
    two.forEach((dot, i) => {
      expect(dot.radius).toBeCloseTo(2 * (one[i]?.radius ?? 0), 9);
      expect(dot.offset.x).toBeCloseTo(2 * (one[i]?.offset.x ?? 0), 9);
    });
  });

  it.each(["thrown-dagger"] as const)(
    "fades warm from gold at the sprite to ember at the tail behind a %s",
    (sprite) => {
      const trail = projectileTrail(sprite, 0, 1);
      expect(trail[0]?.colour).toBe(0xffd23d);
      expect(trail.at(-1)?.colour).toBe(0xff8a3d);
      const alphas = trail.map((dot) => dot.alpha);
      expect([...alphas].sort((a, b) => b - a)).toEqual(alphas);
    },
  );

  it("takes a glowing spell's own colour, so a bolt trails violet (#4055)", () => {
    for (const dot of projectileTrail("bolt", 0, 1)) {
      expect(dot.colour).toBe(SHOT_GLOW.bolt);
    }
  });
});

describe("SHOT_GLOW (#4055)", () => {
  it("lights every spell in its own colour, and no physical shot", () => {
    for (const sprite of ["arrow", "spear", "thrown-dagger"] as const) {
      expect(SHOT_GLOW[sprite], sprite).toBeUndefined();
    }
    const spells = [...new Set(PROJECTILE_SPRITES)].filter(
      (sprite) => SHOT_GLOW[sprite] !== undefined,
    );
    expect(new Set(spells.map((sprite) => SHOT_GLOW[sprite])).size).toBe(spells.length);
  });
});

describe("projectileCore (#3292)", () => {
  it.each([0, Math.PI / 2, -2])("sits on the sprite's head, inside it, at %s rad", (heading) => {
    for (const sprite of PROJECTILE_SPRITES) {
      const head = SPRITE_HEAD[sprite];
      const core = projectileCore(sprite, heading, 1.5);
      expect(core.offset.x).toBeCloseTo(Math.cos(heading) * head.along * 1.5, 9);
      expect(core.offset.y).toBeCloseTo(Math.sin(heading) * head.along * 1.5, 9);
      expect(core.radius).toBeGreaterThan(0);
      expect(core.radius).toBeLessThan(head.radius * 1.5);
    }
  });

  it("puts every head inside its 32 px frame", () => {
    for (const sprite of PROJECTILE_SPRITES) {
      const head = SPRITE_HEAD[sprite];
      expect(head.along + head.radius).toBeLessThanOrEqual(16);
      expect(head.radius).toBeLessThanOrEqual(6);
    }
  });
});
