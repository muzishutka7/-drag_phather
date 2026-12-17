import { readStored, writeStored } from './storage';

export const MAX_PLAYER_LEVEL = 30;
/** XP for level 2; every next level needs this much more than the previous one. */
const XP_STEP = 150;
const STORAGE_KEY = 'xp';

let xp: number | undefined;

function parseXp(raw: unknown): number | undefined {
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : undefined;
}

/** Total XP needed to reach the level (level 1 = 0). */
export function getXpForLevel(level: number): number {
  const steps = Math.max(0, level - 1);
  return (XP_STEP * steps * (steps + 1)) / 2;
}

export function getXp(): number {
  xp ??= readStored(STORAGE_KEY, parseXp, 0);
  return xp;
}

export function getPlayerLevel(totalXp = getXp()): number {
  let level = 1;
  while (level < MAX_PLAYER_LEVEL && totalXp >= getXpForLevel(level + 1)) {
    level += 1;
  }
  return level;
}

/** 0..1 progress from the current level to the next one. */
export function getLevelProgress(totalXp = getXp()): number {
  const level = getPlayerLevel(totalXp);
  if (level >= MAX_PLAYER_LEVEL) {
    return 1;
  }
  const from = getXpForLevel(level);
  return (totalXp - from) / (getXpForLevel(level + 1) - from);
}

/** Adds XP; returns the new level when the player levelled up. */
export function addXp(amount: number): number | undefined {
  const before = getPlayerLevel();
  xp = getXp() + Math.max(0, Math.floor(amount));
  writeStored(STORAGE_KEY, xp);
  const after = getPlayerLevel();
  return after > before ? after : undefined;
}
