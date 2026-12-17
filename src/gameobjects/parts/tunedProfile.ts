import type { CarDefinition } from '../cars/carCatalog';
import type { CarEngineProfile, EngineTorquePoint } from '../cars/carProfiles';
import type { VehiclePartName } from '../../assets/vehicleAssets';
import { getTorqueAtRpm } from '../race/raceEngine';
import { getCarUpgrades } from '../../state/carUpgrades';
import { buildTorqueCurve } from './engineCatalog';
import {
  getShopPart,
  getStockPart,
  partSlots,
  TIRE_SIZE_BY_RIM,
  type PartEffects,
  type PartSlot,
  type ShopPart,
} from './partCatalog';

const TORQUE_NM_PER_HP_RPM = 7_127;
const CURVE_STEP_RPM = 250;
/** Low-end and top-end changes blend over this much around the torque peak. */
const LOW_TOP_BLEND_RPM = 700;
/** Past the factory redline the torque keeps falling at least this fast (share per 1000 rpm). */
const OVER_REDLINE_TORQUE_DROP = 0.09;

/** Installed parts of a car, with optional slots swapped (to preview a part). */
export function getInstalledParts(
  car: CarDefinition,
  preview: Partial<Record<PartSlot, string>> = {},
): ShopPart[] {
  const { installed } = getCarUpgrades(car.id);
  return partSlots.map((slot) => (
    getShopPart(preview[slot] ?? installed[slot]) ?? getStockPart(slot)
  ));
}

/** The car's physics profile with every installed part applied. */
export function getTunedProfile(
  car: CarDefinition,
  preview: Partial<Record<PartSlot, string>> = {},
): CarEngineProfile {
  return applyParts(car.profile, getInstalledParts(car, preview));
}

function smoothstep(from: number, to: number, value: number): number {
  const x = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

interface EffectTotals {
  massKg: number;
  rotatingMassKg: number;
  torquePercent: number;
  lowEndPercent: number;
  topEndPercent: number;
  redlineRpm: number;
  inertiaPercent: number;
  gripPercent: number;
  stability: number;
  dragAreaM2: number;
  wearPercent: number;
  turbo?: PartEffects['turbo'];
}

function sumEffects(parts: readonly ShopPart[], turboEngine: boolean): EffectTotals {
  const totals: EffectTotals = {
    massKg: 0,
    rotatingMassKg: 0,
    torquePercent: 0,
    lowEndPercent: 0,
    topEndPercent: 0,
    redlineRpm: 0,
    inertiaPercent: 0,
    gripPercent: 0,
    stability: 0,
    dragAreaM2: 0,
    wearPercent: 0,
  };
  parts.forEach(({ effects }) => {
    const power = turboEngine ? effects.turboEngineMultiplier ?? 1 : 1;
    totals.massKg += effects.massKg ?? 0;
    totals.rotatingMassKg += effects.rotatingMassKg ?? 0;
    totals.torquePercent += (effects.torquePercent ?? 0) * power;
    totals.lowEndPercent += (effects.lowEndPercent ?? 0) * power;
    totals.topEndPercent += (effects.topEndPercent ?? 0) * power;
    totals.redlineRpm += effects.redlineRpm ?? 0;
    totals.inertiaPercent += effects.inertiaPercent ?? 0;
    totals.gripPercent += effects.gripPercent ?? 0;
    totals.stability += effects.stability ?? 0;
    totals.dragAreaM2 += effects.dragAreaM2 ?? 0;
    totals.wearPercent += effects.wearPercent ?? 0;
    if (effects.turbo) {
      totals.turbo = { ...effects.turbo, gainPercent: effects.turbo.gainPercent * power };
    }
  });
  return totals;
}

/** Torque of the original curve, extended past its last point with a falling slope. */
function extendedTorque(profile: CarEngineProfile, rpm: number): number {
  const curve = profile.torqueCurve;
  const last = curve[curve.length - 1];
  if (rpm <= last.rpm) {
    return getTorqueAtRpm(profile, rpm);
  }
  const previous = curve[curve.length - 2];
  const slope = Math.min(
    (last.torqueNm - previous.torqueNm) / (last.rpm - previous.rpm),
    (-last.torqueNm * OVER_REDLINE_TORQUE_DROP) / 1000,
  );
  return Math.max(last.torqueNm * 0.4, last.torqueNm + slope * (rpm - last.rpm));
}

export function applyParts(base: CarEngineProfile, parts: readonly ShopPart[]): CarEngineProfile {
  // --- Engine swap: a whole new engine in the same body ---
  const swap = parts.find((part) => part.engine)?.engine;
  let profile: CarEngineProfile = base;
  if (swap) {
    const liters = swap.displacementCc / 1000;
    profile = {
      ...base,
      engineCode: swap.code,
      displacementCc: swap.displacementCc,
      cylinderCount: swap.cylinderCount,
      valveCount: swap.valveCount,
      aspiration: swap.aspiration,
      fuelInjection: 'multi-point',
      engineMassKg: swap.massKg,
      idleRpm: swap.idleRpm,
      redlineRpm: swap.redlineRpm,
      torqueCurve: buildTorqueCurve(swap),
      // Crank, flywheel and clutch grow with the engine size.
      engineInertiaKgM2: 0.07 + liters * 0.06,
      engineBrakeTorqueNm: 8 * liters,
      engineBrakeTorquePer1000RpmNm: 3.3 * liters,
      massKg: base.massKg + swap.massKg - base.engineMassKg,
    };
  }

  const totals = sumEffects(parts, profile.aspiration === 'turbo');
  const redlineRpm = Math.max(profile.idleRpm + 2_500, profile.redlineRpm + totals.redlineRpm);
  const peakTorqueRpm = profile.torqueCurve.reduce(
    (best, point) => (point.torqueNm > best.torqueNm ? point : best),
  ).rpm;

  // --- Torque curve with every power part applied ---
  const rpms = new Set<number>([profile.idleRpm, redlineRpm]);
  profile.torqueCurve.forEach((point) => {
    if (point.rpm < redlineRpm) {
      rpms.add(point.rpm);
    }
  });
  for (let rpm = Math.ceil(profile.idleRpm / CURVE_STEP_RPM) * CURVE_STEP_RPM; rpm < redlineRpm; rpm += CURVE_STEP_RPM) {
    rpms.add(rpm);
  }
  const turbo = totals.turbo;
  const torqueCurve: EngineTorquePoint[] = [...rpms].sort((a, b) => a - b).map((rpm) => {
    const topShare = smoothstep(peakTorqueRpm - LOW_TOP_BLEND_RPM, peakTorqueRpm + LOW_TOP_BLEND_RPM, rpm);
    let factor = 1 + (totals.torquePercent
      + totals.lowEndPercent * (1 - topShare)
      + totals.topEndPercent * topShare) / 100;
    if (turbo) {
      factor *= 1 + (turbo.gainPercent / 100) * smoothstep(turbo.spoolStartRpm, turbo.spoolFullRpm, rpm);
    }
    return { rpm, torqueNm: Math.round(extendedTorque(profile, rpm) * Math.max(0.3, factor) * 10) / 10 };
  });

  let peakTorque = torqueCurve[0];
  let peakPower = { rpm: torqueCurve[0].rpm, hp: 0 };
  torqueCurve.forEach((point) => {
    if (point.torqueNm > peakTorque.torqueNm) {
      peakTorque = point;
    }
    const hp = (point.torqueNm * point.rpm) / TORQUE_NM_PER_HP_RPM;
    if (hp > peakPower.hp) {
      peakPower = { rpm: point.rpm, hp };
    }
  });

  // --- Wheels and tires ---
  const rims = parts.find((part) => part.slot === 'rims');
  const compound = parts.find((part) => part.slot === 'tires')?.tire;
  const rimInch = rims?.rimInch ?? 13;
  const size = rimInch === 13 ? base.tires.name.replace(/^\S+\s/, '') : TIRE_SIZE_BY_RIM[rimInch];
  const tireBase = compound ? { ...base.tires, ...compound } : base.tires;
  const tireLabel = compound?.label ?? base.tires.name.split(' ')[0];

  const wearFactor = Math.max(0.2, 1 + totals.wearPercent / 100);

  return {
    ...profile,
    redlineRpm,
    torqueCurve,
    peakTorqueNm: peakTorque.torqueNm,
    peakTorqueRpm: peakTorque.rpm,
    peakPowerHp: Math.round(peakPower.hp * 10) / 10,
    peakPowerRpm: peakPower.rpm,
    engineInertiaKgM2: profile.engineInertiaKgM2 * Math.max(0.4, 1 + totals.inertiaPercent / 100),
    // A stronger clutch comes with the power (otherwise it would only slip).
    clutchMaxTorqueNm: Math.max(base.clutchMaxTorqueNm, peakTorque.torqueNm * 2),
    massKg: profile.massKg + totals.massKg,
    drivenWheelEquivalentMassKg: Math.max(10, profile.drivenWheelEquivalentMassKg + totals.rotatingMassKg),
    dragAreaM2: Math.max(0.3, profile.dragAreaM2 + totals.dragAreaM2),
    stability: Math.max(0, Math.min(100, profile.stability + totals.stability)),
    tires: {
      ...tireBase,
      name: `${tireLabel} ${size}`,
      baseGripCoefficient: tireBase.baseGripCoefficient * (1 + totals.gripPercent / 100),
    },
    engineWear: {
      ...profile.engineWear,
      limiterWearPerSecond: profile.engineWear.limiterWearPerSecond * wearFactor,
      overRevWearPerSecondAt1000Rpm: profile.engineWear.overRevWearPerSecondAt1000Rpm * wearFactor,
    },
  };
}

/** Diameter of the installed rims, inches. */
export function getInstalledRimInch(car: CarDefinition): number {
  return getShopPart(getCarUpgrades(car.id).installed.rims)?.rimInch ?? 13;
}

/** Artwork of the installed rim (stock art for old or missing save data). */
export function getInstalledRimAsset(car: CarDefinition): VehiclePartName {
  return getShopPart(getCarUpgrades(car.id).installed.rims)?.rimAsset ?? 'rim-stock-13';
}
