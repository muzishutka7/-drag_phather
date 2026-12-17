import Phaser from 'phaser';
import { palette } from '../../../config/palette';
import type { PartSlot, ShopPart } from '../../../gameobjects/parts/partCatalog';

/** Texture key of a part's PNG icon (see ShopPart.icon). */
export function getPartIconKey(icon: string): string {
  return `part-icon-${icon}`;
}

const STROKE = 0xe6ebee;
const METAL = 0x8f9aa1;
const DARK = 0x23292d;

type Draw = (g: Phaser.GameObjects.Graphics, accent: number) => void;

/**
 * Placeholder icons drawn in a 100 × 100 box centred on 0, 0.
 * Replace with a PNG by setting ShopPart.icon.
 */
const DRAW: Record<PartSlot, Draw> = {
  rims: (g, accent) => {
    g.fillStyle(DARK, 1).fillCircle(0, 0, 44);
    g.lineStyle(4, STROKE, 1).strokeCircle(0, 0, 40);
    g.lineStyle(7, accent, 1);
    for (let index = 0; index < 5; index += 1) {
      const angle = (index / 5) * Math.PI * 2 - Math.PI / 2;
      g.lineBetween(Math.cos(angle) * 12, Math.sin(angle) * 12, Math.cos(angle) * 37, Math.sin(angle) * 37);
    }
    g.fillStyle(STROKE, 1).fillCircle(0, 0, 12);
    g.fillStyle(DARK, 1).fillCircle(0, 0, 5);
  },
  tires: (g, accent) => {
    g.fillStyle(0x15191b, 1).fillCircle(0, 0, 46);
    g.lineStyle(3, 0x3a4246, 1);
    for (let index = 0; index < 18; index += 1) {
      const angle = (index / 18) * Math.PI * 2;
      g.lineBetween(Math.cos(angle) * 38, Math.sin(angle) * 38, Math.cos(angle) * 46, Math.sin(angle) * 46);
    }
    g.lineStyle(3, accent, 1).strokeCircle(0, 0, 33);
    g.fillStyle(METAL, 1).fillCircle(0, 0, 24);
    g.fillStyle(DARK, 1).fillCircle(0, 0, 7);
  },
  shocks: (g, accent) => {
    g.fillStyle(METAL, 1).fillRect(-6, -46, 12, 30);
    g.fillStyle(DARK, 1).fillRoundedRect(-13, -18, 26, 58, 4);
    g.lineStyle(5, accent, 1);
    for (let y = -34; y < 30; y += 10) {
      g.lineBetween(-19, y, 19, y + 6);
    }
    g.lineStyle(4, STROKE, 1).strokeCircle(0, -44, 6).strokeCircle(0, 44, 6);
  },
  shell: (g, accent) => {
    g.fillStyle(accent, 1);
    g.fillPoints([
      { x: -48, y: 14 }, { x: -46, y: -2 }, { x: -24, y: -6 }, { x: -12, y: -24 },
      { x: 18, y: -24 }, { x: 32, y: -6 }, { x: 48, y: -2 }, { x: 48, y: 14 },
    ], true);
    g.fillStyle(0xa9d2dc, 1).fillPoints([
      { x: -8, y: -20 }, { x: 15, y: -20 }, { x: 26, y: -7 }, { x: -17, y: -7 },
    ], true);
    g.fillStyle(DARK, 1).fillCircle(-26, 16, 11).fillCircle(28, 16, 11);
    g.fillStyle(METAL, 1).fillCircle(-26, 16, 5).fillCircle(28, 16, 5);
  },
  hood: (g, accent) => {
    g.fillStyle(accent, 1).fillPoints([
      { x: -40, y: 30 }, { x: -30, y: -30 }, { x: 30, y: -30 }, { x: 40, y: 30 },
    ], true);
    g.lineStyle(3, STROKE, 0.7).lineBetween(-10, -26, -14, 26).lineBetween(10, -26, 14, 26);
    g.fillStyle(DARK, 1).fillRect(-14, -8, 28, 5).fillRect(-15, 2, 30, 5);
  },
  trunk: (g, accent) => {
    g.fillStyle(accent, 1).fillPoints([
      { x: -40, y: 26 }, { x: -36, y: -14 }, { x: 36, y: -14 }, { x: 40, y: 26 },
    ], true);
    g.fillStyle(STROKE, 1).fillRect(-44, -26, 88, 7);
    g.fillStyle(DARK, 1).fillRect(-30, -19, 5, 8).fillRect(25, -19, 5, 8);
    g.fillStyle(0xd62832, 1).fillRect(-36, 8, 14, 8).fillRect(22, 8, 14, 8);
  },
  fenders: (g, accent) => {
    g.fillStyle(accent, 1).fillPoints([
      { x: -44, y: 28 }, { x: -44, y: -20 }, { x: 40, y: -26 }, { x: 44, y: 28 },
    ], true);
    g.fillStyle(DARK, 1).fillCircle(0, 30, 26);
  },
  doors: (g, accent) => {
    g.fillStyle(accent, 1).fillPoints([
      { x: -36, y: 40 }, { x: -36, y: -6 }, { x: -20, y: -40 }, { x: 36, y: -40 }, { x: 36, y: 40 },
    ], true);
    g.fillStyle(0xa9d2dc, 1).fillPoints([
      { x: -28, y: -8 }, { x: -16, y: -32 }, { x: 28, y: -32 }, { x: 28, y: -8 },
    ], true);
    g.fillStyle(STROKE, 1).fillRect(10, 4, 16, 4);
  },
  glass: (g, accent) => {
    g.fillStyle(0xa9d2dc, 0.9).fillPoints([
      { x: -44, y: 30 }, { x: -30, y: -28 }, { x: 30, y: -28 }, { x: 44, y: 30 },
    ], true);
    g.lineStyle(4, accent, 1).strokePoints([
      { x: -44, y: 30 }, { x: -30, y: -28 }, { x: 30, y: -28 }, { x: 44, y: 30 },
    ], true);
    g.lineStyle(4, 0xffffff, 0.8).lineBetween(-20, 16, -6, -16).lineBetween(-8, 18, 4, -8);
  },
  aero: (g, accent) => {
    g.fillStyle(accent, 1).fillPoints([
      { x: -46, y: -18 }, { x: 46, y: -24 }, { x: 44, y: -10 }, { x: -46, y: -6 },
    ], true);
    g.fillStyle(METAL, 1).fillRect(-30, -8, 6, 34).fillRect(24, -12, 6, 38);
    g.fillStyle(DARK, 1).fillRect(-46, 26, 92, 8);
  },
  manifold: (g, accent) => {
    g.lineStyle(7, accent, 1);
    [-30, -10, 10, 30].forEach((x) => {
      g.beginPath();
      g.moveTo(x, -40);
      g.lineTo(x, -10);
      g.lineTo(x * 0.3, 20);
      g.strokePath();
    });
    g.lineStyle(10, METAL, 1).lineBetween(0, 18, 0, 44);
    g.fillStyle(STROKE, 1).fillRect(-40, -46, 80, 8);
  },
  resonator: (g, accent) => {
    g.lineStyle(8, METAL, 1).lineBetween(-48, 0, 48, 0);
    g.fillStyle(accent, 1).fillEllipse(0, 0, 60, 30);
    g.lineStyle(2, STROKE, 0.6).strokeEllipse(0, 0, 60, 30);
  },
  muffler: (g, accent) => {
    g.lineStyle(8, METAL, 1).lineBetween(-48, -6, -24, -6);
    g.fillStyle(accent, 1).fillRoundedRect(-28, -22, 54, 40, 16);
    g.lineStyle(8, METAL, 1).lineBetween(24, 6, 46, 6);
    g.fillStyle(DARK, 1).fillCircle(46, 6, 5);
  },
  tip: (g, accent) => {
    g.fillStyle(METAL, 1).fillRect(-46, -8, 56, 16);
    g.fillStyle(accent, 1).fillPoints([
      { x: 0, y: -14 }, { x: 36, y: -24 }, { x: 36, y: 24 }, { x: 0, y: 14 },
    ], true);
    g.fillStyle(DARK, 1).fillEllipse(36, 0, 12, 44);
  },
  engine: (g, accent) => {
    g.fillStyle(accent, 1).fillRoundedRect(-38, -24, 70, 50, 6);
    g.fillStyle(METAL, 1).fillRoundedRect(-32, -40, 58, 16, 4);
    g.fillStyle(DARK, 1);
    [-22, -8, 6, 20].forEach((x) => g.fillCircle(x, -32, 4));
    g.fillStyle(STROKE, 1).fillCircle(40, 10, 11);
    g.fillStyle(DARK, 1).fillCircle(40, 10, 4).fillRect(-32, 26, 58, 10);
  },
  intake: (g, accent) => {
    g.fillStyle(accent, 1).fillPoints([
      { x: -10, y: -14 }, { x: 36, y: -32 }, { x: 36, y: 32 }, { x: -10, y: 14 },
    ], true);
    g.lineStyle(2, DARK, 0.7);
    for (let x = 0; x < 36; x += 6) {
      g.lineBetween(x, -14 - (x + 10) * 0.39, x, 14 + (x + 10) * 0.39);
    }
    g.fillStyle(METAL, 1).fillRect(-46, -10, 38, 20);
  },
  camshaft: (g, accent) => {
    g.lineStyle(6, METAL, 1).lineBetween(-48, 0, 48, 0);
    g.fillStyle(accent, 1);
    [-34, -14, 6, 26].forEach((x, index) => {
      g.fillEllipse(x, index % 2 === 0 ? -4 : 4, 12, 26);
    });
    g.fillStyle(STROKE, 1).fillCircle(42, 0, 9);
  },
  pistons: (g, accent) => {
    g.fillStyle(accent, 1).fillRoundedRect(-24, -42, 48, 40, 5);
    g.lineStyle(3, DARK, 1).lineBetween(-24, -32, 24, -32).lineBetween(-24, -24, 24, -24);
    g.fillStyle(METAL, 1).fillPoints([
      { x: -6, y: -8 }, { x: 6, y: -8 }, { x: 10, y: 30 }, { x: -10, y: 30 },
    ], true);
    g.lineStyle(5, STROKE, 1).strokeCircle(0, 36, 11);
  },
  crankshaft: (g, accent) => {
    g.lineStyle(7, METAL, 1);
    g.beginPath();
    g.moveTo(-48, 0);
    [-30, -18, -6, 6, 18, 30].forEach((x, index) => g.lineTo(x, index % 2 === 0 ? -18 : 18));
    g.lineTo(48, 0);
    g.strokePath();
    g.fillStyle(accent, 1);
    [-24, 0, 24].forEach((x, index) => g.fillEllipse(x, index % 2 === 0 ? 16 : -16, 18, 22));
  },
  turbo: (g, accent) => {
    g.fillStyle(accent, 1).fillCircle(-6, 4, 32);
    g.fillStyle(METAL, 1).fillRect(10, -36, 18, 26);
    g.lineStyle(4, DARK, 1);
    g.beginPath();
    for (let index = 0; index <= 40; index += 1) {
      const angle = (index / 40) * Math.PI * 3.2;
      const radius = 4 + index * 0.6;
      const px = -6 + Math.cos(angle) * radius;
      const py = 4 + Math.sin(angle) * radius;
      if (index === 0) {
        g.moveTo(px, py);
      } else {
        g.lineTo(px, py);
      }
    }
    g.strokePath();
    g.fillStyle(STROKE, 1).fillCircle(-6, 4, 5);
  },
  ecu: (g, accent) => {
    g.fillStyle(METAL, 1);
    for (let index = 0; index < 6; index += 1) {
      g.fillRect(-30 + index * 12, -40, 4, 10).fillRect(-30 + index * 12, 30, 4, 10);
    }
    g.fillStyle(DARK, 1).fillRoundedRect(-38, -30, 76, 60, 6);
    g.lineStyle(3, accent, 1).strokeRoundedRect(-38, -30, 76, 60, 6);
    g.fillStyle(accent, 1).fillRect(-14, -12, 28, 24);
  },
};

/**
 * Icon of a part, `size` pixels wide. Uses the part's PNG when it is loaded,
 * otherwise a drawn placeholder (stock parts are drawn in grey).
 */
export function createPartIcon(
  scene: Phaser.Scene,
  part: Pick<ShopPart, 'slot' | 'icon'>,
  size: number,
  stock = false,
): Phaser.GameObjects.Image | Phaser.GameObjects.Graphics {
  const key = part.icon ? getPartIconKey(part.icon) : undefined;
  if (key && scene.textures.exists(key)) {
    const image = scene.add.image(0, 0, key);
    image.setScale(size / Math.max(image.width, image.height));
    return image;
  }
  const graphics = scene.add.graphics();
  DRAW[part.slot](graphics, stock ? 0x6b767d : palette.accent);
  graphics.setScale(size / 100);
  return graphics;
}
