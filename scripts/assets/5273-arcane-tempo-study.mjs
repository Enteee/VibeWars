// Study board for #5273, Mesmer Fast Casting board A: the tempo skills and
// the copies. Mantra of Recovery, Symbolic Posture, Symbolic Celerity,
// Persistence of Memory, Keystone Signet, Psychic Instability, Power Return,
// Stolen Speed, Arcane Languor, Echo, Arcane Echo, Arcane Mimicry and
// Symbols of Inspiration: four beats each (cast, worn or the land, the pay,
// the end or the other case), over the renderer's bodies, rings, halo and
// bars, at study zoom with close-ups; then the kit on four floors and a
// reads-apart row.
//
// It stacks on Inspiration board D (`arcane-economy-vocab.mjs`) with the
// dial, the seal dial, the quick seal, the rebound, the keystone, the echo
// charm, the crown, the slow and languor panes, the shock, the refund and
// the burst (`arcane-tempo-vocab.mjs`).
//
// `node scripts/assets/5273-arcane-tempo-study.mjs` writes
// `docs/art/5273-arcane-tempo-study.png`. The doc beside it is the study.
import {
  C,
  body,
  f,
  line,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { arcaneTempoVocab } from "./arcane-tempo-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = arcaneTempoVocab(S);
const D2 = arcaneTempoVocab(2.4); // the stack close-up
const D36 = arcaneTempoVocab(3.6); // the charm and glyph friezes
const D16 = arcaneTempoVocab(1.6); // row 0
const D1 = arcaneTempoVocab(1); // game zoom
const { BODY, R, TAU, ARCANE, GOLD, TRAIN, HALL, WET_SAND, HEAVENLY, BRASS, PINK } = D;
const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, bar?: boolean, down?: boolean }} Actor */
/** @typedef {Actor & { S: number }} Figure */

/**
 * A body with the renderer's marks: health bar, cast bar, brass ring, elite
 * gold, hex halo, or the lying pose.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const r = BODY * Z;
  if (o.down) return (o.under ?? "") + D.fallen([x, y], o.team) + (o.over ?? "");
  let s = o.under ?? "";
  s += body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.enchanted) {
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 3.25 * Z)}" fill="none" stroke="${BRASS}" stroke-width="${f(1.5 * Z)}"/>`;
  }
  if (o.elite) {
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 5 * Z)}" fill="none" stroke="${GOLD}" stroke-width="${f(1.2 * Z)}" stroke-opacity="0.7"/>`;
  }
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.hexed) {
    const cy = y - r - 13 * Z - 0.3 * r,
      pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + TAU / 12;
      pts.push([x + Math.cos(a) * r, cy + Math.sin(a) * 0.3 * r]);
    }
    s += line(pts.slice(0, 5), VIOLET, 2 * Z, 0.9);
  }
  if (o.cast !== undefined) {
    const top = y - r - 19 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * o.cast)}" height="${f(h)}" fill="${CAST_FILL}"/>`;
  }
  return s;
};

/** A panel scene: ground art, bodies (each with its marks) back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure({ ...a, S: o.Z ?? S });
  s += o.air ?? "";
  return s;
};
/** A mark placed on an actor. @param {Actor} a @param {Mark[]} marks */
const wear = (a, ...marks) => ({
  ...a,
  under: (a.under ?? "") + marks.map((m) => m.under).join(""),
  over: (a.over ?? "") + marks.map((m) => m.over).join(""),
});
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k, health });
/** A knocked-down body. @param {Pt} b */
const down = (b, team = C.foe) => /** @type {Actor} */ ({ x: b[0], y: b[1], team, down: true });
/** A Mesmer wearing a tempo stance or enchantment. @param {Pt} b @param {import("./arcane-tempo-vocab.mjs").Tempo} kind @param {import("./arcane-tempo-vocab.mjs").TempoOpts} [o] @param {ReturnType<typeof arcaneTempoVocab>} [V] */
const wearing = (b, kind, o = {}, V = D) => {
  const stance = kind === "recovery" || kind === "posture";
  const ench =
    kind === "celerity" || kind === "memory" || kind === "echo" || kind === "arcane-echo";
  return wear(
    {
      ...plain(b, C.friend),
      enchanted: ench,
      elite: kind === "recovery" || kind === "keystone" || kind === "echo" || kind === "symbols",
    },
    V.tempo(b, kind, { ...o, stance }),
  );
};
/** A foe wearing a tempo hex: the halo and the pane. @param {Pt} b @param {import("./arcane-tempo-vocab.mjs").TempoGlyph} glyph @param {import("./arcane-tempo-vocab.mjs").HexOpts} [o] @param {ReturnType<typeof arcaneTempoVocab>} [V] */
const hexedWith = (b, glyph, o = {}, V = D) =>
  wear({ ...plain(b, C.foe, 0.7), hexed: true }, V.tempoHex(b, glyph, { elite: true, ...o }));

const CAST = /** @type {Pt} */ ([66, 136]);
const TGT = /** @type {Pt} */ ([192, 106]);
const M = /** @type {Pt} */ ([125, 128]);
const ALLY = /** @type {Pt} */ ([192, 118]);

/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------------
{
  const rnd = prng(1);
  const a = /** @type {Pt} */ ([62, 126]);
  const b = /** @type {Pt} */ ([150, 126]);
  const foes = /** @type {Pt[]} */ ([
    [150, 112],
    [206, 92],
    [196, 160],
  ]);
  rows.push({
    name: "Family language, continued: the Mesmer bending time. The dial, the charms, the slow, the shock: time, when the frame never says how fast",
    beats: [
      scene({
        Z: 1.6,
        actors: [wearing(a, "recovery", { hand: 0.2 }, D16), wearing(b, "memory", {}, D16)],
        air:
          text(16, 188, "the hoop and the brass ring: the renderer's", 9, C.inkDim) +
          text(16, 200, "the charm is ours: a stance's (the dial),", 9, C.inkDim) +
          text(16, 212, "or an enchantment's (the rebound)", 9, C.inkDim),
      }),
      scene({
        Z: 1.6,
        actors: [hexedWith(a, "slow", { rnd }, D16), hexedWith(b, "languor", { rnd }, D16)],
        air:
          text(16, 188, "the halo and the slot: the hex board's", 9, C.inkDim) +
          text(16, 200, "the glyph is ours: the slow (two sheets),", 9, C.inkDim) +
          text(16, 212, "the languor (a mote under a lid)", 9, C.inkDim),
      }),
      scene({
        Z: 1.6,
        actors: [
          casting([48, 150], C.friend, 0.9, 0.8),
          down(foes[0]),
          down(foes[1]),
          down(foes[2]),
        ],
        air: D16.shock(foes[0], 0.7) + D16.snap(foes[0], [48, 150]),
      }),
      scene({
        Z: 1.6,
        actors: [
          wear(
            wearing(a, "symbols", { team: C.foe }, D16),
            D16.borrowed(a, C.foe, { elite: true, t: 0.9 }),
          ),
        ],
        air:
          text(16, 188, "the crown at the hoop's top: Symbols worn;", 9, C.inkDim) +
          text(16, 200, "the held pane is the owner's bar's,", 9, C.inkDim) +
          text(16, 212, "drawn here to say where the copy lives", 9, C.inkDim),
      }),
    ],
    captions: [
      "THE CHARM is where this board lives. Fast Casting's speed and recharge never reach the frame, so a tempo skill is seen only as its worn status: the hoop or the brass ring, with a charm at the top that says which. THE DIAL is the time glyph: a glass ring, one pink hand.",
      "THE SLOW and THE LANGUOR are hex board panes with a tempo glyph: a sheet with a longer sheet beside it (casts take twice as long), a mote under a lid (each spell lowers the ceiling). Both are `applied` on the hit; neither pays a visible beat: neither has one on the wire.",
      "THE SHOCK is the one loud frame on the board: Psychic Instability's interrupt (the interrupts board's snap at the hand) with the target and the adjacent foes down, and a pink ground ring thrown from the target to them. Every body down is a hit with `knocked`.",
      "THE CROWN and the copies. Echo, Arcane Echo, Arcane Mimicry and Symbols put a skill on the owner's bar and tell nobody else. What is left is the cast and, where the status lasts, a charm: the echo charm (a pane with its ghost), the crown (a gold pane, the foe's dot).",
    ],
  });
}

// 1 Mantra of Recovery ------------------------------------------------------------------
{
  rows.push({
    name: "Mantra of Recovery (elite stance, 5e, 0 s, 15 s): 17 s, your spells recharge 33% faster. The dial",
    beats: [
      scene({ actors: [wearing(M, "recovery", { k: 0.5, hand: 0 })] }),
      scene({ actors: [wearing(M, "recovery", { hand: 0.2 })] }),
      scene({
        actors: [
          wear(
            { ...casting(M, C.friend, 0.7), elite: true },
            D.tempo(M, "recovery", { stance: true, hand: 0.45 }),
          ),
        ],
        air: D.casting(M, TGT),
      }),
      scene({ actors: [wearing(M, "recovery", { t: 0.1, hand: 0.95 })] }),
    ],
    captions: [
      "CAST: a stance, no cast time. The hoop forms over the shoulders (the renderer's stance band, keyed on the status) and the dial comes last at its top, hand straight up. Elite: the gold ring at the feet is the renderer's. `applied` on the caster is the whole read.",
      "WORN: the dial on the hoop for 17 s, the hand drifting round with the status's time (endsAt is on the snapshot). It says 'this Mesmer's spells come back sooner', which nobody but the Mesmer can check: there is no recharge on the wire for any other body.",
      "THE PAY, which is none of ours: a spell cast under it recharges a third faster on the owner's bar, and that is all that happens. The cast is the family's plain cast. No event, no field, nothing to key on: the pay is CUT and the worn dial carries the skill alone.",
      "THE END: the hoop and the dial fade with the status at 17 s. A stance ends early when another stance is taken; the hoop goes the same way. Nothing cracks, nothing pays: a mantra that only bent time leaves nothing when the time is up.",
    ],
  });
}

// 2 Symbolic Posture ------------------------------------------------------------------
{
  rows.push({
    name: "Symbolic Posture (stance, 10e, 0 s, 20 s): 17 s, your next signet recharges 68% faster. The seal dial",
    beats: [
      scene({ actors: [wearing(M, "posture", { k: 0.5, hand: 0 })] }),
      scene({ actors: [wearing(M, "posture", { hand: 0.2 })] }),
      scene({
        actors: [
          wear(
            casting(M, C.friend, 0.8),
            D.tempo(M, "posture", { stance: true, lit: 0.8, hand: 0.5 }),
          ),
        ],
        air: D.seal(M, 0.8),
      }),
      scene({ actors: [plain(M, C.friend)], air: D.band(M, { a: 0.25, t: 0.1 }) }),
    ],
    captions: [
      "CAST: a stance, no cast time; the hoop forms and the seal dial hangs at its top: a small seal (the family's signet mark) with the dial over it. One use, one signet: the charm is a promise about the next seal.",
      "WORN: up to 17 s waiting for a signet. The hand drifts as on the dial. A Mesmer wearing it and not casting signets is wasting it, and the board does not say so: the charm is the status, not advice.",
      "THE PAY: the signet cast (the seal at the chest, the renderer's cast bar) and the charm lit as the status ends with the use. The flash keys on the status's end, which the snapshot shows; the faster recharge is the owner's bar's and is CUT.",
      "THE END, the other way: 17 s with no signet cast. The hoop fades with nothing lit. A stance taken over it ends it the same way. Either way the charm never flashed: a Posture that paid and one that did not look different only in that one frame.",
    ],
  });
}

// 3 Symbolic Celerity ------------------------------------------------------------------
{
  rows.push({
    name: "Symbolic Celerity (enchantment, 15e, 1 s, 30 s): 55 s, your signets use Fast Casting instead of their own attribute. The quick seal",
    beats: [
      scene({
        actors: [wear(casting(M, C.friend, 0.6), D.tempo(M, "celerity", { k: 0.5 }))],
        air: D.casting(M, M),
      }),
      scene({ actors: [wearing(M, "celerity")] }),
      scene({
        actors: [wear({ ...casting(M, C.friend, 0.8), enchanted: true }, D.tempo(M, "celerity"))],
        air: D.seal(M, 0.8),
      }),
      scene({
        actors: [wear(plain(M, C.friend), D.tempo(M, "celerity", { t: 0.1 }))],
        air: D.enchRing(M, 0.3, 1.05, prng(31)),
      }),
    ],
    captions: [
      "CAST: a one-second self enchantment: the family's cast glow at the hand, and the brass ring (the renderer's) closing as the quick seal forms over it: the small seal with two pink speed ticks beside it. Enchantment cast, enchantment ring: nothing new under the charm.",
      "WORN: 55 s, the longest status on the board. The quick seal on the brass ring and nothing else: the enchantment changes which attribute a signet reads, and that is a number inside the server. No tick, no drift: there is nothing to count.",
      "THE PAY: a signet cast under it. The seal at the chest is the renderer's, and it looks exactly as it would without Celerity: `borrowsAttribute` sends no event and the charm cannot light. CUT, and said so: a Celerity signet and a plain one are the same frame.",
      "THE END: 55 s, or a strip. The brass ring and the quick seal fade together; a stripped enchantment is the steal board's discharge if the stripper has a look, and the ring simply gone otherwise. Nothing of ours on the end.",
    ],
  });
}

// 4 Persistence of Memory ------------------------------------------------------------------
{
  const foe = /** @type {Pt} */ ([196, 112]);
  rows.push({
    name: "Persistence of Memory (enchantment, 5e, 1 s, 20 s): 17 s; when a foe interrupts a spell of yours, that spell recharges at once. The rebound",
    beats: [
      scene({
        actors: [wear(casting(M, C.friend, 0.6), D.tempo(M, "memory", { k: 0.5 }))],
        air: D.casting(M, M),
      }),
      scene({ actors: [wearing(M, "memory")] }),
      scene({
        actors: [
          wear({ ...casting(M, C.friend, 0.4), enchanted: true }, D.tempo(M, "memory")),
          plain(foe),
        ],
        air: D.snap(M, foe) + D.casting(foe, M, 0.6),
      }),
      scene({
        actors: [wear({ ...plain(M, C.friend), enchanted: true }, D.tempo(M, "memory"))],
        air: D.swing(foe, M),
      }),
    ],
    captions: [
      "CAST: a one-second self enchantment, the brass ring closing and the rebound forming at its top: a small ring with the snap's pink jag caught inside it. The interrupts board's mark, kept: it says 'an interrupt is expected here'.",
      "WORN: 17 s. A Mesmer wearing the rebound is one a foe should think twice about interrupting, and the charm is the tell for that foe: it is the one worn mark on this board aimed at the other team's eyes.",
      "THE PAY: a foe's interrupt lands (the snap at the Mesmer's hand is the interrupter's, from `interrupted` on the Mesmer as that strike's hit) and the spell comes back at once. The recharge reset has no event and is CUT; the rebound does not light.",
      "THE OTHER CASE: the trigger is `bearer-interrupted` while casting a spell. A signet or a swing interrupted gives the snap and nothing back, and the frame cannot tell the two apart anyway. The charm stays as it was; the status does not end on use.",
    ],
  });
}

// 5 Keystone Signet ------------------------------------------------------------------
{
  const rnd = prng(51);
  const t = /** @type {Pt} */ ([186, 110]);
  const adj = /** @type {Pt[]} */ ([
    [222, 90],
    [226, 140],
    [160, 150],
  ]);
  rows.push({
    name: "Keystone Signet (elite signet, 0e, 1 s, 15 s): other signets recharge; 20 s, your next 5 signets at a foe hit every adjacent foe (51, interrupt). The keystone",
    beats: [
      scene({
        actors: [
          wear({ ...casting(M, C.friend, 0.8), elite: true }, D.tempo(M, "keystone", { k: 0.5 })),
        ],
        air: D.seal(M, 0.8),
      }),
      scene({ actors: [wearing(M, "keystone")] }),
      scene({
        actors: [
          wear(
            { ...casting(CAST, C.friend, 0.9), elite: true },
            D.tempo(CAST, "keystone", { lit: 0.6 }),
          ),
          plain(t),
          ...adj.map((p) => plain(p)),
        ],
        air: D.seal(CAST, 0.9) + D.burst(t, adj, 0.5),
      }),
      scene({
        actors: [
          wear(
            { ...casting(CAST, C.friend, 0.9), elite: true },
            D.tempo(CAST, "keystone", { t: 0.1 }),
          ),
          plain(t),
          ...adj.map((p) => plain(p)),
        ],
        air:
          D.seal(CAST, 0.9) +
          D.burst(t, adj, 0.9, 0.7) +
          D.motes(D.charmAt(CAST), 3, rnd, 0.6, 1, 0.6),
      }),
    ],
    captions: [
      "CAST: a one-second signet, no cost: the seal at the chest, elite gold, and the keystone forming: a gold seal with five pips in an arc over it. The other signets recharging is `recharge-others` with no event, owner's bar only: CUT.",
      "WORN: 20 s, the keystone at the charm point with no ring under it (a signet's effect is neither stance nor enchantment: the charm hangs alone). The pips are five and stay five: the snapshot has the status's time, not its count.",
      "THE PAY, the burst: a later signet at a foe. The strike arrives as its own entry under Keystone's id, the Mesmer as caster: the gold ground ring from the target and the snap on every adjacent foe, each a hit with `damage` and `interrupted`. The 51 is the renderer's.",
      "THE END: the fifth use. The last burst plays and the status goes (`status-expired` with it); the keystone's pips scatter as three motes and the charm is gone. A fifth burst and a first look the same but for that: the count was never on the frame.",
    ],
  });
}

// 6 Psychic Instability ------------------------------------------------------------------
{
  const t = /** @type {Pt} */ ([186, 108]);
  const adj = /** @type {Pt[]} */ ([
    [224, 92],
    [222, 144],
  ]);
  rows.push({
    name: "Psychic Instability (elite spell, 5e, 1/4 s, 20 s): interrupt; if it interrupts, the target and all adjacent foes are knocked down 3 s. The shock",
    beats: [
      scene({
        actors: [
          { ...casting(CAST, C.friend, 0.5), elite: true },
          casting(t, C.foe, 0.5),
          ...adj.map((p) => plain(p)),
        ],
        air: D.casting(CAST, t) + D.casting(t, CAST),
      }),
      scene({
        actors: [{ ...plain(CAST, C.friend), elite: true }, down(t), ...adj.map((p) => plain(p))],
        air: D.snap(t, CAST) + D.shock(t, 0.15),
      }),
      scene({
        actors: [{ ...plain(CAST, C.friend), elite: true }, down(t), ...adj.map((p) => down(p))],
        air: D.shock(t, 0.7),
      }),
      scene({
        actors: [
          { ...casting(CAST, C.friend, 0.95), elite: true },
          casting(t, C.foe, 0.5),
          ...adj.map((p) => plain(p)),
        ],
        air:
          D.casting(CAST, t) +
          D.casting(t, CAST) +
          text(28, 200, "failed: no hit, nothing of ours", 9, C.inkDim),
      }),
    ],
    captions: [
      "CAST: a quarter second at a casting foe, the family's cast at the hand. Below Fast Casting 5 it fails half the time (#5315): `spell-failed` on the caster, no target hit. The cast is all that shows for that case, by design.",
      "THE LAND: the interrupts board's snap at the foe's hand (`interrupted` on the hit) and the foe down (`knocked`, the renderer's lying pose). THE SHOCK starts here: a pink ground ring at the target's feet, the first frame.",
      "THE PAY: the ring travels to the adjacent reach as every adjacent foe falls, each its own hit with `knocked` in the same entry. The ring is ours; the bodies down are the renderer's. It keys on `knocked`, not on what was interrupted.",
      "THE OTHER CASE: the cast fails (the low-rank half). The server logs `spell-failed` on the caster and no hit exists, so no snap, no shock, no fall. The renderer floats what it floats; nothing of ours plays on a failure, exactly as the epic asks.",
    ],
  });
}

// 7 Power Return ------------------------------------------------------------------
{
  const rnd = prng(71);
  const t = /** @type {Pt} */ ([186, 108]);
  rows.push({
    name: "Power Return (spell, 5e, 1/4 s, 7 s): interrupt a spell or chant; if it does, the foe gains 6 Energy. The refund",
    beats: [
      scene({
        actors: [casting(CAST, C.friend, 0.5), casting(t, C.foe, 0.5)],
        air: D.casting(CAST, t) + D.casting(t, CAST),
      }),
      scene({ actors: [plain(CAST, C.friend), plain(t)], air: D.snap(t, CAST) }),
      scene({
        actors: [plain(CAST, C.friend), plain(t)],
        air: D.snap(t, CAST, 0.6) + D.refund(t, rnd, 0.4),
      }),
      scene({
        actors: [plain(CAST, C.friend), plain(t)],
        air: D.swing(t, CAST) + text(28, 200, "a swing: interrupt-missed, no hit", 9, C.inkDim),
      }),
    ],
    captions: [
      "CAST: a quarter second at a casting foe. The cheapest interrupt the Mesmer has and the one that gives something back: the board's one payoff that lands on the other team as a gift.",
      "THE LAND: the snap at the foe's hand, `interrupted` on the hit. Up to here Power Return is any interrupt on the interrupts board, and it should be: the snap is the family's interrupt and no skill gets a second one.",
      "THE PAY, the refund: two motes into the FOE's head, board A's gain given away. It is `energy-gain` on the target in the same entry and the client drops it today: ImpactHit has `energyLost`, no gain. WANTED: `energyGained` on the hit, a client-side join.",
      "THE OTHER CASE: the foe was swinging, not casting. `only: spell-or-chant` makes that `interrupt-missed`: no hit, no snap, no refund, and the renderer floats the miss. Until the join exists the refund is CUT and the row ends at the snap.",
    ],
  });
}

// 8 Stolen Speed ------------------------------------------------------------------
{
  const rnd = prng(81);
  const t = /** @type {Pt} */ ([186, 108]);
  const adj = /** @type {Pt[]} */ ([
    [224, 92],
    [222, 144],
  ]);
  rows.push({
    name: "Stolen Speed (elite hex, 5e, 1 s, 12 s): 8.2 s on the target and all adjacent foes: their spells twice as slow, yours half as slow. The slow",
    beats: [
      scene({
        actors: [
          { ...casting(CAST, C.friend, 0.6), elite: true },
          plain(t),
          ...adj.map((p) => plain(p)),
        ],
        air: D.castHex(CAST, t, rnd),
      }),
      scene({
        actors: [
          { ...plain(CAST, C.friend), elite: true },
          hexedWith(t, "slow", { lit: true, rnd }),
          ...adj.map((p) => hexedWith(p, "slow", { k: 0.7, rnd })),
        ],
      }),
      scene({
        actors: [
          { ...casting(CAST, C.friend, 0.3), elite: true },
          hexedWith(t, "slow", { rnd }),
          ...adj.map((p) => hexedWith(p, "slow", { rnd })),
        ],
        air: D.casting(CAST, t) + D.casting(t, CAST),
      }),
      scene({
        actors: [
          { ...plain(CAST, C.friend), elite: true },
          hexedWith(t, "slow", { crack: 2, rnd }),
          ...adj.map((p) => hexedWith(p, "slow", { crack: 2, rnd })),
        ],
      }),
    ],
    captions: [
      "CAST: a one-second hex at a foe, the family's hex cast. Three foes stand adjacent; the splash is decided on the server at the landing, and the cast does not know yet who it will catch.",
      "THE LAND: the slow pane at the slot on the target (lit, the first frame) and on every adjacent foe, forming. The splash's `status-applied` events sit in the same entry, so each slowed foe is its own hit with `applied`: three panes, three hits, one strike.",
      "WORN, both halves: a slowed foe casts twice as slow and the Mesmer twice as fast. Neither shows: the cast bar is the renderer's, runs at the real speed, and no field says why. The pane is the whole tell for the foe; the Mesmer's half is CUT, nothing worn on the caster.",
      "THE END: 8.2 s, the panes crack and go, each on its own clock (they were applied together, so they go together). A hex removed early is the cleanse's look. Nothing pays at the end: the time was the pay.",
    ],
  });
}

// 9 Arcane Languor ------------------------------------------------------------------
{
  const rnd = prng(91);
  const t = /** @type {Pt} */ ([186, 108]);
  rows.push({
    name: "Arcane Languor (elite hex, 10e, 2 s, 15 s): 8.2 s, each spell the foe casts adds 10 overcast. The languor",
    beats: [
      scene({
        actors: [{ ...casting(CAST, C.friend, 0.4), elite: true }, plain(t)],
        air: D.castHex(CAST, t, rnd),
      }),
      scene({
        actors: [
          { ...plain(CAST, C.friend), elite: true },
          hexedWith(t, "languor", { lit: true, rnd }),
        ],
      }),
      scene({
        actors: [
          { ...plain(CAST, C.friend), elite: true },
          wear(
            { ...casting(t, C.foe, 0.7, 0.7), hexed: true },
            D.tempoHex(t, "languor", { elite: true, rnd }),
          ),
        ],
        air: D.casting(t, CAST),
      }),
      scene({
        actors: [
          { ...plain(CAST, C.friend), elite: true },
          hexedWith(t, "languor", { crack: 2, rnd }),
        ],
      }),
    ],
    captions: [
      "CAST: two seconds at a foe, the family's long hex cast. The slowest cast on the board for the hex that taxes the foe's own casting; the irony is the catalog's.",
      "THE LAND: the languor pane at the slot, lit: a mote under a lid, the ceiling lowered. `applied` on the hit, one foe, no splash. The elite's gold edge on the pane as on every elite hex of the family.",
      "THE PAY: the foe casts a spell under it and loses 10 of their ceiling. `overcast` is on the wire for every body, but it has no event and a rise in it is an amount the art may not read. The tax is CUT: the pane sits on a casting foe and nothing lights.",
      "THE END: 8.2 s, the pane cracks. If a tell were ever wanted, it is a render-only tick the client could derive (overcast rose on a frame while this hex was worn), and this board does not ask for it: the foe's own HUD already shows the ceiling.",
    ],
  });
}

// 10 Echo ------------------------------------------------------------------
{
  rows.push({
    name: "Echo (elite enchantment, 5e, 1 s, 10 s): 30 s; the next skill you use becomes a copy on Echo's slot for 20 s, and Echo ends",
    beats: [
      scene({
        actors: [
          wear({ ...casting(M, C.friend, 0.6), elite: true }, D.tempo(M, "echo", { k: 0.5 })),
        ],
        air: D.casting(M, M),
      }),
      scene({ actors: [wearing(M, "echo")] }),
      scene({
        actors: [
          wear(
            { ...casting(M, C.friend, 0.5), elite: true },
            D.tempo(M, "echo", { lit: 0.8, t: 0.3 }),
          ),
        ],
        air: D.casting(M, TGT),
      }),
      scene({
        actors: [
          wear(
            { ...plain(M, C.friend), elite: true },
            D.borrowed(M, C.friend, { elite: true, t: 0.8 }),
          ),
        ],
        air: text(28, 200, "the copy: the owner's bar (echo-strip.ts)", 9, C.inkDim),
      }),
    ],
    captions: [
      "CAST: a one-second self enchantment; the brass ring closes and the echo charm forms: a pane with its ghost behind it. Elite gold at the feet. The charm says 'the next skill is doubled', which is the one thing about Echo another player can use.",
      "WORN: up to 30 s. The ring and the charm, nothing else. A Mesmer who casts nothing under Echo wastes an elite, and a foe who sees the charm knows the next cast is the one that matters.",
      "THE PAY: the next skill used. Echo ends on the use (`endsWhenBearerUsesSkill`), so the charm lights and goes with the ring in the same frame as that skill's cast. The status's end is on the snapshot; that is the whole key. What was copied is not.",
      "THE END, the copy: 20 s on the owner's bar slot (`cast.override`, `echo-strip.ts`), with no event and no wire field for anyone else. Nothing in the world: the held pane is drawn here only to say where the copy lives. The ring is already gone.",
    ],
  });
}

// 11 Arcane Echo ------------------------------------------------------------------
{
  rows.push({
    name: "Arcane Echo (enchantment, 15e, 2 s, 20 s): 20 s; the next SPELL you cast becomes a copy on its slot for 20 s, and Arcane Echo ends",
    beats: [
      scene({
        actors: [wear(casting(M, C.friend, 0.3), D.tempo(M, "arcane-echo", { k: 0.5 }))],
        air: D.casting(M, M),
      }),
      scene({ actors: [wearing(M, "arcane-echo")] }),
      scene({
        actors: [wear(casting(M, C.friend, 0.5), D.tempo(M, "arcane-echo", { lit: 0.8, t: 0.3 }))],
        air: D.casting(M, TGT),
      }),
      scene({
        actors: [
          wear({ ...plain(M, C.friend), enchanted: true }, D.tempo(M, "arcane-echo", { t: 0.2 })),
        ],
        air: D.seal(M, 0.8),
      }),
    ],
    captions: [
      "CAST: two seconds, the long self enchantment. The echo charm with a plum mote in the front pane: spells only. Not elite: no gold at the feet, and the family does not fake one.",
      "WORN: 20 s. The mote in the pane is the only difference from Echo at study zoom, and at game zoom there is none: the two are told apart by the gold at the feet, which is the renderer's, as the sweeps are told apart by the bar.",
      "THE PAY: the next spell. The charm lights and goes with the ring as the spell is cast; the copy is the owner's bar's, as for Echo. The light keys on the status ending; a spell under Arcane Echo and one under Echo end their rings the same way.",
      "THE OTHER CASE: a signet or an attack used first. The status ends on any skill use (`endsWhenBearerUsesSkill`) and copies nothing, since `spellsOnly`. The charm goes out without lighting: the one frame where Arcane Echo and Echo differ in what they show.",
    ],
  });
}

// 12 Arcane Mimicry ------------------------------------------------------------------
{
  rows.push({
    name: "Arcane Mimicry (spell, 15e, 2 s, 60 s): copy an ally's elite onto this slot for 20 s. Nothing but the cast",
    beats: [
      scene({
        actors: [casting(CAST, C.friend, 0.3), { ...plain(ALLY, C.friend), elite: true }],
        air: D.casting(CAST, ALLY),
      }),
      scene({
        actors: [plain(CAST, C.friend), { ...plain(ALLY, C.friend), elite: true }],
        air: text(28, 200, "the land: no event, no hit; nothing of ours", 9, C.inkDim),
      }),
      scene({
        actors: [
          wear(plain(CAST, C.friend), D.borrowed(CAST, C.friend, { elite: true, t: 0.9 })),
          { ...plain(ALLY, C.friend), elite: true },
        ],
        air: text(28, 200, "the copy: the owner's bar only", 9, C.inkDim),
      }),
      scene({
        actors: [casting(CAST, C.friend, 0.3), plain(ALLY, C.friend)],
        air:
          D.casting(CAST, ALLY) +
          text(28, 200, "no elite on the ally: nothing copied", 9, C.inkDim),
      }),
    ],
    captions: [
      "CAST: two seconds at an ally, the family's cast at the hand toward a blue body. The one skill on the board aimed at a friend, and the cast is the whole of what the world sees.",
      "THE LAND: `copy-elite` goes through `standIn` and pushes no event. The entry has `skill-used` and nothing else, so no hit. An `emptyTarget` impact would play on the ally whether or not an elite was copied, and the epic forbids a look the frame cannot back: CUT.",
      "THE PAY: 20 s of the ally's elite on the Mesmer's slot, visible on the owner's bar alone. The held pane (board B's) is drawn here to say where it lives; nothing in the world draws it, and the ally's own elite goes on as before.",
      "THE OTHER CASE: the ally has no elite. The cast plays the same, the server copies nothing, and no client can tell: another reason the land is cut rather than guessed. A row that is one beat long, on purpose.",
    ],
  });
}

// 13 Symbols of Inspiration ------------------------------------------------------------------
{
  const t = /** @type {Pt} */ ([186, 108]);
  rows.push({
    name: "Symbols of Inspiration (elite skill, 5e, 1 s, 10 s): copy the foe's elite for 33 s; for 33 s your elites use Fast Casting. The crown",
    beats: [
      scene({
        actors: [
          { ...casting(CAST, C.friend, 0.6), elite: true },
          { ...plain(t), elite: true },
        ],
        air: D.casting(CAST, t),
      }),
      scene({
        actors: [
          wearing(CAST, "symbols", { team: C.foe, k: 0.7, lit: 0.6 }),
          { ...plain(t), elite: true },
        ],
      }),
      scene({
        actors: [
          wear(
            wearing(CAST, "symbols", { team: C.foe }),
            D.borrowed(CAST, C.foe, { elite: true, t: 0.9 }),
          ),
          { ...plain(t), elite: true },
        ],
        air: text(28, 200, "the copy: the owner's bar only", 9, C.inkDim),
      }),
      scene({
        actors: [
          wear(
            { ...casting(CAST, C.friend, 0.6), elite: true },
            D.tempo(CAST, "symbols", { team: C.foe, t: 0.2 }),
          ),
          { ...plain(t), elite: true },
        ],
        air: D.casting(CAST, t) + D.eliteUsed(CAST, 0.6),
      }),
    ],
    captions: [
      "CAST: one second at a foe, a skill, not a spell: the cast at the hand toward a foe with gold at the feet. The copy is taken at the landing and nobody but the Mesmer sees it taken: `copy-elite` has no event.",
      "WORN: the crown forms at the charm point, a gold-edged pane with the foe's team dot, no ring under it. That is the `status-applied` on the caster, a real field: it says Symbols was used, not that an elite was copied. The status lands whether or not the foe had one.",
      "THE PAY: 33 s with the foe's elite on the slot (the owner's bar) and the Mesmer's elites cast from Fast Casting: a number inside the server. The held pane says where the copy lives; the crown is the only mark of ours in the world.",
      "THE END: a copied elite cast under the crown. The renderer's gold edge flashes at the feet (#5274's elite tell) and the family adds nothing: Symbols' speed is invisible by design. The crown fades at 33 s with nothing to pay.",
    ],
  });
}

// ---- floors, reads apart, the stack, the crowd ----------------------------------------

/** The kit on a floor: a dial worn, a slow pane, a shock with a snap, a keystone burst. @param {Rnd} rnd */
const kitOn = (rnd) => {
  const a = /** @type {Pt} */ ([48, 128]);
  const b = /** @type {Pt} */ ([108, 100]);
  const t = /** @type {Pt} */ ([170, 128]);
  const adj = /** @type {Pt[]} */ ([
    [214, 104],
    [214, 160],
  ]);
  return scene({
    actors: [
      wearing(a, "recovery", { hand: 0.3 }),
      hexedWith(b, "slow", { rnd }),
      down(t),
      ...adj.map((p) => plain(p)),
    ],
    air: D.snap(t, a) + D.shock(t, 0.6) + D.burst([214, 132], adj, 0.5, 0.8),
  });
};

/** The eight charms at 3.6x, in a frieze (the bodies below the panel; only the charms show). */
const charmsClose = () => {
  const kinds = /** @type {import("./arcane-tempo-vocab.mjs").Tempo[]} */ ([
    "recovery",
    "posture",
    "celerity",
    "memory",
    "keystone",
    "echo",
    "arcane-echo",
    "symbols",
  ]);
  let s = "";
  kinds.forEach((kind, i) => {
    const x = 34 + (i % 4) * 62;
    const c = /** @type {Pt} */ ([x, i < 4 ? 122 : 222]);
    s += D36.tempo(c, kind, { team: C.foe, hand: 0.3 }).over;
  });
  return s;
};

/** The two tempo glyphs beside board D's four, at 3.6x. @param {Rnd} rnd */
const glyphsClose = (rnd) => {
  const glyphs = /** @type {const} */ (["slow", "languor"]);
  let s = "";
  glyphs.forEach((g, i) => {
    const b = /** @type {Pt} */ ([8, 112 + i * 92]);
    s += D36.tempoHex(b, g, { elite: true, rnd }).over;
  });
  const others = /** @type {const} */ (["lord", "phantom", "failure", "shackles"]);
  others.forEach((g, i) => {
    const b = /** @type {Pt} */ ([88 + (i % 2) * 80, 112 + Math.floor(i / 2) * 92]);
    s += D36.ether(b, g, { rnd }).over;
  });
  return s;
};

/** The stack at 2.4x: a Mesmer in Mantra of Recovery, enchanted with Persistence, hexed, Keystone worn. @param {Rnd} rnd */
const stackClose = (rnd) => {
  const b = /** @type {Pt} */ ([125, 160]);
  return scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(b, C.friend), enchanted: true, elite: true, hexed: true },
        D2.tempo(b, "recovery", { stance: true, hand: 0.3 }),
        D2.tempo(b, "memory"),
        D2.ether(b, "lord", { rnd }),
        D2.lock(b, { rnd, plain: true }),
      ),
    ],
  });
};

/** The 4v4 at game zoom. @param {Rnd} rnd */
const crowd = (rnd) => {
  const blue = /** @type {Pt[]} */ ([
    [40, 150],
    [62, 118],
    [84, 170],
    [100, 132],
  ]);
  const red = /** @type {Pt[]} */ ([
    [160, 120],
    [186, 150],
    [206, 104],
    [220, 170],
  ]);
  return scene({
    Z: 1,
    actors: [
      wearing(blue[0], "recovery", { hand: 0.3 }, D1),
      wearing(blue[1], "keystone", {}, D1),
      casting(blue[2], C.friend, 0.5),
      wearing(blue[3], "symbols", { team: C.foe }, D1),
      down(red[0]),
      down(red[1]),
      hexedWith(red[2], "slow", { rnd }, D1),
      plain(red[3]),
    ],
    air: D1.snap(red[0], blue[2]) + D1.shock(red[0], 0.6) + D1.casting(blue[2], red[0]),
  });
};

// ---- the board -----------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 7;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["cast", "worn / the land", "the pay", "the end / the other case"];

/** @type {string[]} */
const longCaptions = [];
const checkCaption = (
  /** @type {number} */ ri,
  /** @type {number} */ bi,
  /** @type {string} */ cap,
) => {
  const n = wrapCaption(cap, PW, 11).length;
  if (n > CAPTION_LINES)
    longCaptions.push(
      `row ${String(ri)} panel ${String(bi)}: ${String(n)} lines: ${cap.slice(0, 48)}`,
    );
};
let boardBody = "";
rows.forEach((row, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri)}. ${row.name}`, 13, "#d8dde3");
  row.beats.forEach((art, bi) => {
    checkCaption(ri, bi, row.captions[bi]);
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, row.captions[bi], ri * 100 + bi, STUDY)}</g>`;
  });
});
/**
 * @param {number} ri @param {string} title
 * @param {Array<[string, string, { fill: string, dark: string, light: string }]>} extras
 */
const extraRow = (ri, title, extras) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri)}. ${title}`, 13, "#d8dde3");
  extras.forEach(([art, cap, floor], bi) => {
    checkCaption(ri, bi, cap);
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor)}</g>`;
  });
};
extraRow(
  rows.length,
  "Floors: the kit (the dial worn, a slow pane, the shock with its snap, a keystone burst) on the palest and darkest shipped floors",
  [
    [
      kitOn(prng(201)),
      `heavenly ground ${HEAVENLY.fill}: the pink hand and the pink ring are the family's warm note and hold on white; the plum dial face and the pane's plum edge carry the glass. The gold burst ring is nearest the floor's value and leans on the snaps beside it.`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202)),
      `wet sand ${WET_SAND.fill}: the weak floor for gold: the burst ring sinks and the snaps do the work; the shock's pink reads, the dial's hand is the smallest pink mark and still reads at study zoom, a glint at game zoom.`,
      WET_SAND,
    ],
    [
      kitOn(prng(203)),
      `Training Ground grass ${TRAIN.fill}: pink on green is the family's usual contrast and the shock ring is the loud thing, as it should be once in twenty seconds. The dial and the pane are quiet and meant to be.`,
      TRAIN,
    ],
    [
      kitOn(prng(204)),
      `the hall ${HALL.fill}, the darkest floor: glass on near-black at its best. The shock ring and the gold burst are unmistakable, the charms' glass rims read whole, and the slow's two sheets are the smallest things on the panel and still two.`,
      HALL,
    ],
  ],
);
{
  const rnd = prng(301);
  extraRow(
    rows.length + 1,
    "Reads apart: the eight charms at 3.6x, the two glyphs beside board D's four at 3.6x, the stack with boards C and D at 2.4x, and a 4v4 at game zoom",
    [
      [
        charmsClose(),
        "The eight charms at 3.6x, left to right, top then bottom: the dial (Recovery), the seal dial (Posture), the quick seal (Celerity), the rebound (Memory); the keystone, the echo charm, Arcane Echo's with the mote, the crown (Symbols). Eight silhouettes before colour.",
        STUDY,
      ],
      [
        glyphsClose(rnd),
        "At 3.6x: the slow (two sheets) and the languor (a mote under a lid), beside board D's crown of squares, empty mote, slant and bars. The slow is the only glyph made of sheets, which the family already reads as time; the languor is the only one with a line over a mote.",
        STUDY,
      ],
      [
        stackClose(rnd),
        "The stack at 2.4x: the dial on the hoop, the rebound beside it (two charms share the top; the second sits where the lozenge would), Ether Lord's pane at the slot, a lock at the hand slot, brass and gold at the feet, the halo over the bar. Nothing of ours reaches the bars.",
        STUDY,
      ],
      [
        crowd(rnd),
        "The 4v4 at 1 px/unit: a Mesmer in Recovery (the dial a glint), a Keystone worn, a Psychic Instability landing with two foes down and the shock ring between them, a slowed foe, a Symbols crown. The ring and the bodies down read at game zoom; the charms need not.",
        STUDY,
      ],
    ],
  );
}
if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Mesmer Fast Casting, board A: the tempo skills and the copies. The dial, the charms, the slow, the shock",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups at 2.4 and 3.6, the 4v4 at 1 px/unit. Numbers are the catalog's at rank 12 (catalog/mesmer.ts). Floats are the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `glass ${ARCANE.glass} (rims, the seals' cores) · pane ${ARCANE.pane} · plum ${ARCANE.plum} (edges, the dial's face) · pink ${PINK} (the hand, the jag, the ticks, the slow, the shock) · mote ${ARCANE.mote}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `gold ${GOLD} the elite's rim, the keystone, the crown's edge, the burst · brass ${BRASS} the renderer's enchantment ring · the hoop the renderer's stance band · the halo and the lying pose the renderer's`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · the charm at the hoop's top, r+1.25 to r+8 · the pane at the slot · the shock to the adjacent reach · the burst's ring at the target · the refund two motes · charms fade with their ring`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-arcane-tempo-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
