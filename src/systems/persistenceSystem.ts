import {GAME_CONFIG} from '../config/gameConfig';
import {getFinanceSnapshot} from '../core/empireSelectors';
import type {EventBus} from '../core/eventBus';
import {
  computeOfflineFactoryProgression,
  createFactoryInstance,
} from '../core/factorySelectors';
import {
  createInitialCustomizationState,
  createInitialEmpireState,
  createInitialGameState,
  getBaseCookiesPerSecond,
  type GameState,
  type GameStore,
} from '../core/gameStore';
import type {GameSystem} from '../core/system';
import {
  BACKGROUND_THEME_BY_ID,
  COOKIE_STYLE_BY_ID,
  FACTORY_BLUEPRINT_BY_ID,
  type AnimationIntensity,
  type BackgroundThemeId,
  type CookieStyleId,
  type FactoryInstance,
} from '../data';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageAdapter | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function clampPct(value: unknown, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, num));
}

function hydrateFactoriesById(
  rawMap: Record<string, Partial<FactoryInstance>> | undefined,
  now: number,
): Record<string, FactoryInstance> {
  if (!rawMap || typeof rawMap !== 'object') return {};
  const result: Record<string, FactoryInstance> = {};
  for (const [id, raw] of Object.entries(rawMap)) {
    const bpId = raw?.blueprintId ?? id;
    const blueprint = FACTORY_BLUEPRINT_BY_ID[bpId];
    if (!blueprint) continue;
    const fresh = createFactoryInstance(blueprint, Number(raw?.createdAt ?? now));
    const maxLvl = blueprint.maxUpgradeLevel;
    const clampLvl = (v: unknown) =>
      Math.max(0, Math.min(maxLvl, Math.floor(Number(v ?? 0) || 0)));

    result[blueprint.id] = {
      ...fresh,
      name:
        typeof raw?.name === 'string' && raw.name.trim()
          ? raw.name.trim().slice(0, 32)
          : fresh.name,
      machineryCondition: clampPct(raw?.machineryCondition, 100),
      maintenanceCondition: clampPct(raw?.maintenanceCondition, 100),
      ingredientQuality: clampPct(raw?.ingredientQuality, fresh.ingredientQuality),
      employeeEfficiency: clampPct(raw?.employeeEfficiency, fresh.employeeEfficiency),
      storageQuality: clampPct(raw?.storageQuality, fresh.storageQuality),
      storedCookies: Math.max(0, Number(raw?.storedCookies ?? 0) || 0),
      batchProgressSeconds: Math.max(
        0,
        Math.min(
          GAME_CONFIG.factory.batchIntervalSeconds,
          Number(raw?.batchProgressSeconds ?? 0) || 0,
        ),
      ),
      upgrades: {
        reliability: clampLvl(raw?.upgrades?.reliability),
        qc: clampLvl(raw?.upgrades?.qc),
        training: clampLvl(raw?.upgrades?.training),
        ingredients: clampLvl(raw?.upgrades?.ingredients),
        storage: clampLvl(raw?.upgrades?.storage),
        automation: clampLvl(raw?.upgrades?.automation),
      },
      managerAssigned: Boolean(raw?.managerAssigned),
      autoMaintainEnabled:
        typeof raw?.autoMaintainEnabled === 'boolean'
          ? raw.autoMaintainEnabled
          : true,
      activeIncidents: Array.isArray(raw?.activeIncidents)
        ? raw.activeIncidents.filter(
            (inc) => inc && typeof inc.expiresAt === 'number' && inc.expiresAt > now,
          )
        : [],
      recentBatches: Array.isArray(raw?.recentBatches)
        ? raw.recentBatches.slice(0, GAME_CONFIG.factory.maxRecentBatches)
        : [],
      recentIncidents: Array.isArray(raw?.recentIncidents)
        ? raw.recentIncidents.slice(0, GAME_CONFIG.factory.maxRecentIncidents)
        : [],
      lifetimeBakedCookies: Math.max(0, Number(raw?.lifetimeBakedCookies ?? 0) || 0),
      lifetimeUsableCookies: Math.max(0, Number(raw?.lifetimeUsableCookies ?? 0) || 0),
      lifetimeWastedCookies: Math.max(0, Number(raw?.lifetimeWastedCookies ?? 0) || 0),
      lifetimeSpoiledCookies: Math.max(0, Number(raw?.lifetimeSpoiledCookies ?? 0) || 0),
      lifetimeRefundsPaid: Math.max(0, Number(raw?.lifetimeRefundsPaid ?? 0) || 0),
      lifetimeMaintenanceSpent: Math.max(
        0,
        Number(raw?.lifetimeMaintenanceSpent ?? 0) || 0,
      ),
      lifetimeCashEarned: Math.max(0, Number(raw?.lifetimeCashEarned ?? 0) || 0),
      perfectStreak: Math.max(0, Math.floor(Number(raw?.perfectStreak ?? 0) || 0)),
      highQualityReported: Boolean(raw?.highQualityReported),
    };
  }
  return result;
}

export function migrateSaveState(
  parsed: Partial<GameState>,
  now = Date.now(),
): GameState | null {
  const version = Number(parsed.schemaVersion ?? 0);
  if (version < 2 || version > GAME_CONFIG.app.schemaVersion) {
    return null;
  }

  const base = createInitialGameState(now);
  const baseEmpire = createInitialEmpireState();
  const parsedEmpire = parsed.empire;

  const hydratedEmpire = parsedEmpire
    ? {
        ...baseEmpire,
        hqUnlocked: Boolean(parsedEmpire.hqUnlocked),
        brand: {
          ...baseEmpire.brand,
          ...(parsedEmpire.brand ?? {}),
        },
        finance: {
          ...baseEmpire.finance,
          ...(parsedEmpire.finance ?? {}),
          cash: Math.max(0, Number(parsedEmpire.finance?.cash ?? 0)),
        },
        purchasedHQUpgradeIds: Array.isArray(parsedEmpire.purchasedHQUpgradeIds)
          ? [...parsedEmpire.purchasedHQUpgradeIds]
          : [],
        propertiesById: {...(parsedEmpire.propertiesById ?? {})},
        factoriesById: hydrateFactoriesById(parsedEmpire.factoriesById, now),
        employeesById: {...(parsedEmpire.employeesById ?? {})},
        newsLog: Array.isArray(parsedEmpire.newsLog)
          ? [...parsedEmpire.newsLog].slice(0, GAME_CONFIG.empire.maxNewsArticles)
          : [],
        unreadNewsCount: Math.max(0, Number(parsedEmpire.unreadNewsCount ?? 0)),
        records: {
          ...baseEmpire.records,
          ...(parsedEmpire.records ?? {}),
          notifiedCookieMilestones: Array.isArray(
            parsedEmpire.records?.notifiedCookieMilestones,
          )
            ? [...parsedEmpire.records.notifiedCookieMilestones]
            : [],
          notifiedCashMilestones: Array.isArray(
            parsedEmpire.records?.notifiedCashMilestones,
          )
            ? [...parsedEmpire.records.notifiedCashMilestones]
            : [],
          notifiedBuildingIds: Array.isArray(
            parsedEmpire.records?.notifiedBuildingIds,
          )
            ? [...parsedEmpire.records.notifiedBuildingIds]
            : [],
        },
        unlockedRecipeIds: Array.isArray(parsedEmpire.unlockedRecipeIds)
          ? [...parsedEmpire.unlockedRecipeIds]
          : [...baseEmpire.unlockedRecipeIds],
        completedContractCount: Number(
          parsedEmpire.completedContractCount ?? 0,
        ),
      }
    : baseEmpire;

  const baseCustomization = createInitialCustomizationState();
  const parsedCustom = parsed.customization;

  const unlockedCookieSet = new Set<CookieStyleId>(
    baseCustomization.unlockedCookieStyleIds,
  );
  if (Array.isArray(parsedCustom?.unlockedCookieStyleIds)) {
    for (const id of parsedCustom.unlockedCookieStyleIds) {
      if (id in COOKIE_STYLE_BY_ID) {
        unlockedCookieSet.add(id);
      }
    }
  }
  const equippedCookie =
    parsedCustom?.equippedCookieStyleId &&
    unlockedCookieSet.has(parsedCustom.equippedCookieStyleId)
      ? parsedCustom.equippedCookieStyleId
      : baseCustomization.equippedCookieStyleId;

  const unlockedBgSet = new Set<BackgroundThemeId>(
    baseCustomization.unlockedBackgroundThemeIds,
  );
  if (Array.isArray(parsedCustom?.unlockedBackgroundThemeIds)) {
    for (const id of parsedCustom.unlockedBackgroundThemeIds) {
      if (id in BACKGROUND_THEME_BY_ID) {
        unlockedBgSet.add(id);
      }
    }
  }
  const equippedBg =
    parsedCustom?.equippedBackgroundThemeId &&
    unlockedBgSet.has(parsedCustom.equippedBackgroundThemeId)
      ? parsedCustom.equippedBackgroundThemeId
      : baseCustomization.equippedBackgroundThemeId;

  const rawIntensity = parsed.settings?.animationIntensity;
  const validIntensity: AnimationIntensity =
    rawIntensity === 'calm' ||
    rawIntensity === 'lively' ||
    rawIntensity === 'reduced'
      ? rawIntensity
      : base.settings.animationIntensity;

  return {
    ...base,
    schemaVersion: GAME_CONFIG.app.schemaVersion,
    cookies: Number(parsed.cookies ?? 0),
    cookiesBakedThisRun: Number(parsed.cookiesBakedThisRun ?? 0),
    lifetimeCookiesBaked: Number(parsed.lifetimeCookiesBaked ?? 0),
    buildings: {...(parsed.buildings ?? {})},
    purchasedUpgradeIds: Array.isArray(parsed.purchasedUpgradeIds)
      ? [...parsed.purchasedUpgradeIds]
      : [],
    unlockedAchievementIds: Array.isArray(parsed.unlockedAchievementIds)
      ? [...parsed.unlockedAchievementIds]
      : [],
    activeBuffs: [],
    activeGoldenCookie: null,
    offlineReport: null,
    prestige: {
      ...base.prestige,
      ...(parsed.prestige ?? {}),
    },
    stats: {
      ...base.stats,
      ...(parsed.stats ?? {}),
    },
    settings: {
      ...base.settings,
      ...(parsed.settings ?? {}),
      animationIntensity: validIntensity,
      newsTickerEnabled:
        typeof parsed.settings?.newsTickerEnabled === 'boolean'
          ? parsed.settings.newsTickerEnabled
          : base.settings.newsTickerEnabled,
    },
    customization: {
      equippedCookieStyleId: equippedCookie,
      equippedBackgroundThemeId: equippedBg,
      unlockedCookieStyleIds: Array.from(unlockedCookieSet),
      unlockedBackgroundThemeIds: Array.from(unlockedBgSet),
    },
    empire: hydratedEmpire,
  };
}

export class PersistenceSystem implements GameSystem {
  readonly id = 'persistence';
  private readonly storage: StorageAdapter | null;
  private unsubStore: (() => void) | null = null;
  private unsubReset: (() => void) | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private visibilityHandler: (() => void) | null = null;
  private pageHideHandler: (() => void) | null = null;

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
    storage?: StorageAdapter | null,
  ) {
    this.storage = storage === undefined ? getDefaultStorage() : storage;
  }

  init(): void {
    this.load();

    this.unsubStore = this.store.subscribe(() => {
      this.scheduleSave();
    });

    this.unsubReset = this.events.on('state:reset', () => {
      this.clearStorage();
    });

    if (typeof document !== 'undefined') {
      this.visibilityHandler = () => {
        if (document.visibilityState === 'hidden') {
          this.saveNow();
        }
      };
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }

    if (typeof window !== 'undefined') {
      this.pageHideHandler = () => {
        this.saveNow();
      };
      window.addEventListener('pagehide', this.pageHideHandler);
    }
  }

  load(now = Date.now()): void {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(GAME_CONFIG.app.storageKey);
      if (!raw) return;

      const parsed = JSON.parse(raw) as Partial<GameState>;
      const hydrated = migrateSaveState(parsed, now);
      if (!hydrated) return;

      this.store.hydrate(hydrated);

      const elapsedSeconds = Math.min(
        GAME_CONFIG.app.maxOfflineSeconds,
        Math.max(0, (now - hydrated.stats.lastSavedAt) / 1000),
      );
      const baseCps = getBaseCookiesPerSecond(hydrated);

      if (elapsedSeconds >= GAME_CONFIG.app.minOfflineSecondsForReport) {
        const offlineBaseCookies =
          baseCps > 0
            ? Math.floor(
                baseCps * elapsedSeconds * GAME_CONFIG.app.offlineEfficiency,
              )
            : 0;

        const offlineFactory = hydrated.empire.hqUnlocked
          ? computeOfflineFactoryProgression(hydrated, elapsedSeconds, now)
          : null;
        if (
          offlineFactory &&
          Object.keys(offlineFactory.updatedFactoriesById).length > 0
        ) {
          this.store.replaceFactories(offlineFactory.updatedFactoriesById);
        }

        const offlineEarned =
          offlineBaseCookies + (offlineFactory?.usableCookies ?? 0);

        let offlineNetCash = 0;
        let offlineExpenses = 0;
        let wasThrottled = false;

        if (hydrated.empire.hqUnlocked) {
          const snap = getFinanceSnapshot(hydrated, now);
          const grossOffline =
            snap.grossRevenuePerSec *
              elapsedSeconds *
              GAME_CONFIG.app.offlineEfficiency +
            (offlineFactory?.cashEarned ?? 0);
          const expensesOffline = snap.totalExpensesPerSec * elapsedSeconds;
          const prevCash = hydrated.empire.finance.cash;
          const rawNextCash = prevCash + grossOffline - expensesOffline;
          wasThrottled = rawNextCash <= 0 && expensesOffline > grossOffline;
          offlineNetCash = Math.max(0, rawNextCash - prevCash);
          offlineExpenses = Math.min(expensesOffline, prevCash + grossOffline);

          if (grossOffline > 0 || expensesOffline > 0) {
            this.store.applyFinanceTick(
              grossOffline,
              expensesOffline,
              wasThrottled,
              offlineEarned,
              snap.grossRevenuePerSec,
            );
            if (offlineNetCash > 0) {
              this.events.emit('finance:cash_earned', {
                amount: offlineNetCash,
                source: 'offline',
              });
            }
          }
        }

        if (offlineEarned > 0 || offlineNetCash > 0.01) {
          if (offlineEarned > 0) {
            this.store.addCookies(offlineEarned, false);
          }
          const report = {
            secondsAway: Math.floor(elapsedSeconds),
            cookiesEarned: offlineEarned,
            cashEarned: offlineNetCash > 0.01 ? offlineNetCash : undefined,
            expensesPaid: offlineExpenses > 0.01 ? offlineExpenses : undefined,
            wasThrottled,
            factoryUsableCookies:
              offlineFactory && offlineFactory.usableCookies > 0
                ? offlineFactory.usableCookies
                : undefined,
            factoryWastedCookies:
              offlineFactory && offlineFactory.wastedCookies > 0
                ? offlineFactory.wastedCookies
                : undefined,
            factoriesNeedingCare:
              offlineFactory && offlineFactory.factoriesNeedingCare > 0
                ? offlineFactory.factoriesNeedingCare
                : undefined,
          };
          this.store.setOfflineReport(report);
          if (offlineEarned > 0) {
            this.events.emit('economy:cookies_earned', {
              amount: offlineEarned,
              source: 'offline',
            });
          }
          this.events.emit('offline:earnings_calculated', {report});
        }
      }
    } catch {
      // Ignore corrupted save data and boot with fresh state.
    }
  }

  private scheduleSave(): void {
    if (this.saveTimer !== null) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.saveNow();
    }, GAME_CONFIG.app.autoSaveIntervalMs);
  }

  saveNow(now = Date.now()): void {
    if (!this.storage) return;
    try {
      this.store.touchSavedTimestamp(now);
      const state = this.store.getState();
      const serializable: GameState = {
        ...state,
        activeGoldenCookie: null,
        offlineReport: null,
      };
      this.storage.setItem(
        GAME_CONFIG.app.storageKey,
        JSON.stringify(serializable),
      );
    } catch {
      // Ignore storage quota / private mode failures.
    }
  }

  private clearStorage(): void {
    if (this.saveTimer !== null) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (!this.storage) return;
    try {
      this.storage.removeItem(GAME_CONFIG.app.storageKey);
    } catch {
      // Ignore storage failures.
    }
  }

  dispose(): void {
    this.saveNow();
    if (this.saveTimer !== null) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    this.unsubStore?.();
    this.unsubReset?.();
    if (typeof document !== 'undefined' && this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
    }
    if (typeof window !== 'undefined' && this.pageHideHandler) {
      window.removeEventListener('pagehide', this.pageHideHandler);
    }
  }
}
