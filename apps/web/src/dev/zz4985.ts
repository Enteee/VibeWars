import Phaser from "phaser";
import { altarArt } from "../render/altar-art.js";
import { materialsOf, tonesOf } from "../render/arena-palette.js";
import { paintDecor } from "../render/arena-scene.js";
import { chamberCommands } from "../render/chamber-art.js";
import { standBase, standTop } from "../render/flag-art.js";
import { paintTeleportEntry, paintTeleportExit } from "../render/teleport-mark.js";

const Z = 1.125 * 2;
const COL = 110;
const ROW = 120;
const biomes = ["snow", "cavern"] as const;
class S extends Phaser.Scene {
  create(): void {
    biomes.forEach((biome, r) => {
      const look = { biome, ascentAct: null } as const;
      const stone = materialsOf(look).decor;
      const floor = tonesOf(biome, null).ground;
      const bg = this.add.graphics();
      bg.fillStyle(floor, 1);
      bg.fillRect(0, r * ROW * Z, 5 * COL * Z, ROW * Z);
      const g = this.add.graphics();
      g.setScale(Z);
      const y = r * ROW + 80;
      const a = altarArt(
        { position: { x: COL * 0.5, y }, layer: 1, holder: "self" },
        stone,
        0,
        true,
        undefined,
      );
      paintDecor(g, [...a.ground, ...a.base, ...a.top], undefined, 0);
      paintDecor(
        g,
        chamberCommands(
          { id: "c", kind: "chamber", position: { x: COL * 1.5, y }, layer: 1, home: true },
          stone,
          0,
          true,
        ),
        undefined,
        0,
      );
      const st = {
        id: "s",
        position: { x: COL * 2.5, y },
        layer: 1,
        holder: "self",
        held: 1,
      } as const;
      paintDecor(g, [...standBase(st.position, stone), ...standTop(st, false)], undefined, 0);
      paintTeleportEntry(g, { x: COL * 3.5, y: y - 20 }, true, 0.3, 0, undefined);
      paintTeleportExit(g, { x: COL * 4.5, y: y - 20 }, true, 0);
    });
    (window as unknown as { zzReady: boolean }).zzReady = true;
  }
}
new Phaser.Game({
  type: Phaser.WEBGL,
  parent: "g",
  width: 5 * COL * Z,
  height: 2 * ROW * Z,
  backgroundColor: "#000",
  scene: S,
});
