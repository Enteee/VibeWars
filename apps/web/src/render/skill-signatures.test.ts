import { getSkill, SKILLS_BY_ID, type Skill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { AIR_CAP, STILL_FLASH } from "./signature-kit.js";
import { SATURATED_BLUE } from "./water-strikes.js";
import { HAND_CAST } from "./spirit-heals.js";
import { GROUND_LAY } from "./spirit-hexes.js";
import {
  CARETAKER_STRIKE,
  CLAMOR_SPREAD,
  LAMENTATION,
  PAINFUL_BOND,
  RENEWING_SURGE,
} from "./spirit-rest.js";
import { LEE_SA_DROP } from "./spirit-spends.js";
import { SPIRIT_GATHER } from "./spirit-channel.js";
import {
  BOON_PAYOFF,
  GIFT_PAYOFF,
  GIFT_WORN,
  GROWTH_SHARDS,
  HAND_GATHER,
  REMEDY_CLEANSE,
} from "./spirit-gifts.js";
import { ASH_PAYOUT, OFFERING } from "./spirit-rest-ashes.js";
import { WEAPON_LAY } from "./spirit-weapons.js";
import {
  BOON_STRIKE,
  HAND_STRIKE,
  RAGE_PULSE,
  RAGE_RING,
  RIFT_SHARDS,
  SPIRIT_RIFT,
  SPIRIT_SIPHON,
} from "./spirit-strikes.js";
import {
  areaArtOf,
  onBodyOf,
  ownStatusesOf,
  pulsesBetween,
  pulseTimes,
  SIGNATURE_TABLES,
  signatureOf,
  SKILL_SIGNATURES,
  strikeSeen,
  type CastFrame,
  type GroundAuraArt,
  type GroundAuraFrame,
  type ImpactArt,
  type ImpactFrame,
  type ProjectileFrame,
  type SignaturePainter,
} from "./skill-signatures.js";
import {
  METEOR,
  meteorArt,
  frame,
  type Shapes,
  seen,
  hit,
  strike,
  shot,
  FIRE_AREAS,
  areaArt,
  area,
  hueOf,
  fillRecorder,
} from "./signatures/test-support.js";

describe("the signature registry (#5272)", () => {
  it("names only real skills", () => {
    for (const id of Object.keys(SKILL_SIGNATURES)) {
      expect(getSkill(id), id).toBeDefined();
    }
  });

  const worn = [...SKILLS_BY_ID.values()].filter(
    (skill) => signatureOf(skill.id)?.onBody !== undefined,
  );

  it.each(worn.map((skill) => [skill.id, skill] as const))(
    "%s: its look is worn by a status of its own, which no other look's skill applies (#5820)",
    (id, skill) => {
      const statuses = ownStatusesOf(skill);
      expect(statuses).not.toEqual([]);
      for (const status of statuses) {
        expect(onBodyOf(status)?.skillId, status).toBe(id);
        const appliers = worn.filter((other) => ownStatusesOf(other).includes(status));
        expect(
          appliers.map((other) => other.id),
          status,
        ).toEqual([id]);
      }
    },
  );

  it("has no look for a skill it does not name", () => {
    expect(signatureOf("no-such-skill")).toBeUndefined();
  });

  it.each([
    "ritualist.brutal-weapon",
    "ritualist.ghostly-weapon",
    "ritualist.guided-weapon",
    "ritualist.sundering-weapon",
    "ritualist.vital-weapon",
    "ritualist.weapon-of-quickening",
  ])("draws %s with nothing at its caster after the cast (#5555)", (id) => {
    const signature = signatureOf(id);
    expect(signature?.cast).toBeDefined();
    expect(signature?.onBody?.wantsTip).toBe(true);
    expect(signature?.impact).toBeDefined();
    expect("casterBounds" in (signature?.impact ?? {})).toBe(false);
  });

  it.each([
    "ritualist.weapon-of-warding",
    "ritualist.spirit-light-weapon",
    "ritualist.weapon-of-remedy",
    "ritualist.vengeful-weapon",
    "ritualist.xinraes-weapon",
    "ritualist.resilient-weapon",
    "ritualist.weapon-of-shadow",
  ])("draws %s with nothing at its caster, only Remedy on a removal alone (#5571)", (id) => {
    const signature = signatureOf(id);
    expect(signature?.cast).toBeDefined();
    expect(signature?.onBody?.wantsTip).toBe(true);
    expect(signature?.impact).toBeDefined();
    expect("casterBounds" in (signature?.impact ?? {})).toBe(false);
    expect(signature?.impact?.removalHits === true).toBe(id === "ritualist.weapon-of-remedy");
  });

  it.each([
    "ritualist.protective-was-kaolai",
    "ritualist.generous-was-tsungrai",
    "ritualist.defiant-was-xinrae",
    "ritualist.blind-was-mingson",
    "ritualist.pure-was-li-ming",
    "ritualist.resilient-was-xiko",
    "ritualist.lively-was-naomei",
  ])(
    "draws %s with nothing at its caster, only Li Ming and Xiko on a removal alone (#5603)",
    (id) => {
      const signature = signatureOf(id);
      expect(signature?.cast).toBeDefined();
      expect(signature?.onBody).toBeDefined();
      expect(signature?.impact).toBeDefined();
      expect("casterBounds" in (signature?.impact ?? {})).toBe(false);
      expect(signature?.impact?.removalHits === true).toBe(
        id === "ritualist.pure-was-li-ming" || id === "ritualist.resilient-was-xiko",
      );
    },
  );

  it.each([
    ["ritualist.tranquil-was-tanasen", false],
    ["ritualist.vengeful-was-khanhei", false],
    ["ritualist.vocal-was-sogolon", false],
    ["ritualist.death-pact-signet", false],
    ["ritualist.spiritleech-aura", true],
  ])(
    "resolves %s, only Spiritleech Aura drawing at its caster, the spirit (#5604)",
    (id, atCaster) => {
      const signature = signatureOf(id);
      expect(signature?.cast).toBeDefined();
      expect(signature?.onBody).toBeDefined();
      expect(signature?.impact).toBeDefined();
      expect(signature?.impact?.casterBounds !== undefined).toBe(atCaster);
      expect(signature?.impact?.removalHits).toBeUndefined();
    },
  );

  it.each([
    ["ritualist.recuperation", false],
    ["ritualist.life", false],
    ["ritualist.preservation", true],
    ["ritualist.rejuvenation", true],
    ["ritualist.recovery", false],
  ])("binds %s, drawing at its spirit after the land only for a thread (#5570)", (id, threads) => {
    const signature = signatureOf(id);
    expect(signature?.cast).toBeDefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(threads);
  });

  it.each([
    ["ritualist.gaze-of-fury", true, false, false],
    ["ritualist.bloodsong", true, false, false],
    ["ritualist.destruction", true, false, false],
    ["ritualist.agony", true, true, false],
    ["ritualist.signet-of-spirits", false, true, true],
  ])("resolves %s, only the signet drawing at its caster (#5635)", (id, cast, impact, atCaster) => {
    const signature = signatureOf(id);
    expect(signature).toBeDefined();
    expect(signature?.cast !== undefined).toBe(cast);
    expect(signature?.impact !== undefined).toBe(impact);
    expect(signature?.impact?.casterBounds !== undefined).toBe(atCaster);
  });

  it.each([
    ["ritualist.weapon-of-aggression", false],
    ["ritualist.splinter-weapon", true],
    ["ritualist.warmongers-weapon", false],
    ["ritualist.wailing-weapon", false],
    ["ritualist.nightmare-weapon", true],
    ["ritualist.weapon-of-fury", false],
  ])("resolves %s with a cast, the rider on the blade and a strike (#5636)", (id, atCaster) => {
    const signature = signatureOf(id);
    expect(signature?.cast).toBeDefined();
    expect(signature?.onBody?.wantsTip).toBe(true);
    expect(signature?.impact).toBeDefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(atCaster);
  });

  it.each([
    "ritualist.spirit-burn",
    "ritualist.essence-strike",
    "ritualist.gaze-from-beyond",
    "ritualist.channeled-strike",
    "ritualist.wielders-strike",
  ])("resolves %s to 7E1's hand cast and the hand strike (#5646)", (id) => {
    const signature = signatureOf(id);
    expect(signature?.cast).toBe(HAND_CAST);
    expect(signature?.impact).toBe(HAND_STRIKE);
    expect(signature?.projectile).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
  });

  it("resolves Channeling's four past the foe to their hooks (#5647)", () => {
    const boon = signatureOf("ritualist.spirit-boon-strike");
    expect(boon).toEqual({ cast: HAND_CAST, impact: BOON_STRIKE });
    expect(boon?.impact?.casterBounds !== undefined && boon.impact.hitBounds !== undefined).toBe(
      true,
    );
    const rift = signatureOf("ritualist.spirit-rift");
    expect(rift).toEqual({ cast: HAND_CAST, groundPulse: SPIRIT_RIFT, impact: RIFT_SHARDS });
    expect(rift?.impact?.hitBounds !== undefined).toBe(true);
    const rage = signatureOf("ritualist.ancestors-rage");
    expect(rage).toEqual({ cast: HAND_CAST, onBody: RAGE_RING, impact: RAGE_PULSE });
    expect(rage?.impact?.bearerStatus).toBe("ancestors-rage");
    expect(rage?.impact?.sourceBounds !== undefined && rage.impact.hitBounds !== undefined).toBe(
      true,
    );
    const siphon = signatureOf("ritualist.spirit-siphon");
    expect(siphon).toEqual({ cast: HAND_CAST, impact: SPIRIT_SIPHON });
    expect(siphon?.impact?.energyLossHits).toBe(true);
    expect(
      siphon?.impact?.casterBounds !== undefined && siphon.impact.hitBounds !== undefined,
    ).toBe(true);
    for (const id of [
      "ritualist.spirit-boon-strike",
      "ritualist.spirit-rift",
      "ritualist.ancestors-rage",
      "ritualist.spirit-siphon",
    ]) {
      expect(signatureOf(id)?.projectile).toBeUndefined();
      expect(signatureOf(id)?.impact?.emptyTarget).toBeUndefined();
    }
  });

  it("names Ancestors' Rage as the look of the status it puts on its bearer (#5647)", () => {
    expect(onBodyOf("ancestors-rage")).toEqual({
      skillId: "ritualist.ancestors-rage",
      art: RAGE_RING,
    });
    const skill = getSkill("ritualist.ancestors-rage");
    expect(skill === undefined ? [] : ownStatusesOf(skill)).toEqual(["ancestors-rage"]);
  });

  it("resolves Channeling's hexes and hand strikes to their hooks (#5660)", () => {
    for (const [id, signature] of [
      ["ritualist.painful-bond", PAINFUL_BOND],
      ["ritualist.lamentation", LAMENTATION],
      ["ritualist.renewing-surge", RENEWING_SURGE],
    ] as const) {
      expect(signatureOf(id)).toBe(signature);
      expect(signature.cast).toBe(GROUND_LAY);
      expect(signature.onBody).toBeDefined();
    }
    // Painful Bond's +18 has no event: no impact, the cast keeps the generic hex mark.
    expect(PAINFUL_BOND.impact).toBeUndefined();
    expect(LAMENTATION.impact?.hitBounds !== undefined).toBe(true);
    expect(RENEWING_SURGE.impact?.energyOnly).toBe(true);
    expect(RENEWING_SURGE.impact?.casterBounds !== undefined).toBe(true);
    expect(signatureOf("ritualist.clamor-of-souls")).toEqual({
      cast: HAND_CAST,
      impact: CLAMOR_SPREAD,
    });
    expect(signatureOf("ritualist.caretakers-charge")).toEqual({
      cast: HAND_CAST,
      impact: CARETAKER_STRIKE,
    });
    for (const art of [CLAMOR_SPREAD, CARETAKER_STRIKE]) {
      expect(art.casterBounds !== undefined && art.hitBounds !== undefined).toBe(true);
    }
    for (const id of [
      "ritualist.painful-bond",
      "ritualist.lamentation",
      "ritualist.renewing-surge",
      "ritualist.clamor-of-souls",
      "ritualist.caretakers-charge",
    ]) {
      expect(signatureOf(id)?.projectile).toBeUndefined();
      expect(signatureOf(id)?.impact?.emptyTarget).toBeUndefined();
    }
  });

  it.each([
    ["painful-bond", "ritualist.painful-bond", PAINFUL_BOND],
    ["lamentation", "ritualist.lamentation", LAMENTATION],
    ["renewing-surge", "ritualist.renewing-surge", RENEWING_SURGE],
  ] as const)(
    "names %s as the look of the hex %s puts on (#5660)",
    (status, skillId, signature) => {
      expect(onBodyOf(status)).toEqual({ skillId, art: signature.onBody });
    },
  );

  it("follows a hex's caster status only for a skill that declares its look (#5993)", () => {
    expect(onBodyOf("siphon-speed-haste")).toEqual({
      skillId: "assassin.siphon-speed",
      art: signatureOf("assassin.siphon-speed")?.onBodyCaster,
    });
    for (const id of ["life-siphon", "life-transfer"]) {
      expect(onBodyOf(id)?.skillId).toBe(`necromancer.${id}`);
      expect(onBodyOf(`${id}-regen`)).toBeUndefined();
    }
  });

  it("resolves Channeling's ashes and the offering to their hooks (#5661)", () => {
    for (const id of [
      "ritualist.grasping-was-kuurong",
      "ritualist.cruel-was-daoshen",
      "ritualist.destructive-was-glaive",
    ]) {
      const signature = signatureOf(id);
      expect(signature?.cast).toBeDefined();
      expect(signature?.onBody).toBeDefined();
      expect(signature?.impact).toBe(ASH_PAYOUT);
    }
    // The three are 7D1's urn with three new lids: the cast and the hold differ only by kind.
    expect(signatureOf("ritualist.grasping-was-kuurong")?.cast).not.toBe(
      signatureOf("ritualist.cruel-was-daoshen")?.cast,
    );
    expect(ASH_PAYOUT.hitBounds !== undefined).toBe(true);
    expect("casterBounds" in ASH_PAYOUT).toBe(false);
    expect(signatureOf("ritualist.offering-of-spirit")).toEqual({
      cast: HAND_CAST,
      impact: OFFERING,
    });
    expect(OFFERING.casterBounds !== undefined).toBe(true);
    for (const id of [
      "ritualist.grasping-was-kuurong",
      "ritualist.cruel-was-daoshen",
      "ritualist.destructive-was-glaive",
      "ritualist.offering-of-spirit",
    ]) {
      expect(signatureOf(id)?.projectile).toBeUndefined();
      expect(signatureOf(id)?.impact?.emptyTarget).toBeUndefined();
      expect(signatureOf(id)?.impact?.energyOnly).toBeUndefined();
    }
  });

  it.each([
    ["grasping-was-kuurong", "ritualist.grasping-was-kuurong"],
    ["cruel-was-daoshen", "ritualist.cruel-was-daoshen"],
    ["destructive-was-glaive", "ritualist.destructive-was-glaive"],
  ] as const)("names %s as the look of the item %s puts on (#5661)", (status, skillId) => {
    const skill = getSkill(skillId);
    expect(skill === undefined ? [] : ownStatusesOf(skill)).toEqual([status]);
    expect(onBodyOf(status)).toEqual({ skillId, art: signatureOf(skillId)?.onBody });
  });

  it("resolves the last ashes to 7D1's urn, Lee Sa's drop its own payout (#5679)", () => {
    for (const id of [
      "ritualist.energetic-was-lee-sa",
      "ritualist.attuned-was-songkai",
      "ritualist.anguished-was-lingwah",
    ]) {
      const signature = signatureOf(id);
      expect(signature?.cast).toBeDefined();
      expect(signature?.onBody).toBeDefined();
      expect(signature?.impact).toBeDefined();
      expect(signature?.projectile).toBeUndefined();
    }
    expect(signatureOf("ritualist.energetic-was-lee-sa")?.impact).toBe(LEE_SA_DROP);
    expect(LEE_SA_DROP.energyOnly).toBe(true);
    expect(LEE_SA_DROP.casterBounds !== undefined).toBe(true);
  });

  it.each([
    ["energetic-was-lee-sa", "ritualist.energetic-was-lee-sa"],
    ["attuned-was-songkai", "ritualist.attuned-was-songkai"],
    ["anguished-was-lingwah", "ritualist.anguished-was-lingwah"],
  ] as const)("names %s as the look of the item %s puts on (#5679)", (status, skillId) => {
    const skill = getSkill(skillId);
    expect(skill === undefined ? [] : ownStatusesOf(skill)).toEqual([status]);
    expect(onBodyOf(status)).toEqual({ skillId, art: signatureOf(skillId)?.onBody });
  });

  /** The gift enchantments with an `impact`: Channeling's gather and the creation payoffs. */
  const PAYOFFS: Readonly<Record<string, ImpactArt>> = {
    "ritualist.spirit-channeling": SPIRIT_GATHER,
    "ritualist.boon-of-creation": BOON_PAYOFF,
    "ritualist.explosive-growth": GROWTH_SHARDS,
    "ritualist.spirits-gift": GIFT_PAYOFF,
    "ritualist.wielders-zeal": HAND_GATHER,
    "ritualist.wielders-remedy": REMEDY_CLEANSE,
  };

  it.each([
    ["spirit-channeling", "ritualist.spirit-channeling"],
    ["sight-beyond-sight", "ritualist.sight-beyond-sight"],
    ["ghostly-haste", "ritualist.ghostly-haste"],
    ["spirits-strength", "ritualist.spirits-strength"],
    ["renewing-memories", "ritualist.renewing-memories"],
    ["boon-of-creation", "ritualist.boon-of-creation"],
    ["explosive-growth", "ritualist.explosive-growth"],
    ["spirits-gift", "ritualist.spirits-gift"],
    ["wielders-zeal", "ritualist.wielders-zeal"],
    ["wielders-remedy", "ritualist.wielders-remedy"],
  ] as const)(
    "resolves %s to the gift look, its forming and its shell (#5671, #5672, #5673)",
    (status, skillId) => {
      const signature = signatureOf(skillId);
      expect(signature?.cast).toBeDefined();
      expect(signature?.onBody).toBe(GIFT_WORN);
      expect(signature?.impact).toBe(PAYOFFS[skillId]);
      expect(onBodyOf(status)).toEqual({ skillId, art: GIFT_WORN });
    },
  );

  it("resolves Weapon of Renewal to board B's lay, its guard and the gather at the bearer (#5673)", () => {
    const signature = signatureOf("ritualist.weapon-of-renewal");
    expect(signature?.cast).toBe(WEAPON_LAY);
    expect(signature?.onBody?.wantsTip).toBe(true);
    expect(signature?.impact).toBe(HAND_GATHER);
    expect(onBodyOf("weapon-of-renewal")).toEqual({
      skillId: "ritualist.weapon-of-renewal",
      art: signature?.onBody,
    });
  });

  it("keeps each look in its own profession's table (#5330)", () => {
    for (const [profession, table] of Object.entries(SIGNATURE_TABLES)) {
      for (const id of Object.keys(table)) {
        expect(id.startsWith(`${profession}.`), id).toBe(true);
        expect(getSkill(id)?.profession, id).toBe(profession);
      }
    }
  });

  it("works out Meteor Shower's strikes from when it began", () => {
    const skill = getSkill(METEOR);
    expect(skill).toBeDefined();
    expect(skill === undefined ? [] : pulseTimes(skill, 10)).toEqual([10, 13, 16]);
  });

  it("finds pulses inside an `if` for Mystic Sandstorm alone (#5995)", () => {
    const changed = [...SKILLS_BY_ID.values()].filter((skill) => {
      const top = skill.effects.find(
        (effect) => effect.kind === "create-ground-effect" && effect.act.kind === "pulse",
      );
      const pulse =
        top?.kind === "create-ground-effect" && top.act.kind === "pulse"
          ? top.act.pulse
          : undefined;
      const times = Array.from(
        { length: pulse?.count ?? 0 },
        (_, k) => 10 + (pulse?.delaySeconds ?? 0) + k * (pulse?.everySeconds ?? 0),
      );
      return JSON.stringify(pulseTimes(skill, 10)) !== JSON.stringify(times);
    });
    expect(changed.map(({ id }) => id)).toEqual(["dervish.mystic-sandstorm"]);
  });

  it("names the strikes since the last frame, once each", () => {
    expect(pulsesBetween([10, 13, 16], 12.9, 13)).toEqual([13]);
    expect(pulsesBetween([10, 13, 16], 13, 13.1)).toEqual([]);
  });
});

/**
 * Enchantments and hexes whose impact is a flourish on the cast, Blood
 * Bond's gift on a healed ally, Offering of Blood's pool drunk at its
 * caster's feet when it gained energy, Shame's and Guilt's stolen
 * Energy arriving at a caster with no hits, or Panic's link between the
 * foes it marked, not a strike on what it hits:
 * their own blocks test it. So are the Ether beats (#5386), Energy and a
 * bloom on their wearer for 0.9 s, still for all of it under reduced motion:
 * ether-signatures.test.ts tests them. So is Ulcerous Lungs' cough (#5376), which
 * plays on the Bleeding its trigger applies, a hit with no damage:
 * dark-casting.test.ts tests it. So are the rot curses (#5378), whose clot,
 * palm and plague motes play only on the conditions a hit was `applied`, or
 * on the caster it paid or healed: dark-rot.test.ts tests them. So are the
 * Illusion images (#5421), whose cast is a marked hit and whose triggers are
 * a pulse on damage or a step-in on a hit with none: arcane-illusion.test.ts
 * tests them. So are the wells and strips (#5384), whose price plays only
 * when the caster paid and whose tear only on a body something came off:
 * dark-wells.test.ts tests them. So are the misstep Illusions (#5425), drawn
 * on an unmarked hit: arcane-misstep.test.ts tests them. So are the burdens
 * and masks (#5426), whose cast is a marked hit and whose beats are energy
 * home, energy lost, or a heal: arcane-burden.test.ts tests them. So are the
 * master's threads (#5408), which run only to a minion it healed or took a
 * condition from: dark-threads.test.ts tests them. So is the corpse spent
 * (#5411), whose step and thread play only from a step or a corpse seen to
 * turn: dark-corpse.test.ts tests them. So are the energy drains (#5445),
 * drawn only on a hit that lost Energy, was cut or had something removed,
 * the rest being the plain cast: arcane-drains.test.ts tests them. So are the
 * steals (#5455), drawn only on a hit with something removed, healed or given
 * a condition: arcane-steals.test.ts tests them. So are
 * Taste of Pain and Virulence (#5413), drawn only on a heal or on what a
 * hit was `applied`: dark-chills.test.ts tests them. So are Rotting Flesh,
 * Contagion, Tainted Flesh and Withering Aura (#5414), drawn only on what a
 * hit was `applied`: dark-chills.test.ts tests them too. So are the mantras'
 * pays (#5461), drawn only with the frame's `energy` or on a heal:
 * arcane-mantras.test.ts tests them. So is the arcane economy (#5466), whose
 * threads run only to a targeted hit and whose payouts, tithe, shed and
 * losses play only on the frame's `energy`, `casterLost` or a hit's
 * `energyLost`: arcane-economy.test.ts tests them. So is Shield Bash
 * (#5451), whose cast is a marked hit and whose trigger a knocked one:
 * steel-blows.test.ts tests it. So is Bull's Charge (#5485), whose rider
 * draws only a knocked hit, and so are Dwarven Battle Stance's rider and
 * Warrior's Endurance's trigger (#5490), drawn only on an `interrupted` hit
 * or with the frame's `energy`: steel-stances.test.ts tests them. So is the
 * Mesmer's mischief (#5486), drawn only from a `targeted` hit, a strip, a hit
 * given or stripped of a condition, a cut cast or a blinded head:
 * arcane-mischief.test.ts tests it. So is Rage of the Ntouka's flick (#5502),
 * drawn only on a `lengthened` message: steel-signets.test.ts tests it. So are Lion's Comfort's
 * breath and Flourish's glint (#5503), drawn only on a heal or with the
 * frame's `energy`: steel-signets.test.ts tests them. So are Glass Arrows'
 * shatter and Barbed Arrows' hooks (#5517), drawn only on a bleeding hit, and
 * Marksman's Wager's land, drawn only with the frame's `energy` or
 * `casterLost`: steel-preparations.test.ts tests them. So is Throw Dirt's puff
 * (#5533), drawn only on a hit it blinded: steel-footwork.test.ts tests it.
 * So is Serpent's Quickness's snap (#5557), drawn only on a hit that lost
 * the stance, and Storm Chaser's catch and Scavenger's Focus's peck
 * (#5558), drawn only with the frame's `energy`: steel-wild.test.ts tests them.
 * So are Poison Tip Signet's tip and Antidote Signet's cleanse (#5567), drawn
 * only on a poisoned foe or a Ranger it took something off: steel-venoms.test.ts
 * tests them. So are Apply Poison's smear and Choking Gas's gas (#5568), drawn
 * only on a poisoned foe or one whose spell it cut: steel-venoms.test.ts tests
 * them.
 * So are the Ritualist's weapon spells (#5555), whose strike draws only
 * Sundering's rider on a cracked hit and whose lay shows its link count under
 * reduced motion: spirit-weapons.test.ts tests them.
 * So are Brambles' thorns and Quicksand's sink (#5607), drawn only on a hit
 * that bled or lost Energy: steel-rituals.test.ts tests them.
 * So are the Restoration weapon spells (#5571), whose strike draws only a
 * steal back with both its ends, or Shadow's blind on a blinded foe:
 * spirit-guards.test.ts tests them.
 * So are Restoration's paying ashes (#5603), whose strike is the drop's
 * payout, drawn only at a body the drop healed, hurt, blinded, cleansed or
 * raised, never for the cast's mark: spirit-ashes.test.ts tests them.
 * So are Restoration's held ashes (#5604): Tanasen's and Sogolon's strike is
 * the same payout, Khanhei's the bite at an attacker and the settle at its
 * healed holder, spirit-ashes.test.ts; the pact's raise only at a raised
 * ally and the leech's steal only with its spirit drawn and a foe it stole
 * from, each a still for its life under reduced motion, spirit-pacts.test.ts.
 * So is Pestilence's catch (#5623), drawn only on a hit that caught a
 * condition: steel-winds.test.ts tests it.
 * So are Channeling's Agony and Signet of Spirits (#5635): Agony's pinch drawn
 * only on a hit that lost health, the signet's gather only with the frame's
 * `energy`, each a still for its life under reduced motion:
 * spirit-channel.test.ts tests them.
 * So are Channeling's weapon spells (#5636), whose strike draws only
 * Splinter's shards at each foe its rider splashed, the cut on an
 * interrupted hit, or Nightmare's steal back with both its ends, each a
 * still for its life under reduced motion: spirit-riders.test.ts tests them.
 * So are Channeling's hand strikes (#5646): the release and the shard drawn
 * only on the `targeted` hit with damage, the gather only with `energy`,
 * the band only on `blind`, each a still for its life under reduced motion:
 * spirit-strikes.test.ts tests them.
 * So are Channeling's four past the foe (#5647): Boon's climb only at a
 * spirit a heal reached beside its hand strike, the rift's shards and the
 * rage's only at a foe hurt, the siphon only at a spirit it drained, each a
 * still for its life under reduced motion: spirit-strikes.test.ts tests them.
 * So are Channeling's hexes and hand strikes (#5660): Lamentation's bite only
 * on a hit both marked and hurt, Renewing Surge's run only on a pulse's
 * bitten hit and its gather only on the end's Energy, Clamor's spread and
 * Caretaker's climb beside the hand strike, each a still for its life
 * under reduced motion: spirit-rest.test.ts tests them.
 * So are Channeling's ashes and the offering (#5661): the drop's shard only
 * at a foe hurt and its pin only at a foe knocked, standing 7F1's 0.8 s,
 * Offering's gather only with `energy` and its price only on `casterPaid`,
 * each a still for its life under reduced motion: spirit-rest-ashes.test.ts
 * tests them.
 * So is Spirit Channeling's gather (#5671), 7F1's as it is, only with
 * `energy`: spirit-gifts.test.ts tests it.
 * So are the creation triggers' payoffs (#5672): Boon's climb only on her
 * `healed` hit and its gather only with `energy`, Growth's shard only in a
 * foe hurt, Gift's climb only on a hit healed and its flakes only on one
 * cleansed: spirit-gifts.test.ts tests them.
 * So are the weapon-spell hands' payoffs (#5673): Renewal's and Zeal's
 * gather only with `energy`, Remedy's flakes only on a hit cleansed:
 * spirit-guards.test.ts and spirit-gifts.test.ts test them.
 * So are the spent spirits (#5681): the spend only at `spent`, Rupture's and
 * Consume's shards only in a foe hurt, standing 7F1's 0.8 s, the band only
 * on `blind`, the climbs only on a hit healed, the take only on the
 * `targeted` hit hurt and Reclaim's gather only with `energy`, each a
 * still for its life under reduced motion: spirit-spends.test.ts tests them.
 * So are Bonetti's Defense's and Wary Stance's glint (#5600), drawn only
 * with the trigger's `energy`: steel-blocks.test.ts tests it.
 * So is Deflect Arrows' cut (#5601), drawn only on a hit that bled:
 * steel-blocks.test.ts tests it.
 * So are Predatory Season's feed and Lacerate's rake (#5632), drawn only on a
 * hit that healed or bled: steel-seasons.test.ts tests them.
 * So are Healing Signet's breath (#5616), drawn only on a hit a heal reached,
 * and Steady Stance's glint, only with the trigger's `energy`:
 * steel-footing.test.ts tests them.
 * So are Beast Mastery's calls (#5668), drawn only toward the hit the shout
 * named, and Predatory Bond's feed, only on a heal: steel-bonds.test.ts tests
 * them.
 * So are the feint (#5649), drawn only on an `interrupted` hit, and the
 * clinch, its push only toward a `targeted` hit and its falls only under a
 * `knocked` one: steel-brawl.test.ts tests them.
 * So are Spawning Power's signets and Ritual Lord (#5678): Creation's gather
 * only with `energy`, Binding's chain only to the `targeted` spirit it took,
 * Doom's hand strike as Channeling's, Ritual Lord's price only when she paid,
 * each a still for its life under reduced motion: spirit-spends.test.ts,
 * spirit-channel.test.ts and spirit-strikes.test.ts test them.
 * So are the last ashes (#5679): 7D1's urn pays only at a body its drop hit, and Lee
 * Sa's gather only on the drop's own `energy`: spirit-spends.test.ts tests them.
 * So is Way of the Lotus (#6039): the glint only on its trigger's own Energy:
 * steel-ways.test.ts tests it.
 * So are the elements' attunements and Second Wind (#6121): the beads only with
 * `energy`, Second Wind's bloom only on a hit healed, each a still for its
 * 0.9 s under reduced motion: ether-signatures.test.ts tests them.
 * So are the dark souls' takes (#6115) and payoffs (#6116): a flight and its arrival outlast a
 * flourish, each a still for 0.3 s under reduced motion: dark-souls.test.ts
 * tests them.
 * So are the conjures' blows (#6124): only on a hit damaged, each a still for
 * its 0.5 s under reduced motion: ether-signatures.test.ts tests them.
 */
const FLOURISHES: readonly string[] = [
  "assassin.way-of-the-lotus",
  "warrior.shield-bash",
  "warrior.bulls-charge",
  "warrior.dwarven-battle-stance",
  "warrior.warriors-endurance",
  "warrior.rage-of-the-ntouka",
  "warrior.lions-comfort",
  "warrior.flourish",
  "necromancer.taste-of-pain",
  "necromancer.virulence",
  "necromancer.rotting-flesh",
  "necromancer.contagion",
  "necromancer.tainted-flesh",
  "necromancer.withering-aura",
  "necromancer.consume-corpse",
  "necromancer.putrid-flesh",
  "elementalist.burning-speed",
  "elementalist.gust",
  "elementalist.glimmering-mark",
  "necromancer.signet-of-sorrow",
  "necromancer.signet-of-lost-souls",
  "necromancer.gaze-of-contempt",
  "necromancer.angorodons-gaze",
  "necromancer.grenths-balance",
  "necromancer.foul-feast",
  "necromancer.reapers-mark",
  "necromancer.icy-veins",
  "necromancer.masochism",
  "necromancer.blood-renewal-lite",
  "necromancer.blood-bond",
  "necromancer.offering-of-blood",
  "mesmer.shame",
  "mesmer.guilt",
  "mesmer.panic",
  "elementalist.glyph-of-restoration",
  "elementalist.aura-of-restoration",
  "elementalist.ether-renewal",
  "elementalist.master-of-magic",
  "elementalist.elemental-attunement",
  "elementalist.fire-attunement",
  "elementalist.water-attunement",
  "elementalist.air-attunement",
  "elementalist.earth-attunement",
  "elementalist.second-wind",
  "elementalist.conjure-flame",
  "elementalist.conjure-frost",
  "elementalist.conjure-lightning",
  "necromancer.ulcerous-lungs",
  "necromancer.enfeeble",
  "necromancer.enfeebling-blood",
  "necromancer.enfeebling-touch",
  "necromancer.weaken-armor",
  "necromancer.envenom-enchantments",
  "necromancer.parasitic-bond",
  "necromancer.plague-touch",
  "necromancer.plague-sending",
  "necromancer.plague-signet",
  "necromancer.feast-of-corruption",
  "mesmer.conjure-phantasm",
  "mesmer.conjure-nightmare",
  "mesmer.phantom-pain",
  "mesmer.shrinking-armor",
  "mesmer.crippling-anguish",
  "mesmer.migraine",
  "mesmer.images-of-remorse",
  "mesmer.illusion-of-pain",
  "mesmer.recurring-insecurity",
  "mesmer.clumsiness",
  "mesmer.ineptitude",
  "mesmer.wandering-eye",
  "mesmer.frustration",
  "mesmer.fragility",
  "mesmer.arcane-conundrum",
  "mesmer.confusing-images",
  "mesmer.fevered-dreams",
  "mesmer.sum-of-all-fears",
  "mesmer.calculated-risk",
  "mesmer.air-of-disenchantment",
  "mesmer.imagined-burden",
  "mesmer.ethereal-burden",
  "mesmer.kitahs-burden",
  "mesmer.shared-burden",
  "mesmer.soothing-images",
  "mesmer.sympathetic-visage",
  "mesmer.ancestors-visage",
  "mesmer.illusion-of-haste",
  "mesmer.illusion-of-weakness",
  "mesmer.distortion",
  "necromancer.well-of-silence",
  "necromancer.well-of-darkness",
  "necromancer.well-of-ruin",
  "necromancer.well-of-weariness",
  "necromancer.rip-enchantment",
  "necromancer.corrupt-enchantment",
  "necromancer.pain-of-disenchantment",
  "necromancer.rend-enchantments",
  "necromancer.blood-of-the-master",
  "necromancer.veratas-sacrifice",
  "necromancer.feast-for-the-dead",
  "mesmer.power-drain",
  "mesmer.power-leech",
  "mesmer.energy-tap",
  "mesmer.energy-drain",
  "mesmer.ether-feast",
  "mesmer.leech-signet",
  "mesmer.waste-not-want-not",
  "mesmer.tease",
  "mesmer.feedback",
  "mesmer.inspired-enchantment",
  "mesmer.revealed-enchantment",
  "mesmer.inspired-hex",
  "mesmer.revealed-hex",
  "mesmer.drain-enchantment",
  "mesmer.discharge-enchantment",
  "mesmer.drain-delusions",
  "mesmer.extend-conditions",
  "mesmer.mantra-of-flame",
  "mesmer.mantra-of-earth",
  "mesmer.mantra-of-frost",
  "mesmer.mantra-of-lightning",
  "mesmer.mantra-of-signets",
  "mesmer.signet-of-humility",
  "mesmer.hex-eater-signet",
  "mesmer.signet-of-recall",
  "mesmer.channeling",
  "mesmer.auspicious-incantation",
  "mesmer.mantra-of-recall",
  "mesmer.ether-lord",
  "mesmer.ether-phantom",
  "mesmer.spirit-of-failure",
  "mesmer.spirit-shackles",
  "mesmer.epidemic",
  "mesmer.hypochondria",
  "mesmer.mirror-of-disenchantment",
  "mesmer.lyssas-balance",
  "mesmer.signet-of-disenchantment",
  "mesmer.expel-hexes",
  "mesmer.web-of-disruption",
  "mesmer.signet-of-midnight",
  "ranger.glass-arrows",
  "ranger.barbed-arrows",
  "ranger.marksmans-wager",
  "ranger.throw-dirt",
  "ranger.serpents-quickness",
  "ranger.storm-chaser",
  "ranger.scavengers-focus",
  "ranger.poison-tip-signet",
  "ranger.antidote-signet",
  "ranger.apply-poison",
  "ranger.choking-gas",
  "ranger.brambles",
  "ranger.quicksand",
  "ritualist.brutal-weapon",
  "ritualist.ghostly-weapon",
  "ritualist.guided-weapon",
  "ritualist.sundering-weapon",
  "ritualist.vital-weapon",
  "ritualist.weapon-of-quickening",
  "ritualist.weapon-of-warding",
  "ritualist.spirit-light-weapon",
  "ritualist.weapon-of-remedy",
  "ritualist.vengeful-weapon",
  "ritualist.xinraes-weapon",
  "ritualist.resilient-weapon",
  "ritualist.weapon-of-shadow",
  "ritualist.protective-was-kaolai",
  "ritualist.generous-was-tsungrai",
  "ritualist.defiant-was-xinrae",
  "ritualist.blind-was-mingson",
  "ritualist.pure-was-li-ming",
  "ritualist.resilient-was-xiko",
  "ritualist.lively-was-naomei",
  "ritualist.tranquil-was-tanasen",
  "ritualist.vengeful-was-khanhei",
  "ritualist.vocal-was-sogolon",
  "ritualist.death-pact-signet",
  "ritualist.spiritleech-aura",
  "ranger.pestilence",
  "ritualist.agony",
  "ritualist.signet-of-spirits",
  "ritualist.weapon-of-aggression",
  "ritualist.splinter-weapon",
  "ritualist.warmongers-weapon",
  "ritualist.wailing-weapon",
  "ritualist.nightmare-weapon",
  "ritualist.weapon-of-fury",
  "warrior.bonettis-defense",
  "warrior.wary-stance",
  "warrior.deflect-arrows",
  "warrior.healing-signet",
  "warrior.steady-stance",
  "warrior.distracting-blow",
  "warrior.distracting-strike",
  "warrior.grapple",
  "ritualist.spirit-burn",
  "ritualist.essence-strike",
  "ritualist.gaze-from-beyond",
  "ritualist.channeled-strike",
  "ritualist.wielders-strike",
  "ritualist.spirit-boon-strike",
  "ritualist.spirit-rift",
  "ritualist.ancestors-rage",
  "ritualist.spirit-siphon",
  "ranger.predatory-season",
  "ranger.lacerate",
  "ritualist.lamentation",
  "ritualist.renewing-surge",
  "ritualist.clamor-of-souls",
  "ritualist.caretakers-charge",
  "ritualist.grasping-was-kuurong",
  "ritualist.cruel-was-daoshen",
  "ritualist.destructive-was-glaive",
  "ritualist.offering-of-spirit",
  "ritualist.spirit-channeling",
  "ritualist.boon-of-creation",
  "ritualist.explosive-growth",
  "ritualist.spirits-gift",
  "ritualist.weapon-of-renewal",
  "ritualist.wielders-zeal",
  "ritualist.wielders-remedy",
  "ranger.call-of-haste",
  "ranger.call-of-protection",
  "ranger.symbiotic-bond",
  "ranger.otyughs-cry",
  "ranger.predatory-bond",
  "ranger.strike-as-one",
  "ritualist.rupture-soul",
  "ritualist.spirit-to-flesh",
  "ritualist.feast-of-souls",
  "ritualist.reclaim-essence",
  "ritualist.consume-soul",
  "ritualist.signet-of-creation",
  "ritualist.signet-of-binding",
  "ritualist.doom",
  "ritualist.ritual-lord",
  "ritualist.energetic-was-lee-sa",
  "ritualist.attuned-was-songkai",
  "ritualist.anguished-was-lingwah",
];

/**
 * Healing Prayers' direct heals (#5368), which keep to the study's rules,
 * not the strikes': a heal draws only on a body it healed (or, opted in,
 * found with nothing to do), its reduced-motion still stands for the
 * heal's 0.6 s rather than the still flash, and Gift of Health's banked
 * hand stays over its Monk 6 s. holy-mend.test.ts tests them.
 * Shield Guardian's splash and Shielding Hands' end heal (#5392) keep the same
 * rules; holy-guard.test.ts tests them. So do board B's cast lifts, Spirit Bond's
 * heal and Zealous Benediction (#5394); holy-bond.test.ts tests them.
 * The answers of the Healing Prayers enchantments (#5371) are heals on the
 * same rules, and draw nothing for a hit no heal or removal reached;
 * holy-worn.test.ts tests them.
 * The shared heals and resurrections (#5383) bloom only on a body a heal
 * reached, and rise only on one raised; holy-party.test.ts tests them.
 * The Protection Prayers cleanses, pacts and Rebirth (#5395) wipe only on a
 * body that lost a status, and pour only on one a heal reached;
 * holy-cleanse.test.ts tests them.
 * The Divine Favor boons and watches (#5433) pay only on a body their trigger
 * heal reached, Signet of Devotion is Orison's pour, Divine Healing's spill
 * blooms each body as its band reaches it, for the bloom's own 0.6 s, Heaven's Delight and Blessed Light pour only on one a heal
 * reached, and Unyielding Aura rises only on one raised; holy-favor.test.ts
 * tests them.
 * The Divine Favor vows and strips (#5436) flare only on a body they marked,
 * pay only on Energy, and release, toll or wipe only on a body they
 * stripped, the strip bloom for its own 0.6 s after the release;
 * holy-vow.test.ts tests them.
 * The Restoration spirits' pulse (#5570) threads and mends only an ally a heal
 * reached, and its reduced-motion still stands for the pulse's 0.6 s;
 * spirit-menders.test.ts tests it.
 * The Restoration hand heals (#5618) climb only an ally a heal reached,
 * Ghostmirror Light runs only on its heal, and the climb stands for the
 * heal's own span; spirit-heals.test.ts tests them, and board E's costly
 * hands (#5619), which play only on a raise, a drained spirit, a drawn
 * spirit or a cleared body.
 * The Ranger's heals and raises (#5682) tend only a body a heal reached and
 * rouse only one raised; steel-companions.test.ts tests them.
 * The Assassin's healing steps (#6023) sew only a caster a heal reached, and the
 * stitches stand for their own 0.4 s; shadow-arts.test.ts tests them, and
 * steel-ways.test.ts Shadow Refuge's (#6039), sewn by its end alone.
 * Imbue Health (#6036) crosses from the Dervish to the ally before the Monk's
 * bloom opens there, and is over at 1 s; holy-pious.test.ts tests it.
 * The six cleanses with no attribute (#6112) wipe, lift or draw only from a body
 * that lost a status, and Empathic Removal pours only on one its heal reached;
 * holy-remnant.test.ts tests them.
 * Defender's Zeal (#6125) drops a mote into the Monk's hand only when a hit paid
 * it Energy; holy-remnant.test.ts tests it.
 * The Resurrection Signet (#6117) seams only a body raised, and stands 0.3 s
 * under reduced motion; common-signet.test.ts tests it.
 */
const HEALS: readonly string[] = [
  "monk.orison-of-healing",
  "monk.word-of-healing",
  "monk.dwaynas-kiss",
  "monk.heal-other",
  "monk.cure-hex",
  "monk.words-of-comfort",
  "monk.healing-whisper",
  "monk.jameis-gaze",
  "monk.glimmer-of-light",
  "monk.healing-light",
  "monk.ethereal-light",
  "monk.gift-of-health",
  "monk.healing-touch",
  "monk.shield-guardian",
  "monk.shielding-hands",
  "monk.life-sheath",
  "monk.reverse-hex",
  "monk.spirit-bond",
  "monk.zealous-benediction",
  "monk.vigorous-spirit",
  "monk.patient-spirit",
  "monk.live-vicariously",
  "monk.dwaynas-sorrow",
  "monk.spotless-mind",
  "monk.spotless-soul",
  "monk.healing-hands",
  "monk.healing-seed",
  "monk.supportive-spirit",
  "monk.heal-area",
  "monk.healing-ring",
  "monk.kareis-healing-circle",
  "monk.heal-party",
  "monk.light-of-deliverance",
  "monk.healing-burst",
  "monk.healing-ribbon",
  "monk.infuse-health",
  "monk.signet-of-rejuvenation",
  "monk.restore-life",
  "monk.resurrection-chant",
  "monk.renew-life",
  "monk.mend-condition",
  "monk.mend-ailment",
  "monk.dismiss-condition",
  "monk.mending-touch",
  "monk.restore-condition",
  "monk.draw-conditions",
  "monk.extinguish",
  "monk.convert-hexes",
  "monk.divert-hexes",
  "monk.remove-hex",
  "monk.purge-conditions",
  "monk.signet-of-removal",
  "monk.purge-signet",
  "monk.empathic-removal",
  "monk.martyr",
  "monk.holy-veil",
  "monk.essence-bond",
  "monk.succor",
  "monk.vengeance",
  "monk.resurrect",
  "monk.light-of-dwayna",
  "monk.defenders-zeal",
  "monk.amity",
  "monk.rebirth",
  "monk.signet-of-devotion",
  "monk.divine-healing",
  "monk.heavens-delight",
  "monk.blessed-light",
  "monk.boon-signet",
  "monk.divine-boon",
  "monk.healers-boon",
  "monk.smiters-boon",
  "monk.watchful-healing",
  "monk.watchful-spirit",
  "monk.divine-intervention",
  "monk.unyielding-aura",
  "monk.divine-spirit",
  "monk.blessed-aura",
  "monk.holy-haste",
  "monk.scribes-insight",
  "monk.blessed-signet",
  "monk.spell-shield",
  "monk.spell-breaker",
  "monk.contemplation-of-purity",
  "monk.release-enchantments",
  "monk.withdraw-hexes",
  "monk.deny-hexes",
  "monk.peace-and-harmony",
  "ritualist.preservation",
  "ritualist.rejuvenation",
  "ritualist.mend-body-and-soul",
  "ritualist.spirit-light",
  "ritualist.wielders-boon",
  "ritualist.mending-grip",
  "ritualist.soothing-memories",
  "ritualist.ghostmirror-light",
  "ritualist.flesh-of-my-flesh",
  "ritualist.spirit-transfer",
  "ritualist.draw-spirit",
  "paragon.signet-of-return",
  "paragon.leaders-comfort",
  "paragon.signet-of-synergy",
  "paragon.angelic-bond",
  "ranger.comfort-animal",
  "ranger.revive-animal",
  "ranger.companionship",
  "ranger.heal-as-one",
  "assassin.deaths-charge",
  "assassin.heart-of-shadow",
  "assassin.shadow-refuge",
  "assassin.deaths-retreat",
  "dervish.imbue-health",
  "common.resurrection-signet",
];

/** Swung at arm's length (#5932): the one shot that draws nothing of its flight. */
const SWUNG = "paragon.spear-swipe";

/** Every strike with a signature, whatever its profession (#5279, #5330). */
const STRIKE_SKILLS = Object.keys(SKILL_SIGNATURES).filter(
  (id) =>
    SKILL_SIGNATURES[id]?.impact !== undefined && !FLOURISHES.includes(id) && !HEALS.includes(id),
);

function cast(clock: number, at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 100, y: 90 },
    feet: { x: 100, y: 110 },
    beat: { phase: "casting", skillId: "x", progress: (clock % 2) / 2, seconds: 2 },
    corpses: [],
    facing: { x: 1, y: 0 },
    clock,
    reducedMotion: false,
    seed: 3,
    ...at,
  };
}

/** A caster that shadow stepped to the strike's body. */
const STEPPED: Partial<ImpactFrame> = {
  step: { from: { x: 200, y: 200 }, to: { x: 272, y: 300 } },
};

/**
 * What a strike needs to draw at all: Flashing Blades' counter thrusts no
 * further than its reach, so its caster stands beside the body; Anthem of
 * Guidance, Anthem of Fury and the Motivation chants sing only when they put
 * their status on the singer (#5923, #5937, #5974, #5975, #5976); Seeping
 * Wound's seep is drawn only as the hex lands, not on its pulse (#5952); Deadly Arts' palms and chain readers draw on the body they were used
 * on (#5964); the jaws of Awe and Glowing Signet close only on the body the
 * skill was used on (#5933); steel's step is drawn only when its caster stepped
 * (#6008); Sadist's gain is drawn only on her own heal (#6009); Leader's Zeal
 * gathers only where Energy came (#5984); the no-attribute signets draw only
 * what was gained or lost (#5990); Smoke Powder Defense smears only the bodies
 * it blinded (#6038); Shadow Form's cut is red only for the Health its end took
 * (#6040); Harrier's and Grenth's Grasp close only on a foe left Crippled, and
 * Guiding Hands draws only the Blind it cured (#6005); Attacker's Insight and
 * Lyssa's Haste end only on a foe left Weak or interrupted, and Enchanted Haste
 * draws only the condition it cured (#6006); steel's strips and Signet of Malice
 * cut only what was lost (#6044); Vital Boon's lip sinks only under its heal,
 * and Conviction's brow drops only on a cure (#6017); Mark of Instability's fault
 * opens only under a foe knocked down (#6045); Signet of Pious Light gives only
 * what it spent (#6018); the zeals burst only on their own cast, and Pious
 * Renewal gives only Energy or Health (#6019), as the engines do (#6020); a
 * god answers only with what it gave or took (#6032), an intervention only with
 * what its end healed (#6034).
 */
const NEEDS: Readonly<Record<string, Partial<ImpactFrame>>> = {
  "assassin.flashing-blades": { caster: { x: 270, y: 279 }, casterFeet: { x: 270, y: 300 } },
  "assassin.assault-enchantments": { hits: [hit({ removedEnchantments: 1 })] },
  "assassin.augury-of-death": STEPPED,
  "assassin.aura-of-displacement": STEPPED,
  "assassin.dark-prison": STEPPED,
  "assassin.entangling-asp": { hits: [hit({ targeted: true })] },
  "assassin.expunge-enchantments": { hits: [hit({ targeted: true })] },
  "assassin.impale": { hits: [hit({ targeted: true })] },
  "assassin.iron-palm": { hits: [hit({ targeted: true, knocked: true })] },
  "assassin.lift-enchantment": { hits: [hit({ removedEnchantments: 1 })] },
  "assassin.mantis-touch": { hits: [hit({ targeted: true })] },
  "assassin.mark-of-instability": { hits: [hit({ knocked: true })] },
  "assassin.recall": STEPPED,
  "assassin.sadists-signet": { hits: [hit({ damage: 0, healedFor: 68 })] },
  "assassin.scorpion-wire": STEPPED,
  "assassin.seeping-wound": { hits: [hit({ targeted: true, applied: ["seeping-wound"] })] },
  "assassin.shadow-fang": STEPPED,
  "assassin.shadow-form": { hits: [hit({ damage: 0, healthLost: 1 })] },
  "assassin.shadow-meld": STEPPED,
  "assassin.shadow-of-haste": STEPPED,
  "assassin.shadow-prison": STEPPED,
  "assassin.shadow-walk": STEPPED,
  "assassin.signet-of-malice": { hits: [], casterRemoved: ["bleeding"] },
  "assassin.signet-of-twilight": { hits: [hit({ removedEnchantments: 1 })] },
  "assassin.smoke-powder-defense": { hits: [hit({ applied: ["blind"] })] },
  "assassin.spirit-walk": STEPPED,
  "assassin.swap": STEPPED,
  "assassin.vampiric-assault": { hits: [hit({ targeted: true, damage: 4 })] },
  "assassin.wastrels-collapse": STEPPED,
  "dervish.arcane-zeal": { energy: true },
  "dervish.attackers-insight": { hits: [hit({ applied: ["weakness"] })] },
  "dervish.avatar-of-balthazar": { hits: [hit({ applied: ["burning"] })] },
  "dervish.avatar-of-dwayna": { casterApplied: ["avatar-of-dwayna"] },
  "dervish.avatar-of-grenth": { hits: [hit({ applied: ["disease"] })] },
  "dervish.avatar-of-lyssa": { hits: [hit({ energyLost: 1 })] },
  "dervish.avatar-of-melandru": { casterApplied: ["avatar-of-melandru"] },
  "dervish.balthazars-rage": { casterApplied: ["balthazars-rage"] },
  "dervish.conviction": { hits: [hit({ removedIds: ["blind"] })] },
  "dervish.enchanted-haste": { casterRemoved: ["poison"] },
  "dervish.dwaynas-touch": { hits: [hit({ healed: 1 })] },
  "dervish.eremites-zeal": { energy: true },
  "dervish.faithful-intervention": { hits: [hit({ healed: 1, at: { x: 200, y: 281 } })] },
  "dervish.grenths-fingers": { casterApplied: ["grenths-fingers"] },
  "dervish.grenths-grasp": { hits: [hit({ applied: ["crippled"] })] },
  "dervish.guiding-hands": { casterRemoved: ["blind"] },
  "dervish.harriers-grasp": { hits: [hit({ applied: ["crippled"] })] },
  "dervish.heart-of-holy-flame": { casterApplied: ["heart-of-holy-flame"] },
  "dervish.lyssas-haste": { hits: [hit({ interrupted: true })] },
  "dervish.meditation": { energy: true },
  "dervish.mystic-corruption": { casterApplied: ["mystic-corruption"] },
  "dervish.mystic-healing": { hits: [hit({ healed: 1 })] },
  "dervish.mystic-vigor": { hits: [hit({ healed: 1 })] },
  "dervish.natural-healing": { hits: [hit({ healed: 1 })] },
  "dervish.pious-fury": { casterRemoved: ["dust-cloak"] },
  "dervish.pious-haste": { casterRemoved: ["dust-cloak"] },
  "dervish.pious-renewal": { energy: true },
  "dervish.pious-restoration": { hits: [hit({ healed: 1 })] },
  "dervish.rending-aura": { casterApplied: ["rending-aura"] },
  "dervish.rending-touch": { casterRemoved: ["dust-cloak"] },
  "dervish.signet-of-pious-light": { casterRemoved: ["dust-cloak"] },
  "dervish.signet-of-pious-restraint": { hits: [hit({ applied: ["crippled"] })] },
  "dervish.vital-boon": { hits: [hit({ healed: 1 })] },
  "dervish.watchful-intervention": { hits: [hit({ healed: 1 })] },
  "dervish.zealous-renewal": { casterApplied: ["zealous-renewal"] },
  "paragon.anthem-of-fury": { casterApplied: ["anthem-of-fury"] },
  "paragon.anthem-of-guidance": { casterApplied: ["anthem-of-guidance"] },
  "paragon.aria-of-restoration": { casterApplied: ["aria-of-restoration"] },
  "paragon.aria-of-zeal": { casterApplied: ["aria-of-zeal"] },
  "paragon.awe": { hits: [hit({ targeted: true, applied: ["dazed"] })] },
  "paragon.ballad-of-restoration": { casterApplied: ["ballad-of-restoration"] },
  "paragon.burning-shield": { hits: [hit({ applied: ["burning"] })] },
  "paragon.cautery-signet": { casterApplied: ["burning"] },
  "paragon.chorus-of-restoration": { casterApplied: ["chorus-of-restoration"] },
  "paragon.energizing-chorus": { casterApplied: ["energizing-chorus"] },
  "paragon.glowing-signet": { hits: [hit({ targeted: true })] },
  "paragon.hexbreaker-aria": { casterApplied: ["hexbreaker-aria"] },
  "paragon.leaders-zeal": { energy: true },
  "paragon.lyric-of-purification": { casterApplied: ["lyric-of-purification"] },
  "paragon.lyric-of-zeal": { casterApplied: ["lyric-of-zeal"] },
  "paragon.remedy-signet": { hits: [hit({ damage: 0, removed: 1 })] },
  "paragon.signet-of-aggression": { casterWordSpent: true },
  "paragon.song-of-concentration": { casterApplied: ["song-of-concentration"] },
  "paragon.song-of-power": { casterApplied: ["song-of-power"] },
  "paragon.song-of-purification": { casterApplied: ["song-of-purification"] },
  "paragon.song-of-restoration": { casterApplied: ["song-of-restoration"] },
  "paragon.zealous-anthem": { casterApplied: ["zealous-anthem"] },
};

/** `id`'s strike whose hit is the body it was used on: some draw only from that one. */
function used(id: string, age: number, at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, { hits: [hit({ targeted: true })], ...NEEDS[id], ...at });
}

describe("every strike (#5279)", () => {
  it.each(STRIKE_SKILLS)("%s: a strike draws while it plays, nothing once it has played", (id) => {
    const art = signatureOf(id)?.impact;
    if (art === undefined) {
      return;
    }
    const paint = (frame: ImpactFrame) => (painter: SignaturePainter) => {
      art.paintGround(painter, frame);
      art.paintAir(painter, frame);
    };
    const healed = { hits: [hit({ healed: 1, damage: 0, targeted: true })] };
    expect(seen(paint(used(id, 0.05))).length).toBeGreaterThan(0);
    const life = art.life(used(id, 0));
    expect(life).toBeGreaterThan(0);
    expect(life).toBeLessThanOrEqual(10);
    for (const after of [used(id, life + 0.01), used(id, life + 0.01, healed)]) {
      expect(seen(paint(after))).toEqual([]);
    }
  });

  it.each(STRIKE_SKILLS)(
    "%s: nothing stays over a body past the 600 ms cap, nor past the still flash under reduced motion",
    (id) => {
      const art = signatureOf(id)?.impact;
      if (art === undefined) {
        return;
      }
      const air = (frame: ImpactFrame) => (painter: SignaturePainter) => {
        art.paintAir(painter, frame);
      };
      const variants: Partial<ImpactFrame>[] = [
        {},
        { energy: true },
        { hits: [hit({ healed: 1, damage: 0 })] },
        { hits: [hit({ knocked: true }), hit({ at: { x: 330, y: 310 } })] },
      ];
      for (const variant of variants) {
        const at = { ...NEEDS[id], ...variant };
        for (const age of [AIR_CAP, 0.8, 1.5]) {
          expect(seen(air(strike(age, at))), `${id} at ${String(age)} s`).toEqual([]);
        }
        for (const age of [STILL_FLASH, 0.4, 1.5]) {
          const still = strike(age, { ...at, reducedMotion: true });
          expect(seen(air(still)), `${id} still at ${String(age)} s`).toEqual([]);
        }
      }
    },
  );
  it.each(STRIKE_SKILLS)("%s: a strike holds still under reduced motion", (id) => {
    const art = signatureOf(id)?.impact;
    if (art === undefined) {
      return;
    }
    const paint = (age: number) => (painter: SignaturePainter) => {
      const frame = used(id, age, { reducedMotion: true, energy: true });
      art.paintGround(painter, frame);
      art.paintAir(painter, frame);
    };
    // Past the still flash, which shows for its first frames as a pop, not a motion.
    expect(seen(paint(0.2))).toEqual(seen(paint(0.41)));
  });

  it.each(STRIKE_SKILLS)(
    "%s: a shot draws in flight, and holds still under reduced motion",
    (id) => {
      const art = signatureOf(id)?.projectile;
      if (art === undefined) {
        return;
      }
      const paint = (frame: ProjectileFrame) => (painter: SignaturePainter) => {
        art.paintGround(painter, frame);
        art.paintAir(painter, frame);
      };
      if (id === SWUNG) {
        expect(art.noSprite).toBe(true);
        expect(seen(paint(shot(3)))).toEqual([]);
        return;
      }
      expect(art.noSprite).toBeUndefined();
      expect(seen(paint(shot(3))).length).toBeGreaterThan(0);
      expect(seen(paint(shot(3, { reducedMotion: true })))).toEqual(
        seen(paint(shot(3.37, { reducedMotion: true }))),
      );
    },
  );

  it.each(STRIKE_SKILLS)(
    "%s: a cast draws as it grows, and holds still under reduced motion",
    (id) => {
      const art = signatureOf(id)?.cast;
      if (art === undefined) {
        return;
      }
      const paint = (frame: CastFrame) => (painter: SignaturePainter) => {
        art.paintGround(painter, frame);
        art.paintAir(painter, frame);
      };
      expect(seen(paint(cast(1))).length).toBeGreaterThan(0);
      expect(seen(paint(cast(0.4, { reducedMotion: true })))).toEqual(
        seen(paint(cast(1.3, { reducedMotion: true }))),
      );
    },
  );
});

/** How light `colour` is, 0..1. */
function lightness(colour: number): number {
  return (
    (0.2126 * ((colour >> 16) & 0xff) +
      0.7152 * ((colour >> 8) & 0xff) +
      0.0722 * (colour & 0xff)) /
    255
  );
}

/**
 * How much lighter the lightest thing `paint` draws is than its darkest
 * fill: a dark mark with nothing lighter vanishes on a dark floor.
 */
function rimContrast(paint: (painter: SignaturePainter) => void): number {
  const shapes: { fill: boolean; light: number }[] = [];
  let fill = { colour: 0, alpha: 0 };
  let line = { colour: 0, alpha: 0 };
  const push = (style: { colour: number; alpha: number }, isFill: boolean): void => {
    if (style.alpha > 0.05) {
      shapes.push({ fill: isFill, light: lightness(style.colour) });
    }
  };
  paint({
    fillStyle: (colour: number, alpha: number) => {
      fill = { colour, alpha };
    },
    lineStyle: (_width: number, colour: number, alpha: number) => {
      line = { colour, alpha };
    },
    fillCircle: () => push(fill, true),
    fillTriangle: () => push(fill, true),
    fillPoints: () => push(fill, true),
    strokePoints: () => push(line, false),
    lineBetween: () => push(line, false),
    strokeCircle: () => push(line, false),
  });
  const darkest = Math.min(...shapes.filter((shape) => shape.fill).map((shape) => shape.light));
  return Math.max(...shapes.map((shape) => shape.light)) - darkest;
}

describe("dark marks keep a lit rim on dark floors (#5289)", () => {
  const LIT = 0.25;

  it.each([false, true])(
    "rims Meteor Shower's telegraph shadow in ember (reduced motion %s)",
    (reducedMotion) => {
      // One strike only, so the shadow falls on clean ground.
      const telegraph = frame(12.5, { pulses: [13], reducedMotion });
      expect(rimContrast((painter) => meteorArt().paintGround(painter, telegraph))).toBeGreaterThan(
        LIT,
      );
    },
  );

  it("holds the shadow's rim still under reduced motion", () => {
    const still = (clock: number): number =>
      seen((painter) =>
        meteorArt().paintGround(painter, frame(clock, { pulses: [13], reducedMotion: true })),
      ).reduce((sum, shape) => sum + shape.alpha, 0);
    expect(still(12.1)).toBeCloseTo(still(12.9), 6);
  });

  it("rims Meteor Shower's cooled scorch", () => {
    expect(
      rimContrast((painter) => meteorArt().paintAftermath(painter, frame(19.5), 1)),
    ).toBeGreaterThan(LIT);
  });

  it("rims Meteor's scorch once its cracks have cooled", () => {
    const meteor = signatureOf("elementalist.meteor")?.impact;
    expect(rimContrast((painter) => meteor?.paintGround(painter, strike(2.5)))).toBeGreaterThan(
      LIT,
    );
  });

  it("rims Inferno's settling soot once its flames are gone", () => {
    const inferno = signatureOf("elementalist.inferno")?.impact;
    expect(rimContrast((painter) => inferno?.paintGround(painter, strike(1.3)))).toBeGreaterThan(
      LIT,
    );
  });

  it.each(FIRE_AREAS)("%s: rims its aftermath in ember", (id) => {
    const over = area(id, area(id, 0).endsAt + 0.01);
    expect(rimContrast((painter) => areaArt(id).paintAftermath(painter, over, 1))).toBeGreaterThan(
      LIT,
    );
  });
});

const WARDS = [
  "elementalist.ward-against-harm",
  "elementalist.teinais-heat",
  // Earth Magic's wards (#5320).
  "elementalist.ward-against-melee",
  "elementalist.ward-against-elements",
  "elementalist.ward-against-foes",
  "elementalist.ward-of-stability",
  "elementalist.ward-of-weakness",
] as const;
/** Blood Magic's wells (#5357): a heart in the renderer's own pool, tested in dark-gifts.test.ts. */
const WELLS = [
  "necromancer.well-of-blood",
  "necromancer.well-of-power",
  "necromancer.well-of-silence",
  "necromancer.well-of-darkness",
  "necromancer.well-of-ruin",
  "necromancer.well-of-weariness",
  "necromancer.well-of-suffering",
  "necromancer.well-of-the-profane",
] as const;
/** The traps (#5582, #5583): the laid thing for the Ranger's team while armed, tested in steel-traps.test.ts. */
const TRAPS = [
  "ranger.barbed-trap",
  "ranger.vipers-nest",
  "ranger.tripwire",
  "ranger.snare",
  "ranger.piercing-trap",
  "ranger.flame-trap",
  "ranger.dust-trap",
  "ranger.spike-trap",
  "ranger.smoke-trap",
] as const;

function auraArt(id: string): GroundAuraArt {
  const art = signatureOf(id)?.groundAura;
  if (art === undefined) {
    throw new Error(`${id} has no aura art`);
  }
  return art;
}

/** `id`'s ward placed at 10 s for 12 s. */
function ward(clock: number, at: Partial<GroundAuraFrame> = {}): GroundAuraFrame {
  return { ...frame(clock, { startedAt: 10, endsAt: 22, radius: 40, seed: 11 }), ...at };
}

/** Everything a ward paints this frame while it lasts: its ground and its edge. */
function wardShapes(art: GroundAuraArt, at: GroundAuraFrame): Shapes {
  return seen((painter) => {
    art.paintGround(painter, at);
    art.paintEdge(painter, at);
  });
}

describe("ground auras: wards that never pulse (#5299)", () => {
  it("draws every aura from a skill whose ground effect never pulses", () => {
    const auras = Object.entries(SKILL_SIGNATURES).filter(([, signature]) => signature?.groundAura);
    expect(auras.map(([id]) => id).sort()).toEqual([...WARDS, ...WELLS, ...TRAPS].sort());
    for (const [id] of auras) {
      const skill = getSkill(id);
      expect(
        skill?.effects.some((effect) => effect.kind === "create-ground-effect"),
        id,
      ).toBe(true);
      expect(skill === undefined ? undefined : pulseTimes(skill, 0), id).toEqual([]);
    }
  });

  it("gives no skill both a pulse and an aura", () => {
    for (const [id, signature] of Object.entries(SKILL_SIGNATURES)) {
      expect(signature?.groundPulse !== undefined && signature.groundAura !== undefined, id).toBe(
        false,
      );
    }
  });

  it.each(WARDS)("%s: draws while it lasts, then only its aftermath, then nothing", (id) => {
    const art = auraArt(id);
    for (const clock of [10, 10.4, 16, 21.9]) {
      expect(wardShapes(art, ward(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    const over = ward(22.01);
    expect(wardShapes(art, over)).toEqual([]);
    expect(seen((painter) => art.paintAftermath(painter, over, 1)).length).toBeGreaterThan(0);
    expect(seen((painter) => art.paintAftermath(painter, over, 0))).toEqual([]);
  });

  it.each(WARDS)("%s: holds one still frame under reduced motion", (id) => {
    const art = auraArt(id);
    const still = (clock: number): Shapes => wardShapes(art, ward(clock, { reducedMotion: true }));
    expect(still(10.1).length).toBeGreaterThan(0);
    expect(still(10.1)).toEqual(still(21.8));
  });

  it.each(WARDS)("%s: paints its edge where the area ends, and inside its bounds", (id) => {
    const art = auraArt(id);
    const at = ward(15);
    const edge = seen((painter) => art.paintEdge(painter, at));
    const rings = edge.filter((shape) => shape.name === "strokeCircle");
    expect(rings.some((shape) => shape.args[2] === at.radius)).toBe(true);
    const box = art.bounds(at.x, at.y, at.radius);
    for (const shape of wardShapes(art, at).filter((one) => one.name === "fillCircle")) {
      const [cx = 0, cy = 0, round = 0] = shape.args;
      expect(cx - round).toBeGreaterThanOrEqual(box.left);
      expect(cx + round).toBeLessThanOrEqual(box.right);
      expect(cy - round).toBeGreaterThanOrEqual(box.top);
      expect(cy + round).toBeLessThanOrEqual(box.bottom);
    }
  });

  it("never fills a large saturated blue in the Water ward nor the Maelstrom", () => {
    const painter = fillRecorder();
    const aura = auraArt("elementalist.ward-against-harm");
    const vortex = signatureOf("elementalist.maelstrom")?.groundPulse;
    for (const clock of [10, 10.2, 11, 15, 21.8]) {
      const at = ward(clock);
      aura.paintGround(painter, at);
      aura.paintEdge(painter, at);
      const pulsing = area("elementalist.maelstrom", clock);
      vortex?.paintGround(painter, pulsing);
      vortex?.paintBurst(painter, pulsing);
    }
    expect(painter.fills.length).toBeGreaterThan(0);
    for (const fill of painter.fills) {
      const { hue, saturation } = hueOf(fill.colour);
      const blue =
        fill.alpha > 0.3 &&
        fill.size > 6 &&
        hue >= SATURATED_BLUE.fromHue &&
        hue <= SATURATED_BLUE.toHue &&
        saturation > SATURATED_BLUE.saturation;
      expect(blue, fill.colour.toString(16)).toBe(false);
    }
  });

  it("sinks Ward Against Harm's crystals into the stubs its aftermath melts, with no pop", () => {
    const art = auraArt("elementalist.ward-against-harm");
    const crystals = (paint: (painter: SignaturePainter) => void): Shapes =>
      seen(paint).filter((shape) => shape.name === "fillTriangle");
    const last = crystals((painter) => art.paintEdge(painter, ward(22 - 1e-6)));
    const first = crystals((painter) => art.paintAftermath(painter, ward(22), 1));
    expect(last.length).toBeGreaterThan(0);
    expect(first).toHaveLength(last.length);
    for (const [index, shape] of first.entries()) {
      expect(shape.alpha).toBeCloseTo(last[index]?.alpha ?? -1, 4);
      for (const [arg, value] of shape.args.entries()) {
        expect(value).toBeCloseTo(last[index]?.args[arg] ?? Number.NaN, 3);
      }
    }
  });

  it("keeps Teinai's Heat warm orange, never red", () => {
    const painter = fillRecorder();
    const heat = auraArt("elementalist.teinais-heat");
    for (const clock of [10, 10.2, 15, 21.8]) {
      heat.paintGround(painter, ward(clock));
      heat.paintEdge(painter, ward(clock));
    }
    expect(painter.fills.length).toBeGreaterThan(0);
    for (const fill of painter.fills) {
      const { hue } = hueOf(fill.colour);
      expect(hue, fill.colour.toString(16)).toBeGreaterThanOrEqual(20);
      expect(hue, fill.colour.toString(16)).toBeLessThanOrEqual(60);
    }
  });
});

describe("strikeSeen (#5403)", () => {
  const view = { left: 0, top: 0, right: 800, bottom: 600 };
  const hitArt: ImpactArt = {
    life: () => 1,
    paintGround: () => undefined,
    paintAir: () => undefined,
    bounds: (x, y, radius) => ({
      left: x - radius,
      top: y - radius,
      right: x + radius,
      bottom: y + radius,
    }),
  };
  const handArt: ImpactArt = {
    ...hitArt,
    casterBounds: (hand) => ({
      left: hand.x - 8,
      top: hand.y - 8,
      right: hand.x + 8,
      bottom: hand.y + 8,
    }),
  };
  const inView = { x: 400, y: 300 };
  const offView = { x: 2000, y: 300 };

  it("is seen by its hit, wherever its caster stands", () => {
    expect(strikeSeen(handArt, strike(0, { at: inView, caster: offView }), view)).toBe(true);
    expect(strikeSeen(hitArt, strike(0, { at: inView, caster: offView }), view)).toBe(true);
  });

  it("is seen by its caster's hand only for an art that draws there", () => {
    expect(strikeSeen(handArt, strike(0, { at: offView, caster: inView }), view)).toBe(true);
    expect(strikeSeen(hitArt, strike(0, { at: offView, caster: inView }), view)).toBe(false);
  });

  it("is not seen with both off view, or with its caster gone", () => {
    expect(strikeSeen(handArt, strike(0, { at: offView, caster: offView }), view)).toBe(false);
    expect(
      strikeSeen(
        handArt,
        strike(0, { at: offView, caster: undefined, casterFeet: undefined }),
        view,
      ),
    ).toBe(false);
  });

  it("is seen by any one hit's box only for an art that asks (#5486)", () => {
    const farArt: ImpactArt = {
      ...hitArt,
      hitBounds: (at) => ({ left: at.x - 8, top: at.y - 8, right: at.x + 8, bottom: at.y + 8 }),
    };
    const far = strike(0, {
      at: offView,
      caster: offView,
      hits: [hit({ at: offView }), hit({ at: inView })],
    });
    expect(strikeSeen(farArt, far, view)).toBe(true);
    expect(strikeSeen(hitArt, far, view)).toBe(false);
    expect(strikeSeen(farArt, { ...far, hits: [hit({ at: offView })] }, view)).toBe(false);
  });
});

describe("areaArtOf: a trap's laid thing only while armed (#5583)", () => {
  const FLAME = "ranger.flame-trap";

  it("gives an armed Flame Trap its pot and the sprung area nothing", () => {
    expect(areaArtOf(FLAME, true)).toBe(signatureOf(FLAME)?.groundAura);
    expect(areaArtOf(FLAME, true)).toBeDefined();
    expect(areaArtOf(FLAME, false)).toBeUndefined();
  });

  it("keeps a ward's aura either way: it is no trap", () => {
    const ward = "elementalist.ward-against-melee";
    expect(areaArtOf(ward, true)).toBe(signatureOf(ward)?.groundAura);
    expect(areaArtOf(ward, false)).toBe(signatureOf(ward)?.groundAura);
  });

  it("keeps Healing Spring's well for everyone: a pulse area", () => {
    const spring = "ranger.healing-spring";
    expect(areaArtOf(spring, false)).toBe(signatureOf(spring)?.groundPulse);
    expect(areaArtOf(spring, false)).toBeDefined();
  });

  it.each([
    "ranger.barbed-trap",
    "ranger.vipers-nest",
    "ranger.tripwire",
    "ranger.snare",
    "ranger.piercing-trap",
  ])("still draws %s, always armed", (id) => {
    expect(areaArtOf(id, true)).toBe(signatureOf(id)?.groundAura);
    expect(areaArtOf(id, true)).toBeDefined();
  });
});

describe("a status given to the pet is the skill's own (#5666)", () => {
  const ownOf = (id: string): string[] => {
    const skill = getSkill(id);
    expect(skill, id).toBeDefined();
    return skill === undefined ? [] : ownStatusesOf(skill);
  };
  /** Every status id a skill gives a pet, top-level, as the catalog writes them. */
  const petStatuses = (skill: Skill): string[] =>
    skill.effects.flatMap((effect) =>
      effect.kind === "companion-gains-status" ? [effect.statusId] : [],
    );
  const givers = [...SKILLS_BY_ID.values()].filter((skill) => petStatuses(skill).length > 0);

  it("takes Strike as One's pet half after its own, Feral Aggression's and Run as One's once", () => {
    expect(ownOf("ranger.strike-as-one")).toEqual(["strike-as-one", "strike-as-one-pet"]);
    expect(ownOf("ranger.feral-aggression")).toContain("feral-aggression");
    expect(ownOf("ranger.run-as-one").filter((id) => id === "run-as-one")).toHaveLength(1);
  });

  it("finds the three skills that give their pet a status", () => {
    expect(givers.map((skill) => skill.id).sort()).toEqual([
      "ranger.feral-aggression",
      "ranger.run-as-one",
      "ranger.strike-as-one",
    ]);
  });

  it("shares no pet status with another skill's own statuses", () => {
    for (const giver of givers) {
      for (const statusId of petStatuses(giver)) {
        const others = [...SKILLS_BY_ID.values()].filter(
          (skill) => skill.id !== giver.id && ownStatusesOf(skill).includes(statusId),
        );
        expect(
          others.map((skill) => skill.id),
          statusId,
        ).toEqual([]);
      }
    }
  });

  it("wears a pet status as its giver's look, and nothing while the giver has none", () => {
    for (const giver of givers) {
      const look = signatureOf(giver.id)?.onBody;
      for (const statusId of petStatuses(giver)) {
        expect(onBodyOf(statusId)?.skillId, statusId).toBe(
          look === undefined ? undefined : giver.id,
        );
      }
    }
  });
});
