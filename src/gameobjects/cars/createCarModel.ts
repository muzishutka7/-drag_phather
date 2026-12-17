import Phaser from 'phaser';
import {
  VEHICLE_PIXELS_PER_MM,
  getVehiclePartKey,
  type VehiclePartName,
} from '../../assets/vehicleAssets';
import type { GraphicsQuality } from '../../settings/graphicsQuality';
import type { AxleVisual, CarVisualProfile } from './carVisuals';

export type CarAxle = 'front' | 'rear';

/** Rim diameter the wheel art is drawn for, inches. */
const STOCK_RIM_INCH = 13;
/** Tire radius shared by the vehicle wheel artwork, mm. */
const WHEEL_ART_TIRE_RADIUS_MM = 333;
/** Black wheel-well backing ends just below each axle centre, leaving the lower wheel open. */
const WHEEL_WELL_BODY_CUTOFF_MM = 55;
const WHEEL_WELL_SEGMENTS = 48;
const WHEEL_WELL_COLOR = 0x090b0d;
/**
 * Radius (mm, at the stock 13" size) inside which the rim art is open between
 * the spokes; the solid barrel starts right outside it.
 */
const RIM_OPENING_RADIUS_MM = 181;

/**
 * The tire art has a fixed hole sized for the 13" rim. A bigger rim opens up
 * more space between the spokes, where the tire sidewall (and its dark edge
 * rings) would show through. This returns a copy of the tire texture with the
 * hole widened to the rim opening, cached per rim diameter.
 */
function getOpenedTireKey(
  scene: Phaser.Scene,
  tireKey: string,
  rimInch: number,
  rimScale: number,
  pixelsPerMm: number,
): string {
  if (rimScale <= 1 || !scene.textures.exists(tireKey)) {
    return tireKey;
  }
  const openedKey = `${tireKey}-open-${rimInch}`;
  if (scene.textures.exists(openedKey)) {
    return openedKey;
  }
  const source = scene.textures.get(tireKey).getSourceImage() as CanvasImageSource & {
    width: number;
    height: number;
  };
  const texture = scene.textures.createCanvas(openedKey, source.width, source.height);
  const context = texture?.getContext();
  if (!texture || !context) {
    return tireKey;
  }
  context.drawImage(source, 0, 0);
  context.globalCompositeOperation = 'destination-out';
  context.beginPath();
  context.arc(
    source.width / 2,
    source.height / 2,
    RIM_OPENING_RADIUS_MM * rimScale * pixelsPerMm,
    0,
    Math.PI * 2,
  );
  context.fill();
  texture.refresh();
  return openedKey;
}

export interface CarModelOptions {
  /** Installed rim diameter, inches (default: the stock 13"). */
  rimInch?: number;
  /** Installed rim texture (default: the stock rim). */
  rimAsset?: VehiclePartName;
}

export interface CarModel {
  /**
   * Container in millimetres: origin on the ground under the middle of the
   * car, +x towards the front. Scale it to pixels-per-millimetre.
   */
  container: Phaser.GameObjects.Container;
  lengthMm: number;
  /** Rotation of the wheel (tire, rim, brake disc) in radians. */
  setWheelRotation: (axle: CarAxle, rotation: number) => void;
  setPaintColor: (color: number) => void;
}

/**
 * Builds the car from separate images, back to front:
 * suspension → body paint (tinted) → body details → per axle: brake →
 * caliper → tire → rim → static light overlay.
 */
export function createCarModel(
  scene: Phaser.Scene,
  visual: CarVisualProfile,
  quality: GraphicsQuality,
  options: CarModelOptions = {},
): CarModel {
  // The wheel art is a 13" rim; a bigger rim takes more of the same tire diameter.
  const rimScale = (options.rimInch ?? STOCK_RIM_INCH) / STOCK_RIM_INCH;
  const rimAsset = options.rimAsset ?? 'rim-stock-13';
  const pixelsPerMm = VEHICLE_PIXELS_PER_MM[quality];
  const container = scene.add.container(0, 0).setName('car-model');
  const originX = visual.lengthMm / 2;
  const originY = visual.groundYMm;

  const image = (
    part: VehiclePartName,
    x: number,
    y: number,
    origin: [number, number],
    scale = 1,
    textureKey?: string,
  ) => {
    const key = textureKey ?? getVehiclePartKey(part, quality);
    if (!scene.textures.exists(key)) {
      console.error(`Vehicle part is not loaded: ${key}`);
    }
    return scene.add.image(x - originX, y - originY, key)
      .setOrigin(origin[0], origin[1])
      .setScale(scale / pixelsPerMm)
      .setName(part);
  };
  const axles: Array<[CarAxle, AxleVisual]> = [['rear', visual.rearAxle], ['front', visual.frontAxle]];
  const atAxle = (part: VehiclePartName, axle: AxleVisual) => (
    image(part, axle.x, axle.y, [0.5, 0.5], axle.wheelScale)
  );

  // Soft contact shadow on the ground.
  const shadow = scene.add.ellipse(0, -10, visual.lengthMm * 0.98, 140, 0x000000, 0.3)
    .setName('ground-shadow');
  container.add(shadow);

  // The wheel arches are transparent in the body art. Add a black upper backing
  // to suggest the shadowed underside, leaving the lower half open to the scene.
  axles.forEach(([, axle]) => {
    const radius = WHEEL_ART_TIRE_RADIUS_MM * axle.wheelScale;
    const cutoff = WHEEL_WELL_BODY_CUTOFF_MM * axle.wheelScale;
    const halfWidth = Math.sqrt(radius ** 2 - cutoff ** 2);
    const angleOffset = Math.asin(cutoff / radius);
    const startAngle = Math.PI - angleOffset;
    const endAngle = Math.PI * 2 + angleOffset;
    const well = scene.add.graphics({
      x: axle.x - originX,
      y: axle.y - originY,
    }).setName('wheel-well-body');
    well.fillStyle(WHEEL_WELL_COLOR, 1);
    well.beginPath();
    well.moveTo(-halfWidth, cutoff);
    for (let index = 0; index <= WHEEL_WELL_SEGMENTS; index += 1) {
      const angle = startAngle + ((endAngle - startAngle) * index) / WHEEL_WELL_SEGMENTS;
      well.lineTo(radius * Math.cos(angle), radius * Math.sin(angle));
    }
    well.closePath();
    well.fillPath();
    container.add(well);
  });

  // Suspension sits behind the body: it shows only in the wheel wells.
  axles.forEach(([, axle]) => container.add(atAxle(axle.suspension, axle)));

  const paint = image(visual.bodyPaint, visual.bodyImageOriginMm.x, visual.bodyImageOriginMm.y, [0, 0])
    .setTint(visual.paintColor);
  const details = image(visual.bodyDetails, visual.bodyImageOriginMm.x, visual.bodyImageOriginMm.y, [0, 0]);
  container.add([paint, details]);

  const rotating: Record<CarAxle, Phaser.GameObjects.Image[]> = { front: [], rear: [] };
  axles.forEach(([name, axle]) => {
    const brake = atAxle(axle.brake, axle);
    const caliper = axle.caliper ? atAxle(axle.caliper, axle) : undefined;
    const tire = image(
      axle.tire,
      axle.x,
      axle.y,
      [0.5, 0.5],
      axle.wheelScale,
      getOpenedTireKey(
        scene,
        getVehiclePartKey(axle.tire, quality),
        options.rimInch ?? STOCK_RIM_INCH,
        rimScale,
        pixelsPerMm,
      ),
    );
    const rim = image(rimAsset, axle.x, axle.y, [0.5, 0.5], axle.wheelScale * rimScale);
    const light = atAxle(axle.light, axle);
    container.add([brake, ...(caliper ? [caliper] : []), tire, rim, light]);
    rotating[name].push(brake, tire, rim);
  });

  return {
    container,
    lengthMm: visual.lengthMm,
    setWheelRotation: (axle, rotation) => {
      rotating[axle].forEach((part) => part.setRotation(rotation));
    },
    setPaintColor: (color) => {
      paint.setTint(color);
    },
  };
}
