import {GAME_CONFIG} from '../config/gameConfig';
import {
  BACKGROUND_THEME_BY_ID,
  COOKIE_STYLE_BY_ID,
  type AnimationIntensity,
  type AppearancePreviewState,
  type BackgroundThemeId,
  type BakeryLogoId,
  type BakeryThemeId,
  type CookieStyleId,
  type FactoryUpgradeTrackId,
  type GoldenCookieEffectType,
} from '../data';
import {
  AchievementSystem,
  AudioSystem,
  BakeryIdentitySystem,
  BrainrotDialogueSystem,
  ClickSystem,
  EconomySystem,
  FactoryProductionSystem,
  FinanceSystem,
  GoldenCookieSystem,
  IdleSystem,
  InputSystem,
  NewsSystem,
  PersistenceSystem,
  PrestigeSystem,
  type BuyQuantityMode,
  type StorageAdapter,
} from '../systems';
import {EventBus} from './eventBus';
import {GameStore} from './gameStore';
import type {GameSystem} from './system';

export interface GameKernelOptions {
  storage?: StorageAdapter | null;
}

export class GameKernel {
  readonly events = new EventBus();
  readonly store = new GameStore();

  readonly persistence: PersistenceSystem;
  readonly input: InputSystem;
  readonly click: ClickSystem;
  readonly economy: EconomySystem;
  readonly idle: IdleSystem;
  readonly goldenCookie: GoldenCookieSystem;
  readonly achievements: AchievementSystem;
  readonly prestige: PrestigeSystem;
  readonly bakeryIdentity: BakeryIdentitySystem;
  readonly finance: FinanceSystem;
  readonly factories: FactoryProductionSystem;
  readonly news: NewsSystem;
  readonly dialogue: BrainrotDialogueSystem;
  readonly audio: AudioSystem;

  private readonly systems: GameSystem[];
  private initialized = false;

  constructor(options: GameKernelOptions = {}) {
    this.persistence = new PersistenceSystem(
      this.store,
      this.events,
      options.storage,
    );
    this.input = new InputSystem(this.store, this.events);
    this.click = new ClickSystem(this.store, this.events);
    this.economy = new EconomySystem(this.store, this.events);
    this.idle = new IdleSystem(this.store, this.events);
    this.goldenCookie = new GoldenCookieSystem(this.store, this.events);
    this.achievements = new AchievementSystem(this.store, this.events);
    this.prestige = new PrestigeSystem(this.store, this.events);
    this.bakeryIdentity = new BakeryIdentitySystem(this.store, this.events);
    this.finance = new FinanceSystem(this.store, this.events);
    this.factories = new FactoryProductionSystem(this.store, this.events);
    this.news = new NewsSystem(this.store, this.events);
    this.dialogue = new BrainrotDialogueSystem(this.store, this.events);
    this.audio = new AudioSystem(this.store, this.events);

    this.systems = [
      this.persistence,
      this.input,
      this.click,
      this.economy,
      this.idle,
      this.goldenCookie,
      this.achievements,
      this.prestige,
      this.bakeryIdentity,
      this.finance,
      this.factories,
      this.news,
      this.dialogue,
      this.audio,
    ];
  }

  init(): void {
    if (this.initialized) return;
    this.initialized = true;
    for (const system of this.systems) {
      system.init();
    }
  }

  update(rawDeltaSeconds: number): void {
    if (!this.initialized) return;
    const dt = Math.min(rawDeltaSeconds, GAME_CONFIG.loop.maxDeltaSeconds);
    for (const system of this.systems) {
      system.update?.(dt);
    }
  }

  triggerTap(
    screenX: number,
    screenY: number,
    localX?: number,
    localY?: number,
    worldPoint?: {x: number; y: number; z: number},
  ): void {
    this.input.dispatchCookieTap(screenX, screenY, localX, localY, worldPoint);
  }

  purchaseBuilding(buildingId: string, mode: BuyQuantityMode = 1): boolean {
    return this.economy.purchaseBuilding(buildingId, mode);
  }

  purchaseUpgrade(upgradeId: string): boolean {
    return this.economy.purchaseUpgrade(upgradeId);
  }

  claimGoldenCookie(forcedEffect?: GoldenCookieEffectType): boolean {
    return this.goldenCookie.claim(forcedEffect);
  }

  ascend(): boolean {
    return this.prestige.ascend();
  }

  foundBakeryHQ(
    name: string,
    logoId: BakeryLogoId,
    themeId: BakeryThemeId,
  ): boolean {
    return this.bakeryIdentity.foundHQ(name, logoId, themeId);
  }

  updateBakeryBrand(patch: {
    name?: string;
    logoId?: BakeryLogoId;
    themeId?: BakeryThemeId;
  }): boolean {
    return this.bakeryIdentity.updateBrand(patch);
  }

  purchaseHQUpgrade(upgradeId: string): boolean {
    return this.finance.purchaseHQUpgrade(upgradeId);
  }

  purchaseFactory(blueprintId: string): boolean {
    return this.factories.purchaseFactory(blueprintId);
  }

  repairFactory(
    factoryId: string,
    kind: 'machinery' | 'maintenance',
  ): boolean {
    return this.factories.repairFactory(factoryId, kind);
  }

  upgradeFactoryTrack(
    factoryId: string,
    trackId: FactoryUpgradeTrackId,
  ): boolean {
    return this.factories.upgradeFactoryTrack(factoryId, trackId);
  }

  hireFactoryManager(factoryId: string): boolean {
    return this.factories.hireFactoryManager(factoryId);
  }

  toggleFactoryAutoMaintain(factoryId: string): boolean {
    return this.factories.toggleFactoryAutoMaintain(factoryId);
  }

  markNewsRead(): void {
    this.news.markAllRead();
  }

  dismissOfflineReport(): void {
    this.store.setOfflineReport(null);
  }

  saveNow(): void {
    this.persistence.saveNow();
  }

  toggleMute(): void {
    const current = this.store.getState().settings.muted;
    const next = this.store.updateSettings({muted: !current});
    this.events.emit('settings:changed', next);
  }

  toggleHaptics(): void {
    const current = this.store.getState().settings.hapticsEnabled;
    const next = this.store.updateSettings({hapticsEnabled: !current});
    this.events.emit('settings:changed', next);
  }

  setAnimationIntensity(intensity: AnimationIntensity): void {
    const current = this.store.getState().settings.animationIntensity;
    if (current === intensity) return;
    const next = this.store.updateSettings({animationIntensity: intensity});
    this.events.emit('settings:changed', next);
  }

  toggleNewsTicker(): void {
    const current = this.store.getState().settings.newsTickerEnabled;
    const next = this.store.updateSettings({newsTickerEnabled: !current});
    this.events.emit('settings:changed', next);
  }

  unlockCookieStyle(
    id: CookieStyleId,
    currency: 'cookies' | 'cash',
  ): boolean {
    const def = COOKIE_STYLE_BY_ID[id];
    if (!def) return false;
    const state = this.store.getState();
    if (state.customization.unlockedCookieStyleIds.includes(id)) {
      return this.equipCookieStyle(id);
    }

    if (currency === 'cash') {
      if (!state.empire.hqUnlocked || def.cashCost === undefined) return false;
      if (state.empire.finance.cash < def.cashCost) return false;
      this.store.unlockCookieStyle(id, 'cash', def.cashCost);
      this.events.emit('appearance:unlocked', {
        kind: 'cookie',
        id,
        currency: 'cash',
        cost: def.cashCost,
      });
    } else {
      if (state.cookies < def.cookieCost) return false;
      this.store.unlockCookieStyle(id, 'cookies', def.cookieCost);
      this.events.emit('appearance:unlocked', {
        kind: 'cookie',
        id,
        currency: 'cookies',
        cost: def.cookieCost,
      });
    }

    const updated = this.store.getState().customization;
    this.events.emit('appearance:changed', {
      cookieStyleId: updated.equippedCookieStyleId,
      backgroundThemeId: updated.equippedBackgroundThemeId,
    });
    return true;
  }

  equipCookieStyle(id: CookieStyleId): boolean {
    const state = this.store.getState();
    if (!state.customization.unlockedCookieStyleIds.includes(id)) return false;
    this.store.equipCookieStyle(id);
    const updated = this.store.getState().customization;
    this.events.emit('appearance:changed', {
      cookieStyleId: updated.equippedCookieStyleId,
      backgroundThemeId: updated.equippedBackgroundThemeId,
    });
    return true;
  }

  unlockBackgroundTheme(
    id: BackgroundThemeId,
    currency: 'cookies' | 'cash',
  ): boolean {
    const def = BACKGROUND_THEME_BY_ID[id];
    if (!def) return false;
    const state = this.store.getState();
    if (state.customization.unlockedBackgroundThemeIds.includes(id)) {
      return this.equipBackgroundTheme(id);
    }

    if (currency === 'cash') {
      if (!state.empire.hqUnlocked || def.cashCost === undefined) return false;
      if (state.empire.finance.cash < def.cashCost) return false;
      this.store.unlockBackgroundTheme(id, 'cash', def.cashCost);
      this.events.emit('appearance:unlocked', {
        kind: 'background',
        id,
        currency: 'cash',
        cost: def.cashCost,
      });
    } else {
      if (state.cookies < def.cookieCost) return false;
      this.store.unlockBackgroundTheme(id, 'cookies', def.cookieCost);
      this.events.emit('appearance:unlocked', {
        kind: 'background',
        id,
        currency: 'cookies',
        cost: def.cookieCost,
      });
    }

    const updated = this.store.getState().customization;
    this.events.emit('appearance:changed', {
      cookieStyleId: updated.equippedCookieStyleId,
      backgroundThemeId: updated.equippedBackgroundThemeId,
    });
    return true;
  }

  equipBackgroundTheme(id: BackgroundThemeId): boolean {
    const state = this.store.getState();
    if (!state.customization.unlockedBackgroundThemeIds.includes(id)) {
      return false;
    }
    this.store.equipBackgroundTheme(id);
    const updated = this.store.getState().customization;
    this.events.emit('appearance:changed', {
      cookieStyleId: updated.equippedCookieStyleId,
      backgroundThemeId: updated.equippedBackgroundThemeId,
    });
    return true;
  }

  setAppearancePreview(preview: AppearancePreviewState | null): void {
    this.events.emit('appearance:preview', {preview});
  }

  resetProgress(): void {
    this.store.reset();
    this.events.emit('state:reset', {});
  }

  dispose(): void {
    if (!this.initialized) return;
    for (let i = this.systems.length - 1; i >= 0; i--) {
      this.systems[i].dispose();
    }
    this.events.clear();
    this.initialized = false;
  }
}

let sharedKernel: GameKernel | null = null;

export function getGameKernel(): GameKernel {
  if (!sharedKernel) {
    sharedKernel = new GameKernel();
    sharedKernel.init();
  }
  return sharedKernel;
}
