import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../../../config/gameConfig';
import { palette, toCssColor } from '../../../config/palette';
import { typography } from '../../../config/typography';
import { formatMoney, t, tl, type MessageKey } from '../../../i18n';
import type { CarDefinition } from '../../../gameobjects/cars/carCatalog';
import { getCarStats, type CarStats } from '../../../gameobjects/cars/carStats';
import { isStockPart, type ShopPart } from '../../../gameobjects/parts/partCatalog';
import { getTunedProfile } from '../../../gameobjects/parts/tunedProfile';
import { STAT_ROWS, type StatRow } from '../../GarageScene/components/createCarStatsPanel';
import { createPartIcon } from './createPartIcon';
import { createLockIcon } from './createPartCard';
import { getPartStatus, isAffordable, SLOT_LABEL } from './partStatus';

const WIDTH = 680;
const HEIGHT = 470;
const PADDING = 24;
const ICON_BOX = 200;
const ROW_HEIGHT = 34;
const BAR_HEIGHT = 6;
const BETTER_COLOR = 0x37c45f;
const WORSE_COLOR = 0xe2463f;

/** Rows shown in the dialog (subset of the garage stats panel). */
const DIALOG_ROWS: readonly MessageKey[] = [
  'statPower',
  'statTorque',
  'statWeight',
  'statGrip',
  'statStability',
  'statZeroToHundred',
  'statQuarterMile',
];

export interface PartDialogOptions {
  car: CarDefinition;
  part: ShopPart;
  title: string;
  onBuy: () => void;
  onInstall: () => void;
}

/**
 * Modal card of one part: picture, description, and how every main stat of
 * the car changes when the part goes on (bar = current value, green/red =
 * gain/loss). Buy / install button at the bottom.
 */
export function openPartDialog(scene: Phaser.Scene, options: PartDialogOptions): void {
  const { car, part } = options;
  const { width, height } = scene.scale;
  const scale = Math.min(width / GAME_WIDTH, height / GAME_HEIGHT, height / (HEIGHT + 30));
  const status = getPartStatus(car.id, part);

  const root = scene.add.container(0, 0).setDepth(50).setName('part-dialog');
  const shade = scene.add.rectangle(0, 0, width, height, 0x000000, 0.6).setOrigin(0);
  shade.setInteractive();
  root.add(shade);

  const panel = scene.add.container(width / 2, height / 2);
  root.add(panel);
  const left = -WIDTH / 2;
  const top = -HEIGHT / 2;

  const background = scene.add.graphics();
  background.fillStyle(palette.background, 0.97);
  background.fillRoundedRect(left, top, WIDTH, HEIGHT, 16);
  background.lineStyle(2, palette.trackBorder, 1);
  background.strokeRoundedRect(left, top, WIDTH, HEIGHT, 16);
  // Picture box.
  background.fillStyle(palette.track, 1);
  background.fillRoundedRect(left + PADDING, top + 84, ICON_BOX, ICON_BOX * 0.8, 12);
  panel.add(background);

  // --- Header ---
  panel.add(scene.add.text(left + PADDING, top + 18, t(SLOT_LABEL[part.slot]), {
    fontFamily: typography.fontFamily,
    fontStyle: 'bold',
    fontSize: '12px',
    color: toCssColor(palette.accent),
    letterSpacing: 2,
  }));
  panel.add(scene.add.text(left + PADDING, top + 36, options.title, {
    fontFamily: typography.fontFamily,
    fontStyle: 'bold',
    fontSize: '22px',
    color: '#f3f5f7',
    wordWrap: { width: WIDTH - PADDING * 2, useAdvancedWrap: true },
    maxLines: 1,
  }));
  const spec = getPartSpec(part);
  if (spec) {
    panel.add(scene.add.text(left + PADDING, top + 63, spec, {
      fontFamily: typography.fontFamily,
      fontSize: '12px',
      color: '#aab4bb',
    }));
  }

  // --- Picture and description ---
  const icon = createPartIcon(scene, part, ICON_BOX * 0.68, isStockPart(part));
  icon.setPosition(left + PADDING + ICON_BOX / 2, top + 84 + ICON_BOX * 0.4);
  if (status === 'locked') {
    icon.setAlpha(0.35);
  }
  panel.add(icon);
  panel.add(scene.add.text(left + PADDING, top + 84 + ICON_BOX * 0.8 + 12, tl(part.description), {
    fontFamily: typography.fontFamily,
    fontSize: '13px',
    color: '#aab4bb',
    lineSpacing: 3,
    wordWrap: { width: ICON_BOX, useAdvancedWrap: true },
    maxLines: 6,
  }));

  // --- What changes ---
  const statsLeft = left + PADDING * 2 + ICON_BOX;
  const statsWidth = WIDTH / 2 - PADDING - statsLeft;
  panel.add(scene.add.text(statsLeft, top + 84, t('storeStats'), {
    fontFamily: typography.fontFamily,
    fontStyle: 'bold',
    fontSize: '12px',
    color: '#79868e',
    letterSpacing: 2,
  }));

  const current = getCarStats(getTunedProfile(car));
  const next = getCarStats(getTunedProfile(car, { [part.slot]: part.id }));
  const rows = DIALOG_ROWS
    .map((label) => STAT_ROWS.find((row) => row.label === label))
    .filter((row): row is StatRow => row !== undefined);
  const changes = rows.some((row) => hasChanged(row.value(current), row.value(next)));
  const bars = scene.add.graphics();
  panel.add(bars);
  rows.forEach((row, index) => {
    drawStatRow(scene, panel, bars, row, current, next, statsLeft, top + 108 + index * ROW_HEIGHT, statsWidth);
  });
  if (!changes && status !== 'installed') {
    panel.add(scene.add.text(statsLeft, top + 108 + rows.length * ROW_HEIGHT + 2, t('storeNoEffect'), {
      fontFamily: typography.fontFamily,
      fontSize: '12px',
      color: '#79868e',
    }));
  }

  // --- Buttons ---
  const close = (): void => {
    scene.time.delayedCall(0, () => root.destroy(true));
  };
  const buttonY = HEIGHT / 2 - 40;
  panel.add(createDialogButton(scene, left + PADDING + 90, buttonY, 180, t('storeClose'), 'secondary', close));

  const actionX = -left - PADDING - 150;
  if (status === 'installed') {
    panel.add(createDialogButton(scene, actionX, buttonY, 300, t('storeInstalled'), 'done', () => undefined));
  } else if (status === 'owned') {
    panel.add(createDialogButton(scene, actionX, buttonY, 300, t('storeInstall'), 'primary', () => {
      close();
      options.onInstall();
    }));
  } else if (status === 'locked') {
    const button = createDialogButton(
      scene,
      actionX,
      buttonY,
      300,
      `${t('storeUnlocksAtLevel')} ${part.unlockLevel}`,
      'disabled',
      () => undefined,
    );
    button.add(createLockIcon(scene, -126, 0, 1));
    panel.add(button);
  } else if (isAffordable(part)) {
    panel.add(createDialogButton(
      scene,
      actionX,
      buttonY,
      300,
      `${t('storeBuy')} · ${formatMoney(part.priceUah)}`,
      'primary',
      () => {
        close();
        options.onBuy();
      },
    ));
  } else {
    panel.add(createDialogButton(
      scene,
      actionX,
      buttonY,
      300,
      `${t('storeNotEnoughMoney')} · ${formatMoney(part.priceUah)}`,
      'disabled',
      () => undefined,
    ));
  }

  shade.on(Phaser.Input.Events.POINTER_UP, close);
  panel.setScale(scale * 0.92).setAlpha(0);
  scene.tweens.add({ targets: panel, scale, alpha: 1, duration: 150, ease: 'Back.easeOut' });

  // Swallow taps on the panel itself (so they do not close the dialog).
  const blocker = scene.add.zone(0, 0, WIDTH, HEIGHT).setInteractive();
  panel.addAt(blocker, 0);
}

/** Extra line under the title: engine data or wheel size. */
function getPartSpec(part: ShopPart): string | undefined {
  const engine = part.engine;
  if (engine) {
    return [
      `${engine.displacementCc} cc`,
      `${engine.cylinderCount} ${t('storeCylinders')} ${engine.valveCount}V`,
      engine.aspiration === 'turbo' ? t('storeTurbo') : t('storeAtmo'),
      `${engine.peakPowerHp} ${t('unitHp')} @ ${engine.peakPowerRpm}`,
      `${engine.peakTorqueNm} ${t('unitNm')} @ ${engine.peakTorqueRpm}`,
      `${engine.massKg} ${t('unitKg')}`,
    ].join(' · ');
  }
  if (part.rimInch) {
    return `${part.rimInch}"`;
  }
  return undefined;
}

function hasChanged(a: number | undefined, b: number | undefined): boolean {
  if (a === undefined || b === undefined) {
    return a !== b;
  }
  return Math.abs(a - b) > Math.max(1e-6, Math.abs(a) * 0.0005);
}

function drawStatRow(
  scene: Phaser.Scene,
  panel: Phaser.GameObjects.Container,
  bars: Phaser.GameObjects.Graphics,
  row: StatRow,
  currentStats: CarStats,
  nextStats: CarStats,
  x: number,
  y: number,
  width: number,
): void {
  const current = row.value(currentStats);
  const next = row.value(nextStats);
  const changed = hasChanged(current, next);

  panel.add(scene.add.text(x, y, t(row.label), {
    fontFamily: typography.fontFamily,
    fontSize: '12px',
    color: '#aab4bb',
    letterSpacing: 1,
  }));
  panel.add(scene.add.text(x + width, y - 2, next === undefined ? '—' : row.format(next), {
    fontFamily: typography.fontFamily,
    fontStyle: 'bold',
    fontSize: '15px',
    color: '#f3f5f7',
  }).setOrigin(1, 0));

  const deltaText = current !== undefined && next !== undefined ? row.format(Math.abs(next - current)) : '';
  // Skip differences that round to zero ("0.0 s").
  if (changed && current !== undefined && next !== undefined && /[1-9]/.test(deltaText)) {
    const better = row.lowerIsBetter ? next < current : next > current;
    panel.add(scene.add.text(x + width - 100, y - 1, `${next > current ? '+' : '−'}${deltaText}`, {
      fontFamily: typography.fontFamily,
      fontStyle: 'bold',
      fontSize: '13px',
      color: better ? '#5fe08a' : '#ff7a63',
    }).setOrigin(1, 0));
  }

  const barY = y + 20;
  bars.fillStyle(0x2b3134, 1);
  bars.fillRoundedRect(x, barY, width, BAR_HEIGHT, 3);
  if (current === undefined || next === undefined) {
    return;
  }
  const share = (value: number): number => {
    const raw = Phaser.Math.Clamp((value - row.min) / (row.max - row.min), 0, 1);
    return Math.max(0.03, row.lowerIsBetter ? 1 - raw : raw);
  };
  const from = share(current);
  const to = share(next);
  bars.fillStyle(palette.accent, 1);
  bars.fillRect(x, barY, width * Math.min(from, to), BAR_HEIGHT);
  if (changed && Math.abs(to - from) > 0.0005) {
    bars.fillStyle(to > from ? BETTER_COLOR : WORSE_COLOR, 1);
    // At least a sliver, so even a small change is visible.
    bars.fillRect(x + width * Math.min(from, to), barY, Math.max(3, width * Math.abs(to - from)), BAR_HEIGHT);
  }
}

type ButtonKind = 'primary' | 'secondary' | 'disabled' | 'done';

function createDialogButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  label: string,
  kind: ButtonKind,
  onClick: () => void,
): Phaser.GameObjects.Container {
  const fill: Record<ButtonKind, number> = {
    primary: palette.accent,
    secondary: palette.track,
    disabled: 0x262d31,
    done: 0x1f5a33,
  };
  const border: Record<ButtonKind, number> = {
    primary: palette.buttonBorder,
    secondary: palette.trackBorder,
    disabled: palette.trackBorder,
    done: BETTER_COLOR,
  };
  const button = scene.add.container(x, y);
  const background = scene.add.rectangle(0, 0, width, 48, fill[kind], 1)
    .setStrokeStyle(2, border[kind]);
  const text = scene.add.text(kind === 'disabled' ? 10 : 0, 0, label, {
    fontFamily: typography.fontFamily,
    fontStyle: 'bold',
    fontSize: label.length > 26 ? '13px' : '16px',
    color: kind === 'disabled' ? '#79868e' : '#f3f5f7',
  }).setOrigin(0.5);
  button.add([background, text]);
  if (kind === 'disabled' || kind === 'done') {
    return button;
  }
  background.setInteractive({ useHandCursor: true });
  background.on(Phaser.Input.Events.POINTER_OVER, () => button.setAlpha(0.85));
  background.on(Phaser.Input.Events.POINTER_OUT, () => button.setAlpha(1).setScale(1));
  background.on(Phaser.Input.Events.POINTER_DOWN, () => button.setScale(0.96));
  background.on(Phaser.Input.Events.POINTER_UP, () => {
    button.setScale(1);
    onClick();
  });
  return button;
}
