import {GAME_CONFIG} from '../config/gameConfig';
import {
  BACKGROUND_THEME_DEFINITIONS,
  BUILDING_BY_ID,
  BUILDING_DEFINITIONS,
  COOKIE_STYLE_DEFINITIONS,
  HQ_UPGRADE_DEFINITIONS,
  UPGRADE_DEFINITIONS,
  type ActiveBuff,
  type AnimationIntensity,
  type BackgroundThemeId,
  type BakeryBrandState,
  type BakeryLogoId,
  type BakeryThemeId,
  type CookieStyleId,
  type CustomizationState,
  type EmpireRecords,
  type EmpireState,
  type FactoryInstance,
  type GoldenCookieSpawn,
  type NewsArticle,
  type OfflineEarningsReport,
  type PropertyInstance,
  type UpgradeDefinition,
} from '../data';

export interface GameSettings {
  muted: boolean;
  hapticsEnabled: boolean;
  animationIntensity: AnimationIntensity;
  newsTickerEnabled: boolean;
}

export interface PrestigeState {
  auraShards: number;
  totalShardsEarned: number;
  ascensions: number;
}

export interface GameStats {
  totalTaps: number;
  goldenCookiesClicked: number;
  lastSavedAt: number;
}

export interface GameState {
  schemaVersion: number;
  cookies: number;
  cookiesBakedThisRun: number;
  lifetimeCookiesBaked: number;
  buildings: Record<string, number>;
  purchasedUpgradeIds: string[];
  unlockedAchievementIds: string[];
  activeBuffs: ActiveBuff[];
  activeGoldenCookie: GoldenCookieSpawn | null;
  prestige: PrestigeState;
  stats: GameStats;
  offlineReport: OfflineEarningsReport | null;
  settings: GameSettings;
  customization: CustomizationState;
  empire: EmpireState;
}

export function getDefaultAnimationIntensity(): AnimationIntensity {
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return 'reduced';
  }
  return 'calm';
}

export function createInitialCustomizationState(): CustomizationState {
  const starterCookies = COOKIE_STYLE_DEFINITIONS.filter((s) => s.starter).map(
    (s) => s.id,
  );
  const starterBackgrounds = BACKGROUND_THEME_DEFINITIONS.filter(
    (b) => b.starter,
  ).map((b) => b.id);

  return {
    equippedCookieStyleId: starterCookies[0] ?? 'classic_choc_chip',
    equippedBackgroundThemeId: starterBackgrounds[0] ?? 'cozy_bakery',
    unlockedCookieStyleIds:
      starterCookies.length > 0 ? starterCookies : ['classic_choc_chip'],
    unlockedBackgroundThemeIds:
      starterBackgrounds.length > 0
        ? starterBackgrounds
        : ['cozy_bakery', 'candyland'],
  };
}

export function createInitialEmpireState(): EmpireState {
  return {
    hqUnlocked: false,
    brand: {
      name: GAME_CONFIG.empire.defaultBakeryName,
      logoId: 'golden_cookie',
      themeId: 'strawberry_glaze',
      foundedAt: null,
    },
    finance: {
      cash: 0,
      lifetimeCashEarned: 0,
      lifetimeExpensesPaid: 0,
      isThrottled: false,
    },
    purchasedHQUpgradeIds: [],
    propertiesById: {},
    factoriesById: {},
    employeesById: {},
    newsLog: [],
    unreadNewsCount: 0,
    records: {
      peakCps: 0,
      peakCashPerSec: 0,
      highestSingleTapCash: 0,
      notifiedCookieMilestones: [],
      notifiedCashMilestones: [],
      notifiedBuildingIds: [],
    },
    unlockedRecipeIds: ['classic_chip'],
    completedContractCount: 0,
  };
}

export function createHQPropertyInstance(
  name: string,
  now = Date.now(),
): PropertyInstance {
  return {
    id: 'hq',
    plotId: 'plot_hq_plaza',
    type: 'hq',
    name,
    level: 1,
    condition: 100,
    capacity: 100,
    equipmentIds: [],
    specializationId: 'classic_chip',
    assignedEmployeeIds: [],
    lifetimeCookiesProduced: 0,
    lifetimeCashEarned: 0,
    createdAt: now,
  };
}

export function getHQCookieSynergyMultiplier(state: GameState): number {
  if (!state.empire.hqUnlocked) return 1;
  let mult = 1;
  for (const upgrade of HQ_UPGRADE_DEFINITIONS) {
    if (!state.empire.purchasedHQUpgradeIds.includes(upgrade.id)) continue;
    if (upgrade.effectType === 'cookie_synergy_multiplier') {
      mult *= upgrade.effectValue;
    } else if (upgrade.id === 'hq_espresso_counter') {
      mult *= 1.1;
    }
  }
  return mult;
}

export function createInitialGameState(now = Date.now()): GameState {
  return {
    schemaVersion: GAME_CONFIG.app.schemaVersion,
    cookies: 0,
    cookiesBakedThisRun: 0,
    lifetimeCookiesBaked: 0,
    buildings: {},
    purchasedUpgradeIds: [],
    unlockedAchievementIds: [],
    activeBuffs: [],
    activeGoldenCookie: null,
    prestige: {
      auraShards: 0,
      totalShardsEarned: 0,
      ascensions: 0,
    },
    stats: {
      totalTaps: 0,
      goldenCookiesClicked: 0,
      lastSavedAt: now,
    },
    offlineReport: null,
    settings: {
      muted: false,
      hapticsEnabled: true,
      animationIntensity: getDefaultAnimationIntensity(),
      newsTickerEnabled: true,
    },
    customization: createInitialCustomizationState(),
    empire: createInitialEmpireState(),
  };
}

export function getBuildingCost(
  buildingId: string,
  ownedCount: number,
): number {
  const def = BUILDING_BY_ID[buildingId];
  if (!def) return Number.POSITIVE_INFINITY;
  return Math.ceil(def.baseCost * Math.pow(def.costMultiplier, ownedCount));
}

export function getBulkBuildingCost(
  buildingId: string,
  ownedCount: number,
  quantity: number,
): number {
  if (quantity <= 0) return 0;
  let total = 0;
  for (let i = 0; i < quantity; i++) {
    total += getBuildingCost(buildingId, ownedCount + i);
  }
  return total;
}

export function getMaxAffordableBuildingQuantity(
  cookies: number,
  buildingId: string,
  ownedCount: number,
): number {
  const def = BUILDING_BY_ID[buildingId];
  if (!def || cookies < getBuildingCost(buildingId, ownedCount)) return 0;

  let remaining = cookies;
  let qty = 0;
  while (qty < 500) {
    const nextCost = getBuildingCost(buildingId, ownedCount + qty);
    if (remaining < nextCost) break;
    remaining -= nextCost;
    qty++;
  }
  return qty;
}

export function getTotalBuildingsOwned(state: GameState): number {
  let total = 0;
  for (const count of Object.values(state.buildings)) {
    total += count;
  }
  return total;
}

export function getBuildingUpgradeMultiplier(
  state: GameState,
  buildingId: string,
): number {
  let multiplier = 1;
  for (const upgrade of UPGRADE_DEFINITIONS) {
    if (
      upgrade.effectType === 'building_multiplier' &&
      upgrade.targetBuildingId === buildingId &&
      state.purchasedUpgradeIds.includes(upgrade.id)
    ) {
      multiplier *= upgrade.effectValue;
    }
  }
  return multiplier;
}

export function getAchievementMilkMultiplier(state: GameState): number {
  return (
    1 +
    state.unlockedAchievementIds.length *
      GAME_CONFIG.economy.achievementMilkBonusPerAward
  );
}

export function getPrestigeMultiplier(state: GameState): number {
  return (
    1 + state.prestige.auraShards * GAME_CONFIG.economy.prestigeBonusPerShard
  );
}

export function getGlobalUpgradeMultiplier(state: GameState): number {
  let multiplier = 1;
  for (const upgrade of UPGRADE_DEFINITIONS) {
    if (
      upgrade.effectType === 'global_multiplier' &&
      state.purchasedUpgradeIds.includes(upgrade.id)
    ) {
      multiplier *= upgrade.effectValue;
    }
  }
  return multiplier;
}

export function getActiveBuffMultiplier(
  state: GameState,
  buffType: 'frenzy' | 'click_frenzy',
  now = Date.now(),
): number {
  let multiplier = 1;
  for (const buff of state.activeBuffs) {
    if (buff.type === buffType && buff.expiresAt > now) {
      multiplier *= buff.multiplier;
    }
  }
  return multiplier;
}

export function getBaseCookiesPerSecond(state: GameState): number {
  let rawCps = 0;
  for (const building of BUILDING_DEFINITIONS) {
    const count = state.buildings[building.id] ?? 0;
    if (count <= 0) continue;
    rawCps +=
      building.baseCps *
      count *
      getBuildingUpgradeMultiplier(state, building.id);
  }

  return (
    rawCps *
    getGlobalUpgradeMultiplier(state) *
    getAchievementMilkMultiplier(state) *
    getPrestigeMultiplier(state) *
    getHQCookieSynergyMultiplier(state)
  );
}

export function getCookiesPerSecond(state: GameState, now = Date.now()): number {
  return (
    getBaseCookiesPerSecond(state) *
    getActiveBuffMultiplier(state, 'frenzy', now)
  );
}

export function getBuildingUnitCps(
  state: GameState,
  buildingId: string,
  now = Date.now(),
): number {
  const def = BUILDING_BY_ID[buildingId];
  if (!def) return 0;
  return (
    def.baseCps *
    getBuildingUpgradeMultiplier(state, buildingId) *
    getGlobalUpgradeMultiplier(state) *
    getAchievementMilkMultiplier(state) *
    getPrestigeMultiplier(state) *
    getActiveBuffMultiplier(state, 'frenzy', now)
  );
}

export function getCookiesPerClick(state: GameState, now = Date.now()): number {
  let flatBonus = 0;
  let clickMultiplier = 1;
  let cpsPercent = 0;

  for (const upgrade of UPGRADE_DEFINITIONS) {
    if (!state.purchasedUpgradeIds.includes(upgrade.id)) continue;
    if (upgrade.effectType === 'click_flat') {
      flatBonus += upgrade.effectValue;
    } else if (upgrade.effectType === 'click_multiplier') {
      clickMultiplier *= upgrade.effectValue;
    } else if (upgrade.effectType === 'click_cps_percent') {
      cpsPercent += upgrade.effectValue;
    }
  }

  const baseCps = getCookiesPerSecond(state, now);
  const rawClick =
    (GAME_CONFIG.economy.baseCookiesPerClick + flatBonus + baseCps * cpsPercent) *
    clickMultiplier *
    getPrestigeMultiplier(state) *
    getHQCookieSynergyMultiplier(state) *
    getActiveBuffMultiplier(state, 'click_frenzy', now);

  return Math.max(1, rawClick);
}

export function isUpgradeUnlocked(
  state: GameState,
  upgrade: UpgradeDefinition,
): boolean {
  const {minTaps, minCookiesBaked, minBuildingCount} = upgrade.unlockRule;
  if (minTaps !== undefined && state.stats.totalTaps < minTaps) return false;
  if (
    minCookiesBaked !== undefined &&
    state.cookiesBakedThisRun < minCookiesBaked
  ) {
    return false;
  }
  if (minBuildingCount !== undefined) {
    const owned = state.buildings[minBuildingCount.buildingId] ?? 0;
    if (owned < minBuildingCount.count) return false;
  }
  return true;
}

export function getAvailableUpgrades(state: GameState): UpgradeDefinition[] {
  return UPGRADE_DEFINITIONS.filter(
    (upgrade) =>
      !state.purchasedUpgradeIds.includes(upgrade.id) &&
      isUpgradeUnlocked(state, upgrade),
  ).sort((a, b) => a.cost - b.cost);
}

export function getTotalPotentialAuraShards(lifetimeCookiesBaked: number): number {
  if (lifetimeCookiesBaked < GAME_CONFIG.economy.prestigeDivisor) return 0;
  return Math.floor(
    Math.cbrt(lifetimeCookiesBaked / GAME_CONFIG.economy.prestigeDivisor),
  );
}

export function getPendingAuraShards(state: GameState): number {
  const totalPotential = getTotalPotentialAuraShards(
    state.lifetimeCookiesBaked,
  );
  return Math.max(0, totalPotential - state.prestige.totalShardsEarned);
}

export function getCookiesForNextAuraShard(state: GameState): number {
  const nextShardIndex =
    state.prestige.totalShardsEarned + getPendingAuraShards(state) + 1;
  return Math.pow(nextShardIndex, 3) * GAME_CONFIG.economy.prestigeDivisor;
}

export function formatCookies(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0';
  if (value < 1_000) return Math.floor(value).toLocaleString('en-US');
  if (value < 1_000_000) return `${(value / 1_000).toFixed(1)}K`;
  if (value < 1_000_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value < 1_000_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (value < 1_000_000_000_000_000) {
    return `${(value / 1_000_000_000_000).toFixed(2)}T`;
  }
  return `${(value / 1_000_000_000_000_000).toFixed(2)}Qa`;
}

export function formatRate(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value < 10) return value.toFixed(1);
  if (value < 1_000) return Math.floor(value).toLocaleString('en-US');
  return formatCookies(value);
}

type StoreListener = () => void;

export class GameStore {
  private state: GameState;
  private listeners = new Set<StoreListener>();

  constructor(initialState: GameState = createInitialGameState()) {
    this.state = initialState;
  }

  getState = (): GameState => this.state;

  subscribe = (listener: StoreListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private setState(next: GameState): void {
    this.state = next;
    for (const listener of this.listeners) {
      listener();
    }
  }

  addCookies(amount: number, isTap = false): void {
    if (amount <= 0 || !Number.isFinite(amount)) return;
    const prev = this.state;
    this.setState({
      ...prev,
      cookies: prev.cookies + amount,
      cookiesBakedThisRun: prev.cookiesBakedThisRun + amount,
      lifetimeCookiesBaked: prev.lifetimeCookiesBaked + amount,
      stats: {
        ...prev.stats,
        totalTaps: isTap ? prev.stats.totalTaps + 1 : prev.stats.totalTaps,
      },
    });
  }

  applyBuildingPurchase(
    buildingId: string,
    quantity: number,
    cost: number,
  ): number {
    const prev = this.state;
    const nextCount = (prev.buildings[buildingId] ?? 0) + quantity;
    this.setState({
      ...prev,
      cookies: Math.max(0, prev.cookies - cost),
      buildings: {
        ...prev.buildings,
        [buildingId]: nextCount,
      },
    });
    return nextCount;
  }

  applyUpgradePurchase(upgradeId: string, cost: number): void {
    const prev = this.state;
    if (prev.purchasedUpgradeIds.includes(upgradeId)) return;
    this.setState({
      ...prev,
      cookies: Math.max(0, prev.cookies - cost),
      purchasedUpgradeIds: [...prev.purchasedUpgradeIds, upgradeId],
    });
  }

  setGoldenCookie(spawn: GoldenCookieSpawn | null): void {
    this.setState({
      ...this.state,
      activeGoldenCookie: spawn,
    });
  }

  recordGoldenCookieClaim(buff?: ActiveBuff, instantCookies = 0): void {
    const prev = this.state;
    const now = Date.now();
    const activeBuffs = prev.activeBuffs.filter((b) => b.expiresAt > now);
    if (buff) {
      const withoutSameType = activeBuffs.filter((b) => b.type !== buff.type);
      withoutSameType.push(buff);
      activeBuffs.splice(0, activeBuffs.length, ...withoutSameType);
    }

    this.setState({
      ...prev,
      cookies: prev.cookies + instantCookies,
      cookiesBakedThisRun: prev.cookiesBakedThisRun + instantCookies,
      lifetimeCookiesBaked: prev.lifetimeCookiesBaked + instantCookies,
      activeGoldenCookie: null,
      activeBuffs,
      stats: {
        ...prev.stats,
        goldenCookiesClicked: prev.stats.goldenCookiesClicked + 1,
      },
    });
  }

  pruneExpiredBuffs(now: number): void {
    const prev = this.state;
    const remaining = prev.activeBuffs.filter((b) => b.expiresAt > now);
    if (remaining.length === prev.activeBuffs.length) return;
    this.setState({
      ...prev,
      activeBuffs: remaining,
    });
  }

  unlockAchievements(ids: string[]): void {
    if (ids.length === 0) return;
    const prev = this.state;
    const existing = new Set(prev.unlockedAchievementIds);
    const additions = ids.filter((id) => !existing.has(id));
    if (additions.length === 0) return;

    this.setState({
      ...prev,
      unlockedAchievementIds: [...prev.unlockedAchievementIds, ...additions],
    });
  }

  applyAscension(shardsGained: number): PrestigeState {
    const prev = this.state;
    const nextPrestige: PrestigeState = {
      auraShards: prev.prestige.auraShards + shardsGained,
      totalShardsEarned: prev.prestige.totalShardsEarned + shardsGained,
      ascensions: prev.prestige.ascensions + 1,
    };

    const preservedProperties: Record<string, PropertyInstance> = {};
    if (prev.empire.hqUnlocked) {
      const existingHq = prev.empire.propertiesById.hq;
      preservedProperties.hq = existingHq
        ? {
            ...existingHq,
            level: 1,
            condition: 100,
            equipmentIds: [],
            assignedEmployeeIds: [],
          }
        : createHQPropertyInstance(prev.empire.brand.name);
    }

    this.setState({
      ...prev,
      cookies: 0,
      cookiesBakedThisRun: 0,
      buildings: {},
      purchasedUpgradeIds: [],
      activeBuffs: [],
      activeGoldenCookie: null,
      offlineReport: null,
      prestige: nextPrestige,
      empire: {
        ...prev.empire,
        finance: {
          ...prev.empire.finance,
          cash: prev.empire.hqUnlocked ? GAME_CONFIG.empire.starterCashGrant : 0,
          isThrottled: false,
        },
        purchasedHQUpgradeIds: [],
        propertiesById: preservedProperties,
        factoriesById: {},
        employeesById: {},
      },
    });

    return nextPrestige;
  }

  setOfflineReport(report: OfflineEarningsReport | null): void {
    this.setState({
      ...this.state,
      offlineReport: report,
    });
  }

  updateSettings(patch: Partial<GameSettings>): GameSettings {
    const prev = this.state;
    const nextSettings = {...prev.settings, ...patch};
    this.setState({
      ...prev,
      settings: nextSettings,
    });
    return nextSettings;
  }

  touchSavedTimestamp(timestamp: number): void {
    this.state = {
      ...this.state,
      stats: {
        ...this.state.stats,
        lastSavedAt: timestamp,
      },
    };
  }

  foundBakeryHQ(
    name: string,
    logoId: BakeryLogoId,
    themeId: BakeryThemeId,
    now = Date.now(),
  ): void {
    const prev = this.state;
    const starterCash = GAME_CONFIG.empire.starterCashGrant;
    const hqProp = createHQPropertyInstance(name, now);
    this.setState({
      ...prev,
      empire: {
        ...prev.empire,
        hqUnlocked: true,
        brand: {
          name,
          logoId,
          themeId,
          foundedAt: now,
        },
        finance: {
          ...prev.empire.finance,
          cash: prev.empire.finance.cash + starterCash,
          lifetimeCashEarned:
            prev.empire.finance.lifetimeCashEarned + starterCash,
        },
        propertiesById: {
          ...prev.empire.propertiesById,
          hq: hqProp,
        },
      },
    });
  }

  updateBakeryBrand(patch: Partial<BakeryBrandState>): BakeryBrandState {
    const prev = this.state;
    const nextBrand: BakeryBrandState = {
      ...prev.empire.brand,
      ...patch,
    };
    const nextProperties = {...prev.empire.propertiesById};
    if (nextProperties.hq) {
      nextProperties.hq = {
        ...nextProperties.hq,
        name: nextBrand.name,
      };
    }
    this.setState({
      ...prev,
      empire: {
        ...prev.empire,
        brand: nextBrand,
        propertiesById: nextProperties,
      },
    });
    return nextBrand;
  }

  applyFinanceTick(
    grossEarned: number,
    expenses: number,
    isThrottled: boolean,
    cookiesSoldThisTick: number,
    currentCashPerSec: number,
  ): void {
    const prev = this.state;
    const prevCash = prev.empire.finance.cash;
    const rawNextCash = prevCash + grossEarned - expenses;
    const nextCash = Math.max(0, rawNextCash);
    const actualExpensesPaid = Math.min(expenses, prevCash + grossEarned);

    const nextProperties = {...prev.empire.propertiesById};
    if (nextProperties.hq) {
      nextProperties.hq = {
        ...nextProperties.hq,
        lifetimeCookiesProduced:
          nextProperties.hq.lifetimeCookiesProduced + cookiesSoldThisTick,
        lifetimeCashEarned: nextProperties.hq.lifetimeCashEarned + grossEarned,
      };
    }

    const nextPeakCashPerSec = Math.max(
      prev.empire.records.peakCashPerSec,
      currentCashPerSec,
    );

    this.setState({
      ...prev,
      empire: {
        ...prev.empire,
        finance: {
          cash: nextCash,
          lifetimeCashEarned:
            prev.empire.finance.lifetimeCashEarned + grossEarned,
          lifetimeExpensesPaid:
            prev.empire.finance.lifetimeExpensesPaid + actualExpensesPaid,
          isThrottled,
        },
        propertiesById: nextProperties,
        records:
          nextPeakCashPerSec > prev.empire.records.peakCashPerSec
            ? {...prev.empire.records, peakCashPerSec: nextPeakCashPerSec}
            : prev.empire.records,
      },
    });
  }

  addTapCash(amount: number): void {
    if (amount <= 0 || !Number.isFinite(amount)) return;
    const prev = this.state;
    const nextProperties = {...prev.empire.propertiesById};
    if (nextProperties.hq) {
      nextProperties.hq = {
        ...nextProperties.hq,
        lifetimeCashEarned: nextProperties.hq.lifetimeCashEarned + amount,
      };
    }
    const nextHighest = Math.max(
      prev.empire.records.highestSingleTapCash,
      amount,
    );
    this.setState({
      ...prev,
      empire: {
        ...prev.empire,
        finance: {
          ...prev.empire.finance,
          cash: prev.empire.finance.cash + amount,
          lifetimeCashEarned: prev.empire.finance.lifetimeCashEarned + amount,
        },
        propertiesById: nextProperties,
        records:
          nextHighest > prev.empire.records.highestSingleTapCash
            ? {...prev.empire.records, highestSingleTapCash: nextHighest}
            : prev.empire.records,
      },
    });
  }

  applyHQUpgradePurchase(upgradeId: string, cashCost: number): void {
    const prev = this.state;
    if (prev.empire.purchasedHQUpgradeIds.includes(upgradeId)) return;
    this.setState({
      ...prev,
      empire: {
        ...prev.empire,
        finance: {
          ...prev.empire.finance,
          cash: Math.max(0, prev.empire.finance.cash - cashCost),
        },
        purchasedHQUpgradeIds: [
          ...prev.empire.purchasedHQUpgradeIds,
          upgradeId,
        ],
      },
    });
  }

  spendCash(amount: number): void {
    if (amount <= 0 || !Number.isFinite(amount)) return;
    const prev = this.state;
    const actualPaid = Math.min(prev.empire.finance.cash, amount);
    this.setState({
      ...prev,
      empire: {
        ...prev.empire,
        finance: {
          ...prev.empire.finance,
          cash: Math.max(0, prev.empire.finance.cash - actualPaid),
          lifetimeExpensesPaid:
            prev.empire.finance.lifetimeExpensesPaid + actualPaid,
        },
      },
    });
  }

  addFactoryCash(amount: number): void {
    if (amount <= 0 || !Number.isFinite(amount)) return;
    const prev = this.state;
    this.setState({
      ...prev,
      empire: {
        ...prev.empire,
        finance: {
          ...prev.empire.finance,
          cash: prev.empire.finance.cash + amount,
          lifetimeCashEarned: prev.empire.finance.lifetimeCashEarned + amount,
        },
      },
    });
  }

  applyFactoryPurchase(factory: FactoryInstance, cashCost: number): void {
    const prev = this.state;
    if (prev.empire.factoriesById[factory.id]) return;
    this.setState({
      ...prev,
      empire: {
        ...prev.empire,
        finance: {
          ...prev.empire.finance,
          cash: Math.max(0, prev.empire.finance.cash - cashCost),
        },
        factoriesById: {
          ...prev.empire.factoriesById,
          [factory.id]: factory,
        },
      },
    });
  }

  updateFactory(factory: FactoryInstance): void {
    const prev = this.state;
    if (!prev.empire.factoriesById[factory.id]) return;
    this.setState({
      ...prev,
      empire: {
        ...prev.empire,
        factoriesById: {
          ...prev.empire.factoriesById,
          [factory.id]: factory,
        },
      },
    });
  }

  replaceFactories(factoriesById: Record<string, FactoryInstance>): void {
    const prev = this.state;
    this.setState({
      ...prev,
      empire: {
        ...prev.empire,
        factoriesById,
      },
    });
  }

  appendNewsArticle(article: NewsArticle): void {
    const prev = this.state;
    const maxArticles = GAME_CONFIG.empire.maxNewsArticles;
    const combined = [article, ...prev.empire.newsLog];
    let trimmed = combined;
    if (combined.length > maxArticles) {
      const pinned = combined.filter((a) => a.pinned);
      const regular = combined.filter((a) => !a.pinned);
      const regularBudget = Math.max(10, maxArticles - pinned.length);
      trimmed = [...pinned, ...regular.slice(0, regularBudget)].sort(
        (a, b) => b.timestamp - a.timestamp,
      );
    }

    this.setState({
      ...prev,
      empire: {
        ...prev.empire,
        newsLog: trimmed,
        unreadNewsCount: prev.empire.unreadNewsCount + 1,
      },
    });
  }

  markNewsRead(): void {
    if (this.state.empire.unreadNewsCount === 0) return;
    this.setState({
      ...this.state,
      empire: {
        ...this.state.empire,
        unreadNewsCount: 0,
      },
    });
  }

  updateEmpireRecords(patch: Partial<EmpireRecords>): void {
    const prev = this.state;
    this.setState({
      ...prev,
      empire: {
        ...prev.empire,
        records: {
          ...prev.empire.records,
          ...patch,
        },
      },
    });
  }

  unlockCookieStyle(
    id: CookieStyleId,
    currency: 'cookies' | 'cash',
    cost: number,
  ): void {
    const prev = this.state;
    const unlocked = prev.customization.unlockedCookieStyleIds.includes(id)
      ? prev.customization.unlockedCookieStyleIds
      : [...prev.customization.unlockedCookieStyleIds, id];

    this.setState({
      ...prev,
      cookies:
        currency === 'cookies' ? Math.max(0, prev.cookies - cost) : prev.cookies,
      empire:
        currency === 'cash'
          ? {
              ...prev.empire,
              finance: {
                ...prev.empire.finance,
                cash: Math.max(0, prev.empire.finance.cash - cost),
              },
            }
          : prev.empire,
      customization: {
        ...prev.customization,
        unlockedCookieStyleIds: unlocked,
        equippedCookieStyleId: id,
      },
    });
  }

  equipCookieStyle(id: CookieStyleId): void {
    const prev = this.state;
    if (prev.customization.equippedCookieStyleId === id) return;
    this.setState({
      ...prev,
      customization: {
        ...prev.customization,
        equippedCookieStyleId: id,
      },
    });
  }

  unlockBackgroundTheme(
    id: BackgroundThemeId,
    currency: 'cookies' | 'cash',
    cost: number,
  ): void {
    const prev = this.state;
    const unlocked = prev.customization.unlockedBackgroundThemeIds.includes(id)
      ? prev.customization.unlockedBackgroundThemeIds
      : [...prev.customization.unlockedBackgroundThemeIds, id];

    this.setState({
      ...prev,
      cookies:
        currency === 'cookies' ? Math.max(0, prev.cookies - cost) : prev.cookies,
      empire:
        currency === 'cash'
          ? {
              ...prev.empire,
              finance: {
                ...prev.empire.finance,
                cash: Math.max(0, prev.empire.finance.cash - cost),
              },
            }
          : prev.empire,
      customization: {
        ...prev.customization,
        unlockedBackgroundThemeIds: unlocked,
        equippedBackgroundThemeId: id,
      },
    });
  }

  equipBackgroundTheme(id: BackgroundThemeId): void {
    const prev = this.state;
    if (prev.customization.equippedBackgroundThemeId === id) return;
    this.setState({
      ...prev,
      customization: {
        ...prev.customization,
        equippedBackgroundThemeId: id,
      },
    });
  }

  hydrate(loaded: GameState): void {
    this.setState(loaded);
  }

  reset(now = Date.now()): void {
    this.setState(createInitialGameState(now));
  }
}
