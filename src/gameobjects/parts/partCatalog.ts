import type { LocalizedText } from '../../i18n';
import type { VehiclePartName } from '../../assets/vehicleAssets';
import type { TireGripPoint } from '../cars/carProfiles';
import { SWAP_ENGINES, type SwapEngine } from './engineCatalog';

export const partCategories = ['suspension', 'body', 'exhaust', 'engine', 'engineParts'] as const;
export type PartCategory = (typeof partCategories)[number];

/** One place on the car that holds exactly one part. */
export const partSlots = [
  'rims', 'tires', 'shocks',
  'shell', 'hood', 'trunk', 'fenders', 'doors', 'glass', 'aero',
  'manifold', 'resonator', 'muffler', 'tip',
  'engine',
  'intake', 'camshaft', 'pistons', 'crankshaft', 'turbo', 'ecu',
] as const;
export type PartSlot = (typeof partSlots)[number];

export const SLOTS_BY_CATEGORY: Record<PartCategory, readonly PartSlot[]> = {
  suspension: ['rims', 'tires', 'shocks'],
  body: ['shell', 'hood', 'trunk', 'fenders', 'doors', 'glass', 'aero'],
  exhaust: ['manifold', 'resonator', 'muffler', 'tip'],
  engine: ['engine'],
  engineParts: ['intake', 'camshaft', 'pistons', 'crankshaft', 'turbo', 'ecu'],
};

/** What a part changes on the car. Percentages are relative (+5 = 5 % more). */
export interface PartEffects {
  /** Car mass change, kg. */
  massKg?: number;
  /** Change of the rotating mass of the driven wheels (equivalent mass), kg. */
  rotatingMassKg?: number;
  /** Torque over the whole rev range. */
  torquePercent?: number;
  /** Torque below the torque peak (low end). */
  lowEndPercent?: number;
  /** Torque above the torque peak (top end, where the power is). */
  topEndPercent?: number;
  /** Rev limiter moved up (stronger internals, wilder cams). */
  redlineRpm?: number;
  /** Engine rotating inertia (lighter flywheel / crank = faster revs). */
  inertiaPercent?: number;
  /** Tire friction. */
  gripPercent?: number;
  /** Chassis stability points (0..100 scale). */
  stability?: number;
  /** Drag area change (Cd·A), m². */
  dragAreaM2?: number;
  /** Engine wear rate (forged internals lower it, boost raises it). */
  wearPercent?: number;
  /** Forced induction: extra torque that builds up as the turbo spools. */
  turbo?: { gainPercent: number; spoolStartRpm: number; spoolFullRpm: number };
  /**
   * Power effects are multiplied by this on factory-turbo engines (an
   * exhaust or a remap gives a turbo engine much more than an NA one).
   */
  turboEngineMultiplier?: number;
}

export interface TireCompound {
  /** Short name used in the tire size line, e.g. "Semi-slick". */
  label: string;
  baseGripCoefficient: number;
  kineticGripRatio: number;
  warmupGripCurve: readonly TireGripPoint[];
  warmupPerSlipKphPerSecond: number;
  coolingRatePerSecond: number;
}

export interface ShopPart {
  id: string;
  slot: PartSlot;
  name: LocalizedText;
  description: LocalizedText;
  priceUah: number;
  /** Player level that unlocks the part. */
  unlockLevel: number;
  effects: PartEffects;
  /**
   * Optional picture: public/parts/icons/<icon>.png (loaded with the parts
   * store bundle). Without it the store draws a simple icon for the slot.
   */
  icon?: string;
  /** Rim diameter, inches (rims only). */
  rimInch?: number;
  /** Artwork layer used to show this rim on the car. */
  rimAsset?: VehiclePartName;
  /** Rim design this size belongs to (every design is sold in several sizes). */
  rimBrand?: string;
  /** Tire compound (tires only). */
  tire?: TireCompound;
  /** Swapped engine (engine slot only; the stock engine has none). */
  engine?: SwapEngine;
}

/** Stock 13" steel wheel the cars come with, kg per wheel. */
const STOCK_RIM_MASS_KG = 7;
/** Wheel diameter → tire size that keeps the rolling radius (plus-sizing). */
export const TIRE_SIZE_BY_RIM: Record<number, string> = {
  13: '175/70 R13',
  14: '185/60 R14',
  15: '195/50 R15',
  16: '205/45 R16',
  17: '215/40 R17',
};

const text = (uk: string, en: string): LocalizedText => ({ uk, en });

function stock(slot: PartSlot, effects: PartEffects = {}): ShopPart {
  return {
    id: `stock-${slot}`,
    slot,
    name: text('Штатне', 'Stock'),
    description: text('Заводська деталь, яка стояла на авто.', 'The factory part the car came with.'),
    priceUah: 0,
    unlockLevel: 1,
    effects,
  };
}

/** Rim diameter the cars come with, inches. */
export const STOCK_RIM_INCH = 13;
/** Sizes sold for every design: the stock diameter plus these steps. */
const RIM_SIZE_STEPS = [1, 2, 3, 4] as const;
/** Extra price per inch over the smallest size, share of that size's price. */
const RIM_PRICE_PER_INCH = 0.22;
/** Extra weight per inch over the smallest size, kg per wheel. */
const RIM_MASS_PER_INCH_KG = 0.55;

interface RimDesign {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  rimAsset: VehiclePartName;
  /** Wheel mass and price of the smallest size (stock + 1"). */
  smallestMassKg: number;
  smallestPriceUah: number;
  unlockLevel: number;
}

const RIM_DESIGNS: readonly RimDesign[] = [
  {
    id: 'rims-borbet',
    name: text('Класичні 5 спиць', 'Classic 5-spoke'),
    description: text('Стриманий литий дизайн із п’ятьма широкими спицями.', 'A clean alloy design with five broad spokes.'),
    rimAsset: 'rim-five-spoke-14',
    smallestMassKg: 6.4,
    smallestPriceUah: 9_000,
    unlockLevel: 1,
  },
  {
    id: 'rims-oz',
    name: text('Спортивні подвійні спиці', 'Sport twin-spoke'),
    description: text('Подвійні спиці та низький профіль для виразного спортивного вигляду.', 'Twin spokes and a low profile for a distinctive sporty look.'),
    rimAsset: 'rim-sport-15',
    smallestMassKg: 6.4,
    smallestPriceUah: 13_000,
    unlockLevel: 1,
  },
  {
    id: 'rims-enkei',
    name: text('Полегшені багатоспицеві', 'Lightweight multi-spoke'),
    description: text('Тонкі багатоспицеві елементи та мала маса.', 'Fine multi-spoke detail with a low wheel mass.'),
    rimAsset: 'rim-lightweight-split-15',
    smallestMassKg: 4.4,
    smallestPriceUah: 28_000,
    unlockLevel: 3,
  },
  {
    id: 'rims-alloy',
    name: text('Шестиспицеві', 'Six-spoke'),
    description: text('Масивні шість спиць; більший діаметр додає ваги.', 'Six substantial spokes; the larger diameter adds weight.'),
    rimAsset: 'rim-six-spoke-16',
    smallestMassKg: 7.6,
    smallestPriceUah: 15_000,
    unlockLevel: 2,
  },
  {
    id: 'rims-bbs',
    name: text('Ковані сітчасті', 'Forged mesh'),
    description: text('Щільний багатоспицевий візерунок у легкому кованому виконанні.', 'A dense multi-spoke pattern in a lightweight forged build.'),
    rimAsset: 'rim-mesh-16',
    smallestMassKg: 5.5,
    smallestPriceUah: 50_000,
    unlockLevel: 6,
  },
  {
    id: 'rims-te37',
    name: text('Ралійні шестиспицеві', 'Rally six-spoke'),
    description: text('Міцний шестиспицевий вигляд із контрастними заглибленнями.', 'A sturdy six-spoke look with contrasting recessed pockets.'),
    rimAsset: 'rim-rally-17',
    smallestMassKg: 5.8,
    smallestPriceUah: 70_000,
    unlockLevel: 9,
  },
];

/**
 * One size of a rim design (a set of four). Lighter wheels accelerate faster
 * (less mass and less rotating inertia); a bigger diameter takes a lower
 * profile tire (more grip and stability) but weighs and costs more.
 */
function rimVariant(design: RimDesign, step: number): ShopPart {
  const inch = STOCK_RIM_INCH + step;
  const sizeIndex = step - RIM_SIZE_STEPS[0];
  const wheelMassKg = design.smallestMassKg + sizeIndex * RIM_MASS_PER_INCH_KG;
  const massDelta = wheelMassKg - STOCK_RIM_MASS_KG;
  const price = design.smallestPriceUah * (1 + RIM_PRICE_PER_INCH * sizeIndex);
  return {
    id: `${design.id}-${inch}`,
    slot: 'rims',
    name: design.name,
    description: design.description,
    priceUah: Math.round(price / 500) * 500,
    unlockLevel: design.unlockLevel,
    rimInch: inch,
    rimAsset: design.rimAsset,
    rimBrand: design.id,
    effects: {
      massKg: massDelta * 4,
      // Two driven wheels; a rim's mass sits far from the hub.
      rotatingMassKg: massDelta * 2 * 1.6,
      gripPercent: (inch - STOCK_RIM_INCH) * 1.5,
      stability: (inch - STOCK_RIM_INCH) * 3,
    },
  };
}

const RIM_PARTS: ShopPart[] = RIM_DESIGNS.flatMap(
  (design) => RIM_SIZE_STEPS.map((step) => rimVariant(design, step)),
);

/** Sizes of one rim design, smallest first (empty for an unknown design). */
export function getRimDesignSizes(rimBrand: string): ShopPart[] {
  return RIM_PARTS.filter((part) => part.rimBrand === rimBrand);
}

const SUSPENSION_PARTS: ShopPart[] = [
  { ...stock('rims'), name: text('Штатні сталеві 13"', 'Stock steel 13"'), rimInch: STOCK_RIM_INCH, rimAsset: 'rim-stock-13' },
  ...RIM_PARTS,

  { ...stock('tires'), name: text('Штатні літні шини', 'Stock summer tires') },
  {
    id: 'tires-sport',
    slot: 'tires',
    name: text('Спортивні Michelin Pilot Sport', 'Michelin Pilot Sport'),
    description: text('Спортивна вулична гума: краще тримає і швидше гріється.', 'Sporty street rubber: more grip, warms up faster.'),
    priceUah: 11_000,
    unlockLevel: 1,
    effects: { stability: 4 },
    tire: {
      label: 'Sport',
      baseGripCoefficient: 0.95,
      kineticGripRatio: 0.83,
      warmupGripCurve: [
        { warmup: 0, gripMultiplier: 0.82 },
        { warmup: 30, gripMultiplier: 0.9 },
        { warmup: 55, gripMultiplier: 1.03 },
        { warmup: 70, gripMultiplier: 1.15 },
        { warmup: 82, gripMultiplier: 1.15 },
        { warmup: 92, gripMultiplier: 1.0 },
        { warmup: 100, gripMultiplier: 0.84 },
      ],
      warmupPerSlipKphPerSecond: 0.6,
      coolingRatePerSecond: 0.035,
    },
  },
  {
    id: 'tires-semi-slick',
    slot: 'tires',
    name: text('Напівсліки Toyo R888R', 'Toyo R888R semi-slicks'),
    description: text('Трекова гума: багато зчеплення, але потрібен добрий прогрів.', 'Track rubber: lots of grip, needs a good warm-up.'),
    priceUah: 22_000,
    unlockLevel: 2,
    effects: { stability: 8 },
    tire: {
      label: 'Semi-slick',
      baseGripCoefficient: 1.05,
      kineticGripRatio: 0.84,
      warmupGripCurve: [
        { warmup: 0, gripMultiplier: 0.74 },
        { warmup: 35, gripMultiplier: 0.86 },
        { warmup: 60, gripMultiplier: 1.02 },
        { warmup: 72, gripMultiplier: 1.16 },
        { warmup: 84, gripMultiplier: 1.16 },
        { warmup: 93, gripMultiplier: 0.98 },
        { warmup: 100, gripMultiplier: 0.82 },
      ],
      warmupPerSlipKphPerSecond: 0.5,
      coolingRatePerSecond: 0.03,
    },
  },
  {
    id: 'tires-drag-radial',
    slot: 'tires',
    name: text('Драг-радіали M/T ET Street R', 'M/T ET Street R drag radials'),
    description: text('М\'яка боковина для старту з місця. На нерівностях хитко.', 'Soft sidewall for the launch. Wobbly over bumps.'),
    priceUah: 32_000,
    unlockLevel: 4,
    effects: { stability: -4 },
    tire: {
      label: 'Drag radial',
      baseGripCoefficient: 1.18,
      kineticGripRatio: 0.85,
      warmupGripCurve: [
        { warmup: 0, gripMultiplier: 0.72 },
        { warmup: 35, gripMultiplier: 0.85 },
        { warmup: 60, gripMultiplier: 1.03 },
        { warmup: 72, gripMultiplier: 1.17 },
        { warmup: 82, gripMultiplier: 1.17 },
        { warmup: 91, gripMultiplier: 0.98 },
        { warmup: 100, gripMultiplier: 0.8 },
      ],
      warmupPerSlipKphPerSecond: 0.55,
      coolingRatePerSecond: 0.03,
    },
  },
  {
    id: 'tires-drag-slick',
    slot: 'tires',
    name: text('Драг-сліки Hoosier', 'Hoosier drag slicks'),
    description: text(
      'Максимум зчеплення на старті. Вузьке вікно прогріву, погана стійкість. Слабкий мотор на них «задихається» на старті.',
      'Maximum launch grip. Narrow warm-up window, poor stability. A weak engine bogs down on them.',
    ),
    priceUah: 48_000,
    unlockLevel: 7,
    effects: { stability: -10 },
    tire: {
      label: 'Drag slick',
      baseGripCoefficient: 1.32,
      kineticGripRatio: 0.86,
      warmupGripCurve: [
        { warmup: 0, gripMultiplier: 0.66 },
        { warmup: 40, gripMultiplier: 0.8 },
        { warmup: 62, gripMultiplier: 1.0 },
        { warmup: 74, gripMultiplier: 1.18 },
        { warmup: 82, gripMultiplier: 1.18 },
        { warmup: 90, gripMultiplier: 0.95 },
        { warmup: 100, gripMultiplier: 0.76 },
      ],
      warmupPerSlipKphPerSecond: 0.5,
      coolingRatePerSecond: 0.028,
    },
  },

  { ...stock('shocks'), name: text('Штатні амортизатори', 'Stock shocks') },
  {
    id: 'shocks-kyb',
    slot: 'shocks',
    name: text('Газові KYB Excel-G', 'KYB Excel-G gas shocks'),
    description: text('Тугіші газові амортизатори: менше розгойдування.', 'Firmer gas shocks: less body roll and bounce.'),
    priceUah: 6_500,
    unlockLevel: 1,
    effects: { stability: 5, gripPercent: 1 },
  },
  {
    id: 'shocks-bilstein',
    slot: 'shocks',
    name: text('Bilstein B6 Sport', 'Bilstein B6 Sport'),
    description: text('Спортивні моноциліндрові: колесо краще тримає дорогу.', 'Sport monotube shocks: the wheel stays on the road.'),
    priceUah: 15_000,
    unlockLevel: 2,
    effects: { stability: 10, gripPercent: 2, massKg: -2 },
  },
  {
    id: 'shocks-kw-v1',
    slot: 'shocks',
    name: text('Койловери KW V1', 'KW V1 coilovers'),
    description: text('Регульований кліренс і жорсткість, нижчий центр ваги.', 'Adjustable height and rate, lower centre of gravity.'),
    priceUah: 42_000,
    unlockLevel: 4,
    effects: { stability: 18, gripPercent: 3, massKg: -4, dragAreaM2: -0.01 },
  },
  {
    id: 'shocks-drag',
    slot: 'shocks',
    name: text('Драг-підвіска QA1', 'QA1 drag suspension'),
    description: text('Налаштована на перенесення ваги на старті: більше тяги ведучих коліс.', 'Tuned for weight transfer at launch: more traction on the driven wheels.'),
    priceUah: 58_000,
    unlockLevel: 8,
    effects: { stability: 8, gripPercent: 7, massKg: -6 },
  },
];

const BODY_PARTS: ShopPart[] = [
  { ...stock('shell'), name: text('Штатний кузов', 'Stock body shell') },
  {
    id: 'shell-stripped',
    slot: 'shell',
    name: text('Зачистка салону', 'Stripped interior'),
    description: text('Геть задні сидіння, килими, шумоізоляцію і обшивку.', 'Out go the rear seats, carpets, sound deadening and trim.'),
    priceUah: 3_500,
    unlockLevel: 1,
    effects: { massKg: -65 },
  },
  {
    id: 'shell-cage',
    slot: 'shell',
    name: text('Зачистка + проварка + каркас', 'Stripped + seam welded + cage'),
    description: text('Жорсткий кузов і каркас безпеки. Трохи важче, зате значно стійкіше.', 'Stiff shell and a roll cage. A bit heavier, far more stable.'),
    priceUah: 32_000,
    unlockLevel: 3,
    effects: { massKg: -40, stability: 14 },
  },
  {
    id: 'shell-race',
    slot: 'shell',
    name: text('Гоночний полегшений кокон', 'Lightweight race shell'),
    description: text('Вирізано все зайве, тонкостінний каркас, мінімум ваги.', 'Everything spare cut out, thin-wall cage, minimum weight.'),
    priceUah: 75_000,
    unlockLevel: 7,
    effects: { massKg: -120, stability: 12 },
  },

  { ...stock('hood'), name: text('Штатний капот', 'Stock hood') },
  {
    id: 'hood-fiberglass',
    slot: 'hood',
    name: text('Склопластиковий капот', 'Fiberglass hood'),
    description: text('Легший за сталевий удвічі.', 'Half the weight of steel.'),
    priceUah: 6_500,
    unlockLevel: 1,
    effects: { massKg: -8 },
  },
  {
    id: 'hood-carbon',
    slot: 'hood',
    name: text('Карбоновий капот з жабрами', 'Vented carbon hood'),
    description: text('Мінімальна вага і відведення гарячого повітря.', 'Minimum weight, lets the heat out.'),
    priceUah: 22_000,
    unlockLevel: 4,
    effects: { massKg: -11, dragAreaM2: -0.005 },
  },

  { ...stock('trunk'), name: text('Штатна кришка багажника', 'Stock trunk lid') },
  {
    id: 'trunk-fiberglass',
    slot: 'trunk',
    name: text('Склопластикова кришка багажника', 'Fiberglass trunk lid'),
    description: text('Мінус кілька кілограмів позаду.', 'A few kilograms off the back.'),
    priceUah: 5_000,
    unlockLevel: 1,
    effects: { massKg: -6 },
  },
  {
    id: 'trunk-carbon',
    slot: 'trunk',
    name: text('Карбонова кришка зі спойлером', 'Carbon trunk lid with spoiler'),
    description: text('Легка кришка з інтегрованим спойлером: притискає зад.', 'Light lid with a built-in spoiler: more stable rear.'),
    priceUah: 17_000,
    unlockLevel: 3,
    effects: { massKg: -8, stability: 2 },
  },

  { ...stock('fenders'), name: text('Штатні крила', 'Stock fenders') },
  {
    id: 'fenders-fiberglass',
    slot: 'fenders',
    name: text('Склопластикові крила', 'Fiberglass fenders'),
    description: text('Пара легких передніх крил.', 'A pair of light front fenders.'),
    priceUah: 4_500,
    unlockLevel: 1,
    effects: { massKg: -5 },
  },
  {
    id: 'fenders-carbon',
    slot: 'fenders',
    name: text('Карбонові крила', 'Carbon fenders'),
    description: text('Ще легші та міцніші.', 'Even lighter and stronger.'),
    priceUah: 14_000,
    unlockLevel: 4,
    effects: { massKg: -7 },
  },

  { ...stock('doors'), name: text('Штатні двері', 'Stock doors') },
  {
    id: 'doors-skins',
    slot: 'doors',
    name: text('Двері без підсилювачів і склопідйомників', 'Gutted doors'),
    description: text('Вийняті брус, склопідйомники та обшивка.', 'Impact bars, window regulators and trim removed.'),
    priceUah: 2_500,
    unlockLevel: 1,
    effects: { massKg: -18, stability: -1 },
  },
  {
    id: 'doors-fiberglass',
    slot: 'doors',
    name: text('Склопластикові двері', 'Fiberglass doors'),
    description: text('Комплект легких дверей.', 'A set of lightweight doors.'),
    priceUah: 26_000,
    unlockLevel: 5,
    effects: { massKg: -38, stability: -1 },
  },

  { ...stock('glass'), name: text('Штатне скло', 'Stock glass') },
  {
    id: 'glass-lexan',
    slot: 'glass',
    name: text('Полікарбонатне скло (Lexan)', 'Lexan polycarbonate windows'),
    description: text('Пластикові бокові та заднє скло замість скла.', 'Plastic side and rear windows instead of glass.'),
    priceUah: 9_500,
    unlockLevel: 2,
    effects: { massKg: -16 },
  },

  { ...stock('aero'), name: text('Без обвісу', 'No body kit') },
  {
    id: 'aero-splitter',
    slot: 'aero',
    name: text('Передній спліттер', 'Front splitter'),
    description: text('Менше повітря під днищем: нижчий опір.', 'Less air under the car: lower drag.'),
    priceUah: 5_500,
    unlockLevel: 1,
    effects: { massKg: 3, dragAreaM2: -0.03, stability: 2 },
  },
  {
    id: 'aero-kit',
    slot: 'aero',
    name: text('Аеродинамічний обвіс', 'Aero body kit'),
    description: text('Бампери, пороги, дифузор: опір нижчий, стійкість вища.', 'Bumpers, skirts, diffuser: less drag, more stability.'),
    priceUah: 18_000,
    unlockLevel: 3,
    effects: { massKg: 6, dragAreaM2: -0.06, stability: 5 },
  },
];

const EXHAUST = 1.4;

const EXHAUST_PARTS: ShopPart[] = [
  { ...stock('manifold'), name: text('Штатний колектор', 'Stock manifold') },
  {
    id: 'manifold-421',
    slot: 'manifold',
    name: text('Павук 4-2-1 (нержавійка)', '4-2-1 stainless header'),
    description: text('Рівні патрубки: краще продування, плюс по всьому діапазону.', 'Equal-length runners: better scavenging across the rev range.'),
    priceUah: 9_000,
    unlockLevel: 1,
    effects: { lowEndPercent: 2, topEndPercent: 4, massKg: -3, turboEngineMultiplier: EXHAUST },
  },
  {
    id: 'manifold-41',
    slot: 'manifold',
    name: text('Павук 4-1 гоночний', '4-1 race header'),
    description: text('Віддача на високих обертах ціною низів.', 'Top-end power at the cost of the low end.'),
    priceUah: 19_000,
    unlockLevel: 3,
    effects: { lowEndPercent: -2, topEndPercent: 7, massKg: -4, turboEngineMultiplier: EXHAUST },
  },

  { ...stock('resonator'), name: text('Штатний резонатор', 'Stock resonator') },
  {
    id: 'resonator-straight',
    slot: 'resonator',
    name: text('Пряма труба замість резонатора', 'Resonator delete pipe'),
    description: text('Дешево і гучно.', 'Cheap and loud.'),
    priceUah: 2_000,
    unlockLevel: 1,
    effects: { topEndPercent: 1.5, massKg: -3, turboEngineMultiplier: EXHAUST },
  },
  {
    id: 'resonator-sport',
    slot: 'resonator',
    name: text('Спортивний резонатор 63 мм', 'Sport resonator 63 mm'),
    description: text('Більший діаметр без гулу в салоні.', 'Bigger bore without the cabin drone.'),
    priceUah: 5_500,
    unlockLevel: 1,
    effects: { lowEndPercent: 0.5, topEndPercent: 2.5, massKg: -2, turboEngineMultiplier: EXHAUST },
  },

  { ...stock('muffler'), name: text('Штатний глушник', 'Stock muffler') },
  {
    id: 'muffler-sport',
    slot: 'muffler',
    name: text('Спортивний глушник', 'Sport muffler'),
    description: text('Менший опір вихлопу, приємний звук.', 'Less back pressure, a nice sound.'),
    priceUah: 7_000,
    unlockLevel: 1,
    effects: { topEndPercent: 3, massKg: -4, turboEngineMultiplier: EXHAUST },
  },
  {
    id: 'muffler-remus',
    slot: 'muffler',
    name: text('Прямоточний Remus', 'Remus straight-through'),
    description: text('Прямоток із нержавійки: ще менший опір.', 'Stainless straight-through: even less back pressure.'),
    priceUah: 16_000,
    unlockLevel: 2,
    effects: { topEndPercent: 4.5, massKg: -6, turboEngineMultiplier: EXHAUST },
  },
  {
    id: 'muffler-titanium',
    slot: 'muffler',
    name: text('Титанова система 63 мм', 'Titanium 63 mm system'),
    description: text('Повна гоночна система з титану.', 'Full race system made of titanium.'),
    priceUah: 45_000,
    unlockLevel: 6,
    effects: { lowEndPercent: 1, topEndPercent: 6, massKg: -12, turboEngineMultiplier: EXHAUST },
  },

  { ...stock('tip'), name: text('Штатна труба', 'Stock tailpipe') },
  {
    id: 'tip-chrome',
    slot: 'tip',
    name: text('Наконечник 76 мм (хром)', 'Chrome tip 76 mm'),
    description: text('Чисто для краси.', 'Purely for the looks.'),
    priceUah: 900,
    unlockLevel: 1,
    effects: {},
  },
  {
    id: 'tip-titanium',
    slot: 'tip',
    name: text('Титановий наконечник', 'Titanium tip'),
    description: text('Синій перелив і мінус пів кіло.', 'Blue-burnt finish and half a kilo off.'),
    priceUah: 3_800,
    unlockLevel: 2,
    effects: { massKg: -0.5 },
  },
];

const ENGINE_PARTS: ShopPart[] = [
  {
    ...stock('engine'),
    name: text('Штатний двигун', 'Stock engine'),
    description: text('Заводський двигун цього авто.', 'The car\'s factory engine.'),
  },
  ...SWAP_ENGINES.map((engine): ShopPart => ({
    id: `engine-${engine.id}`,
    slot: 'engine',
    name: text(engine.code, engine.code),
    description: text(`Від ${engine.donor}.`, `From the ${engine.donor}.`),
    priceUah: engine.priceUah,
    unlockLevel: engine.unlockLevel,
    effects: {},
    engine,
  })),
];

const ENGINE_TUNING_PARTS: ShopPart[] = [
  { ...stock('intake'), name: text('Штатний впуск', 'Stock intake') },
  {
    id: 'intake-filter',
    slot: 'intake',
    name: text('Фільтр нульового опору K&N', 'K&N cone filter'),
    description: text('Легше дихати на високих обертах.', 'Easier breathing at high revs.'),
    priceUah: 2_800,
    unlockLevel: 1,
    effects: { topEndPercent: 1.5, turboEngineMultiplier: 1.3 },
  },
  {
    id: 'intake-cold-air',
    slot: 'intake',
    name: text('Холодний впуск', 'Cold air intake'),
    description: text('Забір холодного повітря з-за бампера.', 'Pulls cold air from behind the bumper.'),
    priceUah: 7_500,
    unlockLevel: 2,
    effects: { lowEndPercent: 1, topEndPercent: 3, turboEngineMultiplier: 1.3 },
  },
  {
    id: 'intake-itb',
    slot: 'intake',
    name: text('Індивідуальні дроселі (ITB)', 'Individual throttle bodies'),
    description: text('Окрема заслінка на кожен циліндр: гострий відгук і верхи.', 'A throttle per cylinder: sharp response and top end.'),
    priceUah: 48_000,
    unlockLevel: 6,
    effects: { lowEndPercent: -2, topEndPercent: 8, redlineRpm: 200 },
  },

  { ...stock('camshaft'), name: text('Штатні розподілвали', 'Stock camshafts') },
  {
    id: 'cam-stage1',
    slot: 'camshaft',
    name: text('Розподілвал Stage 1 (фаза 270°)', 'Stage 1 camshaft (270°)'),
    description: text('Вуличний вал: трохи більше верхів без втрати низів.', 'Street cam: a bit more top end, keeps the low end.'),
    priceUah: 8_500,
    unlockLevel: 1,
    effects: { lowEndPercent: -1, topEndPercent: 5, redlineRpm: 200 },
  },
  {
    id: 'cam-stage2',
    slot: 'camshaft',
    name: text('Розподілвал Stage 2 (фаза 288°)', 'Stage 2 camshaft (288°)'),
    description: text('Спорт: двигун оживає після 4000 об/хв.', 'Sport: the engine wakes up past 4000 rpm.'),
    priceUah: 17_000,
    unlockLevel: 3,
    effects: { lowEndPercent: -5, topEndPercent: 10, redlineRpm: 400 },
  },
  {
    id: 'cam-stage3',
    slot: 'camshaft',
    name: text('Розподілвал Stage 3 (фаза 304°)', 'Stage 3 camshaft (304°)'),
    description: text('Гоночний: рване холосте, низів майже нема, але верхи!', 'Race cam: lumpy idle, no low end, but what a top end!'),
    priceUah: 29_000,
    unlockLevel: 6,
    effects: { lowEndPercent: -12, topEndPercent: 16, redlineRpm: 700, wearPercent: 15 },
  },

  { ...stock('pistons'), name: text('Штатні литі поршні', 'Stock cast pistons') },
  {
    id: 'pistons-forged',
    slot: 'pistons',
    name: text('Ковані поршні (CR 10.5)', 'Forged pistons (CR 10.5)'),
    description: text('Міцніші, вищий ступінь стиску. Двигун зношується повільніше.', 'Stronger, higher compression. The engine wears slower.'),
    priceUah: 24_000,
    unlockLevel: 2,
    effects: { torquePercent: 3, redlineRpm: 200, wearPercent: -30, turboEngineMultiplier: 0.7 },
  },
  {
    id: 'pistons-forged-rods',
    slot: 'pistons',
    name: text('Ковані поршні + H-шатуни', 'Forged pistons + H-beam rods'),
    description: text('Поршнева під великий наддув і високі оберти.', 'Bottom end built for big boost and high revs.'),
    priceUah: 48_000,
    unlockLevel: 5,
    effects: { torquePercent: 4, redlineRpm: 500, wearPercent: -55, inertiaPercent: -5, turboEngineMultiplier: 0.7 },
  },

  { ...stock('crankshaft'), name: text('Штатний колінвал і маховик', 'Stock crank and flywheel') },
  {
    id: 'crank-flywheel',
    slot: 'crankshaft',
    name: text('Полегшений маховик', 'Lightweight flywheel'),
    description: text('Оберти набираються і падають швидше.', 'Revs climb and drop faster.'),
    priceUah: 6_500,
    unlockLevel: 1,
    effects: { inertiaPercent: -22, massKg: -3 },
  },
  {
    id: 'crank-forged',
    slot: 'crankshaft',
    name: text('Кований колінвал + полегшений маховик', 'Forged crank + light flywheel'),
    description: text('Легкий і міцний колінвал: вищі оберти, менше зносу.', 'Light and strong crank: higher revs, less wear.'),
    priceUah: 39_000,
    unlockLevel: 4,
    effects: { inertiaPercent: -32, redlineRpm: 400, wearPercent: -20, massKg: -5 },
  },
  {
    id: 'crank-stroker',
    slot: 'crankshaft',
    name: text('Строкер-кіт (збільшений хід)', 'Stroker kit'),
    description: text('Більший хід поршня = більший об\'єм і крутний момент.', 'Longer stroke = more displacement and torque.'),
    priceUah: 68_000,
    unlockLevel: 8,
    effects: { torquePercent: 10, topEndPercent: 2, inertiaPercent: -18, redlineRpm: -200 },
  },

  { ...stock('turbo'), name: text('Без турбіни', 'No turbo') },
  {
    id: 'turbo-gt2860',
    slot: 'turbo',
    name: text('Турбокіт Garrett GT2860 (0,6 бар)', 'Garrett GT2860 kit (0.6 bar)'),
    description: text('Маленька турбіна: швидко розкручується. На турбомоторі — апгрейд штатної.', 'Small turbo, quick spool. On a turbo engine it upgrades the stock one.'),
    priceUah: 65_000,
    unlockLevel: 4,
    effects: {
      turbo: { gainPercent: 38, spoolStartRpm: 2_600, spoolFullRpm: 3_800 },
      massKg: 18,
      wearPercent: 40,
      turboEngineMultiplier: 0.5,
    },
  },
  {
    id: 'turbo-gt3071',
    slot: 'turbo',
    name: text('Турбокіт Garrett GT3071R (1,0 бар)', 'Garrett GT3071R kit (1.0 bar)'),
    description: text('Середня турбіна: серйозний приріст, підхоплює з 3500.', 'Mid-size turbo: serious gains, comes on from 3500.'),
    priceUah: 115_000,
    unlockLevel: 9,
    effects: {
      turbo: { gainPercent: 65, spoolStartRpm: 3_200, spoolFullRpm: 4_500 },
      massKg: 22,
      wearPercent: 80,
      turboEngineMultiplier: 0.5,
    },
  },
  {
    id: 'turbo-gt3582',
    slot: 'turbo',
    name: text('Турбокіт Garrett GT3582R (1,5 бар)', 'Garrett GT3582R kit (1.5 bar)'),
    description: text('Велика турбіна: яма внизу і стіна тяги вгорі. Потрібна кована поршнева.', 'Big turbo: lag down low, a wall of torque up top. Wants forged internals.'),
    priceUah: 185_000,
    unlockLevel: 14,
    effects: {
      turbo: { gainPercent: 100, spoolStartRpm: 3_900, spoolFullRpm: 5_300 },
      massKg: 26,
      wearPercent: 130,
      turboEngineMultiplier: 0.5,
    },
  },

  { ...stock('ecu'), name: text('Штатна прошивка', 'Stock ECU map') },
  {
    id: 'ecu-chip',
    slot: 'ecu',
    name: text('Чіп-тюнінг', 'ECU remap'),
    description: text('Нові кути запалювання й паливні карти. На турбомоторах — ще й тиск наддуву.', 'New ignition and fuel maps. On turbo engines, more boost too.'),
    priceUah: 4_500,
    unlockLevel: 1,
    effects: { torquePercent: 3, turboEngineMultiplier: 3 },
  },
  {
    id: 'ecu-standalone',
    slot: 'ecu',
    name: text('Програмований блок керування', 'Standalone ECU'),
    description: text('Повний контроль: точне налаштування під усі деталі й вищий обмежувач.', 'Full control: tuned to every part, higher rev limit.'),
    priceUah: 18_000,
    unlockLevel: 3,
    effects: { torquePercent: 6, redlineRpm: 300, turboEngineMultiplier: 2.5 },
  },
];

export const SHOP_PARTS: readonly ShopPart[] = [
  ...SUSPENSION_PARTS,
  ...BODY_PARTS,
  ...EXHAUST_PARTS,
  ...ENGINE_PARTS,
  ...ENGINE_TUNING_PARTS,
];

const partsById = new Map(SHOP_PARTS.map((part) => [part.id, part]));

export function getShopPart(id: string | undefined): ShopPart | undefined {
  return id === undefined ? undefined : partsById.get(id);
}

export function getStockPart(slot: PartSlot): ShopPart {
  return partsById.get(`stock-${slot}`) as ShopPart;
}

export function getSlotParts(slot: PartSlot): ShopPart[] {
  return SHOP_PARTS.filter((part) => part.slot === slot);
}

/**
 * Parts shown as store cards: rim designs are one card each (their sizes are
 * picked separately), so only the smallest size of a design is listed.
 */
export function getStoreCardParts(slot: PartSlot): ShopPart[] {
  const seen = new Set<string>();
  return getSlotParts(slot).filter((part) => {
    if (!part.rimBrand) {
      return true;
    }
    const isNew = !seen.has(part.rimBrand);
    seen.add(part.rimBrand);
    return isNew;
  });
}

export function getPartCategory(slot: PartSlot): PartCategory {
  return partCategories.find((category) => SLOTS_BY_CATEGORY[category].includes(slot)) as PartCategory;
}

export function isStockPart(part: ShopPart): boolean {
  return part.id === `stock-${part.slot}`;
}
