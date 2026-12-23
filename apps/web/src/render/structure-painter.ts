import Phaser from "phaser";

import type { MapBounds, MapLighting } from "@vibewars/game-maps/schema";

import type { Vec2 } from "@vibewars/game-core";

import { elevationOf, renderOrder, type RenderItem } from "./render-order.js";
import {
  ARENA_BACKGROUND,
  DECK_LIP,
  pitFloor,
  pitLip,
  pitRampPalette,
  pitWall,
  tunnelMouth,
  TUNNEL_MOUTH_STEPS,
  WALL_STROKE,
  type ArenaPalette,
} from "./arena-palette.js";
import {
  WALL_HEIGHT,
  deckSideLow,
  shapeOutline,
  southFacingEdges,
  sweptEdges,
  mouthBands,
  type PitMouth,
  mouthShadow,
  pitDrawing,
  pitLipBands,
  pitRim,
  openEdges,
  sharedDeckEdge,
  brokenLip,
  rampDrawing,
  rampFrame,
  boxWithout,
  segmentInBox,
  tunnelFloor,
  tunnelOutline,
} from "./layer-surfaces.js";
import type { Box } from "./graphics-cull.js";
import { baseTint, structureTint } from "./lighting-pass.js";
import type { OverhangCover } from "./overhang-art.js";
import {
  DECK_ART,
  FADING_TOP_LOOKS,
  SWITCHED_DECK_ART,
  TRANSITION_ART,
  deckTile,
  stairLook,
  type DeckFrame,
} from "./structure-art.js";
import {
  EVERYWHERE,
  clippedPainter,
  coverPieces,
  liftedCovers,
  outlineArea,
  type CoverPiece,
  type TunnelCoverBox,
  type WallPiece,
} from "./cover-pieces.js";
import type { LiftFrame } from "./lift-art.js";
import { multiplyColour } from "./lighting-model.js";
import {
  OUTSIDE_TILE,
  outsideCover,
  outsideFrame,
  paintOutsideEdge,
  paintOutsideTile,
  type OutsidePainter,
} from "./outside-land.js";
import type { GroundTextures, SurfaceTile } from "./texture-pack/ground-textures.js";
import { TILE } from "./texture-pack/materials.js";
import { boxOfPoints, stencilSteps, type DrawnWall } from "./wall-tops.js";
import { shownFill } from "./cell-cover.js";
import type {
  ArenaSnapshot,
  RenderableWall,
  RenderableShape,
  MapStructure,
} from "./arena-snapshot.js";

/** What the painter borrows of the scene; closures, since the arena and the snapshot are replaced as matches change. */
export interface StructureHost {
  readonly scene: Phaser.Scene;
  readonly arena: () => { readonly width: number; readonly height: number };
  readonly snapshot: () => ArenaSnapshot;
  /** Throws before the ground is loaded. */
  readonly surface: () => GroundTextures;
}

/** How far apart the side face's stacked outlines lay, in world units: where its top still ends. */
const SIDE_FACE_SLICE = 2;
/** The cell, world units, a fill leaves out where a deck covers it (#3162), and how far past the deck's edge. */
const SHOWN_FILL_CELL = 32;
const SHOWN_FILL_MARGIN = 2;
/** Line widths, in CSS px: a deck's lip and a wall's lit edge. */
const DECK_LIP_WIDTH = 3;
/** The dark of a drop-off's broken lip, under its pale crumbled edge (#3069). */
const DROP_OFF_CRACK = 0x2a2420;
const WALL_LIT_WIDTH = 2;
/** A covered tunnel's outline (#3236, #4402): its line, in CSS px, and a grating slot's bars across it. */
const TUNNEL_OUTLINE_WIDTH = 2;
const GRATING_BARS = 3;
/** A tunnel's mouth (#4814): its jambs' black and the shadow it casts on the pit's floor, at its darkest. */
const MOUTH_JAMB_ALPHA = 0.35;
const MOUTH_SHADOW_ALPHA = 0.35;
/** The land outside a ground outline (#3066): under the floor. */
const OUTSIDE_DEPTH = renderOrder({ kind: "outside" });

/** Paints a map's structure for `ArenaScene`: walls, decks, pits, tunnels, ramps, lift pads, the floor's edge and the land outside. */
export class StructurePainter {
  private readonly host: StructureHost;

  public constructor(host: StructureHost) {
    this.host = host;
  }

  /** The floor's grid and the outline's edge, over its grain (#3484). */
  public floorLines: Phaser.GameObjects.Graphics | undefined;
  /** The land outside a ground outline (#3066), while the map has one. */
  public outside: OutsideLand | undefined;
  /** The static structure, one object per place in `renderOrder`. */
  public readonly structureGraphics = new Map<number, Phaser.GameObjects.Graphics>();
  /**
   * The ground over each tunnel (#3234) and its seam over the paving
   * (#3236), by its index: both faded while the local body is in it.
   */
  public readonly tunnelCovers = new Map<
    number,
    {
      readonly ground: Phaser.GameObjects.Graphics;
      readonly seam: Phaser.GameObjects.Graphics;
    }
  >();
  /**
   * Each overhang (#3293) and arch top (#3312) as drawn, and where it
   * hangs: faded while a body is under it.
   */
  public coversDrawn: {
    readonly cover: OverhangCover;
    /** Its art, or the baked stone under a stone top (#4310). */
    readonly graphics: Phaser.GameObjects.Graphics | Phaser.GameObjects.TileSprite;
    /** The tunnel it is over, for a deck's top split by one (#3352): it fades with its cover too. */
    readonly tunnel: number | undefined;
    /** How far it has faded as an overhang, before the cut-away. */
    overhang: number;
  }[] = [];
  /**
   * What of the decks over each tunnel draws on its own (#3352), by the
   * tunnel's index: tops and side faces, faded with its cover.
   */
  public readonly decksOverTunnels = new Map<number, Phaser.GameObjects.Graphics[]>();
  /**
   * What of the walls over each tunnel draws on its own (#3418, #4544):
   * boxes, gates and the edges over their stone, faded with its cover and
   * while its outline shows.
   */
  public readonly wallsOverTunnels = new Map<number, Phaser.GameObjects.Graphics[]>();
  /** The wall-top texture sprites over each tunnel (#3808), faded as its walls are. */
  public readonly wallTexturesOverTunnels = new Map<number, Phaser.GameObjects.TileSprite[]>();
  /** The deck texture sprites over each tunnel (#3808), faded with its cover. */
  public readonly deckTexturesOverTunnels = new Map<number, Phaser.GameObjects.TileSprite[]>();
  /** The outside land's texture on the wall tops (#3808): stencils, sprites, light and edges. */
  public wallTextures: Phaser.GameObjects.GameObject[] = [];
  /** Each lift's landing pad (#4380), in the baked paving stone; set when the map is drawn. */
  public liftPads: Phaser.GameObjects.TileSprite[] = [];

  /**
   * A lift's landing pad (#4380): the baked paving stone over its box,
   * lit where it stands as its structure's colours are, under its rim and
   * frame. Dropped when the map is drawn again.
   */
  public drawLiftPad(
    frame: LiftFrame,
    upperLayer: number,
    transition: MapStructure["transitions"][number],
    lighting: MapLighting | undefined,
  ): void {
    const { left, top, right, bottom, foot } = frame;
    const pad = this.tiledSprite(
      { x: left, y: top - foot, w: right - left, h: bottom - top },
      this.host.surface().paving,
      renderOrder({ kind: "lift-pad", upperLayer }),
    );
    if (lighting !== undefined) {
      pad.setTint(structureTint(lighting, transition.area, transition.from));
    }
    this.liftPads.push(pad);
  }

  /** Drops the lifts' landing pads, if any. */
  public dropLiftPads(): void {
    for (const pad of this.liftPads) {
      pad.destroy();
    }
    this.liftPads = [];
  }

  /** The static graphics at `item`'s place in the draw order. */
  public structureAt(item: RenderItem): Phaser.GameObjects.Graphics {
    const depth = renderOrder(item);
    let graphics = this.structureGraphics.get(depth);
    if (graphics === undefined) {
      graphics = this.host.scene.add.graphics().setDepth(depth);
      this.structureGraphics.set(depth, graphics);
    }
    return graphics;
  }

  /** A ramp sloping from its lower layer's height to its upper's, chevrons pointing uphill. */
  public drawRamp(
    structure: MapStructure,
    ramp: MapStructure["transitions"][number],
    line: number,
    lit: ArenaPalette,
  ): void {
    const upperLayer = Math.max(ramp.from, ramp.to);
    // A ramp up out of a pit draws in it, under the ground's near lip (#2973).
    const g = this.structureAt(
      upperLayer > structure.ground ? { kind: "ramp", upperLayer } : { kind: "pit" },
    );
    // It darkens from the rim to the pit's floor, no lit ramp in a hole (#5137).
    const inPit = Math.min(ramp.from, ramp.to) < structure.ground;
    const palette = inPit ? pitRampPalette(lit) : lit;
    const look = stairLook(structure, ramp);
    const drawing = rampDrawing(structure, ramp);
    g.fillStyle(palette.slab, 1);
    this.fillFan(g, drawing.side);
    g.fillStyle(palette.rampTop, 1);
    this.fillFan(g, drawing.slope);
    TRANSITION_ART[ramp.look](g, {
      drawing,
      frame: rampFrame(structure, ramp),
      line,
      palette,
      stair: inPit ? { ...look, tread: palette.rampTop, foot: palette.rampChevron } : look,
    });
  }

  /** Fills the convex outline `points`, as triangles from its first. */
  private fillFan(g: Phaser.GameObjects.Graphics, points: readonly Vec2[]): void {
    const [first] = points;
    if (first === undefined) {
      return;
    }
    for (let i = 1; i + 1 < points.length; i += 1) {
      const [b, c] = [points[i], points[i + 1]];
      if (b !== undefined && c !== undefined) {
        g.fillTriangle(first.x, first.y, b.x, b.y, c.x, c.y);
      }
    }
  }

  /**
   * A deck at its layer's height, its side face reaching down one layer,
   * drawn as its look (#3067).
   */
  public drawDeck(
    structure: MapStructure,
    deck: MapStructure["decks"][number],
    walls: readonly RenderableWall[],
    line: number,
    palette: ArenaPalette,
    covers: readonly TunnelCoverBox[],
  ): void {
    const { ground } = structure;
    const art = DECK_ART[deck.look];
    const frame: DeckFrame = {
      footprint: deck.footprint,
      open: openEdges(structure, deck),
      top: elevationOf(deck.layer, ground),
      low: deckSideLow(deck, walls, ground),
      base: elevationOf(deck.layer - 1, ground),
      line,
      palette,
    };
    const pieces =
      deck.layer > ground
        ? coverPieces(shapeOutline(deck.footprint), EVERYWHERE, liftedCovers(covers, frame.top))
        : [];
    if (pieces.some(({ tunnel, outline }) => tunnel !== undefined && outlineArea(outline) > 0)) {
      this.drawDeckOverTunnels(structure, deck, frame, pieces);
      return;
    }
    const switched = deck.switched;
    if (switched !== null && !switched.up) {
      // Gone down (#3068): nothing spans it but what is left of it.
      const face = this.structureAt({ kind: "deck", deckLayer: deck.layer });
      face.save();
      face.translateCanvas(0, -frame.top);
      if (switched.hinge !== null) {
        SWITCHED_DECK_ART.raised(face, frame, switched.hinge);
      } else if (deck.look === "bridge-plank" && switched.afterCrossings === null) {
        SWITCHED_DECK_ART.cut(face, frame);
      } else {
        SWITCHED_DECK_ART.fallen(face, frame);
      }
      face.restore();
      return;
    }
    const side = this.structureAt({ kind: "side-face", deckLayer: deck.layer });
    this.drawColumn(side, deck.footprint, frame.low, frame.top, palette.slab, true);
    art.side(side, frame);
    const face = this.deckTop(deck, frame.top);
    face.save();
    face.translateCanvas(0, -frame.top);
    this.deckTexture(deck, frame.top, shapeTriangles(deck.footprint), undefined);
    face.lineStyle(line, palette.wallStroke, 1);
    const outline = shapeOutline(deck.footprint);
    outline.forEach((from, k) => {
      const to = outline[(k + 1) % outline.length] ?? from;
      if (!sharedDeckEdge(structure, deck, from, to)) {
        face.lineBetween(from.x, from.y, to.x, to.y);
      }
    });
    face.lineStyle(line * DECK_LIP_WIDTH, DECK_LIP, 1);
    for (const { from, to } of southFacingEdges(deck.footprint)) {
      face.lineBetween(from.x, from.y, to.x, to.y);
    }
    art.top(face, frame);
    if (switched !== null && switched.afterCrossings !== null && switched.cracks > 0) {
      SWITCHED_DECK_ART.cracks(face, frame, switched.cracks, switched.afterCrossings);
    }
    face.restore();
  }

  /**
   * A deck over a tunnel (#3352), drawn as `drawDeck` draws it but in
   * pieces: what is over each tunnel, its top and the stretch of its side
   * faces in front of it, in graphics of its own that fade with that
   * tunnel's cover; the rest where the deck would draw whole. Every piece
   * is the whole deck's art clipped to its box, so they meet with no seam.
   */
  private drawDeckOverTunnels(
    structure: MapStructure,
    deck: MapStructure["decks"][number],
    frame: DeckFrame,
    pieces: readonly CoverPiece[],
  ): void {
    const art = DECK_ART[deck.look];
    const { palette, line } = frame;
    const switched = deck.switched;
    const down = switched !== null && !switched.up;
    const tops = new Map<number | undefined, Phaser.GameObjects.Graphics>();
    const topOf = (tunnel: number | undefined): Phaser.GameObjects.Graphics => {
      let top = tops.get(tunnel);
      if (top === undefined) {
        top =
          tunnel === undefined
            ? down
              ? this.structureAt({ kind: "deck", deckLayer: deck.layer })
              : this.deckTop(deck, frame.top)
            : this.deckTopOverTunnel(deck, frame.top, tunnel, down);
        tops.set(tunnel, top);
      }
      return top;
    };
    for (const piece of pieces) {
      const face = topOf(piece.tunnel);
      const painter = clippedPainter(face, piece.box);
      face.save();
      face.translateCanvas(0, -frame.top);
      if (switched !== null && !switched.up) {
        if (switched.hinge !== null) {
          SWITCHED_DECK_ART.raised(painter, frame, switched.hinge);
        } else if (deck.look === "bridge-plank" && switched.afterCrossings === null) {
          SWITCHED_DECK_ART.cut(painter, frame);
        } else {
          SWITCHED_DECK_ART.fallen(painter, frame);
        }
        face.restore();
        continue;
      }
      const area: RenderableShape = { kind: "polygon", points: piece.outline };
      if (outlineArea(piece.outline) > 0) {
        this.deckTexture(deck, frame.top, shapeTriangles(area), piece.tunnel);
      }
      painter.lineStyle(line, palette.wallStroke, 1);
      for (const [from, to] of piece.shore) {
        if (sharedDeckEdge(structure, deck, from, to)) {
          continue;
        }
        painter.lineBetween(from.x, from.y, to.x, to.y);
      }
      painter.lineStyle(line * DECK_LIP_WIDTH, DECK_LIP, 1);
      for (const { from, to } of southFacingEdges(deck.footprint)) {
        painter.lineBetween(from.x, from.y, to.x, to.y);
      }
      art.top(painter, frame);
      if (switched !== null && switched.afterCrossings !== null && switched.cracks > 0) {
        SWITCHED_DECK_ART.cracks(painter, frame, switched.cracks, switched.afterCrossings);
      }
      face.restore();
    }
    if (down) {
      return;
    }
    for (const { tunnel, box } of sideStretches(deck.footprint, pieces)) {
      const side =
        tunnel === undefined
          ? this.structureAt({ kind: "side-face", deckLayer: deck.layer })
          : this.overTunnel(tunnel, { kind: "side-face", deckLayer: deck.layer });
      const painter = clippedPainter(side, box);
      painter.fillStyle(palette.slab, 1);
      for (const [a, b, c, d] of sweptEdges(deck.footprint, frame.low, frame.top)) {
        if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
          painter.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
          painter.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
        }
      }
      art.side(painter, frame);
    }
  }

  /**
   * The graphics the top of `deck` over `tunnel` draws in (#3352): faded
   * with the tunnel's cover, and as an overhang too for a top walked under.
   */
  private deckTopOverTunnel(
    deck: MapStructure["decks"][number],
    top: number,
    tunnel: number,
    down: boolean,
  ): Phaser.GameObjects.Graphics {
    const item: RenderItem = { kind: "deck", deckLayer: deck.layer };
    if (down || !FADING_TOP_LOOKS.has(deck.look)) {
      return this.overTunnel(tunnel, item);
    }
    const graphics = this.host.scene.add.graphics().setDepth(renderOrder(item));
    this.coversDrawn.push({
      cover: { layer: deck.layer, outline: shapeOutline(deck.footprint), top },
      graphics,
      tunnel,
      overhang: 1,
    });
    return graphics;
  }

  /** New graphics at `item`'s place in the draw order, faded with `tunnel`'s cover (#3352). */
  public overTunnel(tunnel: number, item: RenderItem): Phaser.GameObjects.Graphics {
    const graphics = this.host.scene.add.graphics().setDepth(renderOrder(item));
    const over = this.decksOverTunnels.get(tunnel) ?? [];
    over.push(graphics);
    this.decksOverTunnels.set(tunnel, over);
    return graphics;
  }

  /** Graphics of its own for a wall over `tunnel`, at its layer's wall depth (#4544). */
  public wallOverTunnel(tunnel: number, layer: number): Phaser.GameObjects.Graphics {
    const graphics = this.host.scene.add.graphics().setDepth(renderOrder({ kind: "wall", layer }));
    this.wallsOverTunnels.set(tunnel, [...(this.wallsOverTunnels.get(tunnel) ?? []), graphics]);
    return graphics;
  }

  /**
   * The graphics `deck`'s top draws in: its layer's, or its own for a top
   * walked under, faded as an overhang is while a body is under it (#3312).
   */
  private deckTop(deck: MapStructure["decks"][number], top: number): Phaser.GameObjects.Graphics {
    const item: RenderItem = { kind: "deck", deckLayer: deck.layer };
    if (!FADING_TOP_LOOKS.has(deck.look)) {
      return this.structureAt(item);
    }
    const graphics = this.host.scene.add.graphics().setDepth(renderOrder(item));
    this.coversDrawn.push({
      cover: { layer: deck.layer, outline: shapeOutline(deck.footprint), top },
      graphics,
      tunnel: undefined,
      overhang: 1,
    });
    return graphics;
  }

  /**
   * A drop-off (#3069) as a broken lip on its deck's edge: the crumbled
   * stretch you can step off, where the rest of the edge is whole.
   */
  public drawDropOff(
    dropOff: MapStructure["dropOffs"][number],
    ground: number,
    line: number,
  ): void {
    const face = this.structureAt({ kind: "deck", deckLayer: dropOff.layer });
    const lip = brokenLip(dropOff.from, dropOff.to, dropOff.deck);
    face.save();
    face.translateCanvas(0, -elevationOf(dropOff.layer, ground));
    face.lineStyle(line * DECK_LIP_WIDTH, DROP_OFF_CRACK, 1);
    face.strokePoints(lip.map((point) => new Phaser.Math.Vector2(point.x, point.y)));
    face.lineStyle(line, DECK_LIP, 1);
    face.strokePoints(lip.map((point) => new Phaser.Math.Vector2(point.x, point.y)));
    face.restore();
  }

  /**
   * Each pit sunk a step (#2973): its floor, its far wall with the mouths
   * of the tunnels leaving it, under whoever is in it. The ground in front
   * of it and over each tunnel then draws as a deck of the ground's layer,
   * so it covers them, each tunnel's seam over its paving (#3236).
   */
  public drawPits(structure: MapStructure, line: number, palette: ArenaPalette): void {
    for (const [at, { ground, seam }] of this.tunnelCovers) {
      if (at >= structure.tunnels.length) {
        ground.destroy();
        seam.destroy();
        this.tunnelCovers.delete(at);
      }
    }
    if (structure.pits.length === 0 && structure.tunnels.length === 0) {
      return;
    }
    const pit = this.structureAt({ kind: "pit" });
    // Over the ramp down into the pit, which runs into its tunnel (#4814).
    const mouths = this.structureAt({ kind: "pit-mouth" });
    const rim = this.structureAt({ kind: "pit-rim", deckLayer: structure.ground });
    // Under its cover, seen only while that is cut away (#3234); a pit draws over it.
    // A tunnel's floor is the ground's: its roof, and the light under it, make it dark (#3329).
    const tunnelGround = palette.floor ?? ARENA_BACKGROUND;
    pit.fillStyle(tunnelGround, 1);
    for (const tunnel of structure.tunnels) {
      this.fillFan(pit, tunnelFloor(structure, tunnel));
    }
    const floor = pitFloor(palette);
    for (const each of structure.pits) {
      const drawing = pitDrawing(structure, each);
      // A polygon pit's rim has coves: its floor and wall are not convex (#4703).
      const fill = (points: readonly Vec2[]): void => {
        if (each.footprint.kind === "polygon") {
          pit.fillPoints(
            points.map(({ x, y }) => new Phaser.Math.Vector2(x, y)),
            true,
          );
        } else {
          this.fillFan(pit, points);
        }
      };
      pit.fillStyle(pitWall(palette), 1);
      fill(drawing.farWall);
      pit.fillStyle(floor, 1);
      fill(drawing.floor);
      for (const mouth of drawing.mouths) {
        this.drawMouth(mouths, mouth);
      }
      // Where a tunnel runs on north, its floor shows, lit by its layer (#3329).
      pit.fillStyle(tunnelGround, 1);
      for (const passage of drawing.passages) {
        this.fillFan(pit, passage);
      }
      // Its near lip is env2's ground (#5094); its rim carries the lip (#5137):
      // the ground lit where the light falls on it, the dark edge on top.
      rim.fillStyle(pitLip(palette), 1);
      for (const band of pitLipBands(pitRim(structure, each), line * 3)) {
        rim.fillPoints(
          band.map(({ x, y }) => new Phaser.Math.Vector2(x, y)),
          true,
        );
      }
      rim.lineStyle(line, palette.wallStroke, 1);
      this.strokeShape(rim, each.footprint);
    }
    for (const [at, tunnel] of structure.tunnels.entries()) {
      let drawn = this.tunnelCovers.get(at);
      if (drawn === undefined) {
        const deckLayer = structure.ground;
        drawn = {
          ground: this.host.scene.add
            .graphics()
            .setDepth(renderOrder({ kind: "tunnel-cover", deckLayer })),
          seam: this.host.scene.add
            .graphics()
            .setDepth(renderOrder({ kind: "tunnel-seam", deckLayer }))
            .setAlpha(0)
            .setVisible(false),
        };
        this.tunnelCovers.set(at, drawn);
      }
      drawn.ground.clear();
      drawn.seam.clear();
      // Its ground is env2's (#5094): this cover stays, unfilled, for the cut-away's alpha.
      this.drawTunnelSeam(drawn.seam, structure, tunnel, line, palette);
    }
  }

  /**
   * A tunnel's mouth in a pit (#4814): a soft shadow on the floor in front
   * of it, then `TUNNEL_MOUTH_STEPS` of black over the ramp, darkening from
   * that floor to the wall, each a band of `mouthBands`, and its jambs
   * darker still.
   */
  private drawMouth(g: Phaser.GameObjects.Graphics, mouth: PitMouth): void {
    const shadow = mouthShadow(mouth);
    const [far, near] = mouth.wall === "east" ? [0, MOUTH_SHADOW_ALPHA] : [MOUTH_SHADOW_ALPHA, 0];
    g.fillGradientStyle(0, 0, 0, 0, far, near, far, near).fillRect(
      shadow.left,
      shadow.top,
      shadow.right - shadow.left,
      shadow.bottom - shadow.top,
    );
    for (const [at, band] of mouthBands(mouth).entries()) {
      g.fillStyle(0x000000, TUNNEL_MOUTH_STEPS[at] ?? 1).fillRect(
        band.left,
        band.top,
        band.right - band.left,
        band.bottom - band.top,
      );
    }
    g.fillStyle(0x000000, MOUTH_JAMB_ALPHA);
    for (const jamb of mouth.jambs) {
      g.fillRect(jamb.left, jamb.top, jamb.right - jamb.left, jamb.bottom - jamb.top);
    }
  }

  /**
   * The outline a covered tunnel shows while Alt is held (#3236, #4402):
   * one line where a body in it is drawn, and grating slots along its
   * middle, in the biome's rock, so from above it reads as a passage
   * running under. Each hole its shafts go down by (#3329) is left open.
   */
  private drawTunnelSeam(
    g: Phaser.GameObjects.Graphics,
    structure: MapStructure,
    tunnel: MapStructure["tunnels"][number],
    line: number,
    palette: ArenaPalette,
  ): void {
    const seam = tunnelOutline(structure, tunnel);
    g.lineStyle(line * TUNNEL_OUTLINE_WIDTH, palette.wallLit, 1);
    for (const { from, to } of seam.edges) {
      g.lineBetween(from.x, from.y, to.x, to.y);
    }
    for (const slot of seam.slots) {
      g.fillStyle(tunnelMouth(palette), 1);
      this.fillFan(g, slot);
      g.lineStyle(line * WALL_LIT_WIDTH, palette.wallFace, 1);
      const [nw, ne, se, sw] = slot;
      if (nw === undefined || ne === undefined || se === undefined || sw === undefined) {
        continue;
      }
      // Bars across the slot's long side, its south edge lit.
      const lengthwise = ne.x - nw.x < sw.y - nw.y;
      for (let bar = 1; bar <= GRATING_BARS; bar += 1) {
        const at = bar / (GRATING_BARS + 1);
        if (lengthwise) {
          const y = nw.y + (sw.y - nw.y) * at;
          g.lineBetween(nw.x, y, ne.x, y);
        } else {
          const x = nw.x + (ne.x - nw.x) * at;
          g.lineBetween(x, nw.y, x, sw.y);
        }
      }
      g.lineStyle(line, palette.wallLit, 1);
      g.lineBetween(sw.x, sw.y, se.x, se.y);
    }
  }

  /**
   * `shape` stacked from lift `low` up to `high`: a side face, or a pillar.
   * A `capped` column has `shape` drawn opaque at `high` after it, a deck
   * or a wall's top: its own top is all under that, so it is only its
   * south sides, swept the whole way up (#3162). Of an uncapped one's top,
   * what `hidden` covers is left out.
   */
  public drawColumn(
    g: Phaser.GameObjects.Graphics,
    shape: RenderableShape,
    low: number,
    high: number,
    colour: number,
    capped = false,
    hidden: readonly (readonly Vec2[])[] = [],
  ): void {
    if (high <= low) {
      return;
    }
    // Up to the last of the outlines it once stacked, so nothing it shows moves.
    const top = low + (Math.ceil((high - low) / SIDE_FACE_SLICE) - 1) * SIDE_FACE_SLICE;
    g.fillStyle(colour, 1);
    if (!capped) {
      g.save();
      g.translateCanvas(0, -top);
      this.fillShapeShown(
        g,
        shape,
        hidden.map((outline) => outline.map(({ x, y }) => ({ x, y: y + top }))),
      );
      g.restore();
    }
    // A parallelogram each: two triangles, never a path Phaser earcuts every frame.
    // A top cut round what is hidden meets its sides edge to part of an
    // edge, which leaves pixels between them: the sides reach into it.
    const reach = capped ? high : hidden.length > 0 ? top + 1 : top;
    for (const [a, b, c, d] of sweptEdges(shape, low, reach)) {
      if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
        g.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
        g.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
      }
    }
  }

  private drawFlatWall(
    g: Phaser.GameObjects.Graphics,
    wall: RenderableWall,
    line: number,
    palette: ArenaPalette,
  ): void {
    g.fillStyle(palette.wallTop, 1);
    g.lineStyle(line, palette.wallStroke, 1);
    this.fillShape(g, wall);
    this.strokeShape(g, wall);
  }

  /** A wall with height: its front face, its top, and a lit edge along the top's front. */
  public drawWallBox(
    g: Phaser.GameObjects.Graphics,
    wall: RenderableWall,
    base: number,
    line: number,
    palette: ArenaPalette,
  ): void {
    const top = base + WALL_HEIGHT;
    this.drawColumn(g, wall, base, top, palette.wallFace, true);
    g.save();
    g.translateCanvas(0, -top);
    this.drawFlatWall(g, wall, line, palette);
    g.lineStyle(line * WALL_LIT_WIDTH, palette.wallLit, 1);
    for (const { from, to } of southFacingEdges(wall)) {
      g.lineBetween(from.x, from.y, to.x, to.y);
    }
    g.restore();
  }

  /**
   * A wall box split by the tunnel covers it draws over (#3418): the art of
   * `drawWallBox`, lifts taken off, drawn once through each piece's box,
   * its part over a tunnel into graphics faded with that tunnel's cover.
   * A cut meets the next piece's exactly, so the wall shows no seam.
   */
  public drawWallBoxOverTunnels(
    g: Phaser.GameObjects.Graphics,
    wall: RenderableWall,
    base: number,
    line: number,
    palette: ArenaPalette,
    pieces: readonly WallPiece[],
  ): void {
    const top = base + WALL_HEIGHT;
    const triangles = shapeTriangles(wall);
    for (const { tunnel, box } of pieces) {
      const painter = clippedPainter(
        tunnel === undefined ? g : this.wallOverTunnel(tunnel, wall.layer),
        box,
      );
      painter.fillStyle(palette.wallFace, 1);
      for (const [a, b, c, d] of sweptEdges(wall, base, top)) {
        if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
          painter.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
          painter.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
        }
      }
      painter.fillStyle(palette.wallTop, 1);
      for (const [a, b, c] of triangles) {
        if (a !== undefined && b !== undefined && c !== undefined) {
          painter.fillTriangle(a.x, a.y - top, b.x, b.y - top, c.x, c.y - top);
        }
      }
      painter.lineStyle(line, palette.wallStroke, 1);
      const outline = shapeOutline(wall);
      outline.forEach((from, at) => {
        const to = outline[(at + 1) % outline.length] ?? from;
        painter.lineBetween(from.x, from.y - top, to.x, to.y - top);
      });
      painter.lineStyle(line * WALL_LIT_WIDTH, palette.wallLit, 1);
      for (const { from, to } of southFacingEdges(wall)) {
        painter.lineBetween(from.x, from.y - top, to.x, to.y - top);
      }
    }
  }

  /**
   * The biome's baked stone on the walls (#3808, #4310): per layer, its
   * faces as they show into the stencil, one tiled sprite of the face tile
   * through it, shaded darker to their foot and by each wall's light; then
   * its tops, one sprite of the top tile, each wall's light multiplied
   * over, and the top's stroke and lit edge drawn again over the texture.
   * A wall's pieces over a tunnel are a group of their own, faded with its
   * cover.
   */
  public drawWallTextures(
    layers: ReadonlyMap<number, readonly TexturedWall[]>,
    line: number,
    lighting: MapLighting | undefined,
  ): void {
    this.dropWallTextures();
    const { face, top } = this.host.surface();
    for (const [layer, walls] of layers) {
      // A piece over a tunnel draws after the whole layer, in graphics of its own.
      const ordered = [
        ...walls.filter(({ drawn }) => drawn.group === undefined),
        ...walls.filter(({ drawn }) => drawn.group !== undefined),
      ];
      const depth = renderOrder({ kind: "wall-texture", layer });
      const stone = ordered.filter(({ drawn }) => drawn.textured);
      for (const group of new Set(stone.map(({ drawn }) => drawn.group))) {
        const mine = stone.filter(({ drawn }) => drawn.group === group);
        const box = boxOfPoints(...mine.flatMap(({ drawn }) => [...drawn.faces, ...drawn.top]));
        if (box === undefined) {
          continue;
        }
        const [x, y] = [Math.floor(box.left) - 1, Math.floor(box.top) - 1];
        const [w, h] = [Math.ceil(box.right) + 1 - x, Math.ceil(box.bottom) + 1 - y];
        const region = (value: number, fill: (g: Phaser.GameObjects.Graphics) => void): void => {
          this.stencilRegion(depth, value, fill);
        };
        const sprites: Phaser.GameObjects.TileSprite[] = [];
        const faded: Phaser.GameObjects.Graphics[] = [];
        const textured = (part: "faces" | "top", tile: SurfaceTile): void => {
          region(1, (g) => g.fillRect(x, y, w, h));
          for (const step of stencilSteps(
            ordered.map(({ drawn }) => drawn),
            group,
            part,
          )) {
            region(step.open ? 0 : 1, (g) => {
              for (const polygon of step.polygons) {
                fillConvex(g, polygon);
              }
            });
          }
          sprites.push(this.tiledSprite({ x, y, w, h }, tile, depth));
        };
        textured("faces", face);
        const shade = this.host.scene.add
          .graphics()
          .setDepth(depth)
          .setBlendMode(Phaser.BlendModes.MULTIPLY);
        for (const { drawn, shades, wall } of mine) {
          const light = lighting === undefined ? 0xffffff : structureTint(lighting, wall, layer);
          drawn.faces.forEach((polygon, at) => {
            const lit = (shades[at] ?? []).map((share) => multiplyColour(light, greyOf(share)));
            shadeFan(shade, polygon, lit);
          });
        }
        faded.push(shade);
        textured("top", top);
        if (lighting !== undefined) {
          const light = this.host.scene.add
            .graphics()
            .setDepth(depth)
            .setBlendMode(Phaser.BlendModes.MULTIPLY);
          for (const { drawn, wall } of mine) {
            light.fillStyle(structureTint(lighting, wall, layer), 1);
            for (const polygon of drawn.top) {
              fillConvex(light, polygon);
            }
          }
          faded.push(light);
        }
        const edges = this.host.scene.add.graphics().setDepth(depth);
        for (const { wall, top: lift, lit } of mine) {
          edges.save();
          edges.translateCanvas(0, -lift);
          edges.lineStyle(line, lit.wallStroke, 1);
          this.strokeShape(edges, wall);
          edges.lineStyle(line * WALL_LIT_WIDTH, lit.wallLit, 1);
          for (const { from, to } of southFacingEdges(wall)) {
            edges.lineBetween(from.x, from.y, to.x, to.y);
          }
          edges.restore();
        }
        faded.push(edges);
        region(0, (g) => g.fillRect(x, y, w, h));
        if (group === undefined) {
          this.wallTextures.push(...sprites, ...faded);
        } else {
          this.wallsOverTunnels.set(group, [...(this.wallsOverTunnels.get(group) ?? []), ...faded]);
          this.wallTexturesOverTunnels.set(group, [
            ...(this.wallTexturesOverTunnels.get(group) ?? []),
            ...sprites,
          ]);
        }
      }
    }
  }

  /**
   * A stencil step at `depth`: what `fill` covers set to `value`, 0 to let
   * the sprites after it show there, 1 to shut them out. Dropped with the
   * walls' textures.
   */
  public stencilRegion(
    depth: number,
    value: number,
    fill: (g: Phaser.GameObjects.Graphics) => void,
  ): void {
    const g = this.host.scene.make.graphics({}, false);
    g.fillStyle(0xffffff, 1);
    fill(g);
    this.wallTextures.push(
      this.host.scene.add
        .stencil(0, 0, [g], { stencilLayerMode: "clearRegion", stencilClearValue: value })
        .setDepth(depth),
    );
  }

  /**
   * `tile` over the box at (x, y) at `depth`, in world units and laid from
   * the world's origin, so the stones of two walls or decks meet (#4310).
   * A box drawn `lift` above where it stands is laid from where it stands,
   * so a top over the same stone a layer down does not read as glass (#4680).
   */
  public tiledSprite(
    box: { readonly x: number; readonly y: number; readonly w: number; readonly h: number },
    tile: SurfaceTile,
    depth: number,
    lift = 0,
  ): Phaser.GameObjects.TileSprite {
    const k = tile.scale / TILE;
    return this.host.scene.add
      .tileSprite(box.x, box.y, box.w, box.h, tile.key)
      .setOrigin(0, 0)
      .setTileScale(k, k)
      .setTilePosition(box.x / k, (box.y + lift) / k)
      .setDepth(depth);
  }

  /**
   * The baked top of `deck` where `triangles` cover it: the deck stone
   * (#4310), or its look's boards, logs, tiles, earth or snow (#4713). A
   * tiled sprite through a stencil of them, under the deck's outline and
   * art. It fades with `tunnel`'s cover, and as an overhang for a top
   * walked under, as its art does.
   */
  private deckTexture(
    deck: MapStructure["decks"][number],
    top: number,
    triangles: readonly (readonly Vec2[])[],
    tunnel: number | undefined,
  ): void {
    const lifted = triangles.map((corners) => corners.map(({ x, y }) => ({ x, y: y - top })));
    const box = boxOfPoints(...lifted);
    if (box === undefined) {
      return;
    }
    const depth = renderOrder({ kind: "deck-texture", deckLayer: deck.layer });
    const [x, y] = [Math.floor(box.left) - 1, Math.floor(box.top) - 1];
    const [w, h] = [Math.ceil(box.right) + 1 - x, Math.ceil(box.bottom) + 1 - y];
    this.stencilRegion(depth, 1, (g) => g.fillRect(x, y, w, h));
    this.stencilRegion(depth, 0, (g) => {
      for (const corners of lifted) {
        fillConvex(g, corners);
      }
    });
    const sprite = this.tiledSprite(
      { x, y, w, h },
      this.host.surface().decks[deckTile(deck.look, deck.footprint)],
      depth,
      top,
    );
    this.stencilRegion(depth, 0, (g) => g.fillRect(x, y, w, h));
    if (FADING_TOP_LOOKS.has(deck.look)) {
      this.coversDrawn.push({
        cover: { layer: deck.layer, outline: shapeOutline(deck.footprint), top },
        graphics: sprite,
        tunnel,
        overhang: 1,
      });
    } else if (tunnel !== undefined) {
      this.deckTexturesOverTunnels.set(tunnel, [
        ...(this.deckTexturesOverTunnels.get(tunnel) ?? []),
        sprite,
      ]);
    } else {
      this.wallTextures.push(sprite);
    }
  }

  /** Drops the walls' and decks' textures drawn last, if any. */
  public dropWallTextures(): void {
    for (const object of this.wallTextures) {
      object.destroy();
    }
    this.wallTextures = [];
  }

  public fillShape(g: Phaser.GameObjects.Graphics, wall: RenderableShape): void {
    if (wall.kind === "rect") {
      g.fillRect(wall.x, wall.y, wall.width, wall.height);
      return;
    }
    for (const [a, b, c] of shapeTriangles(wall)) {
      if (a !== undefined && b !== undefined && c !== undefined) {
        g.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
      }
    }
  }

  /**
   * `shape` filled but where `hidden`, in the same coordinates (#3162):
   * what decks drawn after it cover anyway, so the floor or a cliff under
   * a terrace does not cost a frame twice.
   */
  private fillShapeShown(
    g: Phaser.GameObjects.Graphics,
    shape: RenderableShape,
    hidden: readonly (readonly Vec2[])[],
  ): void {
    if (hidden.length === 0) {
      this.fillShape(g, shape);
      return;
    }
    const { boxes, pieces } = shownFill(
      shapeOutline(shape),
      shapeTriangles(shape),
      hidden,
      SHOWN_FILL_CELL,
      SHOWN_FILL_MARGIN,
    );
    for (const { x, y, width, height } of boxes) {
      g.fillRect(x, y, width, height);
    }
    for (const piece of pieces) {
      this.fillFan(g, piece);
    }
  }

  public strokeShape(g: Phaser.GameObjects.Graphics, wall: RenderableShape): void {
    if (wall.kind === "rect") {
      g.strokeRect(wall.x, wall.y, wall.width, wall.height);
      return;
    }
    const points = wall.points.map((p) => new Phaser.Math.Vector2(p.x, p.y));
    g.strokePoints(points, true);
  }

  /**
   * The floor's edge, under the water and the ward circles on it (#2984),
   * over the floor `drawGrain` lays in its material (#4309): the arena's
   * rectangle edged in `wall-stroke`, or on a map with a ground outline
   * (#3066) that outline traced. It is on `floorLines`, over the floor's
   * grain (#3484).
   */
  public drawFloor(line: number): void {
    const lines = this.floorLines;
    if (lines === undefined) {
      return;
    }
    lines.clear();
    const { bounds } = this.host.snapshot().structure;
    if (bounds.kind === "rect") {
      const { width, height } = this.host.arena();
      lines.lineStyle(line, WALL_STROKE, 1);
      lines.strokeRect(0, 0, width, height);
    } else {
      paintOutsideEdge(
        {
          lineStyle: (width, colour, alpha) => lines.lineStyle(width, colour, alpha),
          strokeOutline: (points) => {
            this.strokeShape(lines, { kind: "polygon", points });
          },
          strokeLine: (points) => {
            lines.strokePoints(
              points.map((p) => new Phaser.Math.Vector2(p.x, p.y)),
              false,
            );
          },
          fillStyle: (colour, alpha) => lines.fillStyle(colour, alpha),
          fillPolygon: (points) => {
            lines.fillPoints(
              points.map((p) => new Phaser.Math.Vector2(p.x, p.y)),
              true,
            );
          },
        },
        bounds.outside,
        bounds.outline,
        bounds.rim,
      );
    }
  }

  /**
   * The land outside the ground's outline (#3066), under the floor: tiled
   * sprites over the rectangle where the floor leaves it showing (#3162),
   * lit there by the light map, and four round it, which no light map
   * covers, so tinted by the map's ambient and sun instead. Built once
   * per outline.
   */
  public drawOutside(bounds: MapBounds, lighting: MapLighting | undefined): void {
    if (this.outside?.bounds !== bounds) {
      this.dropOutside();
      if (bounds.kind === "outline") {
        this.outside = this.buildOutside(bounds);
      }
    }
    const tint = lighting === undefined ? 0xffffff : baseTint(lighting, false);
    for (const band of this.outside?.frame ?? []) {
      band.setTint(tint);
    }
  }

  private buildOutside(bounds: OutlineBounds): OutsideLand {
    const key = `outside-${bounds.outside}`;
    if (!this.host.scene.textures.exists(key)) {
      const painter = this.host.scene.make.graphics({}, false);
      paintOutsideTile(outsidePainter(painter), bounds.outside);
      painter.generateTexture(key, OUTSIDE_TILE, OUTSIDE_TILE);
      painter.destroy();
    }
    // Each tiled from the world's origin, so the four bands and the
    // rectangle meet without a seam.
    const tiled = (x: number, y: number, w: number, h: number): Phaser.GameObjects.TileSprite =>
      this.host.scene.add
        .tileSprite(x, y, w, h, key)
        .setOrigin(0, 0)
        .setTilePosition(x, y)
        .setDepth(OUTSIDE_DEPTH);
    const { width, height } = this.host.arena();
    return {
      bounds,
      inside: outsideCover(bounds.outline, width, height).map((box) =>
        tiled(box.x, box.y, box.width, box.height),
      ),
      frame: outsideFrame(width, height).map((band) =>
        tiled(band.x, band.y, band.width, band.height),
      ),
    };
  }

  /** Drops the land outside the outline drawn last, if any. */
  public dropOutside(): void {
    if (this.outside === undefined) {
      return;
    }
    for (const band of [...this.outside.inside, ...this.outside.frame]) {
      band.destroy();
    }
    this.outside = undefined;
  }
}

/** Fills convex `polygon` as a fan of triangles. */
export function fillConvex(g: Phaser.GameObjects.Graphics, polygon: readonly Vec2[]): void {
  const [first, ...rest] = polygon;
  if (first === undefined) {
    return;
  }
  for (let at = 0; at + 1 < rest.length; at += 1) {
    const [b, c] = [rest[at], rest[at + 1]];
    if (b !== undefined && c !== undefined) {
      g.fillTriangle(first.x, first.y, b.x, b.y, c.x, c.y);
    }
  }
}

/**
 * Fills convex `polygon` as a fan of triangles, each corner in its own
 * colour of `colours`, blended across: a wall face's shade (#4310).
 */
function shadeFan(
  g: Phaser.GameObjects.Graphics,
  polygon: readonly Vec2[],
  colours: readonly number[],
): void {
  const [first, ...rest] = polygon;
  const [head = 0xffffff, ...tail] = colours;
  if (first === undefined) {
    return;
  }
  for (let at = 0; at + 1 < rest.length; at += 1) {
    const [b, c] = [rest[at], rest[at + 1]];
    if (b !== undefined && c !== undefined) {
      // A triangle takes the top-left, top-right and bottom-left colours, corner by corner.
      const [cb = head, cc = head] = [tail[at], tail[at + 1]];
      g.fillGradientStyle(head, cb, cc, cc, 1);
      g.fillTriangle(first.x, first.y, b.x, b.y, c.x, c.y);
    }
  }
}

/** The grey `share` of white. */
function greyOf(share: number): number {
  const v = Math.round(Math.max(0, Math.min(1, share)) * 255);
  return (v << 16) | (v << 8) | v;
}

/**
 * A wall as its textures need it (#3808, #4310): what it draws, how
 * bright each corner of each of its faces is, where its top is, and its
 * lit colours.
 */
export interface TexturedWall {
  readonly drawn: DrawnWall;
  /** Per face in `drawn.faces`, per corner: `faceShades`. */
  readonly shades: readonly (readonly number[])[];
  readonly wall: RenderableWall;
  readonly top: number;
  readonly lit: ArenaPalette;
}

/**
 * `shape` as triangles, corner by corner. A polygon is triangulated here,
 * once per map, and filled as triangles: Phaser earcuts a `fillPoints`
 * path again on every frame it renders (#1353).
 */
export function shapeTriangles(shape: RenderableShape): readonly (readonly Vec2[])[] {
  const points = shapeOutline(shape);
  const corners =
    shape.kind === "rect"
      ? [0, 1, 2, 0, 2, 3]
      : Phaser.Geom.Polygon.Earcut(points.flatMap((p) => [p.x, p.y]));
  const triangles: (readonly Vec2[])[] = [];
  for (let i = 0; i + 2 < corners.length; i += 3) {
    const triangle = [corners[i], corners[i + 1], corners[i + 2]].flatMap((index) => {
      const corner = index === undefined ? undefined : points[index];
      return corner === undefined ? [] : [corner];
    });
    if (triangle.length === 3) {
      triangles.push(triangle);
    }
  }
  return triangles;
}

/** A map's bounds when they are an outline. */
type OutlineBounds = Extract<MapBounds, { readonly kind: "outline" }>;

/** The land outside a ground outline (#3066), tiled. */
interface OutsideLand {
  readonly bounds: OutlineBounds;
  /** Over the rectangle where the floor leaves it showing (#3162), under the floor. */
  readonly inside: readonly Phaser.GameObjects.TileSprite[];
  /** Round the rectangle, out to the margin. */
  readonly frame: readonly Phaser.GameObjects.TileSprite[];
}

/** `g` as the painter an outside tile is drawn through. */
function outsidePainter(g: Phaser.GameObjects.Graphics): OutsidePainter {
  return {
    fillStyle: (colour, alpha) => g.fillStyle(colour, alpha),
    lineStyle: (width, colour, alpha) => g.lineStyle(width, colour, alpha),
    fillRect: (x, y, width, height) => g.fillRect(x, y, width, height),
    fillCircle: (x, y, radius) => g.fillCircle(x, y, radius),
    fillEllipse: (x, y, width, height) => g.fillEllipse(x, y, width, height),
    strokeEllipse: (x, y, width, height) => g.strokeEllipse(x, y, width, height),
    fillTriangle: (x1, y1, x2, y2, x3, y3) => g.fillTriangle(x1, y1, x2, y2, x3, y3),
    lineBetween: (x1, y1, x2, y2) => g.lineBetween(x1, y1, x2, y2),
  };
}

/**
 * Where a split deck's side faces draw (#3352): a side face stands in
 * front of the deck, lifted off its south edge, so it goes with the piece
 * that edge runs through, cut by x alone. Each south edge's stretch over a
 * tunnel is a band of the plane, top to bottom, for that tunnel's piece;
 * where two overlap the earlier owns it, and the rest is the deck's.
 */
function sideStretches(
  footprint: RenderableShape,
  pieces: readonly CoverPiece[],
): readonly { readonly tunnel: number | undefined; readonly box: Box }[] {
  const owned: Box[] = [];
  const over = pieces.flatMap(({ tunnel, box }) =>
    tunnel === undefined
      ? []
      : southFacingEdges(footprint).flatMap(({ from, to }) => {
          const share = segmentInBox(from, to, box);
          if (share === undefined) {
            return [];
          }
          const xs = share.map((t) => from.x + (to.x - from.x) * t);
          const band: Box = {
            left: Math.min(...xs),
            top: -Infinity,
            right: Math.max(...xs),
            bottom: Infinity,
          };
          if (band.right <= band.left) {
            return [];
          }
          const bands = boxWithout(band, owned).map((piece) => ({ tunnel, box: piece }));
          owned.push(band);
          return bands;
        }),
  );
  return [...over, ...boxWithout(EVERYWHERE, owned).map((box) => ({ tunnel: undefined, box }))];
}
