import {
  getShopPart,
  isStockPart,
  partSlots,
  type PartSlot,
  type ShopPart,
} from '../gameobjects/parts/partCatalog';
import { readStored, writeStored } from './storage';

/** Parts bought for one car and the one installed in every slot. */
export interface CarUpgrades {
  owned: string[];
  /** Slot → part id. A missing slot means the stock part. */
  installed: Partial<Record<PartSlot, string>>;
}

const cache = new Map<string, CarUpgrades>();
const storageKey = (carId: string): string => `upgrades.${carId}`;

function parseUpgrades(raw: unknown): CarUpgrades | undefined {
  if (typeof raw !== 'object' || raw === null) {
    return undefined;
  }
  const { owned, installed } = raw as Partial<CarUpgrades>;
  const ownedIds = Array.isArray(owned)
    ? owned.filter((id) => getShopPart(id) !== undefined)
    : [];
  const installedParts: CarUpgrades['installed'] = {};
  if (typeof installed === 'object' && installed !== null) {
    partSlots.forEach((slot) => {
      const part = getShopPart(installed[slot]);
      if (part && part.slot === slot && ownedIds.includes(part.id)) {
        installedParts[slot] = part.id;
      }
    });
  }
  return { owned: ownedIds, installed: installedParts };
}

export function getCarUpgrades(carId: string): CarUpgrades {
  let upgrades = cache.get(carId);
  if (!upgrades) {
    upgrades = readStored(storageKey(carId), parseUpgrades, { owned: [], installed: {} });
    cache.set(carId, upgrades);
  }
  return upgrades;
}

function save(carId: string, upgrades: CarUpgrades): void {
  cache.set(carId, upgrades);
  writeStored(storageKey(carId), upgrades);
}

export function isPartOwned(carId: string, part: ShopPart): boolean {
  return isStockPart(part) || getCarUpgrades(carId).owned.includes(part.id);
}

export function getInstalledPartId(carId: string, slot: PartSlot): string {
  return getCarUpgrades(carId).installed[slot] ?? `stock-${slot}`;
}

export function isPartInstalled(carId: string, part: ShopPart): boolean {
  return getInstalledPartId(carId, part.slot) === part.id;
}

/** Records the purchase (money is handled by the caller) and installs the part. */
export function addOwnedPart(carId: string, part: ShopPart): void {
  const upgrades = getCarUpgrades(carId);
  const owned = upgrades.owned.includes(part.id) || isStockPart(part)
    ? upgrades.owned
    : [...upgrades.owned, part.id];
  save(carId, { owned, installed: upgrades.installed });
  installPart(carId, part);
}

/** Installs a part the car already owns (stock parts are always owned). */
export function installPart(carId: string, part: ShopPart): void {
  if (!isPartOwned(carId, part)) {
    return;
  }
  const upgrades = getCarUpgrades(carId);
  const installed = { ...upgrades.installed };
  if (isStockPart(part)) {
    delete installed[part.slot];
  } else {
    installed[part.slot] = part.id;
  }
  save(carId, { owned: upgrades.owned, installed });
}

/**
 * Id the engine condition is saved under: every engine of a car wears on
 * its own (the stock engine keeps the original car id, so old saves stay valid).
 */
export function getEngineWearId(carId: string): string {
  const engineId = getCarUpgrades(carId).installed.engine;
  return engineId ? `${carId}.${engineId}` : carId;
}
