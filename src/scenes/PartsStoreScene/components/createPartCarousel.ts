import Phaser from 'phaser';
import { palette, toCssColor } from '../../../config/palette';
import { typography } from '../../../config/typography';
import type { ShopPart } from '../../../gameobjects/parts/partCatalog';
import { createPartCard, PART_CARD_HEIGHT, PART_CARD_WIDTH } from './createPartCard';

/** Header height above the cards at scale 1. */
export const CAROUSEL_HEADER_HEIGHT = 24;
const CARD_GAP = 12;
const GROUP_GAP = 34;
const SIDE_PADDING = 20;
/** A pointer that moved less than this (px at scale 1) is a tap, not a swipe. */
const TAP_SLOP = 10;
/** Share of the speed kept per frame after a swipe (at 60 fps). */
const FRICTION = 0.92;
const SCROLLBAR_HEIGHT = 3;

export interface CarouselGroup {
  label: string;
  items: ReadonlyArray<{ part: ShopPart; title: string }>;
}

export interface PartCarouselOptions {
  x: number;
  y: number;
  width: number;
  scale: number;
  carId: string;
  groups: readonly CarouselGroup[];
  /** Scroll position to start from (px). */
  scroll: number;
  /** Card drawn with an accent border (the part previewed on the car). */
  highlightPartId?: string;
  onTap: (part: ShopPart) => void;
  onScroll: (scroll: number) => void;
}

interface CardHit {
  part: ShopPart;
  left: number;
  right: number;
}

/**
 * Horizontal list of part cards grouped by slot, scrolled by swiping (or the
 * mouse wheel). A short tap on a card opens it.
 */
export function createPartCarousel(
  scene: Phaser.Scene,
  options: PartCarouselOptions,
): Phaser.GameObjects.Container {
  const { x, y, width, scale } = options;
  const headerHeight = CAROUSEL_HEADER_HEIGHT * scale;
  const cardHeight = PART_CARD_HEIGHT * scale;
  const height = headerHeight + cardHeight + 14 * scale;
  const root = scene.add.container(0, 0).setName('part-carousel');
  const content = scene.add.container(x, y);
  root.add(content);

  // --- Cards, grouped by slot ---
  const hits: CardHit[] = [];
  let cursor = SIDE_PADDING * scale;
  options.groups.forEach((group, groupIndex) => {
    if (groupIndex > 0) {
      cursor += GROUP_GAP * scale - CARD_GAP * scale;
    }
    const groupLeft = cursor;
    content.add(scene.add.text(groupLeft, 0, group.label, {
      fontFamily: typography.fontFamily,
      fontStyle: 'bold',
      fontSize: `${Math.round(12 * scale)}px`,
      color: toCssColor(palette.textSecondary),
      letterSpacing: 2 * scale,
    }));
    group.items.forEach(({ part, title }) => {
      const card = createPartCard(scene, options.carId, part, scale, title, part.id === options.highlightPartId);
      card.setPosition(cursor, headerHeight);
      content.add(card);
      hits.push({ part, left: cursor, right: cursor + PART_CARD_WIDTH * scale });
      cursor += (PART_CARD_WIDTH + CARD_GAP) * scale;
    });
    const line = scene.add.graphics();
    line.lineStyle(1, palette.trackBorder, 1);
    line.lineBetween(groupLeft, headerHeight - 6 * scale, cursor - CARD_GAP * scale, headerHeight - 6 * scale);
    content.add(line);
  });
  const contentWidth = cursor - CARD_GAP * scale + SIDE_PADDING * scale;
  const maxScroll = Math.max(0, contentWidth - width);

  // --- Clip to the list area ---
  const maskShape = scene.make.graphics({}, false);
  maskShape.fillStyle(0xffffff, 1);
  maskShape.fillRect(x, y, width, height);
  content.setMask(maskShape.createGeometryMask());

  const scrollbar = scene.add.graphics();
  root.add(scrollbar);

  let scroll = Phaser.Math.Clamp(options.scroll, 0, maxScroll);
  let velocity = 0;
  let dragPointerId: number | undefined;
  let dragStartX = 0;
  let dragStartScroll = 0;
  let dragMoved = 0;
  let lastMoveX = 0;
  let lastMoveTime = 0;

  const apply = (): void => {
    content.setX(x - scroll);
    scrollbar.clear();
    if (maxScroll <= 0) {
      return;
    }
    const trackWidth = width - SIDE_PADDING * 2 * scale;
    const thumbWidth = Math.max(30 * scale, trackWidth * (width / contentWidth));
    const progress = Phaser.Math.Clamp(scroll / maxScroll, 0, 1);
    const barY = y + height - SCROLLBAR_HEIGHT * scale;
    scrollbar.fillStyle(palette.track, 0.8);
    scrollbar.fillRoundedRect(x + SIDE_PADDING * scale, barY, trackWidth, SCROLLBAR_HEIGHT * scale, scale);
    scrollbar.fillStyle(palette.accent, 0.9);
    scrollbar.fillRoundedRect(
      x + SIDE_PADDING * scale + (trackWidth - thumbWidth) * progress,
      barY,
      thumbWidth,
      SCROLLBAR_HEIGHT * scale,
      scale,
    );
  };
  apply();

  /** Past the ends the list moves at a third of the finger speed. */
  const rubberBand = (value: number): number => {
    if (value < 0) {
      return value / 3;
    }
    if (value > maxScroll) {
      return maxScroll + (value - maxScroll) / 3;
    }
    return value;
  };

  const zone = scene.add.zone(x, y, width, height).setOrigin(0).setInteractive();
  root.addAt(zone, 0);

  zone.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
    dragPointerId = pointer.id;
    dragStartX = pointer.x;
    dragStartScroll = scroll;
    dragMoved = 0;
    velocity = 0;
    lastMoveX = pointer.x;
    lastMoveTime = scene.time.now;
  });
  zone.on(Phaser.Input.Events.POINTER_WHEEL, (
    _pointer: Phaser.Input.Pointer,
    deltaX: number,
    deltaY: number,
  ) => {
    velocity = 0;
    scroll = Phaser.Math.Clamp(scroll + (Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY), 0, maxScroll);
    apply();
    options.onScroll(scroll);
  });

  const onPointerMove = (pointer: Phaser.Input.Pointer): void => {
    if (pointer.id !== dragPointerId) {
      return;
    }
    dragMoved = Math.max(dragMoved, Math.abs(pointer.x - dragStartX));
    scroll = rubberBand(dragStartScroll - (pointer.x - dragStartX));
    const now = scene.time.now;
    const elapsed = Math.max(1, now - lastMoveTime);
    velocity = ((lastMoveX - pointer.x) / elapsed) * (1000 / 60);
    lastMoveX = pointer.x;
    lastMoveTime = now;
    apply();
  };

  const onPointerUp = (pointer: Phaser.Input.Pointer): void => {
    if (pointer.id !== dragPointerId) {
      return;
    }
    dragPointerId = undefined;
    if (scene.time.now - lastMoveTime > 80) {
      velocity = 0;
    }
    if (dragMoved >= TAP_SLOP * scale) {
      return;
    }
    velocity = 0;
    const localX = pointer.x - x + scroll;
    const localY = pointer.y - y;
    if (localY < headerHeight || localY > headerHeight + cardHeight) {
      return;
    }
    const hit = hits.find((card) => localX >= card.left && localX <= card.right);
    if (hit) {
      options.onTap(hit.part);
    }
  };

  const onUpdate = (_time: number, delta: number): void => {
    if (dragPointerId !== undefined) {
      return;
    }
    const frames = delta / (1000 / 60);
    let changed = false;
    if (Math.abs(velocity) > 0.05) {
      scroll += velocity * frames;
      velocity *= FRICTION ** frames;
      changed = true;
    } else {
      velocity = 0;
    }
    // Spring back after pulling past an end.
    const target = Phaser.Math.Clamp(scroll, 0, maxScroll);
    if (Math.abs(target - scroll) > 0.5) {
      scroll += (target - scroll) * Math.min(1, 0.25 * frames);
      velocity *= 0.5;
      changed = true;
    } else if (scroll !== target) {
      scroll = target;
      changed = true;
    }
    if (changed) {
      apply();
      options.onScroll(scroll);
    }
  };

  scene.input.on(Phaser.Input.Events.POINTER_MOVE, onPointerMove);
  scene.input.on(Phaser.Input.Events.POINTER_UP, onPointerUp);
  scene.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, onPointerUp);
  scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
  root.once(Phaser.GameObjects.Events.DESTROY, () => {
    scene.input.off(Phaser.Input.Events.POINTER_MOVE, onPointerMove);
    scene.input.off(Phaser.Input.Events.POINTER_UP, onPointerUp);
    scene.input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, onPointerUp);
    scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate);
    content.clearMask(true);
    maskShape.destroy();
  });

  return root;
}

/** Height of the carousel at the given scale. */
export function getCarouselHeight(scale: number): number {
  return (CAROUSEL_HEADER_HEIGHT + PART_CARD_HEIGHT + 14) * scale;
}
