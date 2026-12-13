import {GAME_CONFIG} from '../config/gameConfig';
import {
  ACTIVE_BAKEOFF_SEASON,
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
  type MultiverseDimensionId,
} from '../data';
import {
  AchievementSystem,
  AudioSystem,
  BakeryIdentitySystem,
  BrainrotDialogueSystem,
  BrainrotEventSystem,
  ClickSystem,
  CollectionSystem,
  CrewSystem,
  CultureSystem,
  EconomySystem,
  FactoryProductionSystem,
  FinanceSystem,
  GoldenCookieSystem,
  IdleSystem,
  InputSystem,
  NewsSystem,
  PersistenceSystem,
  PrestigeSystem,
  VaultHeistSystem,
  type BrewMutationResult,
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
  readonly crew: CrewSystem;
  readonly culture: CultureSystem;
  readonly collection: CollectionSystem;
  readonly vaultHeist: VaultHeistSystem;
  readonly brainrotEvents: BrainrotEventSystem;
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
    this.crew = new CrewSystem(this.store, this.events);
    this.culture = new CultureSystem(this.store, this.events);
    this.collection = new CollectionSystem(
      this.store,
      this.events,
      this.culture,
    );
    this.vaultHeist = new VaultHeistSystem(
      this.store,
      this.events,
      this.culture,
    );
    this.goldenCookie.setVaultBreachHandler(() => {
      this.vaultHeist.startHeist();
    });
    this.brainrotEvents = new BrainrotEventSystem(this.store, this.events);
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
      this.crew,
      this.culture,
      this.collection,
      this.vaultHeist,
      this.brainrotEvents,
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

  ascend(targetDimensionId?: MultiverseDimensionId): boolean {
    const ok = this.prestige.ascend(targetDimensionId);
    if (ok) {
      const updated = this.store.getState().customization;
      this.events.emit('appearance:changed', {
        cookieStyleId: updated.equippedCookieStyleId,
        backgroundThemeId: updated.equippedBackgroundThemeId,
      });
    }
    return ok;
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

  equipBrainrotTitle(awardId: string | null): void {
    this.store.equipBrainrotTitle(awardId);
  }

  hireCrewMember(archetypeId: string): boolean {
    return this.crew.hireCrewMember(archetypeId);
  }

  assignCrewMember(employeeId: string, propertyId: string | null): boolean {
    return this.crew.assignCrewMember(employeeId, propertyId);
  }

  resolveBrainrotEvent(choiceId: string): boolean {
    return this.brainrotEvents.resolveEvent(choiceId);
  }

  dismissBrainrotEvent(): void {
    this.brainrotEvents.dismissEvent();
  }

  triggerBrainrotEvent(forcedEventId?: string): boolean {
    return Boolean(
      this.brainrotEvents.triggerRandomEvent(Date.now(), forcedEventId),
    );
  }

  markCommunityYapper(): void {
    this.culture.unlockCommunityYapperAward();
  }

  setPublishedPublicProfile(published: boolean): void {
    this.store.setPublishedPublicProfile(published);
    if (published) {
      this.culture.unlockCommunityYapperAward();
    }
  }

  publishCommunityNewsHeadline(
    headline: string,
    body: string,
    sourceEvent: string,
  ): void {
    this.news.publishCommunityHeadline(headline, body, sourceEvent);
  }

  toggleCharmEquip(charmId: string): boolean {
    return this.collection.toggleCharmEquip(charmId);
  }

  claimVintageVaultCharm(charmId: string): {ok: boolean; error?: string} {
    return this.collection.claimVintageVaultCharm(charmId);
  }

  brewAlchemyMutation(charmA: string, charmB: string): BrewMutationResult {
    return this.collection.brewAlchemyMutation(charmA, charmB);
  }

  recordTickerInteraction(): void {
    this.collection.recordTickerInteraction();
  }

  tapVaultTumbler(): boolean {
    return this.vaultHeist.registerVaultTap(true);
  }

  triggerVaultHeist(): boolean {
    return Boolean(this.vaultHeist.startHeist());
  }

  markBroadcastSeen(): void {
    this.store.markBroadcastSeen(Date.now());
    this.collection.evaluateDiscoveries();
  }

  optInBakeoffSeason(seasonId = ACTIVE_BAKEOFF_SEASON.id): void {
    this.store.optInBakeoffSeason(seasonId);
  }

  commitBakeoffSync(cookiesAdded: number, goldensAdded: number): void {
    this.store.commitBakeoffSync(cookiesAdded, goldensAdded, Date.now());
  }

  claimBakeoffMilestone(milestoneId: string): boolean {
    const milestone = ACTIVE_BAKEOFF_SEASON.personalMilestones.find(
      (m) => m.id === milestoneId,
    );
    if (!milestone) return false;
    const state = this.store.getState();
    const totalScore =
      state.bakeoff.syncedSeasonScore + state.bakeoff.seasonCookiesDelta;
    if (totalScore < milestone.targetScore) return false;
    const claimed = this.store.claimBakeoffMilestone(milestoneId);
    if (!claimed) return false;
    if (milestone.rewardCharmId) {
      this.collection.grantCharms([milestone.rewardCharmId]);
    }
    if (milestone.auraReward > 0) {
      this.culture.applyAura(
        milestone.auraReward,
        `Bakeoff milestone: ${milestone.label}`,
      );
    }
    return true;
  }

  claimBakeoffGlobalReward(seasonId = ACTIVE_BAKEOFF_SEASON.id): boolean {
    const claimed = this.store.claimBakeoffGlobalReward(seasonId);
    if (!claimed) return false;
    this.collection.grantCharms([ACTIVE_BAKEOFF_SEASON.globalRewardCharmId]);
    this.culture.applyAura(90, `Completed ${ACTIVE_BAKEOFF_SEASON.title} global goal`);
    return true;
  }

  dismissOfflineReport(): void {
    this.store.setOfflineReport(null);
  }

  saveNow(): void {
    this.persistence.saveNow();
  }

  exportSaveCode(): string {
    return this.persistence.exportSaveCode();
  }

  importSaveCode(rawCode: string): {ok: boolean; error?: string} {
    const result = this.persistence.importSaveCode(rawCode);
    if (result.ok) {
      const updated = this.store.getState();
      this.events.emit('settings:changed', updated.settings);
      this.events.emit('appearance:changed', {
        cookieStyleId: updated.customization.equippedCookieStyleId,
        backgroundThemeId: updated.customization.equippedBackgroundThemeId,
      });
    }
    return result;
  }

  activateSponsorBoost(
    multiplier = 2,
    durationSeconds = 20 * 60,
    now = Date.now(),
  ): void {
    this.store.addTimedBuff({
      id: `sponsor_${now}`,
      type: 'sponsor_boost',
      label: `Sponsor ${multiplier}x CPS`,
      multiplier,
      startedAt: now,
      expiresAt: now + durationSeconds * 1000,
    });
  }

  summonGoldenCookie(now = Date.now()): boolean {
    const state = this.store.getState();
    if (state.activeGoldenCookie || state.activeVaultHeist) return false;
    this.goldenCookie.spawnNow(now);
    return true;
  }

  emergencyTuneUpFactory(preferredFactoryId?: string): string | null {
    return this.factories.emergencyFreeTuneUp(preferredFactoryId);
  }

  doubleOfflineEarnings(): boolean {
    const ok = this.store.applyOfflineDoubleBoost();
    if (ok) {
      this.saveNow();
    }
    return ok;
  }

  toggleMute(): void {
    const current = this.store.getState().settings.muted;
    const next = this.store.updateSettings({muted: !current});
    this.events.emit('settings:changed', next);
  }

  toggleMuteInBackground(): void {
    const current = this.store.getState().settings.muteInBackground;
    const next = this.store.updateSettings({muteInBackground: !current});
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
