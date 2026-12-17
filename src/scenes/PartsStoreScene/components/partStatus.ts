import type { MessageKey } from '../../../i18n';
import type { PartCategory, PartSlot, ShopPart } from '../../../gameobjects/parts/partCatalog';
import { isPartInstalled, isPartOwned } from '../../../state/carUpgrades';
import { getPlayerLevel } from '../../../state/playerLevel';
import { canAfford } from '../../../state/wallet';

/**
 * installed: on the car now; owned: bought earlier (or stock), can be put back;
 * locked: the player's level is too low; buy: for sale.
 */
export type PartStatus = 'installed' | 'owned' | 'locked' | 'buy';

export function getPartStatus(carId: string, part: ShopPart): PartStatus {
  if (isPartInstalled(carId, part)) {
    return 'installed';
  }
  if (isPartOwned(carId, part)) {
    return 'owned';
  }
  if (getPlayerLevel() < part.unlockLevel) {
    return 'locked';
  }
  return 'buy';
}

export function isAffordable(part: ShopPart): boolean {
  return canAfford(part.priceUah);
}

export const CATEGORY_LABEL: Record<PartCategory, MessageKey> = {
  suspension: 'storeCategorySuspension',
  body: 'storeCategoryBody',
  exhaust: 'storeCategoryExhaust',
  engine: 'storeCategoryEngine',
  engineParts: 'storeCategoryEngineParts',
};

/** Slot used as the picture of a category tab. */
export const CATEGORY_ICON_SLOT: Record<PartCategory, PartSlot> = {
  suspension: 'shocks',
  body: 'shell',
  exhaust: 'muffler',
  engine: 'engine',
  engineParts: 'turbo',
};

export const SLOT_LABEL: Record<PartSlot, MessageKey> = {
  rims: 'slotRims',
  tires: 'slotTires',
  shocks: 'slotShocks',
  shell: 'slotShell',
  hood: 'slotHood',
  trunk: 'slotTrunk',
  fenders: 'slotFenders',
  doors: 'slotDoors',
  glass: 'slotGlass',
  aero: 'slotAero',
  manifold: 'slotManifold',
  resonator: 'slotResonator',
  muffler: 'slotMuffler',
  tip: 'slotTip',
  engine: 'slotEngine',
  intake: 'slotIntake',
  camshaft: 'slotCamshaft',
  pistons: 'slotPistons',
  crankshaft: 'slotCrankshaft',
  turbo: 'slotTurbo',
  ecu: 'slotEcu',
};
