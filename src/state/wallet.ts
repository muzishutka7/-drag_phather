import { readStored, writeStored } from './storage';

/** Money the player starts the game with (UAH). */
export const STARTING_MONEY_UAH = 20_000;
const STORAGE_KEY = 'money';

let money: number | undefined;
const listeners = new Set<(money: number) => void>();

function parseMoney(raw: unknown): number | undefined {
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : undefined;
}

/** Player's money, UAH. */
export function getMoney(): number {
  money ??= readStored(STORAGE_KEY, parseMoney, STARTING_MONEY_UAH);
  return money;
}

function setMoney(value: number): void {
  money = Math.max(0, Math.floor(value));
  writeStored(STORAGE_KEY, money);
  listeners.forEach((listener) => listener(money as number));
}

export function canAfford(priceUah: number): boolean {
  return getMoney() >= priceUah;
}

/** Takes the money if there is enough; returns false (and changes nothing) otherwise. */
export function spendMoney(priceUah: number): boolean {
  if (!canAfford(priceUah)) {
    return false;
  }
  setMoney(getMoney() - priceUah);
  return true;
}

export function earnMoney(amountUah: number): void {
  setMoney(getMoney() + Math.max(0, amountUah));
}

/** Called after every change. Returns a function that unsubscribes. */
export function onMoneyChange(listener: (money: number) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
