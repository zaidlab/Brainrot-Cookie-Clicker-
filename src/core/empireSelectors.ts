import {GAME_CONFIG} from '../config/gameConfig';
import {
  FACTORY_BLUEPRINT_BY_ID,
  FACTORY_UPGRADE_TRACKS,
  HQ_UPGRADE_DEFINITIONS,
  type FinanceSnapshot,
} from '../data';
import {getCrewPerkSummary} from './cultureSelectors';
import {
  getActiveAlchemyMutation,
  getActiveBuffMultiplier,
  getBaseCookiesPerSecond,
  getPrestigeMultiplier,
  getTotalBuildingsOwned,
  type GameState,
} from './gameStore';

export function canUnlockHQ(state: GameState): boolean {
  return (
    !state.empire.hqUnlocked &&
    state.lifetimeCookiesBaked >= GAME_CONFIG.empire.hqUnlockCookies
  );
}

export interface ReputationSummary {
  readonly stars: number;
  readonly title: string;
  readonly score: number;
  readonly multiplier: number;
}

const REPUTATION_RANKS: ReadonlyArray<{minScore: number; title: string}> = [
  {minScore: 0, title: 'Neighborhood Stand'},
  {minScore: 12, title: 'Local Crumb Spot'},
  {minScore: 30, title: 'Trending Bakehouse'},
  {minScore: 60, title: 'Viral Pastry Brand'},
  {minScore: 110, title: 'Regional Cookie Mogul'},
  {minScore: 180, title: 'Brainrot Bakery Icon'},
];

export function getReputationSummary(state: GameState): ReputationSummary {
  const awardsScore = state.unlockedAchievementIds.length * 4;
  const hqUpgradesScore = state.empire.purchasedHQUpgradeIds.length * 8;
  const buildingsScore = Math.min(40, Math.floor(getTotalBuildingsOwned(state) / 3));
  const prestigeScore = state.prestige.ascensions * 25;
  const propertyScore =
    (Math.max(0, Object.keys(state.empire.propertiesById).length - 1) +
      Object.keys(state.empire.factoriesById).length) *
    15;

  const score =
    awardsScore +
    hqUpgradesScore +
    buildingsScore +
    prestigeScore +
    propertyScore;

  let stars = 1;
  let title = REPUTATION_RANKS[0].title;
  for (let i = 0; i < REPUTATION_RANKS.length; i++) {
    if (score >= REPUTATION_RANKS[i].minScore) {
      stars = Math.min(5, i + 1);
      title = REPUTATION_RANKS[i].title;
    }
  }

  let bonusFromUpgrades = 0;
  for (const upgrade of HQ_UPGRADE_DEFINITIONS) {
    if (
      upgrade.effectType === 'reputation_bonus' &&
      state.empire.purchasedHQUpgradeIds.includes(upgrade.id)
    ) {
      bonusFromUpgrades += upgrade.effectValue;
    }
  }

  const crewPerks = getCrewPerkSummary(state);
  const multiplier =
    1 + (stars - 1) * 0.12 + bonusFromUpgrades + crewPerks.reputationBonus;
  return {stars, title, score, multiplier};
}

export function getFinanceSnapshot(
  state: GameState,
  now = Date.now(),
  includeTransientBuffs = true,
): FinanceSnapshot {
  if (!state.empire.hqUnlocked) {
    return {
      retailPricePerCookie: 0,
      grossRevenuePerSec: 0,
      baseSalesPerSec: 0,
      reputationBonusPerSec: 0,
      rentPerSec: 0,
      utilitiesPerSec: 0,
      upkeepPerSec: 0,
      wagesPerSec: 0,
      totalExpensesPerSec: 0,
      netCashPerSec: 0,
      efficiencyMultiplier: 1,
      isThrottled: false,
      cashPerTap: 0,
    };
  }

  let retailPriceMult = 1;
  let tapCashBonus = 0;
  let utilityDiscount = 0;
  let upkeepPerSec = 0;

  for (const upgrade of HQ_UPGRADE_DEFINITIONS) {
    if (!state.empire.purchasedHQUpgradeIds.includes(upgrade.id)) continue;
    upkeepPerSec += upgrade.upkeepPerSec;
    if (upgrade.effectType === 'retail_price_multiplier') {
      retailPriceMult *= upgrade.effectValue;
    } else if (upgrade.effectType === 'tap_cash_bonus') {
      tapCashBonus += upgrade.effectValue;
    } else if (upgrade.effectType === 'utility_discount') {
      utilityDiscount = Math.min(0.75, utilityDiscount + upgrade.effectValue);
    }
  }

  const crewPerks = getCrewPerkSummary(state);
  tapCashBonus += crewPerks.tapCashBonus;
  utilityDiscount = Math.min(0.75, utilityDiscount + crewPerks.utilityDiscount);

  const reputation = getReputationSummary(state);
  const prestigeMult = getPrestigeMultiplier(state);
  const frenzyMult = includeTransientBuffs
    ? getActiveBuffMultiplier(state, 'frenzy', now)
    : 1;
  const sponsorMult = includeTransientBuffs
    ? getActiveBuffMultiplier(state, 'sponsor_boost', now)
    : 1;
  const alchemyCpsMult = includeTransientBuffs
    ? (getActiveAlchemyMutation(state, now)?.cpsMultiplier ?? 1)
    : 1;

  // Sub-linear CPS-to-sales scaling keeps Cash readable from $10s to $B while rewarding growth
  const baseCps = getBaseCookiesPerSecond(state);
  const transientStreamMult = frenzyMult * sponsorMult * alchemyCpsMult;
  const effectiveCookieStream =
    baseCps > 0
      ? Math.pow(baseCps, 0.66) * 0.72 * transientStreamMult
      : 0;

  const retailPricePerCookie =
    GAME_CONFIG.empire.baseRetailPricePerCookie *
    retailPriceMult *
    prestigeMult;

  const rawBaseSalesPerSec = effectiveCookieStream * retailPricePerCookie;
  const rawReputationBonusPerSec =
    rawBaseSalesPerSec * (reputation.multiplier - 1);

  let factoryRentPerSec = 0;
  let factoryUtilitiesPerSec = 0;
  let factoryUpkeepPerSec = 0;
  let factoryManagerWagesPerSec = 0;
  for (const factory of Object.values(state.empire.factoriesById)) {
    const bp = FACTORY_BLUEPRINT_BY_ID[factory.blueprintId];
    if (!bp) continue;
    factoryRentPerSec += bp.baseRentPerSec;
    factoryUtilitiesPerSec += bp.baseUtilitiesPerSec;
    for (const track of FACTORY_UPGRADE_TRACKS) {
      const lvl = factory.upgrades[track.id];
      if (lvl > 0) {
        factoryUpkeepPerSec += bp.baseUtilitiesPerSec * track.upkeepRatio * lvl * 4;
      }
    }
    if (factory.managerAssigned) {
      factoryManagerWagesPerSec += bp.managerWagePerSec;
    }
  }

  const propertyCount = Math.max(
    1,
    Object.keys(state.empire.propertiesById).length,
  );
  const rentPerSec =
    GAME_CONFIG.empire.hqBaseRentPerSec * propertyCount + factoryRentPerSec;
  const utilitiesPerSec =
    (GAME_CONFIG.empire.hqBaseUtilitiesPerSec * propertyCount +
      factoryUtilitiesPerSec +
      Math.min(12, Math.sqrt(Math.max(0, baseCps)) * 0.04)) *
    (1 - utilityDiscount);
  upkeepPerSec = (upkeepPerSec + factoryUpkeepPerSec) * (1 - crewPerks.upkeepDiscount);

  let wagesPerSec = factoryManagerWagesPerSec;
  for (const emp of Object.values(state.empire.employeesById)) {
    wagesPerSec += emp.wagePerSec;
  }

  const totalExpensesPerSec =
    rentPerSec + utilitiesPerSec + upkeepPerSec + wagesPerSec;

  const unthrottledGross = rawBaseSalesPerSec + rawReputationBonusPerSec;
  const wouldDepleteCash =
    state.empire.finance.cash <= 0.01 &&
    unthrottledGross < totalExpensesPerSec;

  const isThrottled = wouldDepleteCash;
  const efficiencyMultiplier = isThrottled
    ? GAME_CONFIG.empire.lowCashEfficiencyMultiplier
    : 1;

  const baseSalesPerSec = rawBaseSalesPerSec * efficiencyMultiplier;
  const reputationBonusPerSec =
    rawReputationBonusPerSec * efficiencyMultiplier;
  const grossRevenuePerSec = baseSalesPerSec + reputationBonusPerSec;
  const netCashPerSec = grossRevenuePerSec - totalExpensesPerSec;

  const cashPerTap =
    (GAME_CONFIG.empire.baseTapCash + tapCashBonus) *
    reputation.multiplier *
    prestigeMult *
    (frenzyMult > 1 ? 2 : 1);

  return {
    retailPricePerCookie,
    grossRevenuePerSec,
    baseSalesPerSec,
    reputationBonusPerSec,
    rentPerSec,
    utilitiesPerSec,
    upkeepPerSec,
    wagesPerSec,
    totalExpensesPerSec,
    netCashPerSec,
    efficiencyMultiplier,
    isThrottled,
    cashPerTap,
  };
}

export function formatCash(value: number): string {
  if (!Number.isFinite(value)) return '$0';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  if (abs < 100) return `${sign}$${abs.toFixed(abs < 10 ? 2 : 1)}`;
  if (abs < 1_000) return `${sign}$${Math.floor(abs).toLocaleString('en-US')}`;
  if (abs < 1_000_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  if (abs < 1_000_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs < 1_000_000_000_000) {
    return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
  }
  return `${sign}$${(abs / 1_000_000_000_000).toFixed(2)}T`;
}

export function formatCashRate(value: number): string {
  if (!Number.isFinite(value) || Math.abs(value) < 0.005) return '$0/s';
  const prefix = value > 0 ? '+' : '-';
  const abs = Math.abs(value);
  if (abs < 10) return `${prefix}$${abs.toFixed(2)}/s`;
  if (abs < 1_000) return `${prefix}$${abs.toFixed(1)}/s`;
  return `${prefix}${formatCash(abs)}/s`;
}

export function formatRelativeTime(timestamp: number, now = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 15) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
