import type { EngineTorquePoint } from '../cars/carProfiles';

/** An engine that can be swapped into any car. Factory data of the donor car. */
export interface SwapEngine {
  id: string;
  /** Engine code, e.g. "4G63T". */
  code: string;
  /** Donor car, e.g. "Mitsubishi Lancer Evolution VI". */
  donor: string;
  displacementCc: number;
  cylinderCount: number;
  valveCount: number;
  aspiration: 'naturally-aspirated' | 'turbo';
  idleRpm: number;
  redlineRpm: number;
  peakPowerHp: number;
  peakPowerRpm: number;
  peakTorqueNm: number;
  peakTorqueRpm: number;
  /** Dressed engine mass, kg. */
  massKg: number;
  /** Used engine with the swap kit (mounts, loom, ECU), UAH. */
  priceUah: number;
  /** Player level that unlocks the engine (1 = from the start). */
  unlockLevel: number;
}

/**
 * Three engines are open from the start, seven unlock with the player's level.
 * Power is given in hp (1 PS = 0.986 hp).
 */
export const SWAP_ENGINES: readonly SwapEngine[] = [
  {
    // Lada 110/112 1.6 16V: 89 hp @ 5000, 131 Nm @ 3800.
    id: 'vaz-21124',
    code: 'VAZ-21124 1.6 16V',
    donor: 'Lada 112',
    displacementCc: 1_599,
    cylinderCount: 4,
    valveCount: 16,
    aspiration: 'naturally-aspirated',
    idleRpm: 850,
    redlineRpm: 6_200,
    peakPowerHp: 88,
    peakPowerRpm: 5_000,
    peakTorqueNm: 131,
    peakTorqueRpm: 3_800,
    massKg: 118,
    priceUah: 16_000,
    unlockLevel: 1,
  },
  {
    // Opel Ascona C / Kadett E GSi 1.8i (18SE): 115 PS @ 5800, 150 Nm @ 4800.
    id: 'opel-18se',
    code: 'Opel 18SE 1.8i',
    donor: 'Opel Ascona C 1.8i',
    displacementCc: 1_796,
    cylinderCount: 4,
    valveCount: 8,
    aspiration: 'naturally-aspirated',
    idleRpm: 850,
    redlineRpm: 6_300,
    peakPowerHp: 113,
    peakPowerRpm: 5_800,
    peakTorqueNm: 150,
    peakTorqueRpm: 4_800,
    massKg: 125,
    priceUah: 19_000,
    unlockLevel: 1,
  },
  {
    // Audi 100 C3 2.3E / 100 quattro, 5 cylinders (NF): 136 PS @ 5700, 190 Nm @ 4000.
    id: 'audi-nf',
    code: 'Audi NF 2.3E',
    donor: 'Audi 100 quattro 2.3E',
    displacementCc: 2_309,
    cylinderCount: 5,
    valveCount: 10,
    aspiration: 'naturally-aspirated',
    idleRpm: 800,
    redlineRpm: 6_300,
    peakPowerHp: 134,
    peakPowerRpm: 5_700,
    peakTorqueNm: 190,
    peakTorqueRpm: 4_000,
    massKg: 150,
    priceUah: 28_000,
    unlockLevel: 1,
  },
  {
    // Honda Civic VTi (EG6/EK4) B16A2 VTEC: 160 PS @ 7600, 150 Nm @ 7000.
    id: 'honda-b16a2',
    code: 'Honda B16A2 VTEC',
    donor: 'Honda Civic VTi',
    displacementCc: 1_595,
    cylinderCount: 4,
    valveCount: 16,
    aspiration: 'naturally-aspirated',
    idleRpm: 800,
    redlineRpm: 8_200,
    peakPowerHp: 158,
    peakPowerRpm: 7_600,
    peakTorqueNm: 150,
    peakTorqueRpm: 7_000,
    massKg: 115,
    priceUah: 55_000,
    unlockLevel: 3,
  },
  {
    // Toyota Corolla Levin AE111 4A-GE 20V "Blacktop": 165 PS @ 7800, 162 Nm @ 5600.
    id: 'toyota-4age-20v',
    code: 'Toyota 4A-GE 20V',
    donor: 'Toyota Corolla Levin AE111',
    displacementCc: 1_587,
    cylinderCount: 4,
    valveCount: 20,
    aspiration: 'naturally-aspirated',
    idleRpm: 850,
    redlineRpm: 8_000,
    peakPowerHp: 163,
    peakPowerRpm: 7_800,
    peakTorqueNm: 162,
    peakTorqueRpm: 5_600,
    massKg: 120,
    priceUah: 68_000,
    unlockLevel: 5,
  },
  {
    // BMW M3 E30 S14B23: 195 PS @ 6750, 230 Nm @ 4750.
    id: 'bmw-s14',
    code: 'BMW S14B23',
    donor: 'BMW M3 (E30)',
    displacementCc: 2_302,
    cylinderCount: 4,
    valveCount: 16,
    aspiration: 'naturally-aspirated',
    idleRpm: 850,
    redlineRpm: 7_250,
    peakPowerHp: 192,
    peakPowerRpm: 6_750,
    peakTorqueNm: 230,
    peakTorqueRpm: 4_750,
    massKg: 140,
    priceUah: 140_000,
    unlockLevel: 7,
  },
  {
    // Audi quattro 20V (Ur-quattro) 3B 2.2 turbo: 220 PS @ 5900, 309 Nm @ 1950.
    id: 'audi-3b',
    code: 'Audi 3B 2.2 20V Turbo',
    donor: 'Audi quattro 20V',
    displacementCc: 2_226,
    cylinderCount: 5,
    valveCount: 20,
    aspiration: 'turbo',
    idleRpm: 800,
    redlineRpm: 6_800,
    peakPowerHp: 217,
    peakPowerRpm: 5_900,
    peakTorqueNm: 309,
    peakTorqueRpm: 1_950,
    massKg: 165,
    priceUah: 160_000,
    unlockLevel: 10,
  },
  {
    // Mitsubishi Lancer Evolution VI 4G63T: 280 PS @ 6500, 373 Nm @ 3000.
    id: 'mitsubishi-4g63t',
    code: 'Mitsubishi 4G63T',
    donor: 'Mitsubishi Lancer Evolution VI',
    displacementCc: 1_997,
    cylinderCount: 4,
    valveCount: 16,
    aspiration: 'turbo',
    idleRpm: 850,
    redlineRpm: 7_500,
    peakPowerHp: 276,
    peakPowerRpm: 6_500,
    peakTorqueNm: 373,
    peakTorqueRpm: 3_000,
    massKg: 160,
    priceUah: 210_000,
    unlockLevel: 13,
  },
  {
    // Nissan Skyline GT-R R32 RB26DETT twin turbo: 280 PS @ 6800, 353 Nm @ 4400.
    id: 'nissan-rb26dett',
    code: 'Nissan RB26DETT',
    donor: 'Nissan Skyline GT-R (R32)',
    displacementCc: 2_568,
    cylinderCount: 6,
    valveCount: 24,
    aspiration: 'turbo',
    idleRpm: 900,
    redlineRpm: 8_000,
    peakPowerHp: 276,
    peakPowerRpm: 6_800,
    peakTorqueNm: 353,
    peakTorqueRpm: 4_400,
    // Cast-iron straight six.
    massKg: 260,
    priceUah: 290_000,
    unlockLevel: 16,
  },
  {
    // Toyota Supra A80 2JZ-GTE twin turbo: 280 PS @ 5600, 431 Nm @ 3600.
    id: 'toyota-2jz-gte',
    code: 'Toyota 2JZ-GTE',
    donor: 'Toyota Supra (A80)',
    displacementCc: 2_997,
    cylinderCount: 6,
    valveCount: 24,
    aspiration: 'turbo',
    idleRpm: 800,
    redlineRpm: 6_800,
    peakPowerHp: 276,
    peakPowerRpm: 5_600,
    peakTorqueNm: 431,
    peakTorqueRpm: 3_600,
    massKg: 230,
    priceUah: 340_000,
    unlockLevel: 20,
  },
];

export function getSwapEngine(id: string): SwapEngine | undefined {
  return SWAP_ENGINES.find((engine) => engine.id === id);
}

const TORQUE_NM_PER_HP_RPM = 7_127;
const CURVE_STEP_RPM = 250;

/**
 * Builds a believable full-load torque curve from the factory figures:
 * rises from idle to the torque peak (a turbo engine is weak until the
 * turbo spools, then holds a plateau), falls to exactly the rated power at
 * the power peak and drops a little more towards the redline.
 */
export function buildTorqueCurve(engine: SwapEngine): EngineTorquePoint[] {
  const turbo = engine.aspiration === 'turbo';
  const idleTorque = engine.peakTorqueNm * (turbo ? 0.45 : 0.66);
  const powerPeakTorque = (engine.peakPowerHp * TORQUE_NM_PER_HP_RPM) / engine.peakPowerRpm;
  // Turbo engines hold their peak torque for a while before it falls off.
  const plateauEndRpm = turbo
    ? engine.peakTorqueRpm + (engine.peakPowerRpm - engine.peakTorqueRpm) * 0.4
    : engine.peakTorqueRpm;
  // Past the power peak the power must keep falling.
  const redlineTorque = Math.min(
    powerPeakTorque * 0.97,
    (engine.peakPowerHp * 0.94 * TORQUE_NM_PER_HP_RPM) / engine.redlineRpm,
  );

  const torqueAt = (rpm: number): number => {
    if (rpm <= engine.peakTorqueRpm) {
      const x = (rpm - engine.idleRpm) / (engine.peakTorqueRpm - engine.idleRpm);
      const shape = turbo ? x ** 1.6 : Math.sin((Math.PI / 2) * x);
      return idleTorque + (engine.peakTorqueNm - idleTorque) * shape;
    }
    if (rpm <= plateauEndRpm) {
      return engine.peakTorqueNm;
    }
    if (rpm <= engine.peakPowerRpm) {
      const x = (rpm - plateauEndRpm) / (engine.peakPowerRpm - plateauEndRpm);
      return engine.peakTorqueNm
        + (powerPeakTorque - engine.peakTorqueNm) * (1 - Math.cos((Math.PI / 2) * x));
    }
    const x = (rpm - engine.peakPowerRpm) / Math.max(1, engine.redlineRpm - engine.peakPowerRpm);
    return powerPeakTorque + (redlineTorque - powerPeakTorque) * x;
  };

  const rpms = new Set<number>([
    engine.idleRpm,
    engine.peakTorqueRpm,
    engine.peakPowerRpm,
    engine.redlineRpm,
  ]);
  const firstStep = Math.ceil(engine.idleRpm / CURVE_STEP_RPM) * CURVE_STEP_RPM;
  for (let rpm = firstStep; rpm < engine.redlineRpm; rpm += CURVE_STEP_RPM) {
    rpms.add(rpm);
  }
  return [...rpms]
    .sort((a, b) => a - b)
    .map((rpm) => ({ rpm, torqueNm: Math.round(torqueAt(rpm) * 10) / 10 }));
}
