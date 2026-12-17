import Phaser from 'phaser';
import { palette } from '../../../config/palette';
import { typography } from '../../../config/typography';
import { t } from '../../../i18n';
import type { ShopPart } from '../../../gameobjects/parts/partCatalog';

const CHIP_WIDTH = 46;
const CHIP_HEIGHT = 28;
const CHIP_GAP = 6;
const LABEL_WIDTH = 78;

/**
 * Row of diameter buttons for one rim design: one chip per size. The
 * container's origin is the left end of the row, vertically centered.
 */
export function createRimSizeSelector(
  scene: Phaser.Scene,
  sizes: readonly ShopPart[],
  selectedId: string | undefined,
  scale: number,
  onSelect: (part: ShopPart) => void,
): Phaser.GameObjects.Container {
  const container = scene.add.container(0, 0).setName('rim-size-selector');
  container.add(scene.add.text(0, 0, t('storeRimSize'), {
    fontFamily: typography.fontFamily,
    fontStyle: 'bold',
    fontSize: `${Math.round(12 * scale)}px`,
    color: '#cfd6da',
    stroke: '#101820',
    strokeThickness: 3 * scale,
  }).setOrigin(0, 0.5));

  sizes.forEach((part, index) => {
    const x = (LABEL_WIDTH + index * (CHIP_WIDTH + CHIP_GAP)) * scale;
    const selected = part.id === selectedId;
    const chip = scene.add.container(x, 0);
    const background = scene.add.graphics();
    background.fillStyle(selected ? palette.accent : palette.background, selected ? 1 : 0.88);
    background.fillRoundedRect(0, -CHIP_HEIGHT * scale / 2, CHIP_WIDTH * scale, CHIP_HEIGHT * scale, 8 * scale);
    background.lineStyle(1.5 * scale, selected ? palette.accent : palette.trackBorder, 1);
    background.strokeRoundedRect(0, -CHIP_HEIGHT * scale / 2, CHIP_WIDTH * scale, CHIP_HEIGHT * scale, 8 * scale);
    chip.add(background);
    chip.add(scene.add.text(CHIP_WIDTH * scale / 2, 0, `${part.rimInch}"`, {
      fontFamily: typography.fontFamily,
      fontStyle: 'bold',
      fontSize: `${Math.round(14 * scale)}px`,
      color: selected ? '#101820' : '#f3f5f7',
    }).setOrigin(0.5));
    // A plain rectangle gives a hit area that matches the chip exactly.
    const hitArea = scene.add.rectangle(
      CHIP_WIDTH * scale / 2,
      0,
      CHIP_WIDTH * scale,
      CHIP_HEIGHT * scale,
      0xffffff,
      0,
    ).setInteractive({ useHandCursor: true });
    hitArea.on(Phaser.Input.Events.POINTER_UP, () => onSelect(part));
    chip.add(hitArea);
    container.add(chip);
  });
  return container;
}
