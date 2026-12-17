import Phaser from 'phaser';
import type { VehiclePartName } from '../../../assets/vehicleAssets';
import { typography } from '../../../config/typography';
import type { CarDefinition } from '../../../gameobjects/cars/carCatalog';
import { createCarModel } from '../../../gameobjects/cars/createCarModel';
import type { GraphicsQuality } from '../../../settings/graphicsQuality';

/** Rough height of the tallest car, mm: used to fit the car into the free band. */
const CAR_HEIGHT_MM = 1_500;
/** Below this height (px) the car would be too small to judge the wheels. */
const MIN_AREA_HEIGHT = 70;
const LABEL_HEIGHT = 20;

export interface StoreCarDisplayOptions {
  /** Free band for the car (px): centered in x, standing on `bottom`. */
  left: number;
  right: number;
  top: number;
  bottom: number;
  scale: number;
  quality: GraphicsQuality;
  /** Rim diameter to show, inches. */
  rimInch: number;
  rimAsset: VehiclePartName;
  /** The shown rims are only a preview of a part that is not installed. */
  isPreview: boolean;
}

/** The car being tuned, drawn with the installed (or previewed) wheels. */
export function createStoreCarDisplay(
  scene: Phaser.Scene,
  car: CarDefinition,
  options: StoreCarDisplayOptions,
): Phaser.GameObjects.Container {
  const { scale } = options;
  const container = scene.add.container(0, 0).setName('store-car-display');
  const areaHeight = options.bottom - options.top;
  if (areaHeight < MIN_AREA_HEIGHT * scale) {
    return container;
  }

  const model = createCarModel(scene, car.visual, options.quality, {
    rimInch: options.rimInch,
    rimAsset: options.rimAsset,
  });
  const pxPerMm = Math.min(
    (options.right - options.left) / car.visual.lengthMm,
    (areaHeight - LABEL_HEIGHT * scale) / CAR_HEIGHT_MM,
  );
  const centerX = (options.left + options.right) / 2;
  model.container.setPosition(centerX, options.bottom - 10 * scale).setScale(pxPerMm);
  container.add(model.container);

  container.add(scene.add.text(
    centerX + (car.visual.lengthMm * pxPerMm) / 2,
    options.bottom - 10 * scale - CAR_HEIGHT_MM * pxPerMm,
    `${options.rimInch}"`,
    {
      fontFamily: typography.fontFamily,
      fontStyle: 'bold',
      fontSize: `${Math.round(16 * scale)}px`,
      color: options.isPreview ? '#ffd166' : '#f3f5f7',
      stroke: '#101820',
      strokeThickness: 3 * scale,
    },
  ).setOrigin(1, 1));
  return container;
}
