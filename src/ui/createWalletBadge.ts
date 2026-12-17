import Phaser from 'phaser';
import { palette, toCssColor } from '../config/palette';
import { typography } from '../config/typography';
import { formatMoney, t } from '../i18n';
import { getLevelProgress, getPlayerLevel } from '../state/playerLevel';
import { getMoney, onMoneyChange } from '../state/wallet';

export const WALLET_BADGE_WIDTH = 176;
const HEIGHT = 48;
const PADDING = 12;
const XP_BAR_HEIGHT = 4;

/**
 * Money and player level in the top bar. The container's origin is the
 * badge's right edge, vertical centre. Updates itself when money changes.
 */
export function createWalletBadge(
  scene: Phaser.Scene,
  x: number,
  y: number,
  scale: number,
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y).setName('wallet-badge');
  const width = WALLET_BADGE_WIDTH * scale;
  const height = HEIGHT * scale;
  const left = -width;
  const top = -height / 2;

  const background = scene.add.graphics();
  background.fillStyle(palette.track, 0.92);
  background.fillRoundedRect(left, top, width, height, 8 * scale);
  background.lineStyle(1.5 * scale, palette.trackBorder, 1);
  background.strokeRoundedRect(left, top, width, height, 8 * scale);

  const moneyText = scene.add.text(-PADDING * scale, top + 6 * scale, '', {
    fontFamily: typography.fontFamily,
    fontStyle: 'bold',
    fontSize: `${Math.round(17 * scale)}px`,
    color: '#ffd166',
  }).setOrigin(1, 0);

  const levelText = scene.add.text(left + PADDING * scale, top + 28 * scale, '', {
    fontFamily: typography.fontFamily,
    fontStyle: 'bold',
    fontSize: `${Math.round(11 * scale)}px`,
    color: toCssColor(palette.textSecondary),
    letterSpacing: scale,
  }).setOrigin(0, 0);

  const xpBar = scene.add.graphics();
  container.add([background, moneyText, levelText, xpBar]);

  const barLeft = left + 58 * scale;
  const barWidth = width - 58 * scale - PADDING * scale;
  const barY = top + 33 * scale;

  const refresh = (): void => {
    moneyText.setText(formatMoney(getMoney()));
    levelText.setText(`${t('levelShort')} ${getPlayerLevel()}`);
    xpBar.clear();
    xpBar.fillStyle(0x2b3134, 1);
    xpBar.fillRoundedRect(barLeft, barY, barWidth, XP_BAR_HEIGHT * scale, 2 * scale);
    xpBar.fillStyle(palette.accent, 1);
    xpBar.fillRoundedRect(
      barLeft,
      barY,
      Math.max(XP_BAR_HEIGHT * scale, barWidth * getLevelProgress()),
      XP_BAR_HEIGHT * scale,
      2 * scale,
    );
  };
  refresh();

  const unsubscribe = onMoneyChange(() => {
    if (container.active) {
      refresh();
    }
  });
  container.once(Phaser.GameObjects.Events.DESTROY, () => unsubscribe());
  return container;
}
