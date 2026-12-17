import Phaser from 'phaser';
import {
  getBackgroundKey,
  preloadBackground,
} from '../../assets/backgrounds';
import { GAME_HEIGHT, GAME_WIDTH } from '../../config/gameConfig';
import { palette } from '../../config/palette';
import { getBundleAssets } from '../../assets/assetBundles';
import { getAssetPreloader } from '../../assets/AssetPreloadScene';
import { getVehiclePartKey, vehiclePartNames } from '../../assets/vehicleAssets';
import {
  getGraphicsQuality,
  setGraphicsQuality,
  type GraphicsQuality,
} from '../../settings/graphicsQuality';
import { getRenderResolution, getRenderResolutionScale } from '../../settings/renderResolution';
import { createGraphicsSettings, type GraphicsSettings } from '../../ui/createGraphicsSettings';
import { createGarageBackButton } from '../GarageScene/components/createGarageBackButton';
import { formatMoney, t, tl } from '../../i18n';
import { typography } from '../../config/typography';
import { getCarStats } from '../../gameobjects/cars/carStats';
import {
  getRimDesignSizes,
  getStoreCardParts,
  isStockPart,
  SLOTS_BY_CATEGORY,
  type PartCategory,
  type ShopPart,
} from '../../gameobjects/parts/partCatalog';
import {
  getInstalledRimAsset,
  getInstalledRimInch,
  getTunedProfile,
} from '../../gameobjects/parts/tunedProfile';
import { addOwnedPart, installPart } from '../../state/carUpgrades';
import { getSelectedCar } from '../../state/selectedCar';
import { spendMoney } from '../../state/wallet';
import { createWalletBadge, WALLET_BADGE_WIDTH } from '../../ui/createWalletBadge';
import { CATEGORY_TAB_HEIGHT, createCategoryTabs } from './components/createCategoryTabs';
import { createPartCarousel, getCarouselHeight, type CarouselGroup } from './components/createPartCarousel';
import { createRimSizeSelector } from './components/createRimSizeSelector';
import { createStoreCarDisplay } from './components/createStoreCarDisplay';
import { openPartDialog } from './components/openPartDialog';
import { SLOT_LABEL } from './components/partStatus';

const BACKGROUND_NAME = 'parts-garage';
/** Part cards are drawn smaller than the rest of the UI to leave room for the car. */
const CARD_SCALE = 0.72;

export class PartsStoreScene extends Phaser.Scene {
  private backgroundKey = '';
  private backgroundImage?: Phaser.GameObjects.Image;
  private backgroundOverlay?: Phaser.GameObjects.Graphics;
  private activeQuality: GraphicsQuality = 'medium';
  private graphicsSettings?: GraphicsSettings;
  private settingsOpen = false;
  private isBackgroundLoading = false;
  private isTransitioning = false;
  private baseBackgroundScale = 1;
  private uiContainer?: Phaser.GameObjects.Container;
  private backButton?: Phaser.GameObjects.Container;
  private incomingBackground?: Phaser.GameObjects.Image;
  private incomingBackgroundKey = '';
  private transitionBackgroundReady = false;
  private transitionAnimationReady = false;
  private category: PartCategory = 'suspension';
  /** Carousel scroll of every category, so switching tabs keeps the place. */
  private readonly scrollByCategory = new Map<PartCategory, number>();
  private walletBadge?: Phaser.GameObjects.Container;
  /** Rims shown on the car before they are bought; a second tap opens the dialog. */
  private previewRims?: ShopPart;
  /** Size (part id) picked for every rim design, so the card keeps it. */
  private readonly rimSizeByDesign = new Map<string, string>();

  constructor() {
    super('PartsStoreScene');
  }

  init(): void {
    this.isBackgroundLoading = false;
    this.isTransitioning = false;
    this.transitionBackgroundReady = false;
    this.transitionAnimationReady = false;
    this.incomingBackground = undefined;
    this.incomingBackgroundKey = '';
  }

  preload(): void {
    this.activeQuality = getGraphicsQuality();
    this.backgroundKey = preloadBackground(this, BACKGROUND_NAME, this.activeQuality);
  }

  create(): void {
    this.applyRenderResolution();
    this.createBackground();
    this.drawStore(this.scale.width, this.scale.height);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    window.addEventListener('resize', this.handleViewportResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
      window.removeEventListener('resize', this.handleViewportResize);
    });
  }

  private handleViewportResize = (): void => {
    this.applyRenderResolution();
  };

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.layoutBackground(gameSize.width, gameSize.height);

    if (!this.isTransitioning) {
      this.drawStore(gameSize.width, gameSize.height);
    }
  }

  private createBackground(): void {
    if (!this.textures.exists(this.backgroundKey)) {
      console.error(`Parts store background failed to load: ${this.backgroundKey}`);
      return;
    }

    this.backgroundImage = this.add.image(0, 0, this.backgroundKey).setDepth(-2);
    this.backgroundOverlay = this.add.graphics().setDepth(-1);
    this.layoutBackground(this.scale.width, this.scale.height);
  }

  private layoutBackground(width: number, height: number): void {
    if (this.backgroundImage) {
      this.backgroundImage
        .setPosition(width / 2, height / 2)
        .setScale(Math.max(
          width / this.backgroundImage.width,
          height / this.backgroundImage.height,
        ));
      this.baseBackgroundScale = this.backgroundImage.scale;
    }

    this.backgroundOverlay?.clear();
    this.backgroundOverlay?.fillStyle(palette.background, 0.3);
    this.backgroundOverlay?.fillRect(0, 0, width, height);
  }

  private drawStore(width: number, height: number): void {
    this.uiContainer?.destroy(true);
    this.uiContainer = this.add.container(0, 0);

    const scale = Math.min(width / GAME_WIDTH, height / GAME_HEIGHT);
    this.backButton = createGarageBackButton(
      this,
      34 * scale,
      34 * scale,
      scale,
      () => this.startGarageTransition(),
    );
    this.uiContainer.add(this.backButton);

    this.graphicsSettings = createGraphicsSettings(
      this,
      width - 34 * scale,
      34 * scale,
      scale,
      (quality) => this.changeBackgroundQuality(quality),
      () => this.applyRenderResolution(),
      () => this.drawStore(this.scale.width, this.scale.height),
      (isOpen) => {
        this.settingsOpen = isOpen;
      },
      this.settingsOpen,
    );
    this.graphicsSettings.container.setDepth(10);
    this.backButton.setDepth(10);
    this.graphicsSettings.setEnabled(!this.isBackgroundLoading);

    const car = getSelectedCar();
    const margin = 20 * scale;
    const walletRight = width - 34 * scale - 24 * scale - 10 * scale;
    this.walletBadge = createWalletBadge(this, walletRight, 34 * scale, scale);
    this.uiContainer.add(this.walletBadge);

    // Title + car summary between the back button and the wallet.
    const titleLeft = 34 * scale + 24 * scale + 14 * scale;
    const profile = getTunedProfile(car);
    const stats = getCarStats(profile);
    this.uiContainer.add(this.add.text(titleLeft, 14 * scale, `${t('storeTitle')} · ${profile.name}`, {
      fontFamily: typography.fontFamily,
      fontStyle: 'bold',
      fontSize: `${Math.round(18 * scale)}px`,
      color: '#f3f5f7',
      stroke: '#101820',
      strokeThickness: 3 * scale,
    }));
    const summary = [
      profile.engineCode,
      `${Math.round(stats.powerHp)} ${t('unitHp')}`,
      `${Math.round(stats.torqueNm)} ${t('unitNm')}`,
      `${Math.round(stats.massKg)} ${t('unitKg')}`,
      stats.zeroToHundredSeconds === undefined
        ? undefined
        : `0–100 ${stats.zeroToHundredSeconds.toFixed(1)} ${t('unitSeconds')}`,
      stats.quarterMileSeconds === undefined
        ? undefined
        : `${t('statQuarterMile')} ${stats.quarterMileSeconds.toFixed(2)} ${t('unitSeconds')}`,
    ].filter(Boolean).join('  ·  ');
    this.uiContainer.add(this.add.text(titleLeft, 38 * scale, summary, {
      fontFamily: typography.fontFamily,
      fontSize: `${Math.round(12 * scale)}px`,
      color: '#cfd6da',
      stroke: '#101820',
      strokeThickness: 3 * scale,
      wordWrap: { width: walletRight - WALLET_BADGE_WIDTH * scale - titleLeft - 10 * scale },
      maxLines: 1,
    }));

    const tabsY = 72 * scale;
    this.uiContainer.add(createCategoryTabs(
      this,
      margin,
      tabsY,
      width - margin * 2,
      scale,
      this.category,
      (category) => {
        this.category = category;
        this.previewRims = undefined;
        this.drawStore(this.scale.width, this.scale.height);
      },
    ));

    // Cards on top, the car stands on the garage floor below them.
    const cardScale = scale * CARD_SCALE;
    const carouselY = tabsY + (CATEGORY_TAB_HEIGHT + 10) * scale;
    const carouselBottom = carouselY + getCarouselHeight(cardScale);
    const previewRims = this.category === 'suspension' ? this.previewRims : undefined;
    this.uiContainer.add(createStoreCarDisplay(this, car, {
      left: margin,
      right: width - margin,
      top: carouselBottom + 4 * scale,
      bottom: height - 12 * scale,
      scale,
      quality: this.activeQuality,
      rimInch: previewRims?.rimInch ?? getInstalledRimInch(car),
      rimAsset: previewRims?.rimAsset ?? getInstalledRimAsset(car),
      isPreview: previewRims !== undefined,
    }));
    const groups: CarouselGroup[] = SLOTS_BY_CATEGORY[this.category].map((slot) => ({
      label: t(SLOT_LABEL[slot]),
      items: getStoreCardParts(slot).map((part) => {
        const card = this.getSelectedRimSize(part) ?? part;
        return { part: card, title: this.getPartTitle(card) };
      }),
    }));
    const category = this.category;
    this.uiContainer.add(createPartCarousel(this, {
      x: 0,
      y: carouselY,
      width,
      scale: cardScale,
      carId: car.id,
      groups,
      scroll: this.scrollByCategory.get(category) ?? 0,
      highlightPartId: previewRims?.id,
      onScroll: (scroll) => this.scrollByCategory.set(category, scroll),
      onTap: (part) => this.openPart(part),
    }));

    if (previewRims?.rimBrand) {
      this.uiContainer.add(createRimSizeSelector(
        this,
        getRimDesignSizes(previewRims.rimBrand),
        previewRims.id,
        scale,
        (size) => {
          this.rimSizeByDesign.set(size.rimBrand as string, size.id);
          this.previewRims = size;
          this.drawStore(this.scale.width, this.scale.height);
        },
      ).setPosition(margin, carouselBottom + 20 * scale));
    }

    this.uiContainer.add(this.graphicsSettings.container);
  }

  /** The size chosen for the rim design of this card (the card itself shows the smallest). */
  private getSelectedRimSize(part: ShopPart): ShopPart | undefined {
    if (!part.rimBrand) {
      return undefined;
    }
    const sizes = getRimDesignSizes(part.rimBrand);
    return sizes.find((size) => size.id === this.rimSizeByDesign.get(part.rimBrand as string));
  }

  /** The stock engine card shows the car's own engine code. */
  private getPartTitle(part: ShopPart): string {
    if (part.slot === 'engine' && isStockPart(part)) {
      return `${tl(part.name)} ${getSelectedCar().profile.engineCode}`;
    }
    return tl(part.name);
  }

  private openPart(part: ShopPart): void {
    if (this.isTransitioning || this.settingsOpen) {
      return;
    }
    // Rims: the first tap shows them on the car, the second opens the details.
    if (part.rimInch && this.previewRims?.id !== part.id) {
      this.previewRims = part;
      if (part.rimBrand) {
        this.rimSizeByDesign.set(part.rimBrand, part.id);
      }
      this.drawStore(this.scale.width, this.scale.height);
      return;
    }
    const car = getSelectedCar();
    openPartDialog(this, {
      car,
      part,
      title: this.getPartTitle(part),
      onBuy: () => {
        if (!spendMoney(part.priceUah)) {
          return;
        }
        addOwnedPart(car.id, part);
        this.previewRims = undefined;
        this.drawStore(this.scale.width, this.scale.height);
        this.showSpent(part.priceUah);
      },
      onInstall: () => {
        installPart(car.id, part);
        this.previewRims = undefined;
        this.drawStore(this.scale.width, this.scale.height);
      },
    });
  }

  /** "−9 000 грн" floating up from the wallet. */
  private showSpent(amountUah: number): void {
    const badge = this.walletBadge;
    if (!badge || amountUah <= 0) {
      return;
    }
    const scale = Math.min(this.scale.width / GAME_WIDTH, this.scale.height / GAME_HEIGHT);
    const text = this.add.text(badge.x - 12 * scale, badge.y + 30 * scale, formatMoney(-amountUah), {
      fontFamily: typography.fontFamily,
      fontStyle: 'bold',
      fontSize: `${Math.round(18 * scale)}px`,
      color: '#ff7a63',
      stroke: '#101820',
      strokeThickness: 4 * scale,
    }).setOrigin(1, 0).setDepth(60);
    this.tweens.add({
      targets: text,
      y: text.y + 28 * scale,
      alpha: 0,
      delay: 500,
      duration: 900,
      ease: 'Cubic.easeIn',
      onComplete: () => text.destroy(),
    });
  }

  private applyRenderResolution(): void {
    const renderScale = getRenderResolutionScale(getRenderResolution());
    const width = Math.max(1, Math.round(window.innerWidth * renderScale));
    const height = Math.max(1, Math.round(window.innerHeight * renderScale));

    if (this.scale.width !== width || this.scale.height !== height) {
      this.scale.resize(width, height);
    }

    this.game.canvas.style.width = '100%';
    this.game.canvas.style.height = '100%';
  }

  private startGarageTransition(): void {
    if (this.isTransitioning || this.isBackgroundLoading || !this.backButton || !this.backgroundImage) {
      return;
    }

    this.isTransitioning = true;
    this.transitionBackgroundReady = false;
    this.transitionAnimationReady = false;
    this.backButton.disableInteractive();
    this.graphicsSettings?.setEnabled(false);

    const quality = this.activeQuality;
    this.incomingBackgroundKey = getBackgroundKey('sunny-garage', quality);

    this.tweens.add({
      targets: this.backButton,
      alpha: 0,
      scale: 1.3,
      duration: 180,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.time.delayedCall(150, () => {
          this.transitionAnimationReady = true;
          this.tryStartGarageBackgroundTransition();
        });
      },
    });

    // Normally already loaded (see AssetPreloadScene); this only waits if it is not.
    void getAssetPreloader(this).loadScene('GarageScene').then(() => {
      if (!this.isTransitioning) {
        return;
      }
      if (!this.textures.exists(this.incomingBackgroundKey)) {
        console.error(`Garage background failed to load: ${this.incomingBackgroundKey}`);
        this.cancelTransition();
        return;
      }
      this.transitionBackgroundReady = true;
      this.tryStartGarageBackgroundTransition();
    });
  }

  private tryStartGarageBackgroundTransition(): void {
    if (!this.isTransitioning || !this.transitionAnimationReady || !this.transitionBackgroundReady) {
      return;
    }

    this.incomingBackground = this.add.image(
      this.scale.width / 2,
      this.scale.height / 2,
      this.incomingBackgroundKey,
    )
      .setDepth(-2)
      // at its normal size: the garage then slowly zooms in from here
      .setScale(this.baseBackgroundScale)
      .setAlpha(0);
    // The garage background arrives sharp and undimmed; the garage then fades
    // its own dim + blur in, so this scene's dim fades out with the crossfade.
    if (this.backgroundOverlay) {
      this.tweens.add({ targets: this.backgroundOverlay, alpha: 0, duration: 240, ease: 'Cubic.easeInOut' });
    }

    // The old background zooms away while the garage fades in at normal size.
    this.tweens.add({
      targets: this.backgroundImage,
      alpha: 0,
      scale: this.baseBackgroundScale * 1.18,
      duration: 240,
      ease: 'Cubic.easeInOut',
    });
    this.tweens.add({
      targets: this.incomingBackground,
      alpha: 1,
      duration: 240,
      ease: 'Cubic.easeInOut',
      // The garage takes over and slowly zooms in, together with its dim + blur.
      onComplete: () => this.scene.start('GarageScene', { backgroundZoom: 1 }),
    });
  }

  private cancelTransition(): void {
    this.isTransitioning = false;
    if (this.backButton) {
      this.tweens.killTweensOf(this.backButton);
    }
    this.backButton?.setAlpha(1).setScale(1).setInteractive();
    this.graphicsSettings?.setEnabled(true);
  }

  private changeBackgroundQuality(quality: GraphicsQuality): void {
    const key = getBackgroundKey(BACKGROUND_NAME, quality);
    this.isBackgroundLoading = true;
    this.graphicsSettings?.setEnabled(false);
    void getAssetPreloader(this).loadAssets(getBundleAssets('partsStore', quality)).then(({ failed }) => {
      if (!this.sys.isActive()) {
        return;
      }
      if (failed.length === 0) {
        this.isBackgroundLoading = false;
        this.applyBackground(key, quality);
        return;
      }
      this.isBackgroundLoading = false;
      console.error(`Parts store assets failed to load (${quality}): ${failed.join(', ')}`);
      setGraphicsQuality(this.activeQuality);
      this.graphicsSettings?.qualitySelector.refresh();
      this.graphicsSettings?.setEnabled(true);
    });
  }

  private applyBackground(key: string, quality: GraphicsQuality): void {
    const previousKey = this.backgroundKey;
    const previousQuality = this.activeQuality;
    this.backgroundImage?.setTexture(key);
    this.backgroundKey = key;
    this.activeQuality = quality;

    if (previousKey && previousKey !== key && this.textures.exists(previousKey)) {
      this.textures.remove(previousKey);
    }
    this.graphicsSettings?.qualitySelector.refresh();
    this.graphicsSettings?.setEnabled(true);
    this.layoutBackground(this.scale.width, this.scale.height);
    this.drawStore(this.scale.width, this.scale.height);
    if (previousQuality !== quality) {
      vehiclePartNames.forEach((name) => {
        const oldPartKey = getVehiclePartKey(name, previousQuality);
        if (this.textures.exists(oldPartKey)) {
          this.textures.remove(oldPartKey);
        }
      });
    }
  }
}
