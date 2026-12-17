import Phaser from 'phaser';
import { palette } from '../../../config/palette';
import { typography } from '../../../config/typography';
import { t } from '../../../i18n';
import { partCategories, type PartCategory } from '../../../gameobjects/parts/partCatalog';
import { createPartIcon } from './createPartIcon';
import { CATEGORY_ICON_SLOT, CATEGORY_LABEL } from './partStatus';

export const CATEGORY_TAB_HEIGHT = 44;
const GAP = 8;

/**
 * Row of category tabs across the given width. The container's origin is
 * the row's top-left corner.
 */
export function createCategoryTabs(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  scale: number,
  selected: PartCategory,
  onSelect: (category: PartCategory) => void,
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y).setName('category-tabs');
  const height = CATEGORY_TAB_HEIGHT * scale;
  const gap = GAP * scale;
  const tabWidth = (width - gap * (partCategories.length - 1)) / partCategories.length;

  partCategories.forEach((category, index) => {
    const active = category === selected;
    const tab = scene.add.container(index * (tabWidth + gap), 0);
    const background = scene.add.graphics();
    background.fillStyle(active ? palette.accent : palette.track, active ? 1 : 0.92);
    background.fillRoundedRect(0, 0, tabWidth, height, 8 * scale);
    background.lineStyle(1.5 * scale, active ? palette.buttonBorder : palette.trackBorder, 1);
    background.strokeRoundedRect(0, 0, tabWidth, height, 8 * scale);
    tab.add(background);

    const iconSize = 28 * scale;
    const icon = createPartIcon(scene, { slot: CATEGORY_ICON_SLOT[category] }, iconSize, active);
    const label = scene.add.text(0, height / 2, t(CATEGORY_LABEL[category]), {
      fontFamily: typography.fontFamily,
      fontStyle: 'bold',
      fontSize: `${Math.round(13 * scale)}px`,
      color: active ? '#ffffff' : '#aab4bb',
      letterSpacing: scale,
    }).setOrigin(0, 0.5);
    // Icon + label centred in the tab; the icon is dropped when the tab is too narrow.
    const showIcon = tabWidth > label.width + iconSize + 26 * scale;
    const contentWidth = label.width + (showIcon ? iconSize + 8 * scale : 0);
    const left = (tabWidth - contentWidth) / 2;
    if (showIcon) {
      icon.setPosition(left + iconSize / 2, height / 2);
      tab.add(icon);
    } else {
      icon.destroy();
    }
    label.setX(left + (showIcon ? iconSize + 8 * scale : 0));
    tab.add(label);

    tab.setSize(tabWidth, height);
    // A container's hit area is offset by half its size (its display origin).
    tab.setInteractive(
      new Phaser.Geom.Rectangle(tabWidth / 2, height / 2, tabWidth, height),
      Phaser.Geom.Rectangle.Contains,
    );
    tab.on(Phaser.Input.Events.POINTER_OVER, () => tab.setAlpha(active ? 1 : 0.85));
    tab.on(Phaser.Input.Events.POINTER_OUT, () => tab.setAlpha(1));
    tab.on(Phaser.Input.Events.POINTER_UP, () => {
      if (!active) {
        onSelect(category);
      }
    });
    container.add(tab);
  });

  return container;
}
