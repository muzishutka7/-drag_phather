import Phaser from 'phaser';
import { palette } from '../../../config/palette';
import { typography } from '../../../config/typography';
import { formatMoney, t, tl } from '../../../i18n';
import { isStockPart, type ShopPart } from '../../../gameobjects/parts/partCatalog';
import { createPartIcon } from './createPartIcon';
import { getPartStatus, isAffordable } from './partStatus';

/** Card size at scale 1. */
export const PART_CARD_WIDTH = 156;
export const PART_CARD_HEIGHT = 212;
const ICON_SIZE = 92;
const INSTALLED_COLOR = 0x37c45f;
const PRICE_COLOR = '#ffd166';
const TOO_EXPENSIVE_COLOR = '#ff7a63';

/**
 * One part in the store list: icon, name and price (or its state). The
 * container's origin is the card's top-left corner. Not interactive by
 * itself: the carousel decides between a tap and a swipe.
 */
export function createPartCard(
  scene: Phaser.Scene,
  carId: string,
  part: ShopPart,
  scale: number,
  title = tl(part.name),
  highlighted = false,
): Phaser.GameObjects.Container {
  const width = PART_CARD_WIDTH * scale;
  const height = PART_CARD_HEIGHT * scale;
  const status = getPartStatus(carId, part);
  const stock = isStockPart(part);
  const card = scene.add.container(0, 0).setName(`part-card-${part.id}`);

  const background = scene.add.graphics();
  background.fillStyle(palette.background, 0.88);
  background.fillRoundedRect(0, 0, width, height, 12 * scale);
  background.fillStyle(palette.track, 1);
  background.fillRoundedRect(8 * scale, 8 * scale, width - 16 * scale, 108 * scale, 9 * scale);
  background.lineStyle(
    (status === 'installed' || highlighted ? 2.5 : 1.5) * scale,
    highlighted ? palette.accent : status === 'installed' ? INSTALLED_COLOR : palette.trackBorder,
    1,
  );
  background.strokeRoundedRect(0, 0, width, height, 12 * scale);
  card.add(background);

  const icon = createPartIcon(scene, part, ICON_SIZE * scale, stock);
  icon.setPosition(width / 2, 62 * scale);
  card.add(icon);

  card.add(scene.add.text(12 * scale, 124 * scale, title, {
    fontFamily: typography.fontFamily,
    fontStyle: 'bold',
    fontSize: `${Math.round(13 * scale)}px`,
    color: '#f3f5f7',
    wordWrap: { width: width - 24 * scale, useAdvancedWrap: true },
    maxLines: 3,
    lineSpacing: 1,
  }));

  const statusText = status === 'installed'
    ? t('storeInstalled')
    : status === 'owned'
      ? (stock ? t('storeFree') : t('storeOwned'))
      : status === 'locked'
        ? `${t('levelShort')} ${part.unlockLevel}`
        : formatMoney(part.priceUah);
  const statusColor = status === 'installed'
    ? '#5fe08a'
    : status === 'owned'
      ? '#aab4bb'
      : status === 'locked'
        ? '#79868e'
        : (isAffordable(part) ? PRICE_COLOR : TOO_EXPENSIVE_COLOR);
  card.add(scene.add.text(12 * scale, height - 12 * scale, statusText, {
    fontFamily: typography.fontFamily,
    fontStyle: 'bold',
    fontSize: `${Math.round(15 * scale)}px`,
    color: statusColor,
  }).setOrigin(0, 1));

  if (status === 'locked') {
    icon.setAlpha(0.35);
    card.add(createLockIcon(scene, width - 24 * scale, height - 22 * scale, scale));
  }

  card.setSize(width, height);
  return card;
}

export function createLockIcon(
  scene: Phaser.Scene,
  x: number,
  y: number,
  scale: number,
): Phaser.GameObjects.Graphics {
  const lock = scene.add.graphics({ x, y });
  lock.lineStyle(3 * scale, 0xaab4bb, 1);
  lock.beginPath();
  lock.arc(0, -4 * scale, 6 * scale, Math.PI, 0, false);
  lock.strokePath();
  lock.fillStyle(0xaab4bb, 1);
  lock.fillRoundedRect(-9 * scale, -4 * scale, 18 * scale, 14 * scale, 3 * scale);
  lock.fillStyle(palette.background, 1);
  lock.fillCircle(0, 2 * scale, 2.5 * scale);
  return lock;
}
