// The PoC Dervish as low-poly 3D (#4921), derived from its own
// CharacterDefinition where the vector paths allow it:
//
// - parts that are round in life (robe bell and hem band, torso, belt, the
//   hood's mantle and dome) are LATHED from the half-width profile of their
//   front-view path (path-sample.mjs): the definition's silhouette is the
//   radius;
// - flat parts (cape, sash, scythe blade) are EXTRUDED from their path;
// - limbs and the scythe's shaft are TUBES between ADR-0068's anchors, with
//   radii read from the path bounds;
// - the 2D shading marks (folds, ridges, seams, the blade's edge glint:
//   `flat` ink or light at an alpha) are dropped: in 3D the light does that.
//
// The skeleton is the definition's attachments, posed by `posedAnchors`;
// pose transforms (robe shear and flare, arm swing, scythe tilt) are
// applied as 3D deformations with the same numbers.
import { extrude, lathe, mapMesh, rotateX, rotateY, translate, tube } from "./mesh.mjs";
import { bounds, flatten, profile } from "./path-sample.mjs";

/** @typedef {import("../../../apps/web/src/render/character/definition.ts").CharacterDefinition} CharacterDefinition */
/** @typedef {import("../../../apps/web/src/render/character/definition.ts").CharacterComponent} CharacterComponent */
/** @typedef {import("../../../apps/web/src/render/character/definition.ts").GeometryShape} GeometryShape */
/** @typedef {import("../../../apps/web/src/render/character/anchors.ts").AnchorId} AnchorId */
/** @typedef {import("./mesh.mjs").Vec3} Vec3 */
/** @typedef {import("./mesh.mjs").Tri} Tri */
/** @typedef {import("./mesh.mjs").ProfileSample} ProfileSample */
/** @typedef {import("./raster.mjs").MaterialInfo} MaterialInfo */

const { posedAnchors } =
  /** @type {typeof import("../../../apps/web/src/render/character/anchors.ts")} */ (
    await import("../../../apps/web/src/render/character/anchors.ts")
  );

const SEGMENTS = 12;

/**
 * The materials of the definition by id, as the rasteriser wants them.
 *
 * @param {CharacterDefinition} definition
 * @returns {Map<string, MaterialInfo>}
 */
export function materialTable(definition) {
  /** @type {Map<string, MaterialInfo>} */
  const table = new Map();
  for (const m of definition.materials) {
    table.set(m.id, { kind: m.material, tone: m.tone, shade: m.shade, alpha: m.alpha });
  }
  return table;
}

/** A 2D shading mark, not a surface: translucent ink or light. @param {MaterialInfo} material */
function isMark(material) {
  return (
    material.kind === "flat" &&
    (material.alpha !== undefined || material.tone === "ink" || material.tone === "light")
  );
}

/**
 * @param {CharacterComponent} component
 * @param {string} view
 * @param {string} id
 * @returns {GeometryShape}
 */
function shapeOf(component, view, id) {
  const s = component.geometry[view]?.find((x) => x.id === id);
  if (!s) throw new Error(`${component.id} has no ${view} shape ${id}`);
  return s;
}

/** @param {CharacterComponent} component @param {GeometryShape} shape */
function materialOf(component, shape) {
  return shape.material ?? component.material;
}

/**
 * @template K, V
 * @param {ReadonlyMap<K, V>} map
 * @param {K} key
 * @returns {V}
 */
function got(map, key) {
  const v = map.get(key);
  if (v === undefined) throw new Error(`missing ${String(key)}`);
  return v;
}

/**
 * A sphere of radius `r` about `c`.
 *
 * @param {Vec3} c
 * @param {number} r
 * @param {string} material
 * @param {string} part
 */
function sphere(c, r, material, part) {
  const rows = Array.from({ length: 7 }, (_, i) => {
    const t = (i / 6) * Math.PI;
    return { z: c.z + Math.cos(t) * r, r: Math.sin(t) * r + 1e-3, cx: c.x };
  });
  return lathe(rows, 8, material, part, { cy: c.y, closeTop: false });
}

/**
 * Build the posed, unturned mesh.
 *
 * @param {CharacterDefinition} definition
 * @param {string} poseId
 * @returns {{ tris: Tri[], anchors: ReadonlyMap<AnchorId, Vec3>, counts: Record<string, number>, marksDropped: number }}
 */
export function buildDervish(definition, poseId) {
  const pose = definition.poses.find((p) => p.id === poseId);
  if (!pose) throw new Error(`no pose ${poseId}`);
  const rest = posedAnchors(definition.attachments, {});
  const posed = posedAnchors(definition.attachments, pose.anchors ?? {});
  /** @param {AnchorId} anchor @returns {Vec3} */
  const moved = (anchor) => {
    const a = got(rest, anchor);
    const b = got(posed, anchor);
    return { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  };
  const transforms = pose.transforms ?? {};
  /** @param {CharacterComponent} component */
  const visible = (component) => {
    const poses = component.visibility?.poses;
    return poses === undefined || poses.includes(poseId);
  };
  const components = new Map(definition.components.map((c) => [c.id, c]));
  /** @param {string} id */
  const comp = (id) => got(components, id);
  const table = materialTable(definition);
  /** @type {Tri[]} */
  const tris = [];
  /** @type {Record<string, number>} */
  const counts = {};
  /** @param {string} name @param {readonly Tri[]} list */
  const add = (name, list) => {
    counts[name] = (counts[name] ?? 0) + list.length;
    tris.push(...list);
  };
  /** @param {number} t @param {number} top @returns {(p: Vec3) => Vec3} */
  const shear = (t, top) => (p) => (p.z < top ? { ...p, x: p.x + t * ((top - p.z) / top) } : p);
  /** @param {number} k @returns {(p: Vec3) => Vec3} */
  const scaleX = (k) => (p) => ({ ...p, x: p.x * k });
  /** A plain material of a kind: the one with its own tone and no shade or alpha. @param {string} kind */
  const mat = (kind) => {
    for (const [id, m] of table) {
      if (m.kind === kind && m.tone === kind && m.shade === undefined && m.alpha === undefined)
        return id;
    }
    for (const [id, m] of table) if (m.kind === kind && m.alpha === undefined) return id;
    throw new Error(`no plain ${kind} material`);
  };

  // ---- Robe: the bell and its hem band, lathed, swayed and flared.
  {
    const robe = comp("robe");
    const bell = shapeOf(robe, "front", "bell");
    const band = shapeOf(robe, "front", "hem-band");
    const tr = transforms.robe ?? {};
    const bellProfile = profile(bell.path);
    const bellTop = bellProfile[0]?.z ?? 0;
    let mesh = lathe(bellProfile, SEGMENTS, materialOf(robe, bell), "robe", {
      closeTop: false,
      closeBottom: true,
    });
    const bandProfile = profile(band.path).filter((s) => s.z <= bellTop);
    mesh.push(
      ...lathe(bandProfile, SEGMENTS, materialOf(robe, band), "robe-band", {
        closeTop: false,
        radiusScale: 1.03,
      }),
    );
    if (tr.scale) mesh = mapMesh(mesh, scaleX(tr.scale.x));
    if (tr.deform) mesh = mapMesh(mesh, shear(tr.deform.shear, tr.deform.top));
    add("robe", mesh);
  }

  // ---- Torso and belt, lathed about the waist; the sash extruded in front.
  {
    const torso = comp("torso");
    const body = shapeOf(torso, "front", "body");
    const lift = moved("waist");
    const bodyProfile = profile(body.path);
    add(
      "torso",
      mapMesh(lathe(bodyProfile, SEGMENTS, materialOf(torso, body), "torso"), (p) =>
        translate(p, lift),
      ),
    );
    const belt = comp("belt");
    const strap = shapeOf(belt, "front", "belt");
    add(
      "belt",
      mapMesh(
        lathe(profile(strap.path), SEGMENTS, materialOf(belt, strap), "belt", {
          closeTop: false,
          radiusScale: 1.04,
        }),
        (p) => translate(p, lift),
      ),
    );
    const sash = comp("sash");
    const bandShape = shapeOf(sash, "front", "band");
    const torsoRadiusAtSash = bodyProfile.find((s) => s.z <= 1.0)?.r ?? 0.45;
    add(
      "sash",
      mapMesh(
        extrude(
          flatten(bandShape.path),
          0.05,
          torsoRadiusAtSash + 0.02,
          materialOf(sash, bandShape),
          "sash",
        ),
        (p) => translate(p, lift),
      ),
    );
  }

  // ---- Hood: mantle and dome lathed, both open at the front like the
  // drawing's cowl, so the chest and the face show; the face a sphere.
  {
    const hood = comp("hood");
    const lift = moved("neck");
    const mantle = shapeOf(hood, "front", "mantle");
    const dome = shapeOf(hood, "front", "dome");
    const face = shapeOf(hood, "front", "face");
    const mesh = lathe(
      profile(mantle.path, { top: "closed" }),
      SEGMENTS,
      materialOf(hood, mantle),
      "mantle",
      {
        closeTop: false,
        arc: [120, 420],
      },
    );
    mesh.push(
      ...lathe(profile(dome.path, { top: "closed" }), SEGMENTS, materialOf(hood, dome), "dome", {
        arc: [125, 415],
      }),
    );
    const fb = bounds(flatten(face.path));
    mesh.push(
      ...sphere(
        { x: (fb.maxX + fb.minX) / 2, y: 0.22, z: (fb.maxY + fb.minY) / 2 },
        (fb.maxX - fb.minX) / 2,
        materialOf(hood, face),
        "face",
      ),
    );
    add(
      "hood",
      mapMesh(mesh, (p) => translate(p, lift)),
    );
  }

  // ---- Arms: tubes between the anchors; a cast raises the right hand and
  // brings the left in front of the chest, as the authored cast arms do.
  const cast = poseId === "cast";
  const armSwing = transforms["arm-r"]?.rotate ?? 0;
  /** @param {"l" | "r"} side @param {number} swing */
  const armParts = (side, swing) => {
    const sh = got(posed, /** @type {AnchorId} */ (`shoulder-${side}`));
    let el = got(posed, /** @type {AnchorId} */ (`elbow-${side}`));
    let hd = got(posed, /** @type {AnchorId} */ (`hand-${side}`));
    if (cast && side === "l") {
      el = { x: 0.7, y: 0.28, z: 1.36 };
      hd = { x: 0.36, y: 0.5, z: 1.48 };
    }
    if (cast && side === "r") el = { x: el.x, y: 0.1, z: 1.4 };
    /** @param {number} t @returns {Vec3} */
    const alongForearm = (t) => ({
      x: el.x + (hd.x - el.x) * t,
      y: el.y + (hd.y - el.y) * t,
      z: el.z + (hd.z - el.z) * t,
    });
    const mesh = [
      ...tube(sh, el, 0.21, 0.15, 8, mat("cloth"), `sleeve-${side}`),
      ...tube(el, hd, 0.1, 0.085, 8, mat("skin"), `forearm-${side}`),
      ...tube(
        alongForearm(0.45),
        alongForearm(0.95),
        0.115,
        0.11,
        8,
        mat("leather"),
        `bracer-${side}`,
      ),
      ...sphere(hd, 0.1, mat("skin"), `hand-${side}`),
    ];
    return swing ? mapMesh(mesh, (p) => rotateX(p, sh, swing)) : mesh;
  };
  if (visible(comp("arm-r")) || visible(comp("arm-r-cast"))) add("arm-r", armParts("r", armSwing));
  if (visible(comp("arm-l")) || visible(comp("arm-l-cast"))) add("arm-l", armParts("l", -armSwing));

  // ---- Cape: the rear-view cloak, a sheet hung from the back anchor.
  {
    const cape = comp("cape");
    const cloak = shapeOf(cape, "rear", "cloak");
    const back = got(posed, "back");
    const tr = transforms.cape ?? {};
    let mesh = extrude(flatten(cloak.path), 0.05, back.y - 0.04, materialOf(cape, cloak), "cape");
    if (tr.deform) mesh = mapMesh(mesh, shear(tr.deform.shear, tr.deform.top));
    const lift = moved("neck");
    add(
      "cape",
      mapMesh(mesh, (p) => translate(p, { x: 0, y: 0, z: lift.z })),
    );
  }

  // ---- Scythe: shaft, grip and ferrule as tubes along the shaft's axis,
  // the blade extruded; tilted about the grip, lifted with the hand.
  {
    const scythe = comp("scythe");
    const shaft = flatten(shapeOf(scythe, "front", "shaft").path).flat();
    const low = shaft.reduce((a, b) => (b.y < a.y ? b : a));
    const high = shaft.reduce((a, b) => (b.y > a.y ? b : a));
    const gripAt = got(rest, "weapon-grip");
    /** @param {number} y @returns {Vec3} */
    const along = (y) => {
      const t = (y - low.y) / (high.y - low.y);
      return { x: low.x + (high.x - low.x) * t, y: gripAt.y, z: y };
    };
    const gripB = bounds(flatten(shapeOf(scythe, "front", "grip").path));
    const ferruleB = bounds(flatten(shapeOf(scythe, "front", "ferrule").path));
    const bladeShape = shapeOf(scythe, "front", "blade");
    /** @param {string} id */
    const materialFor = (id) => materialOf(scythe, shapeOf(scythe, "front", id));
    let mesh = [
      ...tube(along(low.y), along(high.y), 0.045, 0.04, 8, materialFor("shaft"), "shaft"),
      ...tube(along(gripB.minY), along(gripB.maxY), 0.06, 0.06, 8, materialFor("grip"), "grip"),
      ...tube(
        along(ferruleB.minY),
        along(ferruleB.maxY),
        0.055,
        0.05,
        8,
        materialFor("ferrule"),
        "ferrule",
      ),
      ...extrude(flatten(bladeShape.path), 0.035, gripAt.y, materialFor("blade"), "blade"),
    ];
    const tilt = transforms.scythe?.rotate ?? 0;
    if (tilt) mesh = mapMesh(mesh, (p) => rotateY(p, gripAt, tilt));
    if (armSwing) {
      const shoulder = got(posed, "shoulder-r");
      mesh = mapMesh(mesh, (p) => rotateX(p, shoulder, armSwing));
    }
    const lift = moved("weapon-grip");
    add(
      "scythe",
      mapMesh(mesh, (p) => translate(p, lift)),
    );
  }

  // ---- The cast's light: a small bright sphere in the left hand.
  if (cast && visible(comp("cast-light"))) {
    const glow = comp("cast-light");
    const core = shapeOf(glow, "front", "core");
    add(
      "cast-light",
      sphere({ x: 0.36, y: 0.6, z: 1.48 }, 0.11, materialOf(glow, core), "cast-light"),
    );
  }

  return { tris, anchors: posed, counts, marksDropped: countMarks(definition, table) };
}

/** @param {CharacterDefinition} definition @param {ReadonlyMap<string, MaterialInfo>} table */
function countMarks(definition, table) {
  let n = 0;
  for (const c of definition.components) {
    for (const s of c.geometry.front ?? []) {
      const m = table.get(s.material ?? c.material);
      if (m !== undefined && isMark(m)) n++;
    }
  }
  return n;
}
