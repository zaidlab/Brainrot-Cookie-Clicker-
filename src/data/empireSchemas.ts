import type {FactoryInstance} from './factories';

export type BakeryLogoId =
  | 'golden_cookie'
  | 'crown_whisk'
  | 'oven_flame'
  | 'donut_blimp'
  | 'crumb_gremlin'
  | 'sugar_star'
  | 'aura_crown'
  | 'certified_goat';

export type BakeryThemeId =
  | 'strawberry_glaze'
  | 'honey_butter'
  | 'mint_cream'
  | 'berry_royale'
  | 'mythic_gold';

export interface BakeryThemeDefinition {
  readonly id: BakeryThemeId;
  readonly name: string;
  readonly headerBg: string;
  readonly headerText: string;
  readonly badgeBg: string;
  readonly badgeText: string;
  readonly accentHex: string;
  readonly requiredPeakAura?: number;
}

export interface BakeryLogoDefinition {
  readonly id: BakeryLogoId;
  readonly label: string;
  readonly requiredPeakAura?: number;
}

export interface BakeryBrandState {
  name: string;
  logoId: BakeryLogoId;
  themeId: BakeryThemeId;
  foundedAt: number | null;
}

export type PropertyType = 'hq' | 'factory' | 'warehouse' | 'retail';

export interface PropertyInstance {
  readonly id: string;
  readonly plotId: string;
  readonly type: PropertyType;
  name: string;
  level: number;
  condition: number;
  capacity: number;
  equipmentIds: string[];
  specializationId: string | null;
  assignedEmployeeIds: string[];
  lifetimeCookiesProduced: number;
  lifetimeCashEarned: number;
  createdAt: number;
}

export type EmployeeRole =
  | 'baker'
  | 'cashier'
  | 'cleaner'
  | 'factory_worker'
  | 'manager'
  | 'delivery_driver'
  | 'maintenance';

export interface EmployeeInstance {
  readonly id: string;
  archetypeId?: string;
  name: string;
  title?: string;
  bio?: string;
  perkSummary?: string;
  role: EmployeeRole;
  level: number;
  skill: number;
  productivity: number;
  wagePerSec: number;
  experience: number;
  satisfaction: number;
  assignedPropertyId: string | null;
  hiredAt: number;
  incidentCount?: number;
  recentLogs?: string[];
}

export type HQUpgradeEffectType =
  | 'retail_price_multiplier'
  | 'tap_cash_bonus'
  | 'reputation_bonus'
  | 'utility_discount'
  | 'cookie_synergy_multiplier';

export interface HQUpgradeDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly cashCost: number;
  readonly upkeepPerSec: number;
  readonly effectType: HQUpgradeEffectType;
  readonly effectValue: number;
  readonly secondaryCookieSynergy?: number;
  readonly minReputationLevel?: number;
}

export type NewsCategory =
  | 'opening'
  | 'milestone'
  | 'record'
  | 'economy'
  | 'factory'
  | 'golden'
  | 'award'
  | 'ascension'
  | 'crew'
  | 'rival'
  | 'event'
  | 'community';

export type NewsDeskId = 'breaking' | 'market' | 'crew' | 'rivals' | 'community';

export interface NewsArticle {
  readonly id: string;
  readonly timestamp: number;
  readonly category: NewsCategory;
  readonly desk?: NewsDeskId;
  readonly anchor?: string;
  readonly headline: string;
  readonly body: string;
  readonly pinned?: boolean;
  readonly sourceEvent: string;
}

export interface EmpireRecords {
  peakCps: number;
  peakCashPerSec: number;
  highestSingleTapCash: number;
  notifiedCookieMilestones: number[];
  notifiedCashMilestones: number[];
  notifiedBuildingIds: string[];
}

export interface TownPlotDefinition {
  readonly id: string;
  readonly name: string;
  readonly district: string;
  readonly type: PropertyType;
  readonly description: string;
  readonly estimatedCashCost: number;
  readonly mapX: number;
  readonly mapY: number;
  readonly plannedStage: string;
}

export interface FinanceState {
  cash: number;
  lifetimeCashEarned: number;
  lifetimeExpensesPaid: number;
  isThrottled: boolean;
}

export interface EmpireState {
  hqUnlocked: boolean;
  brand: BakeryBrandState;
  finance: FinanceState;
  purchasedHQUpgradeIds: string[];
  propertiesById: Record<string, PropertyInstance>;
  factoriesById: Record<string, FactoryInstance>;
  employeesById: Record<string, EmployeeInstance>;
  newsLog: NewsArticle[];
  unreadNewsCount: number;
  records: EmpireRecords;
  unlockedRecipeIds: string[];
  completedContractCount: number;
}

export interface FinanceSnapshot {
  readonly retailPricePerCookie: number;
  readonly grossRevenuePerSec: number;
  readonly baseSalesPerSec: number;
  readonly reputationBonusPerSec: number;
  readonly rentPerSec: number;
  readonly utilitiesPerSec: number;
  readonly upkeepPerSec: number;
  readonly wagesPerSec: number;
  readonly totalExpensesPerSec: number;
  readonly netCashPerSec: number;
  readonly efficiencyMultiplier: number;
  readonly isThrottled: boolean;
  readonly cashPerTap: number;
}
