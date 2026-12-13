import {GAME_CONFIG} from '../config/gameConfig';
import {
  BATCH_QUALITY_META,
  FACTORY_BLUEPRINT_BY_ID,
  FACTORY_INCIDENT_META,
  FACTORY_UPGRADE_TRACK_BY_ID,
  FACTORY_UPGRADE_TRACKS,
  type BatchQualityTier,
  type FactoryBlueprint,
  type FactoryIncidentType,
  type FactoryInstance,
  type FactoryOperatingStatus,
  type FactoryQualityOdds,
  type FactorySnapshot,
  type FactoryUpgradeTrackId,
} from '../data';
import {getCrewPerkSummary} from './cultureSelectors';
import {getFinanceSnapshot, getReputationSummary} from './empireSelectors';
import {
  formatCookies,
  getActiveAlchemyMutation,
  getActiveBuffMultiplier,
  getActiveDimensionDefinition,
  getCollectionMasteryMultiplier,
  getHQCookieSynergyMultiplier,
  getMultiverseRelicCpsMultiplier,
  getPrestigeMultiplier,
  type GameState,
} from './gameStore';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function createFactoryInstance(
  blueprint: FactoryBlueprint,
  now = Date.now(),
): FactoryInstance {
  return {
    id: blueprint.id,
    blueprintId: blueprint.id,
    plotId: blueprint.plotId,
    name: blueprint.name,
    tier: blueprint.tier,
    createdAt: now,
    machineryCondition: 100,
    maintenanceCondition: 100,
    ingredientQuality: 72,
    employeeEfficiency: 72,
    storageQuality: 70,
    storedCookies: 0,
    batchProgressSeconds: 0,
    upgrades: {
      reliability: 0,
      qc: 0,
      training: 0,
      ingredients: 0,
      storage: 0,
      automation: 0,
    },
    managerAssigned: false,
    autoMaintainEnabled: true,
    activeIncidents: [],
    recentBatches: [],
    recentIncidents: [],
    lifetimeBakedCookies: 0,
    lifetimeUsableCookies: 0,
    lifetimeWastedCookies: 0,
    lifetimeSpoiledCookies: 0,
    lifetimeRefundsPaid: 0,
    lifetimeMaintenanceSpent: 0,
    lifetimeCashEarned: 0,
    perfectStreak: 0,
    highQualityReported: false,
  };
}

export function getFactoryUpgradeCost(
  blueprint: FactoryBlueprint,
  trackId: FactoryUpgradeTrackId,
  currentLevel: number,
): number {
  const track = FACTORY_UPGRADE_TRACK_BY_ID[trackId];
  return Math.ceil(
    blueprint.purchaseCashCost *
      track.baseCostRatio *
      Math.pow(track.costGrowth, currentLevel),
  );
}

export interface FactoryMilestoneCheck {
  readonly id: string;
  readonly label: string;
  readonly met: boolean;
  readonly progressText: string;
}

export interface FactoryUnlockStatus {
  readonly unlocked: boolean;
  readonly requirements: readonly FactoryMilestoneCheck[];
}

export function getFactoryTotalUpgradeLevels(factory: FactoryInstance): number {
  return FACTORY_UPGRADE_TRACKS.reduce(
    (sum, track) => sum + factory.upgrades[track.id],
    0,
  );
}

export function getFactoryUnlockStatus(
  state: GameState,
  blueprint: FactoryBlueprint,
): FactoryUnlockStatus {
  const req = blueprint.unlockRequirements;
  const requirements: FactoryMilestoneCheck[] = [];

  if (req.requiredFactoryId) {
    const priorBlueprint = FACTORY_BLUEPRINT_BY_ID[req.requiredFactoryId];
    const priorName = priorBlueprint?.name ?? 'Previous Factory';
    const priorOwned = state.empire.factoriesById[req.requiredFactoryId];
    const minLevels = req.requiredFactoryTotalUpgradeLevels ?? 0;

    if (minLevels > 0) {
      const currentLevels = priorOwned
        ? getFactoryTotalUpgradeLevels(priorOwned)
        : 0;
      requirements.push({
        id: 'prior_factory_upgrades',
        label: `Own ${priorName} (${minLevels}+ upgrades)`,
        met: Boolean(priorOwned) && currentLevels >= minLevels,
        progressText: priorOwned ? `${currentLevels}/${minLevels}` : 'Unowned',
      });
    } else {
      requirements.push({
        id: 'prior_factory',
        label: `Own ${priorName}`,
        met: Boolean(priorOwned),
        progressText: priorOwned ? 'Owned' : 'Unowned',
      });
    }
  }

  const hqOwned = state.empire.purchasedHQUpgradeIds.length;
  requirements.push({
    id: 'hq_upgrades',
    label: `HQ Upgrades owned`,
    met: hqOwned >= req.minHQUpgrades,
    progressText: `${hqOwned}/${req.minHQUpgrades}`,
  });

  const rep = getReputationSummary(state);
  requirements.push({
    id: 'reputation_stars',
    label: `Bakery Reputation`,
    met: rep.stars >= req.minReputationStars,
    progressText: `${rep.stars}★/${req.minReputationStars}★`,
  });

  if (req.minLifetimeCookies && req.minLifetimeCookies > 0) {
    const baked = state.lifetimeCookiesBaked;
    requirements.push({
      id: 'lifetime_cookies',
      label: `Lifetime cookies baked`,
      met: baked >= req.minLifetimeCookies,
      progressText: `${formatCookies(Math.min(baked, req.minLifetimeCookies))}/${formatCookies(req.minLifetimeCookies)}`,
    });
  }

  return {
    unlocked: requirements.every((item) => item.met),
    requirements,
  };
}

export function getFactoryStorageCapacity(
  factory: FactoryInstance,
  blueprint: FactoryBlueprint,
): number {
  return Math.round(
    blueprint.baseStorageCapacity * (1 + factory.upgrades.storage * 0.45),
  );
}

export function getFactoryTargetSubMetrics(factory: FactoryInstance): {
  ingredientQuality: number;
  employeeEfficiency: number;
  storageQuality: number;
} {
  return {
    ingredientQuality: clamp(72 + factory.upgrades.ingredients * 7, 50, 100),
    employeeEfficiency: clamp(72 + factory.upgrades.training * 7, 50, 100),
    storageQuality: clamp(70 + factory.upgrades.storage * 7.5, 50, 100),
  };
}

export function getFactoryWearRatesPerMinute(
  factory: FactoryInstance,
  blueprint: FactoryBlueprint,
): {machineryPerMin: number; maintenancePerMin: number} {
  const reliabilityReduction = Math.pow(0.86, factory.upgrades.reliability);
  const automationLoad = 1 + factory.upgrades.automation * 0.08;
  return {
    machineryPerMin:
      blueprint.baseWearPerMinute * reliabilityReduction * automationLoad,
    maintenancePerMin:
      blueprint.baseMaintenanceDecayPerMinute *
      Math.pow(0.9, factory.upgrades.reliability),
  };
}

export function getFactoryRepairCost(
  factory: FactoryInstance,
  blueprint: FactoryBlueprint,
  kind: 'machinery' | 'maintenance',
  now = Date.now(),
  discount = 0,
): number {
  const active = factory.activeIncidents.filter((inc) => inc.expiresAt > now);
  const missing =
    kind === 'machinery'
      ? Math.max(0, 100 - factory.machineryCondition)
      : Math.max(0, 100 - factory.maintenanceCondition);
  const hasMatchingFault = active.some((inc) => {
    const channel = FACTORY_INCIDENT_META[inc.type].repairChannel;
    return channel === kind || channel === 'both';
  });

  if (missing < 0.5 && !hasMatchingFault) return 0;

  const base =
    kind === 'machinery' ? blueprint.baseRepairCost : blueprint.baseServiceCost;
  const wearFraction = Math.max(missing / 100, hasMatchingFault ? 0.25 : 0);
  const faultSurcharge = hasMatchingFault ? base * 0.22 : 0;
  const rawCost = base * wearFraction + faultSurcharge;
  return Math.max(5, Math.ceil(rawCost * (1 - clamp(discount, 0, 0.5))));
}

export function getFactoryUpkeepPerSec(
  factory: FactoryInstance,
  blueprint: FactoryBlueprint,
): number {
  let upgradeUpkeep = 0;
  for (const track of FACTORY_UPGRADE_TRACKS) {
    const lvl = factory.upgrades[track.id];
    if (lvl > 0) {
      upgradeUpkeep += blueprint.baseUtilitiesPerSec * track.upkeepRatio * lvl * 4;
    }
  }
  return (
    blueprint.baseRentPerSec +
    blueprint.baseUtilitiesPerSec +
    upgradeUpkeep
  );
}

export function getTotalFactoryRentAndUtilities(state: GameState): {
  rentPerSec: number;
  utilitiesPerSec: number;
  upkeepPerSec: number;
  managerWagesPerSec: number;
} {
  let rentPerSec = 0;
  let utilitiesPerSec = 0;
  let upkeepPerSec = 0;
  let managerWagesPerSec = 0;

  for (const factory of Object.values(state.empire.factoriesById)) {
    const bp = FACTORY_BLUEPRINT_BY_ID[factory.blueprintId];
    if (!bp) continue;
    rentPerSec += bp.baseRentPerSec;
    utilitiesPerSec += bp.baseUtilitiesPerSec;
    for (const track of FACTORY_UPGRADE_TRACKS) {
      const lvl = factory.upgrades[track.id];
      if (lvl > 0) {
        upkeepPerSec += bp.baseUtilitiesPerSec * track.upkeepRatio * lvl * 4;
      }
    }
    if (factory.managerAssigned) {
      managerWagesPerSec += bp.managerWagePerSec;
    }
  }

  return {rentPerSec, utilitiesPerSec, upkeepPerSec, managerWagesPerSec};
}

export function getFactoryQualityOdds(
  factory: FactoryInstance,
  now = Date.now(),
): FactoryQualityOdds {
  const active = factory.activeIncidents.filter((inc) => inc.expiresAt > now);
  const mach = clamp(factory.machineryCondition, 0, 100);
  const maint = clamp(factory.maintenanceCondition, 0, 100);
  const ing = clamp(factory.ingredientQuality, 0, 100);
  const emp = clamp(factory.employeeEfficiency, 0, 100);
  const storage = clamp(factory.storageQuality, 0, 100);
  const qcMitigation = Math.pow(0.8, factory.upgrades.qc);

  const healthComposite =
    mach * 0.3 + maint * 0.25 + ing * 0.2 + emp * 0.15 + storage * 0.1;

  const hasOvenFault = active.some((i) => i.type === 'oven_malfunction');
  const hasBrokenMach = active.some((i) => i.type === 'broken_machinery');
  const hasEmployeeMistake = active.some((i) => i.type === 'employee_mistake');
  const hasPoorStorage = active.some((i) => i.type === 'poor_storage');

  // Defect weights scale directly from real metric deficiencies.
  const wearDeficit = Math.max(0, 92 - mach) / 92;
  const maintDeficit = Math.max(0, 92 - maint) / 92;
  const empDeficit = Math.max(0, 95 - emp) / 95;
  const ingDeficit = Math.max(0, 95 - ing) / 95;

  let burnt =
    (Math.pow(wearDeficit, 1.4) * 0.24 +
      Math.pow(maintDeficit, 1.3) * 0.16 +
      (hasOvenFault ? 0.22 : 0)) *
    qcMitigation;
  let undercooked =
    (Math.pow(maintDeficit, 1.35) * 0.2 +
      Math.pow(empDeficit, 1.3) * 0.14 +
      (hasEmployeeMistake ? 0.18 : 0)) *
    qcMitigation;
  let defective =
    (Math.pow(wearDeficit, 1.8) * 0.2 +
      Math.pow(ingDeficit, 1.5) * 0.12 +
      (hasBrokenMach ? 0.24 : 0) +
      (hasPoorStorage ? 0.08 : 0)) *
    qcMitigation;

  // Cursed batches are rare and only appear when overall factory care is severely neglected.
  const severeNeglect = Math.max(0, 45 - Math.min(mach, maint)) / 45;
  let cursed =
    severeNeglect > 0
      ? (Math.pow(severeNeglect, 1.7) * 0.09 + (hasBrokenMach ? 0.03 : 0)) *
        qcMitigation
      : 0;

  const totalDefect = burnt + undercooked + defective + cursed;
  const maxDefectCap = 0.88;
  if (totalDefect > maxDefectCap) {
    const scale = maxDefectCap / totalDefect;
    burnt *= scale;
    undercooked *= scale;
    defective *= scale;
    cursed *= scale;
  }

  const healthyPool = Math.max(0.12, 1 - (burnt + undercooked + defective + cursed));
  const perfectShare = clamp(
    0.18 +
      (healthComposite / 100) * 0.42 +
      factory.upgrades.qc * 0.06 +
      factory.upgrades.ingredients * 0.05,
    0.1,
    0.85,
  );
  const perfect = healthyPool * perfectShare;
  const good = healthyPool - perfect;

  return {
    perfect,
    good,
    undercooked,
    burnt,
    defective,
    cursed,
  };
}

export function rollBatchQuality(
  odds: FactoryQualityOdds,
  rng: () => number = Math.random,
): BatchQualityTier {
  const roll = clamp(rng(), 0, 0.999999);
  const order: readonly BatchQualityTier[] = [
    'perfect',
    'good',
    'undercooked',
    'burnt',
    'defective',
    'cursed',
  ];
  let cumulative = 0;
  for (const tier of order) {
    cumulative += odds[tier];
    if (roll < cumulative) return tier;
  }
  return 'good';
}

export function getFactoryIncidentProbabilities(
  factory: FactoryInstance,
  blueprint: FactoryBlueprint,
  now = Date.now(),
): Partial<Record<FactoryIncidentType, number>> {
  const active = factory.activeIncidents.filter((inc) => inc.expiresAt > now);
  const activeSet = new Set(active.map((i) => i.type));
  const mach = factory.machineryCondition;
  const maint = factory.maintenanceCondition;
  const storage = factory.storageQuality;
  const emp = factory.employeeEfficiency;
  const ing = factory.ingredientQuality;
  const reliabilityShield = Math.pow(0.84, factory.upgrades.reliability);
  const storageCap = getFactoryStorageCapacity(factory, blueprint);
  const storageFill = storageCap > 0 ? factory.storedCookies / storageCap : 0;

  const probs: Partial<Record<FactoryIncidentType, number>> = {};

  if (!activeSet.has('oven_malfunction') && mach < 78) {
    probs.oven_malfunction =
      Math.pow((78 - mach) / 78, 1.5) * 0.11 * reliabilityShield;
  }
  if (!activeSet.has('broken_machinery') && mach < 62) {
    probs.broken_machinery =
      Math.pow((62 - mach) / 62, 1.7) * 0.09 * reliabilityShield;
  }
  if (!activeSet.has('ingredient_shortage') && ing < 78) {
    probs.ingredient_shortage = Math.pow((78 - ing) / 78, 1.5) * 0.06;
  }
  if (!activeSet.has('poor_storage') && (storage < 76 || storageFill > 0.85)) {
    const deficit = Math.max(0, 76 - storage) / 76;
    const fillPressure = storageFill > 0.85 ? 0.04 : 0;
    probs.poor_storage = Math.pow(deficit, 1.4) * 0.07 + fillPressure;
  }
  if (
    factory.storedCookies >= 25 &&
    (storage < 72 || activeSet.has('poor_storage') || storageFill > 0.9)
  ) {
    const deficit = Math.max(0, 72 - storage) / 72;
    probs.spoiled_inventory =
      Math.pow(deficit, 1.4) * 0.08 + (activeSet.has('poor_storage') ? 0.09 : 0);
  }
  if (!activeSet.has('employee_mistake') && emp < 82) {
    probs.employee_mistake =
      Math.pow((82 - emp) / 82, 1.4) *
      0.07 *
      Math.pow(0.85, factory.upgrades.training);
  }
  if (!activeSet.has('power_outage') && mach < 70) {
    probs.power_outage =
      Math.pow((70 - mach) / 70, 1.8) * 0.045 * reliabilityShield;
  }
  if (!activeSet.has('temporary_shutdown') && (mach < 34 || maint < 28)) {
    const severity = Math.max(
      Math.max(0, 34 - mach) / 34,
      Math.max(0, 28 - maint) / 28,
    );
    probs.temporary_shutdown =
      Math.pow(severity, 1.5) * 0.14 * reliabilityShield;
  }

  return probs;
}

export function getExpectedUsableYieldRatio(odds: FactoryQualityOdds): number {
  return (
    odds.perfect * BATCH_QUALITY_META.perfect.usableRatio +
    odds.good * BATCH_QUALITY_META.good.usableRatio +
    odds.undercooked * BATCH_QUALITY_META.undercooked.usableRatio +
    odds.burnt * BATCH_QUALITY_META.burnt.usableRatio +
    odds.defective * BATCH_QUALITY_META.defective.usableRatio +
    odds.cursed * BATCH_QUALITY_META.cursed.usableRatio
  );
}

export function getFactorySnapshot(
  state: GameState,
  factory: FactoryInstance,
  now = Date.now(),
  includeTransientBuffs = true,
): FactorySnapshot {
  const blueprint = FACTORY_BLUEPRINT_BY_ID[factory.blueprintId];
  const active = factory.activeIncidents.filter((inc) => inc.expiresAt > now);
  const isShutdown = active.some((inc) => inc.type === 'temporary_shutdown');

  const reasons: string[] = [];

  // Base mechanical & crew efficiency
  const machFactor = 0.45 + 0.55 * (clamp(factory.machineryCondition, 0, 100) / 100);
  const maintFactor = 0.6 + 0.4 * (clamp(factory.maintenanceCondition, 0, 100) / 100);
  const crewFactor = 0.72 + 0.28 * (clamp(factory.employeeEfficiency, 0, 100) / 100);

  if (factory.machineryCondition < 80) {
    reasons.push(
      `Worn machinery (${Math.round(factory.machineryCondition)}% condition)`,
    );
  }
  if (factory.maintenanceCondition < 78) {
    reasons.push(
      `Overdue maintenance (${Math.round(factory.maintenanceCondition)}%)`,
    );
  }
  if (factory.employeeEfficiency < 75) {
    reasons.push(
      `Crew efficiency low (${Math.round(factory.employeeEfficiency)}%)`,
    );
  }

  let incidentPenalty = 0;
  for (const inc of active) {
    const meta = FACTORY_INCIDENT_META[inc.type];
    incidentPenalty += inc.efficiencyPenalty;
    const secs = Math.max(1, Math.ceil((inc.expiresAt - now) / 1000));
    reasons.push(
      `${meta.label} (-${Math.round(inc.efficiencyPenalty * 100)}%, ${secs}s)`,
    );
  }

  let rawEff = isShutdown
    ? 0
    : machFactor * maintFactor * crewFactor * Math.max(0.15, 1 - incidentPenalty);

  if (state.empire.finance.isThrottled && !isShutdown) {
    rawEff *= GAME_CONFIG.empire.lowCashEfficiencyMultiplier;
    reasons.push('Low Cash Eco Slowdown (50%)');
  }

  const productionEfficiency = Math.round(clamp(rawEff * 100, 0, 100));

  const odds = getFactoryQualityOdds(factory, now);
  const expectedYield = getExpectedUsableYieldRatio(odds);
  const defectiveRatePct = Math.round(
    clamp(
      (odds.undercooked + odds.burnt + odds.defective + odds.cursed) * 100,
      0,
      100,
    ),
  );
  const crewQualityBonus = getCrewPerkSummary(state).qualityBonus;
  const qualityRating = Math.round(
    clamp(expectedYield * 100 + crewQualityBonus, 0, 100),
  );

  const automationMult = 1 + factory.upgrades.automation * 0.28;
  const dim = getActiveDimensionDefinition(state);
  const mut = includeTransientBuffs ? getActiveAlchemyMutation(state, now) : null;
  const transientMult = includeTransientBuffs
    ? getActiveBuffMultiplier(state, 'frenzy', now) *
      getActiveBuffMultiplier(state, 'sponsor_boost', now) *
      (mut?.cpsMultiplier ?? 1)
    : 1;
  const globalMult =
    getPrestigeMultiplier(state) *
    getHQCookieSynergyMultiplier(state) *
    getCollectionMasteryMultiplier(state) *
    getMultiverseRelicCpsMultiplier(state) *
    dim.cpsMultiplier *
    transientMult;
  const expectedCookiesPerBatch = blueprint
    ? Math.round(
        blueprint.baseCookiesPerBatch *
          automationMult *
          globalMult *
          (productionEfficiency / 100),
      )
    : 0;

  const batchInterval = GAME_CONFIG.factory.batchIntervalSeconds;
  const effectiveUsableCookiesPerSec =
    (expectedCookiesPerBatch * expectedYield) / batchInterval;

  const storageCapacity = blueprint
    ? getFactoryStorageCapacity(factory, blueprint)
    : 1000;
  const storageFillPct = Math.round(
    clamp((factory.storedCookies / Math.max(1, storageCapacity)) * 100, 0, 100),
  );

  // Estimate per-factory cash value using HQ retail price + reputation
  const financeSnap = getFinanceSnapshot(state, now, includeTransientBuffs);
  const reputation = getReputationSummary(state);
  const qualitySaleBonus =
    odds.perfect * BATCH_QUALITY_META.perfect.saleBonusMultiplier +
    (1 - odds.perfect);
  const estimatedCashPerSec =
    effectiveUsableCookiesPerSec > 0
      ? Math.pow(effectiveUsableCookiesPerSec, 0.65) *
        0.9 *
        Math.max(0.18, financeSnap.retailPricePerCookie) *
        reputation.multiplier *
        qualitySaleBonus
      : 0;

  let status: FactoryOperatingStatus = 'optimal';
  let statusLabel = 'Optimal';
  if (isShutdown) {
    status = 'shutdown';
    statusLabel = 'Shutdown';
  } else if (
    active.some((i) => FACTORY_INCIDENT_META[i.type].severity !== 'minor') ||
    factory.machineryCondition < 45 ||
    factory.maintenanceCondition < 45 ||
    productionEfficiency < 55
  ) {
    status = 'warning';
    statusLabel = 'Warning';
  } else if (
    active.length > 0 ||
    factory.machineryCondition < 75 ||
    factory.maintenanceCondition < 75 ||
    qualityRating < 86
  ) {
    status = 'caution';
    statusLabel = 'Needs Care';
  }

  const discount =
    factory.managerAssigned && blueprint ? blueprint.managerCostDiscount : 0;

  return {
    factoryId: factory.id,
    status,
    statusLabel,
    qualityRating,
    productionEfficiency,
    defectiveRatePct,
    storageCapacity,
    storageFillPct,
    expectedCookiesPerBatch,
    effectiveUsableCookiesPerSec,
    estimatedCashPerSec,
    upkeepPerSec: blueprint ? getFactoryUpkeepPerSec(factory, blueprint) : 0,
    repairMachineryCost: blueprint
      ? getFactoryRepairCost(factory, blueprint, 'machinery', now, discount)
      : 0,
    routineServiceCost: blueprint
      ? getFactoryRepairCost(factory, blueprint, 'maintenance', now, discount)
      : 0,
    qualityOdds: odds,
    efficiencyReasons: reasons,
    hasActiveFaults: active.length > 0,
    isShutdown,
  };
}

export function getFactoryAlertCount(state: GameState, now = Date.now()): number {
  let count = 0;
  for (const factory of Object.values(state.empire.factoriesById)) {
    const snap = getFactorySnapshot(state, factory, now);
    if (snap.status === 'warning' || snap.status === 'shutdown') {
      count++;
    }
  }
  return count;
}

export interface OfflineFactorySummary {
  readonly updatedFactoriesById: Record<string, FactoryInstance>;
  readonly usableCookies: number;
  readonly wastedCookies: number;
  readonly cashEarned: number;
  readonly factoriesNeedingCare: number;
}

export function computeOfflineFactoryProgression(
  state: GameState,
  elapsedSeconds: number,
  now = Date.now(),
): OfflineFactorySummary {
  const existing = state.empire.factoriesById;
  const ids = Object.keys(existing);
  if (ids.length === 0 || elapsedSeconds <= 0) {
    return {
      updatedFactoriesById: existing,
      usableCookies: 0,
      wastedCookies: 0,
      cashEarned: 0,
      factoriesNeedingCare: 0,
    };
  }

  const maxDrop = GAME_CONFIG.factory.offlineMaxConditionDrop;
  const floor = GAME_CONFIG.factory.offlineConditionFloor;
  const elapsedMinutes = elapsedSeconds / 60;
  const batchInterval = GAME_CONFIG.factory.batchIntervalSeconds;

  const updated: Record<string, FactoryInstance> = {};
  let totalUsable = 0;
  let totalWasted = 0;
  let totalCash = 0;
  let needingCare = 0;

  for (const id of ids) {
    const factory = existing[id];
    const bp = FACTORY_BLUEPRINT_BY_ID[factory.blueprintId];
    if (!bp) {
      updated[id] = factory;
      continue;
    }

    // Clear expired incidents without spawning new severe offline incidents.
    const remainingIncidents = factory.activeIncidents.filter(
      (inc) => inc.expiresAt > now,
    );
    const cleanedFactory: FactoryInstance = {
      ...factory,
      activeIncidents: remainingIncidents,
    };

    const snap = getFactorySnapshot(state, cleanedFactory, now, false);
    const batches = Math.floor(elapsedSeconds / batchInterval);
    const offlineEfficiency = GAME_CONFIG.app.offlineEfficiency;
    const rawBaked = Math.floor(
      snap.expectedCookiesPerBatch * batches * offlineEfficiency,
    );
    const yieldRatio = getExpectedUsableYieldRatio(snap.qualityOdds);
    const usable = Math.floor(rawBaked * yieldRatio);
    const wasted = Math.max(0, rawBaked - usable);
    const cash = snap.estimatedCashPerSec * elapsedSeconds * offlineEfficiency;

    // Gentle capped wear (50% slower offline, capped at maxDrop, never below floor).
    const wearRates = getFactoryWearRatesPerMinute(cleanedFactory, bp);
    const offlineFactor = cleanedFactory.managerAssigned && cleanedFactory.autoMaintainEnabled ? 0.25 : 0.45;
    const machDrop = Math.min(maxDrop, wearRates.machineryPerMin * elapsedMinutes * offlineFactor);
    const maintDrop = Math.min(maxDrop, wearRates.maintenancePerMin * elapsedMinutes * offlineFactor);

    const nextMach =
      cleanedFactory.machineryCondition <= floor
        ? cleanedFactory.machineryCondition
        : Math.max(floor, cleanedFactory.machineryCondition - machDrop);
    const nextMaint =
      cleanedFactory.maintenanceCondition <= floor
        ? cleanedFactory.maintenanceCondition
        : Math.max(floor, cleanedFactory.maintenanceCondition - maintDrop);

    if (nextMach < 65 || nextMaint < 65) {
      needingCare++;
    }

    // Auto-ship any remaining stored cookies cleanly during offline window.
    const shippedFromCrate = Math.floor(cleanedFactory.storedCookies);
    const combinedUsable = usable + shippedFromCrate;

    totalUsable += combinedUsable;
    totalWasted += wasted;
    totalCash += cash;

    updated[id] = {
      ...cleanedFactory,
      machineryCondition: nextMach,
      maintenanceCondition: nextMaint,
      storedCookies: 0,
      lifetimeBakedCookies: cleanedFactory.lifetimeBakedCookies + rawBaked,
      lifetimeUsableCookies: cleanedFactory.lifetimeUsableCookies + combinedUsable,
      lifetimeWastedCookies: cleanedFactory.lifetimeWastedCookies + wasted,
      lifetimeCashEarned: cleanedFactory.lifetimeCashEarned + cash,
    };
  }

  return {
    updatedFactoriesById: updated,
    usableCookies: totalUsable,
    wastedCookies: totalWasted,
    cashEarned: totalCash,
    factoriesNeedingCare: needingCare,
  };
}
