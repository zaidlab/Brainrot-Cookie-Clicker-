import {
  BRAINROT_AWARD_BY_ID,
  CREW_ARCHETYPE_BY_ID,
  getAuraRank,
  getNextAuraRank,
  type AuraRankDefinition,
  type BrainrotAwardDefinition,
} from '../data';
import type {GameState} from './gameStore';

export interface CrewPerkSummary {
  readonly tapCashBonus: number;
  readonly utilityDiscount: number;
  readonly upkeepDiscount: number;
  readonly reputationBonus: number;
  readonly qualityBonus: number;
  readonly hiredCount: number;
}

export function getCrewPerkSummary(state: GameState): CrewPerkSummary {
  let tapCashBonus = 0;
  let utilityDiscount = 0;
  let upkeepDiscount = 0;
  let reputationBonus = 0;
  let qualityBonus = 0;
  const employees = Object.values(state.empire.employeesById);

  for (const emp of employees) {
    const archetype = emp.archetypeId
      ? CREW_ARCHETYPE_BY_ID[emp.archetypeId]
      : undefined;
    if (!archetype) continue;
    switch (archetype.perkType) {
      case 'tap_cash_bonus':
        tapCashBonus += archetype.perkValue;
        break;
      case 'utility_discount':
        utilityDiscount = Math.min(0.4, utilityDiscount + archetype.perkValue);
        break;
      case 'upkeep_discount':
        upkeepDiscount = Math.min(0.4, upkeepDiscount + archetype.perkValue);
        break;
      case 'reputation_bonus':
        reputationBonus += archetype.perkValue;
        break;
      case 'quality_bonus':
        qualityBonus += archetype.perkValue;
        break;
      case 'vibes_only':
        break;
    }
  }

  return {
    tapCashBonus,
    utilityDiscount,
    upkeepDiscount,
    reputationBonus,
    qualityBonus,
    hiredCount: employees.length,
  };
}

export function getTotalBurntCookies(state: GameState): number {
  let total = 0;
  for (const factory of Object.values(state.empire.factoriesById)) {
    total += factory.lifetimeWastedCookies + factory.lifetimeSpoiledCookies;
  }
  return Math.floor(total);
}

export function getEquippedBrainrotAward(
  state: GameState,
): BrainrotAwardDefinition | null {
  const id = state.culture.equippedTitleId;
  if (!id || !state.culture.unlockedAwardIds.includes(id)) return null;
  return BRAINROT_AWARD_BY_ID[id] ?? null;
}

export interface AuraSummary {
  readonly score: number;
  readonly peak: number;
  readonly lowest: number;
  readonly rank: AuraRankDefinition;
  readonly nextRank: AuraRankDefinition | null;
  readonly progressPct: number;
  readonly equippedTitle: string | null;
}

export function getAuraSummary(state: GameState): AuraSummary {
  const {auraScore, peakAura, lowestAura} = state.culture;
  const rank = getAuraRank(auraScore);
  const nextRank = getNextAuraRank(auraScore);
  let progressPct = 100;
  if (nextRank) {
    const floor = Number.isFinite(rank.minAura) ? rank.minAura : -100;
    const span = Math.max(1, nextRank.minAura - floor);
    progressPct = Math.max(
      0,
      Math.min(100, Math.round(((auraScore - floor) / span) * 100)),
    );
  }
  const equipped = getEquippedBrainrotAward(state);
  return {
    score: auraScore,
    peak: peakAura,
    lowest: lowestAura,
    rank,
    nextRank,
    progressPct,
    equippedTitle: equipped?.title ?? null,
  };
}

export interface CustomerReviewItem {
  readonly id: string;
  readonly reviewer: string;
  readonly stars: number;
  readonly tag: string;
  readonly quote: string;
}

export function generateCustomerReviews(
  state: GameState,
  retailPricePerCookie: number,
  averageFactoryQuality: number | null,
): CustomerReviewItem[] {
  const brand = state.empire.brand.name;
  const reviews: CustomerReviewItem[] = [];
  const factories = Object.values(state.empire.factoriesById);
  const totalBurnt = getTotalBurntCookies(state);
  const employees = Object.values(state.empire.employeesById);

  const recentBatches = factories
    .flatMap((f) =>
      f.recentBatches.slice(0, 2).map((b) => ({factoryName: f.name, batch: b})),
    )
    .sort((a, b) => b.batch.timestamp - a.batch.timestamp);

  const latestCursedOrBurnt = recentBatches.find(
    (item) =>
      item.batch.quality === 'cursed' || item.batch.quality === 'burnt',
  );
  const latestPerfect = recentBatches.find(
    (item) => item.batch.quality === 'perfect',
  );

  if (latestCursedOrBurnt) {
    reviews.push({
      id: `rev_burnt_${latestCursedOrBurnt.batch.id}`,
      reviewer: 'CrispyCritic88',
      stars: latestCursedOrBurnt.batch.quality === 'cursed' ? 1 : 2,
      tag: latestCursedOrBurnt.factoryName,
      quote:
        latestCursedOrBurnt.batch.quality === 'cursed'
          ? `Bought a box from ${latestCursedOrBurnt.factoryName} and one cookie stared back at me. Still ate the edges tho.`
          : `Slightly charred from ${latestCursedOrBurnt.factoryName}, tasted like campfire nostalgia. Check your ovens, ${brand}.`,
    });
  }

  if (latestPerfect) {
    reviews.push({
      id: `rev_perfect_${latestPerfect.batch.id}`,
      reviewer: 'DoughEnjoyer',
      stars: 5,
      tag: latestPerfect.factoryName,
      quote: `${latestPerfect.factoryName} just dropped a Perfect batch. Warm, gooey, zero notes. Let ${brand} bake forever.`,
    });
  }

  if (state.empire.finance.isThrottled) {
    reviews.push({
      id: 'rev_throttle',
      reviewer: 'LunchBreakLeo',
      stars: 2,
      tag: 'HQ Counter',
      quote: `Lights at ${brand} were on eco-mode today and the oven sounded tired. Still waited 10 minutes because the smell was undefeated.`,
    });
  } else if (retailPricePerCookie >= 0.45) {
    reviews.push({
      id: 'rev_price_luxury',
      reviewer: 'BudgetBiscuit',
      stars: 4,
      tag: 'Pricing',
      quote: `Why is a single ${brand} cookie priced like luxury real estate? Annoyingly delicious, buying two more tomorrow.`,
    });
  } else if (state.empire.hqUnlocked) {
    reviews.push({
      id: 'rev_price_fair',
      reviewer: 'SunnyPlazaLocal',
      stars: 5,
      tag: 'Value',
      quote: `Best value crumb deal on Sugar Square. Walked into ${brand} for one cookie and left holding a warm paper sack.`,
    });
  }

  const dave = employees.find((e) => e.archetypeId === 'does_nothing_dave');
  const greg = employees.find((e) => e.archetypeId === 'factory_menace');
  const bertha = employees.find(
    (e) => e.archetypeId === 'overqualified_grandma',
  );

  if (dave) {
    reviews.push({
      id: 'rev_crew_dave',
      reviewer: 'ObservantRegular',
      stars: 5,
      tag: 'Crew Watch',
      quote: `Guy named Dave sat by the napkin dispenser at ${brand} doing literally nothing for 40 minutes. Oddly calming. 10/10 vibe.`,
    });
  } else if (greg) {
    reviews.push({
      id: 'rev_crew_greg',
      reviewer: 'FrontRowSnacker',
      stars: 4,
      tag: 'Crew Watch',
      quote: `Watched Chaos Greg flip a baking sheet across the room at ${brand} and catch it with a spatula. Worth the trip alone.`,
    });
  } else if (bertha) {
    reviews.push({
      id: 'rev_crew_bertha',
      reviewer: 'ButterPurist',
      stars: 5,
      tag: 'Crew Watch',
      quote: `Grandma Bertha glared at the thermostat until the crust turned golden brown. ${brand} knows real pastry talent.`,
    });
  }

  if (state.culture.auraScore < 0) {
    reviews.push({
      id: 'rev_aura_debt',
      reviewer: 'AuraAuditor',
      stars: 2,
      tag: 'Vibe Check',
      quote: `${brand} is currently deep in Aura Debt, yet somehow the chocolate chips still slap. Conflicted 2 stars.`,
    });
  } else if (state.culture.auraScore >= 350) {
    reviews.push({
      id: 'rev_aura_high',
      reviewer: 'MainCharSnack',
      stars: 5,
      tag: 'Vibe Check',
      quote: `Walked past ${brand} and felt my own Aura rise by association. Unreasonably goated storefront.`,
    });
  } else if (averageFactoryQuality !== null && averageFactoryQuality >= 88) {
    reviews.push({
      id: 'rev_qc_high',
      reviewer: 'CrumbleInspector',
      stars: 5,
      tag: 'Quality Control',
      quote: `Every cookie from ${brand} came out uniform to the millimeter. ${Math.round(averageFactoryQuality)}% quality shows.`,
    });
  } else if (totalBurnt > 0 && !latestCursedOrBurnt) {
    reviews.push({
      id: 'rev_burnt_history',
      reviewer: 'SmokySweetTooth',
      stars: 3,
      tag: 'Neighborhood Buzz',
      quote: `Heard ${brand} scorched a few trays earlier, but today's batch tasted totally fine. Solid 6-7.`,
    });
  } else {
    reviews.push({
      id: 'rev_fresh_open',
      reviewer: 'FirstInLine',
      stars: 5,
      tag: 'Local Buzz',
      quote: `Fresh warm cookies at ${brand} beat Beige Biscuit Corp's dry crackers any day of the week.`,
    });
  }

  return reviews.slice(0, 4);
}
