import {formatCash} from '../core/empireSelectors';
import type {EventBus} from '../core/eventBus';
import {
  formatCookies,
  formatRate,
  getCookiesPerSecond,
  type GameStore,
} from '../core/gameStore';
import type {GameSystem} from '../core/system';
import {
  BUILDING_BY_ID,
  RIVAL_BAKERIES,
  type NewsArticle,
  type NewsCategory,
  type NewsDeskId,
} from '../data';

const COOKIE_MILESTONES = [
  100,
  1_000,
  10_000,
  100_000,
  1_000_000,
  10_000_000,
  100_000_000,
] as const;

const CASH_MILESTONES = [100, 1_000, 10_000, 100_000, 1_000_000] as const;
const BUILDING_COUNT_MILESTONES = new Set([10, 25, 50, 100]);

const SNN_ANCHORS: Record<NewsDeskId, string> = {
  breaking: 'Anchor Chadwick Crumb',
  market: 'Finance Desk · Penny Ledger',
  crew: 'Workplace Desk · Field Reporter Lil Dough',
  rivals: 'Rival Watch · Desk Analyst Aura Bot',
  community: 'SNN Community Desk',
};

let articleSeq = 1;

export class NewsSystem implements GameSystem {
  readonly id = 'news';
  private unsubs: Array<() => void> = [];
  private lastKnownName = '';

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    this.lastKnownName = this.store.getState().empire.brand.name;

    this.unsubs = [
      this.events.on('bakery:hq_founded', (payload) => {
        this.lastKnownName = payload.name;
        this.publish({
          category: 'opening',
          desk: 'breaking',
          headline: `${payload.name} Opens Flagship HQ in Sunny Plaza!`,
          body: `Local crumb enthusiasts lined up around the candy hills as ${payload.name} officially cut the wafer ribbon with a $15 starter register.`,
          pinned: true,
          sourceEvent: 'bakery:hq_founded',
        });
        this.advanceRivalStory('beige_biscuit_corp', 1);
      }),

      this.events.on('bakery:brand_updated', (payload) => {
        if (payload.name === this.lastKnownName) return;
        const oldName = this.lastKnownName;
        this.lastKnownName = payload.name;
        this.publish({
          category: 'opening',
          desk: 'breaking',
          headline: `Rebrand Alert: ${oldName} Is Now ${payload.name}`,
          body: `Fresh paint and glossy chocolate signage went up at Headquarters overnight. SNN analysts call the new identity "unreasonably high aura."`,
          sourceEvent: 'bakery:brand_updated',
        });
      }),

      this.events.on('economy:building_purchased', (payload) => {
        const state = this.store.getState();
        const brandName = state.empire.brand.name;
        const def = BUILDING_BY_ID[payload.buildingId];
        if (!def) return;

        const firstSeen = !state.empire.records.notifiedBuildingIds.includes(
          payload.buildingId,
        );
        if (firstSeen) {
          this.store.updateEmpireRecords({
            notifiedBuildingIds: [
              ...state.empire.records.notifiedBuildingIds,
              payload.buildingId,
            ],
          });
          this.publish({
            category: 'milestone',
            desk: 'breaking',
            headline: `${brandName} Deploys First ${def.name}!`,
            body: `Paid ${formatCookies(payload.costPaid)} cookies to roll out ${def.name} operations. "${def.tagline}"`,
            sourceEvent: 'economy:building_purchased',
          });
          return;
        }

        if (BUILDING_COUNT_MILESTONES.has(payload.newCount)) {
          this.publish({
            category: 'milestone',
            desk: 'market',
            headline: `${payload.newCount} ${def.name}s Now Running at ${brandName}`,
            body: `Neighboring lollipop trees report nonstop dough vibrations as ${brandName} scales up its ${def.classicCounterpart.toLowerCase()} division.`,
            sourceEvent: 'economy:building_purchased',
          });
        }
      }),

      this.events.on('economy:cookies_earned', () => {
        this.evaluateCookieMilestonesAndRecords();
      }),

      this.events.on('finance:cash_earned', () => {
        this.evaluateCashMilestones();
      }),

      this.events.on('finance:hq_upgrade_purchased', (payload) => {
        const state = this.store.getState();
        const brandName = state.empire.brand.name;
        this.publish({
          category: 'economy',
          desk: 'market',
          headline: `${brandName} Unveils ${payload.name}`,
          body: `After investing ${formatCash(payload.cashPaid)} from the register, HQ shoppers say the vibe upgrade is paying off immediately.`,
          sourceEvent: 'finance:hq_upgrade_purchased',
        });
        if (state.empire.purchasedHQUpgradeIds.length === 2) {
          this.advanceRivalStory('npc_pastries', 1);
        } else if (state.empire.purchasedHQUpgradeIds.length === 4) {
          this.advanceRivalStory('grandmas_hedge_fund', 1);
        }
      }),

      this.events.on('finance:efficiency_changed', (payload) => {
        const brandName = this.store.getState().empire.brand.name;
        if (payload.isThrottled) {
          this.publish({
            category: 'economy',
            desk: 'market',
            headline: `Tight Cash at ${brandName}: Ovens Switch to Eco Pace`,
            body: `With the register at $0, Headquarters slowed production to 50% efficiency to avoid debt. Tapping the giant cookie or boosting CPS restores full speed.`,
            sourceEvent: 'finance:efficiency_changed',
          });
        } else {
          this.publish({
            category: 'economy',
            desk: 'market',
            headline: `${brandName} Back at 100% Crunch Capacity!`,
            body: `Fresh cookie sales refilled the register and brought every Headquarters oven roaring back to full speed.`,
            sourceEvent: 'finance:efficiency_changed',
          });
        }
      }),

      this.events.on('golden:claimed', (payload) => {
        const brandName = this.store.getState().empire.brand.name;
        this.publish({
          category: 'golden',
          desk: 'breaking',
          headline: `Golden Cookie Craze! ${payload.label} Hits ${brandName}`,
          body: payload.bonusCookies
            ? `A rare gleaming pastry rained down ${formatCookies(payload.bonusCookies)} instant cookies across ${brandName}.`
            : `Customers sprinted up Strawberry Hill as ${payload.label} sent ovens into overdrive for ${payload.durationSeconds ?? 15}s.`,
          sourceEvent: 'golden:claimed',
        });
      }),

      this.events.on('achievement:unlocked', (payload) => {
        const brandName = this.store.getState().empire.brand.name;
        this.publish({
          category: 'award',
          desk: 'breaking',
          headline: `Bakery Critics Honor ${brandName}: "${payload.name}"`,
          body: `The Sugar Guild formally recognized ${brandName} for "${payload.description}", adding +2% permanent Milk CPS.`,
          sourceEvent: 'achievement:unlocked',
        });
      }),

      this.events.on('culture:award_unlocked', (payload) => {
        const brandName = this.store.getState().empire.brand.name;
        this.publish({
          category: 'award',
          desk: 'community',
          headline: `SNN Brainrot Award: ${brandName} Earns "${payload.name}"!`,
          body: `${payload.description} New equippable player title unlocked: "${payload.title}".`,
          sourceEvent: `culture:award:${payload.awardId}`,
        });
      }),

      this.events.on('crew:hired', (payload) => {
        const brandName = this.store.getState().empire.brand.name;
        this.publish({
          category: 'crew',
          desk: 'crew',
          headline: `Hiring Desk: ${brandName} Signs ${payload.name} (${payload.title})`,
          body: `Brought onboard for ${formatCash(payload.cashPaid)}. SNN Workplace Desk will monitor shift drama closely.`,
          sourceEvent: `crew:hired:${payload.archetypeId}`,
        });
      }),

      this.events.on('crew:incident_blamed', (payload) => {
        this.publish({
          category: 'crew',
          desk: 'crew',
          headline: `Workplace Drama: ${payload.employeeName} Blamed for ${payload.factoryName} Mishap`,
          body: `Witnesses confirm ${payload.employeeName} (${payload.employeeTitle}) ${payload.quip}`,
          sourceEvent: `crew:incident:${payload.employeeId}`,
        });
      }),

      this.events.on('event:brainrot_resolved', (payload) => {
        this.publish({
          category: 'event',
          desk: 'breaking',
          headline: payload.headline,
          body: payload.body,
          sourceEvent: `event:brainrot:${payload.eventId}`,
        });
      }),

      this.events.on('prestige:ascended', (payload) => {
        const brandName = this.store.getState().empire.brand.name;
        this.publish({
          category: 'ascension',
          desk: 'breaking',
          headline: `${brandName} Ascends! +${formatCookies(payload.shardsGained)} Aura Shards`,
          body: `Ascension #${payload.ascensions} complete. ${brandName} keeps its iconic brand and now commands ${formatCookies(payload.totalShards)} total Aura Shards.`,
          pinned: true,
          sourceEvent: 'prestige:ascended',
        });
        this.advanceRivalStory('grandmas_hedge_fund', 3);
        this.advanceRivalStory('npc_pastries', 3);
      }),

      this.events.on('alchemy:mutation_started', (payload) => {
        const brandName = this.store.getState().empire.brand.name;
        this.publish({
          category: 'event',
          desk: 'breaking',
          headline: `Alchemy Alert at ${brandName}: "${payload.name}"!`,
          body: payload.snnReaction,
          sourceEvent: `alchemy:${payload.recipeId}`,
        });
      }),

      this.events.on('heist:completed', (payload) => {
        const brandName = this.store.getState().empire.brand.name;
        this.publish({
          category: 'rival',
          desk: 'rivals',
          headline: `${payload.rivalCeo} Furious After ${brandName} Cracks ${payload.rivalName} Vault (Tier ${payload.locksCracked})`,
          body: `${brandName} walked away with ${formatCookies(payload.totalBonusCookies)} cookies in a 20-second vault breach while ${payload.rivalName} scrambled to reset their safe code.`,
          sourceEvent: `heist:${payload.rivalName}`,
        });
      }),

      this.events.on('multiverse:dimension_changed', (payload) => {
        if (payload.dimensionId === 'prime_bakery') return;
        const brandName = this.store.getState().empire.brand.name;
        this.publish({
          category: 'ascension',
          desk: 'breaking',
          headline: `Multiverse Shift: ${brandName} Opens in ${payload.dimensionName}!`,
          body: `SNN weather desk confirms reality rules have warped around ${brandName}. Complete the dimension milestone to claim a permanent Multiverse Relic.`,
          sourceEvent: `multiverse:enter:${payload.dimensionId}`,
        });
      }),

      this.events.on('multiverse:dimension_completed', (payload) => {
        const brandName = this.store.getState().empire.brand.name;
        this.publish({
          category: 'award',
          desk: 'breaking',
          headline: `Multiverse Mastery! ${brandName} Claims ${payload.relicName}`,
          body: `${brandName} conquered ${payload.dimensionName}, unlocking permanent cross-timeline bonuses and a new 3D Orbiting Charm.`,
          pinned: true,
          sourceEvent: `multiverse:clear:${payload.dimensionId}`,
        });
      }),

      this.events.on('factory:purchased', (payload) => {
        const brandName = this.store.getState().empire.brand.name;
        this.publish({
          category: 'factory',
          desk: 'breaking',
          headline: `${payload.factoryName} Joins ${brandName} (Tier ${payload.tier})!`,
          body: `Acquired for ${formatCash(payload.cashPaid)}. Independent batch ovens, quality inspections, and maintenance schedules are now live.`,
          pinned: true,
          sourceEvent: 'factory:purchased',
        });

        if (payload.tier === 1) {
          this.advanceRivalStory('cryptocrumb_llc', 2);
          this.advanceRivalStory('beige_biscuit_corp', 2);
        } else if (payload.tier === 2) {
          this.advanceRivalStory('grandmas_hedge_fund', 2);
          this.advanceRivalStory('npc_pastries', 2);
        } else if (payload.tier === 3) {
          this.advanceRivalStory('beige_biscuit_corp', 3);
          this.advanceRivalStory('cryptocrumb_llc', 3);
        }
      }),

      this.events.on('factory:incident_occurred', (payload) => {
        const {factoryName, incident} = payload;
        const nameUpper = factoryName.toUpperCase();
        let headline = `${nameUpper}: ${incident.headline}`;

        switch (incident.type) {
          case 'burnt_batch':
            headline = `${nameUpper} HAS BURNT ${formatCookies(incident.cookiesLost)} COOKIES.`;
            break;
          case 'undercooked_batch':
            headline = `${nameUpper} SERVED ${formatCookies(incident.cookiesLost)} UNDERCOOKED COOKIES.`;
            break;
          case 'oven_malfunction':
            headline = `LOCAL OVEN AT ${nameUpper} DECLARED WAR ON MANAGEMENT.`;
            break;
          case 'broken_machinery':
            headline = `CONVEYOR MIXER SNAPPED AT ${nameUpper}. REPAIRS NEEDED.`;
            break;
          case 'employee_mistake':
            headline = `EMPLOYEE AT ${nameUpper} FORGOT THE OVEN WAS ON. AGAIN.`;
            break;
          case 'temporary_shutdown':
            headline = `${nameUpper} HAS BEEN TEMPORARILY SHUT DOWN.`;
            break;
          case 'spoiled_inventory':
            headline = `${formatCookies(incident.cookiesLost)} STORED COOKIES SPOILED AT ${nameUpper}.`;
            break;
          case 'power_outage':
            headline = `POWER OUTAGE HITS ${nameUpper} MID-BATCH.`;
            break;
          case 'ingredient_shortage':
            headline = `CHOCOLATE CHIP SHORTAGE SLOWS DOWN ${nameUpper}.`;
            break;
          case 'poor_storage':
            headline = `HUMID STORAGE RACKS REPORTED AT ${nameUpper}.`;
            break;
        }

        const refundSuffix =
          incident.cashImpact > 0.05
            ? ` Customer refunds totaled ${formatCash(incident.cashImpact)}.`
            : '';

        this.publish({
          category: 'factory',
          desk: 'breaking',
          headline,
          body: `${incident.headline}${refundSuffix} Visit the Plants tab to repair or upgrade equipment.`,
          sourceEvent: `factory:incident:${incident.type}`,
        });
      }),

      this.events.on('factory:quality_milestone', (payload) => {
        const brandName = this.store.getState().empire.brand.name;
        this.publish({
          category: 'factory',
          desk: 'market',
          headline: `QUALITY CONTROL REPORTS RECORD-BREAKING ${payload.qualityRating}% CONSISTENCY!`,
          body: `${payload.factoryName} at ${brandName} hit ${payload.qualityRating}% production quality on a hot Perfect batch streak. Inspectors are visibly stunned.`,
          sourceEvent: 'factory:quality_milestone',
        });
      }),
    ];
  }

  markAllRead(): void {
    this.store.markNewsRead();
  }

  publishCommunityHeadline(headline: string, body: string, sourceEvent: string): void {
    this.publish({
      category: 'community',
      desk: 'community',
      headline,
      body,
      sourceEvent,
    });
  }

  private advanceRivalStory(rivalId: string, targetStage: number): void {
    const state = this.store.getState();
    const currentStage = state.culture.rivalStagesById[rivalId] ?? 0;
    if (currentStage >= targetStage) return;

    const rival = RIVAL_BAKERIES.find((r) => r.id === rivalId);
    if (!rival) return;
    const beat = rival.beats.find((b) => b.stage === targetStage);
    if (!beat) return;

    this.store.updateRivalStage(rivalId, targetStage);
    const brandName = state.empire.brand.name;
    this.publish({
      category: 'rival',
      desk: 'rivals',
      headline: beat.headline(brandName),
      body: beat.body(brandName),
      sourceEvent: `rival:${rivalId}:stage_${targetStage}`,
    });
  }

  private evaluateCookieMilestonesAndRecords(): void {
    const state = this.store.getState();
    const brandName = state.empire.brand.name;
    const lifetime = state.lifetimeCookiesBaked;

    const newlyReached = COOKIE_MILESTONES.filter(
      (m) =>
        lifetime >= m &&
        !state.empire.records.notifiedCookieMilestones.includes(m),
    );
    if (newlyReached.length > 0) {
      const highest = newlyReached[newlyReached.length - 1];
      this.store.updateEmpireRecords({
        notifiedCookieMilestones: [
          ...state.empire.records.notifiedCookieMilestones,
          ...newlyReached,
        ],
      });
      this.publish({
        category: 'milestone',
        desk: 'breaking',
        headline: `${formatCookies(highest)} Lifetime Cookies Baked at ${brandName}!`,
        body: `Verified oven meters confirm ${brandName} has officially crossed ${formatCookies(highest)} total cookies produced.`,
        pinned: highest >= 1_000_000,
        sourceEvent: 'economy:cookies_earned',
      });
      if (highest >= 10_000) {
        this.advanceRivalStory('cryptocrumb_llc', 1);
      }
    }

    const currentCps = getCookiesPerSecond(state);
    const prevPeak = state.empire.records.peakCps;
    if (
      currentCps >= 10 &&
      (prevPeak === 0 || currentCps >= prevPeak * 3)
    ) {
      this.store.updateEmpireRecords({peakCps: currentCps});
      this.publish({
        category: 'record',
        desk: 'market',
        headline: `New Bakery Speed Record: ${formatRate(currentCps)} Cookies/Sec`,
        body: `SNN clocked ${brandName} shattering its own output ceiling at ${formatRate(currentCps)} cookies per second.`,
        sourceEvent: 'economy:cookies_earned',
      });
    }
  }

  private evaluateCashMilestones(): void {
    const state = this.store.getState();
    if (!state.empire.hqUnlocked) return;
    const brandName = state.empire.brand.name;
    const lifetimeCash = state.empire.finance.lifetimeCashEarned;

    const newlyReached = CASH_MILESTONES.filter(
      (m) =>
        lifetimeCash >= m &&
        !state.empire.records.notifiedCashMilestones.includes(m),
    );
    if (newlyReached.length > 0) {
      const highest = newlyReached[newlyReached.length - 1];
      this.store.updateEmpireRecords({
        notifiedCashMilestones: [
          ...state.empire.records.notifiedCashMilestones,
          ...newlyReached,
        ],
      });
      this.publish({
        category: 'economy',
        desk: 'market',
        headline: `${brandName} Crosses ${formatCash(highest)} in Lifetime Sales!`,
        body: `The Skibidi News Network business desk confirms ${brandName} has rung up over ${formatCash(highest)} from hungry candy-town regulars.`,
        sourceEvent: 'finance:cash_earned',
      });
    }
  }

  private publish(params: {
    category: NewsCategory;
    desk: NewsDeskId;
    headline: string;
    body: string;
    pinned?: boolean;
    sourceEvent: string;
  }): void {
    const article: NewsArticle = {
      id: `news_${Date.now()}_${articleSeq++}`,
      timestamp: Date.now(),
      category: params.category,
      desk: params.desk,
      anchor: SNN_ANCHORS[params.desk],
      headline: params.headline,
      body: params.body,
      pinned: params.pinned,
      sourceEvent: params.sourceEvent,
    };
    this.store.appendNewsArticle(article);
    this.events.emit('news:published', {article});
  }

  dispose(): void {
    for (const unsub of this.unsubs) {
      unsub();
    }
    this.unsubs = [];
  }
}
