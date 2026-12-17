# AGENTS.md — інструкція для ШІ-агентів

Прочитай повністю перед будь-якими змінами. Тут зібрано те, що **реально є** в
проєкті. Якщо чогось тут немає — перевір у коді, а не вигадуй. Не посилайся на
файли, функції, ассети чи npm-скрипти, яких не бачив у репозиторії.

## 1. Що це за проєкт

**Drag Racing 2D** — 2D мобільна гра-драг-рейсинг (вид збоку) на **Phaser 3 +
TypeScript + Vite**, загорнута в **Capacitor 7** для Android (APK).
Тематика: українські/радянські машини (Daewoo Lanos, Москвич-412, ЗАЗ Таврія).
Основна мова спілкування з власником — українська. Мови гри: `uk`, `en`.

- appId: `com.muzishutka7.dragracing2d`, appName: `Drag Racing 2D`
- Цільова платформа — телефон в альбомній орієнтації (тач), але все працює і в
  браузері (клавіатура).

## 2. Команди

```bash
npm run dev           # Vite dev-сервер
npm run build         # tsc (strict, noEmit) + vite build → dist/   ← ОСНОВНА ПЕРЕВІРКА
npm run preview
npm run android:sync  # build + cap sync android
npm run android:open  # відкрити Android Studio
npm run android:apk   # scripts/build-android-apk.mjs (див. розділ 11)
```

- Тестів, ESLint, Prettier **немає**. Валідація змін = `npm run build` без помилок
  (TS strict, `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly` —
  тобто **без `enum`, `namespace`, parameter properties** у конструкторах).
- Попередження Vite про чанк > 500 kB — нормальне (Phaser), не «виправляй» його.
- Не запускай `npm run android:apk` без прямого прохання: він інкрементує версію
  і створює реліз.

## 3. Структура

```
src/
  main.ts                    створює Phaser.Game; глушить AudioContext при visibilitychange
  config/gameConfig.ts       GAME_WIDTH=960, GAME_HEIGHT=540, список сцен, fps, activePointers=4
  config/palette.ts          усі кольори (number 0xRRGGBB) + toCssColor()
  config/typography.ts       стилі тексту (fontSize при scale=1)
  assets/
    AssetPreloadScene.ts     ЄДИНИЙ спільний лоадер (невидима сцена, живе всю гру)
    assetBundles.ts          які ассети потрібні кожній сцені (bundle на сцену)
    backgrounds.ts / raceAssets.ts / vehicleAssets.ts   ключі й URL ассетів
  audio/
    engineSoundBank.ts       ключі/URL записів двигуна, таблиці rpm-петель
    sampledEngineSound.ts    двигун із записів (Web Audio, кросфейд петель, відсічка)
    raceAudio.ts             звуки гонки (двигун + синтезовані шини/вітер/сигнали)
    garageEngineSound.ts     старт-стоп двигуна в гаражі
    musicPlayer.ts           фонова музика через <audio> (стрімінг, не Web Audio)
  gameobjects/cars/
    carProfiles.ts           ФІЗИЧНІ профілі авто (CarEngineProfile) — реальні заводські дані
    carVisuals.ts            ВІЗУАЛЬНІ профілі (мм-координати осей, шари)
    carCatalog.ts            playableCars = profile + visual; getCarById()
    carStats.ts              характеристики для гаража (симуляція реальною фізикою)
    createCarModel.ts        збирає авто з шарів-картинок у Container (в мм); опція rimInch
  gameobjects/parts/
    partCatalog.ts           КАТАЛОГ МАГАЗИНУ: категорії, слоти, усі деталі (ціни, рівні, ефекти)
    engineCatalog.ts         двигуни для свапу (реальні заводські дані) + buildTorqueCurve()
    tunedProfile.ts          getTunedProfile(car, preview?) = профіль авто з усіма встановленими деталями
  gameobjects/race/
    raceEngine.ts            фізика (RaceEngine), фіксований крок 1/240 с
    raceSession.ts           фази гонки (RaceSession)
    raceRewards.ts           гроші та XP за заїзд
    createRaceControls/Hud/SpeedLcd/TireEffects/TireWarmupGauge.ts   UI гонки
  scenes/
    BootScene.ts             запускає AssetPreloadScene + IntroScene
    IntroScene/              титул, прогрев усіх ассетів, кнопка «ГОНКА!»
    GarageScene/             вибір авто, характеристики, ремонт, кнопки магазину/гонки
      components/            create*.ts — компоненти гаража
    PartsStoreScene/         магазин тюнінгу: вкладки категорій + горизонтальна карусель деталей + модалка
      components/            createCategoryTabs, createPartCarousel, createPartCard, openPartDialog,
                             createPartIcon (намальовані іконки-заглушки), partStatus,
                             createStoreCarDisplay (авто над каруселлю; прев'ю дисків)
    RaceScene/RaceScene.ts   гонка (найбільший файл, ~800 рядків)
  settings/                  graphicsQuality, renderResolution, frameRate, soundVolume
  state/                     selectedCar, partHealth, engineHealth, wallet, playerLevel, carUpgrades,
                             storage (readStored/writeStored — єдина точка збереження прогресу)
  ui/                        спільні UI-компоненти (налаштування, сегментовані перемикачі, текст, іконки)
  i18n/index.ts + locales/{uk,en}.json
public/                      ГОТОВІ ассети гри (webp/ogg/m4a) — те, що вантажить гра
assets-source/               ОРИГІНАЛИ (png/svg/mp3/m4a) — гра їх НЕ вантажить
scripts/                     пайплайни генерації ассетів + збірка APK
android/                     Capacitor Android-проєкт (комітиться)
releases/                    зібрані APK (в .gitignore)
dist/                        результат build (в .gitignore)
```

## 4. Потік сцен

`BootScene` → `launch(AssetPreloadScene)` + `start(IntroScene)` →
`GarageScene` ⇄ `PartsStoreScene`, `GarageScene` ⇄ `RaceScene`.

- Ключі сцен — рядки, що дорівнюють імені класу (`'GarageScene'`, `'RaceScene'`…).
- Нову сцену треба: додати в `gameConfig.scene`, додати bundle у
  `assetBundles.ts` (`assetBundleNames`, `sceneAssetBundles`, `getBundleAssets`).
- Перехід на сцену робити через `startSceneWhenReady(this, 'SceneKey', data?)`
  (чекає завантаження bundle, щоб сцена не відкрилась на чорному екрані).
- Переходи Intro→Garage і Garage⇄Store мають кастомні анімації
  (`isTransitioning`, `*BackgroundReady`, `try...Transition`, `cancel...`). Дотримуйся
  цього ж патерну, не ламай прапорці.
- Музика стартує в `GarageScene.create()` (`startMusic()` — ідемпотентна).

## 5. Ассети — найважливіші правила

**Три якості графіки:** `low | medium | high` (`settings/graphicsQuality.ts`,
за замовчуванням `medium`). Кожна картинка існує в 3 варіантах:

| Тип | Шлях у public | Ключ текстури |
|---|---|---|
| Фон | `backgrounds/<q>/<name>.webp` | `background-<name>-<q>` |
| UI гонки | `race-assets/<q>/<name>.webp` | `race-<name>-<q>` |
| Кузов авто | `vehicles/cars/<car>/<q>/body-paint.webp`, `body-details.webp` | `vehicle-<car>-body-paint-<q>` |
| Деталі | `vehicles/parts/<wheels\|brakes\|suspension>/<q>/<part>.webp` | `vehicle-<part>-<q>` |
| Звук двигуна | `audio/engine/<key>.ogg` + `.m4a` | `engine-start-stop` / `engine-idle-loop` / `engine-rpm-loops` |
| Музика | `audio/music/<name>.ogg` + `.m4a` | не через Phaser (HTMLAudioElement) |

- URL завжди будуй через `import.meta.env.BASE_URL` і готові функції
  `get*Key()/get*Url()`. Ніколи не хардкодь шляхи/ключі.
- Існуючі імена: фони `sunset-drift`(intro), `sunny-garage`(garage),
  `parts-garage`(store), `race-panorama`(race); race-assets `dashboard-gauges`,
  `gauge-needle`. Деталі — див. `VEHICLE_PART_PATHS` у `vehicleAssets.ts`.
- Пікселів на мм для авто: low 0.16, medium 0.27, high 0.4 (`VEHICLE_PIXELS_PER_MM`).
- Звуки — завжди пара OGG + M4A (Safari/iOS не грає OGG).
- **Завантаження:** усе йде через `getAssetPreloader(scene).loadAssets()/loadScene()`.
  Intro прогріває **всі** bundle одразу (`getAllAssets`), кнопка «ГОНКА!» — це
  прогрес-бар. Функції `preloadBackground/preloadRaceAssets/preloadVehicleAssets`
  у `preload()` сцен — лише запасний варіант, якщо ассет ще не в кеші.
- Зміна якості на льоту: сцена вантажить новий bundle, при успіху міняє текстури
  (`applyQuality`/`applyBackground`) і **видаляє старі текстури**; при помилці —
  відкочує `setGraphicsQuality(activeQuality)`. Повтори цей патерн у нових сценах.
- Додаючи нову деталь/авто/фон — онови: таблицю шляхів (`VEHICLE_PART_PATHS` /
  `backgroundNames` / `raceAssetNames`), поклади 3 webp у `public/...`, а оригінал —
  в `assets-source/...` (та сама структура папок).

## 6. Автомобілі

Авто = `CarDefinition { id, profile: CarEngineProfile, visual: CarVisualProfile }`
у `carCatalog.ts → playableCars`. Перше авто — `DEFAULT_CAR`.

| id | Назва | Привід | Visual |
|---|---|---|---|
| `daewoo-lanos-15-a15sms` | Daewoo Lanos 1.5 8V (константа `STARTER_COUPE_PROFILE`) | FWD, 5 ст. | `LANOS_VISUAL` |
| `moskvich-412-uzam-412` | Moskvich 412 | RWD, 4 ст. | `MOSKVICH_412_VISUAL` |
| `zaz-1102-tavria-memz-245` | ZAZ Tavria 1.1 | FWD, 5 ст. | `TAVRIA_VISUAL` |

Як додати нове авто:
1. Профіль у `carProfiles.ts` з `satisfies CarEngineProfile`, **на основі реальних
   заводських даних** (потужність/момент/оберти, маса = споряджена + 75 кг водія,
   передатні числа, головна пара, Cd×A, розмір шин → радіус колеса). Залишай
   коментар із джерелом даних, як у наявних профілях. Криву моменту — точками
   від idle до redline, пік має збігатися з `peakTorqueNm`.
2. Картинку збоку (прозорий PNG, перед праворуч) → `assets-source/vehicles/cars/<car>/side.png`,
   конфіг `scripts/vehicle-art/cars/<car>.json`, запуск `build-car-layers.py`
   (дає body-paint/body-details + meta.json з мм-координатами осей), потім
   ресайз у 3 якості → webp q90 у `public/vehicles/cars/<car>/<q>/`.
3. Шляхи в `VEHICLE_PART_PATHS`, visual у `carVisuals.ts` (осі з meta.json,
   `wheelScale = радіус_шини_мм / 333`), запис у `playableCars`.
- `body-paint` — сірий шар, фарбується `setTint(paintColor)`; `body-details` — без тонування.
- Колеса/гальма/підвіска — **спільні** для всіх авто (13" сток), масштабуються `wheelScale`.
  Куплені диски змінюють шар обода, а діаметр масштабує лише його (`rimInch / 13`) у тій самій шині.
- Гальма/супорти при цьому **не** масштабуються. Арт шини має фіксований отвір під 13" обід,
  тож для більших дисків `createCarModel.ts` (`getOpenedTireKey`) робить кешовану canvas-копію
  текстури шини (`<ключ>-open-<дюйми>`) з отвором `181 мм × rimInch/13`: інакше крізь прозорі
  проміжки між спицями проступає внутрішній чорний контур шини. Радіус 181 мм = початок суцільного
  бочонка обода в арті; міняєш арт обода (`generate-aftermarket-rims.py`, `RADIUS`, кільця) — перевір це число.
- Крізь верхню частину отвору колеса видно чорну підкладку арки (`#090b0d`), яку
  `createCarModel.ts` малює окремо для кожної осі як верхній сегмент кола, обрізаний
  на 55 мм нижче центра колеса без окремої лінії зрізу. Шар лежить позаду підвіски.
- Каталог дисків: кожен дизайн (`RIM_DESIGNS` у `partCatalog.ts`) продається в 4 розмірах —
  штатний 13" + 1…4 дюйми (14–17"); `ShopPart.rimBrand` = дизайн, id = `<дизайн>-<дюйми>`, назва без дюймів (розмір показують чипи)
  (старі id збережень лишаються чинними). Ціна/маса ростуть з розміром. У магазині дизайн —
  одна картка (`getStoreCardParts`), розмір обирається рядком чипів `createRimSizeSelector`
  після першого тапу по картці. Усі авто зараз мають штатні 13"; для іншого штатного розміру
  `STOCK_RIM_INCH` довелося б зробити полем авто.
- Каталог дисків використовує окремий оригінальний арт на кожну модель (`ShopPart.rimAsset`).
  Генератор `generate-aftermarket-rims.py` дає SVG-майстри; у `assets-source/.../wheels`
  зберігаються також PNG-майстри, а гра завантажує WebP low/medium/high із `public/...`.
- `REFERENCE_CAR_LENGTH_MM = 4237` (Lanos): усі авто в одному мм-масштабі.
- Звук двигуна поки **один спільний** для всіх авто.

## 7. Фізика й гонка

- `RaceEngine` — поздовжня модель: двигун → зчеплення → КПП → ведучі колеса →
  тертя шини → кузов. Пробуксовка виникає природно. Фіксований крок 1/240 с
  (не залежить від FPS). Передача `0` = нейтраль.
- Максимальні швидкості передач **не задаються вручну** — рахуються з передатних
  чисел, головної пари, радіуса колеса і redline (`getGearMaxSpeedKph`).
- Прогрів шин 0..100 → множник зчеплення (`warmupGripCurve`); у кінці burnout
  фіксується `lockTireWarmup()`.
- Знос двигуна: відсічка й перекрут → `engineHealth` ↓ → `powerFactor`
  (мінімум `minPowerFactor`). Зберігається в localStorage, `reset()` його не скидає.
- Фази `RaceSession`: `choose-distance` (402/804 м) → `burnout` (відлік 10 с після
  першого натискання) → `staging` (3 жовті вогні) → `racing` → `finished`.
  Таймер стартує після rollout 0.3 м; реакція рахується окремо.
- `carStats.ts` рахує 0–100 і 402 м **запуском справжньої фізики** (перебирає кілька
  обертів старту й бере найкращий) — будь-яка зміна фізики/профілю автоматично
  відображається в гаражі й магазині. Не дублюй формули.
- **Гонка й гараж завжди беруть `getTunedProfile(car)`, а не `car.profile`** (інакше
  куплені деталі не працюватимуть). `RaceScene.init()` щоразу перебудовує `RaceEngine`.
- `stability` (0..100) у профілі поки **лише показується** — фізика його не використовує
  (заготовка під амортизацію й нерівності дороги).
- Керування: тач-педалі газ/гальмо + кнопки ▲/▼ передач; клавіатура W/↑ газ,
  S/↓ гальмо, E вгору, Q вниз, `1`/`2` дистанція, `R`/Enter — ще раз.

## 8. Магазин, гроші, рівні

- Гроші — `state/wallet.ts` (гривні, старт `STARTING_MONEY_UAH = 20_000`):
  `getMoney/spendMoney/earnMoney/canAfford/onMoneyChange`. Показ — `createWalletBadge`
  (гроші + рівень + смужка XP; сам оновлюється) у гаражі та магазині.
- Рівень — `state/playerLevel.ts` (XP → рівень, макс. 30). Деталі/двигуни мають
  `unlockLevel`; закриті показуються з замочком і «РІВ. N».
- Дохід: `raceRewards.ts` (база за дистанцію + за швидкість на фініші + бонус за реакцію),
  виплачується в `RaceScene.payReward()` один раз за заїзд. Витрати: покупка деталей і
  **платний ремонт** (`getRepairCostUah` у `partHealth.ts`).
- Деталі куплені **для конкретного авто**: `state/carUpgrades.ts` (`owned` + `installed`
  по слотах; відсутній слот = штатна деталь `stock-<slot>`). Встановлення купленої — безкоштовне.
- Каталог: 5 категорій → слоти (`SLOTS_BY_CATEGORY`) → деталі. Ефекти деталі — `PartEffects`
  (маса, обертова маса коліс, момент по всьому діапазону / низи / верхи, redline, інерція
  двигуна, зчеплення, стійкість, Cd·A, знос, турбо). `turboEngineMultiplier` — наскільки
  сильніше/слабше деталь діє на заводський турбомотор. Застосовує все `applyParts()`.
- Свап двигуна: `SwapEngine` (реальні дані донора, маса двигуна, ціна, рівень). Маса авто
  = маса − `engineMassKg` штатного + маса нового. Кожен двигун зношується окремо:
  `getEngineWearId(carId)` (для штатного = carId, тож старі збереження не ламаються).
- У магазині над каруселлю видно авто. Тап по картці дисків (`rimInch`) спершу лише
  показує їх на авто (`previewRims`, картка підсвічується), другий тап відкриває модалку.
- Шини: `tire` (склад гуми, крива прогріву) + розмір від дисків (`TIRE_SIZE_BY_RIM`).
- Додаючи деталь: запис у `partCatalog.ts` (назва/опис `{ uk, en }` прямо в каталозі через
  `tl()`), реалістична ціна в грн, `unlockLevel`. PNG-картинка — опційно: поле `icon` +
  файл `public/parts/icons/<icon>.png` (вантажиться bundle `partsStore`); без неї малюється
  іконка слота з `createPartIcon.ts`.
- Гроші/рівень/апгрейди зараз у localStorage через `state/storage.ts`; при переході на БД
  міняти треба саме його.

## 9. Стан, налаштування, i18n

- Усе збереження — `localStorage` з префіксом `drag-racing.` у try/catch,
  з in-memory кешем і перевіркою `typeof window`. Копіюй цей патерн
  (див. `settings/*.ts`, `state/*.ts`). Ключі: `locale`, `graphics-quality`,
  `render-resolution`, `frame-rate`, `sound-volume` (ефекти), `music-volume`,
  `selected-car`, `<part>-health.<carId>` (двигун-свап: `engine-health.<carId>.<partId>`),
  `money`, `xp`, `upgrades.<carId>` (JSON).
- Частини, що зношуються: `engine | suspension | body` (`state/partHealth.ts`).
  Реально в гонці зношується лише двигун; підвіска/кузов поки тільки
  показуються й ремонтуються в гаражі (ремонт платний, `getRepairCostUah`).
- Render resolution = масштаб канвасу (0.5/0.75/1 × devicePixelRatio лише на
  нативній платформі). FPS (30/60/120) застосовується **після перезапуску**.
- Гучність: канали `effects` і `music` (`off/low/half/full`), підписка
  `onChannelVolumeChange`.
- **Будь-який текст для гравця** — через `t('key')` / `createUiText()`. Новий ключ
  додавай **в обидва** `uk.json` і `en.json` (тип `MessageKey` береться з `en.json`,
  `satisfies` зламає build, якщо в `uk` ключа бракує). Тексти UI — переважно ВЕЛИКИМИ.
  Виняток — дані каталогу деталей: `LocalizedText { uk, en }` + `tl()`. Гроші форматуй
  лише `formatMoney()`.
- Зміна мови/налаштувань перемальовує UI сцени (`draw*()` знищує й створює `uiContainer`).

## 10. Код-стиль і патерни (дотримуйся)

- TypeScript strict, ES-модулі, `import type` для типів (`verbatimModuleSyntax`).
- Відступ 2 пробіли, одинарні лапки, крапки з комою, trailing commas.
- Числа з розділювачем: `6_000`. Константи — `UPPER_SNAKE_CASE` угорі файлу з
  JSDoc-коментарем одиниць (мм, км/год, с, Нм…).
- Списки варіантів: `export const xs = [...] as const; type X = (typeof xs)[number]`.
- UI-компоненти — функції `createXxx(scene, x, y, scale, ...)`, що повертають
  `Container` або об'єкт `{ container, update/refresh/setEnabled/destroy }`.
  Класи — лише для сцен, `RaceEngine`, `RaceSession`, аудіо.
- Верстка в «layout-пікселях» 960×540: `scale = Math.min(width / GAME_WIDTH, height / GAME_HEIGHT)`,
  усі розміри множаться на `scale`. Сцени слухають `Scale.Events.RESIZE` і
  `window.resize`, і перемальовуються.
- Кольори — лише з `palette` (або локальні константи файлу), шрифти — з `typography`.
- Прибирання: у `events.once(SHUTDOWN, ...)` знімати слухачі, `destroy()` аудіо/HUD.
- Коментарі англійською, короткі, пояснюють «чому». Ідентифікатори англійською.
- Помилки ассетів — `console.error(...)` і гра продовжує працювати (без throw).

## 11. Android / релізи

- Версія APK — `android/app/version.properties` (`VERSION_CODE`, `VERSION_NAME`),
  `build.gradle` читає її звідти.
- `npm run android:apk`: +1 до patch і code → `android:sync` → `gradlew assembleDebug`
  → копія в `releases/drag_X_Y_Z.apk` → відкриває папку (macOS `open`). При помилці
  версія відкочується. JAVA_HOME береться з Android Studio (`/Applications/Android Studio.app/...`).
- Після змін у вебчастині для Android потрібен `npm run android:sync`.

## 12. Скрипти генерації ассетів (запускати лише за потреби)

- `scripts/vehicle-art/build-car-layers.py` — розбиття фото авто на шари (numpy, opencv, Pillow).
- `scripts/vehicle-art/generate-wheel-svg.py`, `generate-aftermarket-rims.py`,
  `generate-brakes-svg.py` — SVG коліс/гальм у мм; генератор гальм масштабує передній диск,
  задній барабан і передній супорт до 80% оригінального розміру та використовує світліші
  металеві відтінки для контрасту: диск `#858d92` / ступиця `#51595e`, барабан `#7d858a`,
  супорт `#424a4f`. У `createCarModel.ts` чорна підкладка арки закінчується вище нижньої
  частини колеса; фон гаража видно нижче цієї межі.
- Рендер SVG → PNG для дисків/світла: ImageMagick (`magick`) НЕ підтримує градієнти з
  прозорістю — використовуй headless Chrome (`--headless=new --default-background-color=00000000
  --screenshot`, SVG в `<img>`); потім `magick` Lanczos → webp q90 (`alpha-quality=100`).
  Розміри webp: обід 390 мм × 0.16/0.27/0.4 px/мм (63/106/156), світло 668 мм (108/181/268).
  Блікових смужок (дуг/кілець) на дисках і в `wheel-light-stock` немає — не додавай, вони
  проступають крізь спиці й обертаються разом із колесом.
- `scripts/vehicle-art/render-vehicle-assets.cjs` — SVG → PNG (потрібен Playwright, не в залежностях).
- `scripts/audio/build-engine-sounds.py` — нарізка записів двигуна (numpy, scipy, ffmpeg);
  друкує таблицю петель для `ENGINE_RPM_LOOPS` у `engineSoundBank.ts`.
- Конвертацію PNG → WebP (q90) у 3 якості робили вручну — окремого скрипта немає.

## 13. Чого НЕ робити

- Не додавати залежності/фреймворки (React, тести, лінтери) без прохання.
- Не вантажити ассети через `this.load` в обхід `AssetPreloadScene` для нових фіч.
- Не класти робочі ассети в `assets-source/` і оригінали в `public/`.
- Не хардкодити тексти, кольори, шляхи, ключі текстур.
- Не вигадувати характеристики авто — тільки реальні дані з коментарем-джерелом.
- Не редагувати `dist/`, `releases/`, `android/app/src/main/assets/public` (генеруються).
- Не чіпати `android/app/version.properties` вручну без потреби.
- Не міняти ключі localStorage (зламаються збереження гравців).
- `palette.sportsCoupe/deliveryVan/...` — залишки старого векторного авто; не
  орієнтуйся на них як на актуальну графіку.

## 14. Поточний стан / що ще не зроблено

- Магазин працює (5 категорій, гроші, рівні), але іконки деталей — намальовані заглушки
  (власник замінить на PNG). Візуально на авто змінюються лише диски.
- Баланс цін/нагород/XP — перший прохід, налаштовується константами в `partCatalog.ts`,
  `engineCatalog.ts`, `raceRewards.ts`, `playerLevel.ts`, `partHealth.ts`.
- Звук двигуна не залежить від встановленого двигуна.
- Суперника в гонці немає — заїзд на час.
- Один набір звуків двигуна на всі авто.
- Знос підвіски/кузова не реалізований.

Після суттєвих змін в архітектурі — онови цей файл.
