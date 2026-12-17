import type { RaceResult } from './raceSession';

export interface RaceReward {
  moneyUah: number;
  xp: number;
  /** Set when this run took the player to a new level. */
  newLevel?: number;
}

/** Prize for finishing, UAH (by distance, m). */
const BASE_PRIZE_UAH: Record<number, number> = { 402: 900, 804: 1_500 };
/** Extra prize per km/h of trap speed, UAH: a faster car earns more. */
const PRIZE_PER_TRAP_KPH_UAH: Record<number, number> = { 402: 6, 804: 7 };
const BASE_XP: Record<number, number> = { 402: 40, 804: 70 };
/** A reaction faster than this earns a bonus (s). */
const GOOD_REACTION_SECONDS = 0.2;
const GOOD_REACTION_PRIZE_UAH = 300;
const GOOD_REACTION_XP = 15;

/** Money and XP for a finished time run. */
export function getRaceReward(result: RaceResult): RaceReward {
  const distance = result.distanceMeters;
  const goodReaction = result.reactionSeconds <= GOOD_REACTION_SECONDS;
  const money = BASE_PRIZE_UAH[distance]
    + result.trapSpeedKph * PRIZE_PER_TRAP_KPH_UAH[distance]
    + (goodReaction ? GOOD_REACTION_PRIZE_UAH : 0);
  return {
    moneyUah: Math.round(money / 10) * 10,
    xp: BASE_XP[distance] + (goodReaction ? GOOD_REACTION_XP : 0),
  };
}
