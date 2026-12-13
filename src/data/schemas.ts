export type BuildingIconKey =
  | 'pointer'
  | 'chef'
  | 'sprout'
  | 'pickaxe'
  | 'factory'
  | 'landmark'
  | 'flame'
  | 'sparkles';

export interface BuildingDefinition {
  readonly id: string;
  readonly name: string;
  readonly classicCounterpart: string;
  readonly tagline: string;
  readonly baseCost: number;
  readonly costMultiplier: number;
  readonly baseCps: number;
  readonly iconKey: BuildingIconKey;
  readonly accentColor: string;
  readonly imageUrl?: string;
}

export type UpgradeCategory = 'click' | 'building' | 'global';

export type UpgradeEffectType =
  | 'click_flat'
  | 'click_multiplier'
  | 'click_cps_percent'
  | 'building_multiplier'
  | 'global_multiplier';

export interface UpgradeUnlockRule {
  readonly minTaps?: number;
  readonly minCookiesBaked?: number;
  readonly minBuildingCount?: {
    readonly buildingId: string;
    readonly count: number;
  };
}

export interface UpgradeDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: UpgradeCategory;
  readonly cost: number;
  readonly effectType: UpgradeEffectType;
  readonly effectValue: number;
  readonly targetBuildingId?: string;
  readonly unlockRule: UpgradeUnlockRule;
}

export type AchievementCategory =
  | 'clicks'
  | 'cookies'
  | 'cps'
  | 'buildings'
  | 'golden'
  | 'prestige';

export interface AchievementDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: AchievementCategory;
  readonly threshold: number;
  readonly targetBuildingId?: string;
}

export type GoldenCookieEffectType = 'frenzy' | 'click_frenzy' | 'lucky';

export interface GoldenCookieEffectDefinition {
  readonly type: GoldenCookieEffectType;
  readonly label: string;
  readonly weight: number;
}

export interface ActiveBuff {
  readonly id: string;
  readonly type: 'frenzy' | 'click_frenzy' | 'sponsor_boost';
  readonly label: string;
  readonly multiplier: number;
  readonly startedAt: number;
  readonly expiresAt: number;
}

export interface GoldenCookieSpawn {
  readonly id: string;
  readonly xPercent: number;
  readonly yPercent: number;
  readonly spawnedAt: number;
  readonly expiresAt: number;
  readonly variant?: 'classic' | 'vault_breach';
}

export interface OfflineEarningsReport {
  readonly secondsAway: number;
  readonly cookiesEarned: number;
  readonly cashEarned?: number;
  readonly expensesPaid?: number;
  readonly wasThrottled?: boolean;
  readonly factoryUsableCookies?: number;
  readonly factoryWastedCookies?: number;
  readonly factoriesNeedingCare?: number;
  readonly doubledByAd?: boolean;
}
