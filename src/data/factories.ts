export type BatchQualityTier =
  | 'perfect'
  | 'good'
  | 'undercooked'
  | 'burnt'
  | 'defective'
  | 'cursed';

export interface BatchQualityMeta {
  readonly id: BatchQualityTier;
  readonly label: string;
  readonly usableRatio: number;
  readonly saleBonusMultiplier: number;
  readonly refundRate: number;
  readonly isDefect: boolean;
}

export const BATCH_QUALITY_META: Readonly<
  Record<BatchQualityTier, BatchQualityMeta>
> = {
  perfect: {
    id: 'perfect',
    label: 'Perfect',
    usableRatio: 1.0,
    saleBonusMultiplier: 1.12,
    refundRate: 0,
    isDefect: false,
  },
  good: {
    id: 'good',
    label: 'Good',
    usableRatio: 0.95,
    saleBonusMultiplier: 1.0,
    refundRate: 0,
    isDefect: false,
  },
  undercooked: {
    id: 'undercooked',
    label: 'Undercooked',
    usableRatio: 0.7,
    saleBonusMultiplier: 0.9,
    refundRate: 0.04,
    isDefect: true,
  },
  burnt: {
    id: 'burnt',
    label: 'Burnt',
    usableRatio: 0.55,
    saleBonusMultiplier: 0.85,
    refundRate: 0.08,
    isDefect: true,
  },
  defective: {
    id: 'defective',
    label: 'Defective',
    usableRatio: 0.35,
    saleBonusMultiplier: 0.75,
    refundRate: 0.14,
    isDefect: true,
  },
  cursed: {
    id: 'cursed',
    label: 'Cursed',
    usableRatio: 0.1,
    saleBonusMultiplier: 0.5,
    refundRate: 0.25,
    isDefect: true,
  },
};

export type FactoryIncidentType =
  | 'burnt_batch'
  | 'undercooked_batch'
  | 'oven_malfunction'
  | 'broken_machinery'
  | 'ingredient_shortage'
  | 'poor_storage'
  | 'spoiled_inventory'
  | 'power_outage'
  | 'employee_mistake'
  | 'temporary_shutdown';

export type IncidentSeverity = 'minor' | 'major' | 'critical';
export type IncidentRepairChannel = 'machinery' | 'maintenance' | 'both' | 'none';

export interface FactoryIncidentMeta {
  readonly type: FactoryIncidentType;
  readonly label: string;
  readonly severity: IncidentSeverity;
  readonly durationSeconds: number;
  readonly efficiencyPenalty: number;
  readonly repairChannel: IncidentRepairChannel;
  readonly summary: string;
}

export const FACTORY_INCIDENT_META: Readonly<
  Record<FactoryIncidentType, FactoryIncidentMeta>
> = {
  burnt_batch: {
    type: 'burnt_batch',
    label: 'Burnt Batch',
    severity: 'minor',
    durationSeconds: 0,
    efficiencyPenalty: 0,
    repairChannel: 'none',
    summary: 'Overheated ovens scorched part of the batch.',
  },
  undercooked_batch: {
    type: 'undercooked_batch',
    label: 'Undercooked Batch',
    severity: 'minor',
    durationSeconds: 0,
    efficiencyPenalty: 0,
    repairChannel: 'none',
    summary: 'Uneven oven calibration left doughy centers.',
  },
  oven_malfunction: {
    type: 'oven_malfunction',
    label: 'Oven Malfunction',
    severity: 'major',
    durationSeconds: 40,
    efficiencyPenalty: 0.28,
    repairChannel: 'machinery',
    summary: 'Temperature sensors went rogue, slowing oven throughput by 28%.',
  },
  broken_machinery: {
    type: 'broken_machinery',
    label: 'Broken Machinery',
    severity: 'major',
    durationSeconds: 55,
    efficiencyPenalty: 0.42,
    repairChannel: 'machinery',
    summary: 'A conveyor mixer jammed, cutting output by 42% until repaired.',
  },
  ingredient_shortage: {
    type: 'ingredient_shortage',
    label: 'Ingredient Shortage',
    severity: 'minor',
    durationSeconds: 35,
    efficiencyPenalty: 0.22,
    repairChannel: 'maintenance',
    summary: 'Chocolate chip pallets ran low, slowing line speed by 22%.',
  },
  poor_storage: {
    type: 'poor_storage',
    label: 'Poor Storage Conditions',
    severity: 'minor',
    durationSeconds: 45,
    efficiencyPenalty: 0.14,
    repairChannel: 'maintenance',
    summary: 'Humid storage racks softened cookies and raised spoilage risk.',
  },
  spoiled_inventory: {
    type: 'spoiled_inventory',
    label: 'Spoiled Inventory',
    severity: 'major',
    durationSeconds: 0,
    efficiencyPenalty: 0,
    repairChannel: 'none',
    summary: 'Unshipped cookies in the factory crate spoiled before dispatch.',
  },
  power_outage: {
    type: 'power_outage',
    label: 'Power Outage',
    severity: 'major',
    durationSeconds: 25,
    efficiencyPenalty: 0.6,
    repairChannel: 'both',
    summary: 'Breaker tripped during peak baking, slashing output by 60%.',
  },
  employee_mistake: {
    type: 'employee_mistake',
    label: 'Employee Mistake',
    severity: 'minor',
    durationSeconds: 30,
    efficiencyPenalty: 0.18,
    repairChannel: 'maintenance',
    summary: 'Someone swapped sugar for baking soda and forgot the timer.',
  },
  temporary_shutdown: {
    type: 'temporary_shutdown',
    label: 'Temporary Shutdown',
    severity: 'critical',
    durationSeconds: 60,
    efficiencyPenalty: 1.0,
    repairChannel: 'both',
    summary: 'Safety lock halted baking completely until repaired or reset.',
  },
};

export type FactoryUpgradeTrackId =
  | 'reliability'
  | 'qc'
  | 'training'
  | 'ingredients'
  | 'storage'
  | 'automation';

export interface FactoryUpgradeTrackMeta {
  readonly id: FactoryUpgradeTrackId;
  readonly name: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly baseCostRatio: number;
  readonly costGrowth: number;
  readonly upkeepRatio: number;
}

export const FACTORY_UPGRADE_TRACKS: readonly FactoryUpgradeTrackMeta[] = [
  {
    id: 'reliability',
    name: 'Equipment Reliability',
    shortLabel: 'Reliability',
    description: 'Slows machinery wear by 14% per level and lowers breakdown risk.',
    baseCostRatio: 0.36,
    costGrowth: 2.1,
    upkeepRatio: 0.04,
  },
  {
    id: 'qc',
    name: 'Quality Control Crew',
    shortLabel: 'QC Team',
    description: 'Boosts batch consistency, reduces defective waste and refunds.',
    baseCostRatio: 0.38,
    costGrowth: 2.12,
    upkeepRatio: 0.05,
  },
  {
    id: 'training',
    name: 'Employee Training',
    shortLabel: 'Training',
    description: 'Raises crew efficiency and cuts employee mistake frequency.',
    baseCostRatio: 0.34,
    costGrowth: 2.05,
    upkeepRatio: 0.04,
  },
  {
    id: 'ingredients',
    name: 'Premium Ingredients',
    shortLabel: 'Ingredients',
    description: 'Improves ingredient quality and Perfect batch odds.',
    baseCostRatio: 0.38,
    costGrowth: 2.1,
    upkeepRatio: 0.05,
  },
  {
    id: 'storage',
    name: 'Climate Storage',
    shortLabel: 'Storage',
    description: 'Expands batch crate capacity, speeds auto-shipping, prevents spoilage.',
    baseCostRatio: 0.34,
    costGrowth: 2.05,
    upkeepRatio: 0.03,
  },
  {
    id: 'automation',
    name: 'Line Automation',
    shortLabel: 'Automation',
    description: 'Increases cookies baked per batch by +28% per level.',
    baseCostRatio: 0.48,
    costGrowth: 2.18,
    upkeepRatio: 0.06,
  },
];

export const FACTORY_UPGRADE_TRACK_BY_ID: Readonly<
  Record<FactoryUpgradeTrackId, FactoryUpgradeTrackMeta>
> = Object.fromEntries(
  FACTORY_UPGRADE_TRACKS.map((track) => [track.id, track]),
) as Record<FactoryUpgradeTrackId, FactoryUpgradeTrackMeta>;

export type FactoryTier = 1 | 2 | 3;

export interface FactoryUnlockRequirements {
  readonly minHQUpgrades: number;
  readonly minReputationStars: number;
  readonly minLifetimeCookies?: number;
  readonly requiredFactoryId?: string;
  readonly requiredFactoryTotalUpgradeLevels?: number;
}

export interface FactoryBlueprint {
  readonly id: string;
  readonly plotId: string;
  readonly name: string;
  readonly district: string;
  readonly tier: FactoryTier;
  readonly tagline: string;
  readonly purchaseCashCost: number;
  readonly unlockRequirements: FactoryUnlockRequirements;
  readonly baseCookiesPerBatch: number;
  readonly baseStorageCapacity: number;
  readonly baseWearPerMinute: number;
  readonly baseMaintenanceDecayPerMinute: number;
  readonly baseRepairCost: number;
  readonly baseServiceCost: number;
  readonly baseRentPerSec: number;
  readonly baseUtilitiesPerSec: number;
  readonly maxUpgradeLevel: number;
  readonly managerHireCost: number;
  readonly managerWagePerSec: number;
  readonly managerThreshold: number;
  readonly managerCostDiscount: number;
  readonly managerModeLabel: string;
}

export const FACTORY_BLUEPRINTS: readonly FactoryBlueprint[] = [
  {
    id: 'factory_crumb_creek',
    plotId: 'plot_starter_factory',
    name: 'Crumb Creek Factory',
    district: 'Biscuit Row',
    tier: 1,
    tagline: 'Starter industrial cookie line with twin convection ovens.',
    purchaseCashCost: 12_000,
    unlockRequirements: {
      minHQUpgrades: 2,
      minReputationStars: 2,
      minLifetimeCookies: 15_000,
    },
    baseCookiesPerBatch: 640,
    baseStorageCapacity: 4_500,
    baseWearPerMinute: 3.4,
    baseMaintenanceDecayPerMinute: 4.0,
    baseRepairCost: 950,
    baseServiceCost: 650,
    baseRentPerSec: 1.2,
    baseUtilitiesPerSec: 0.8,
    maxUpgradeLevel: 3,
    managerHireCost: 18_000,
    managerWagePerSec: 1.4,
    managerThreshold: 55,
    managerCostDiscount: 0.08,
    managerModeLabel: 'Routine Auto-Care (at 55% condition)',
  },
  {
    id: 'factory_butterblast_mill',
    plotId: 'plot_butterblast_mill',
    name: 'Butterblast Mill',
    district: 'Caramel Docks',
    tier: 2,
    tagline: 'Mid-tier multi-belt bakehouse with precision proofing chambers.',
    purchaseCashCost: 180_000,
    unlockRequirements: {
      minHQUpgrades: 4,
      minReputationStars: 3,
      requiredFactoryId: 'factory_crumb_creek',
      requiredFactoryTotalUpgradeLevels: 6,
    },
    baseCookiesPerBatch: 4_600,
    baseStorageCapacity: 32_000,
    baseWearPerMinute: 4.1,
    baseMaintenanceDecayPerMinute: 4.6,
    baseRepairCost: 12_000,
    baseServiceCost: 8_200,
    baseRentPerSec: 8.5,
    baseUtilitiesPerSec: 5.5,
    maxUpgradeLevel: 5,
    managerHireCost: 220_000,
    managerWagePerSec: 9.5,
    managerThreshold: 76,
    managerCostDiscount: 0.18,
    managerModeLabel: 'Predictive Auto-Care (at 76% · 18% off)',
  },
  {
    id: 'factory_ohio_giga',
    plotId: 'plot_mega_plant',
    name: 'Ohio Giga-Oven Plant',
    district: 'Industrial Valley',
    tier: 3,
    tagline: 'Colossal automated megafactory engineered for relentless output.',
    purchaseCashCost: 2_200_000,
    unlockRequirements: {
      minHQUpgrades: 6,
      minReputationStars: 4,
      requiredFactoryId: 'factory_butterblast_mill',
      requiredFactoryTotalUpgradeLevels: 12,
    },
    baseCookiesPerBatch: 28_000,
    baseStorageCapacity: 190_000,
    baseWearPerMinute: 4.8,
    baseMaintenanceDecayPerMinute: 5.2,
    baseRepairCost: 115_000,
    baseServiceCost: 78_000,
    baseRentPerSec: 48,
    baseUtilitiesPerSec: 32,
    maxUpgradeLevel: 7,
    managerHireCost: 2_600_000,
    managerWagePerSec: 55,
    managerThreshold: 84,
    managerCostDiscount: 0.25,
    managerModeLabel: 'AI Predictive Maintenance (at 84% · 25% off)',
  },
];

export const FACTORY_BLUEPRINT_BY_ID: Readonly<Record<string, FactoryBlueprint>> =
  Object.fromEntries(FACTORY_BLUEPRINTS.map((bp) => [bp.id, bp]));

export const FACTORY_BLUEPRINT_BY_PLOT_ID: Readonly<
  Record<string, FactoryBlueprint>
> = Object.fromEntries(FACTORY_BLUEPRINTS.map((bp) => [bp.plotId, bp]));

export interface ActiveFactoryIncident {
  readonly id: string;
  readonly type: FactoryIncidentType;
  readonly startedAt: number;
  readonly expiresAt: number;
  readonly efficiencyPenalty: number;
}

export interface FactoryBatchRecord {
  readonly id: string;
  readonly timestamp: number;
  readonly quality: BatchQualityTier;
  readonly totalCookies: number;
  readonly usableCookies: number;
  readonly wastedCookies: number;
  readonly refundPaid: number;
}

export interface FactoryIncidentRecord {
  readonly id: string;
  readonly type: FactoryIncidentType;
  readonly severity: IncidentSeverity;
  readonly timestamp: number;
  readonly headline: string;
  readonly cookiesLost: number;
  readonly cashImpact: number;
}

export interface FactoryUpgradeLevels {
  reliability: number;
  qc: number;
  training: number;
  ingredients: number;
  storage: number;
  automation: number;
}

export interface FactoryInstance {
  readonly id: string;
  readonly blueprintId: string;
  readonly plotId: string;
  name: string;
  readonly tier: FactoryTier;
  readonly createdAt: number;
  machineryCondition: number;
  maintenanceCondition: number;
  ingredientQuality: number;
  employeeEfficiency: number;
  storageQuality: number;
  storedCookies: number;
  batchProgressSeconds: number;
  upgrades: FactoryUpgradeLevels;
  managerAssigned: boolean;
  autoMaintainEnabled: boolean;
  activeIncidents: ActiveFactoryIncident[];
  recentBatches: FactoryBatchRecord[];
  recentIncidents: FactoryIncidentRecord[];
  lifetimeBakedCookies: number;
  lifetimeUsableCookies: number;
  lifetimeWastedCookies: number;
  lifetimeSpoiledCookies: number;
  lifetimeRefundsPaid: number;
  lifetimeMaintenanceSpent: number;
  lifetimeCashEarned: number;
  perfectStreak: number;
  highQualityReported: boolean;
}

export type FactoryOperatingStatus =
  | 'optimal'
  | 'caution'
  | 'warning'
  | 'shutdown';

export interface FactoryQualityOdds {
  readonly perfect: number;
  readonly good: number;
  readonly undercooked: number;
  readonly burnt: number;
  readonly defective: number;
  readonly cursed: number;
}

export interface FactorySnapshot {
  readonly factoryId: string;
  readonly status: FactoryOperatingStatus;
  readonly statusLabel: string;
  readonly qualityRating: number;
  readonly productionEfficiency: number;
  readonly defectiveRatePct: number;
  readonly storageCapacity: number;
  readonly storageFillPct: number;
  readonly expectedCookiesPerBatch: number;
  readonly effectiveUsableCookiesPerSec: number;
  readonly estimatedCashPerSec: number;
  readonly upkeepPerSec: number;
  readonly repairMachineryCost: number;
  readonly routineServiceCost: number;
  readonly qualityOdds: FactoryQualityOdds;
  readonly efficiencyReasons: readonly string[];
  readonly hasActiveFaults: boolean;
  readonly isShutdown: boolean;
}
