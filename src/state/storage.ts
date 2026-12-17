/**
 * Local save of the player's progress (money, level, owned parts).
 *
 * Every progress module goes through these two functions, so moving the
 * save to a server database later only means replacing this file.
 */
const STORAGE_KEY_PREFIX = 'drag-racing.';

export function readStored<T>(key: string, parse: (raw: unknown) => T | undefined, fallback: T): T {
  if (typeof window === 'undefined') {
    return fallback;
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY_PREFIX + key);
    if (saved === null) {
      return fallback;
    }
    return parse(JSON.parse(saved)) ?? fallback;
  } catch (error) {
    console.warn(`Could not read the saved ${key}.`, error);
    return fallback;
  }
}

export function writeStored(key: string, value: unknown): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY_PREFIX + key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Could not save the ${key}.`, error);
  }
}
