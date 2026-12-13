import {getTotalBurntCookies} from '../core/cultureSelectors';
import type {EventBus} from '../core/eventBus';
import type {GameStore} from '../core/gameStore';
import type {GameSystem} from '../core/system';
import {BRAINROT_AWARD_BY_ID} from '../data';

export class CultureSystem implements GameSystem {
  readonly id = 'culture';
  private unsubs: Array<() => void> = [];
  private wasThrottled = false;
  private evaluating = false;

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    const initial = this.store.getState();
    this.wasThrottled = initial.empire.finance.isThrottled;
    this.store.syncWeeklyBaseline(getTotalBurntCookies(initial));

    this.unsubs = [
      this.events.on('bakery:hq_founded', () => {
        this.applyAura(35, 'Founded Bakery HQ');
        this.evaluateAwards();
      }),

      this.events.on('golden:claimed', (payload) => {
        this.applyAura(15, `Caught ${payload.label}`);
        this.evaluateAwards();
      }),

      this.events.on('economy:cookies_earned', (payload) => {
        if (payload.source === 'tap') {
          this.evaluateAwards();
        }
      }),

      this.events.on('economy:building_purchased', (payload) => {
        if (
          payload.newCount === 1 ||
          payload.newCount === 25 ||
          payload.newCount === 50
        ) {
          this.applyAura(10, `Scaled bakery building milestone`);
        }
        this.evaluateAwards();
      }),

      this.events.on('finance:hq_upgrade_purchased', (payload) => {
        this.applyAura(12, `Unlocked ${payload.name}`);
        this.evaluateAwards();
      }),

      this.events.on('finance:efficiency_changed', (payload) => {
        if (payload.isThrottled) {
          this.wasThrottled = true;
          this.applyAura(-25, 'HQ register hit $0 eco-pace');
        } else if (this.wasThrottled) {
          this.wasThrottled = false;
          this.store.markRecoveredFromThrottle();
          this.applyAura(30, 'Zero Crumb Comeback to 100% speed');
        }
        this.evaluateAwards();
      }),

      this.events.on('factory:purchased', (payload) => {
        this.applyAura(
          payload.tier === 3 ? 120 : payload.tier === 2 ? 75 : 45,
          `Opened ${payload.factoryName}`,
        );
        this.evaluateAwards();
      }),

      this.events.on('factory:batch_completed', (payload) => {
        const tier = payload.batch.quality;
        if (tier === 'perfect') {
          this.applyAura(8, `Perfect batch at ${payload.factoryName}`);
        } else if (tier === 'burnt') {
          this.applyAura(-12, `Burnt batch at ${payload.factoryName}`);
        } else if (tier === 'cursed') {
          this.applyAura(-25, `Cursed batch at ${payload.factoryName}`);
        }
        this.evaluateAwards();
      }),

      this.events.on('factory:incident_occurred', (payload) => {
        const penalty =
          payload.incident.type === 'temporary_shutdown'
            ? -30
            : payload.incident.type === 'broken_machinery'
              ? -15
              : -10;
        this.applyAura(penalty, `${payload.factoryName}: ${payload.incident.headline}`);
        this.evaluateAwards();
      }),

      this.events.on('factory:quality_milestone', (payload) => {
        this.applyAura(
          45,
          `${payload.factoryName} hit ${payload.qualityRating}% QC`,
        );
        this.evaluateAwards();
      }),

      this.events.on('crew:hired', (payload) => {
        this.applyAura(
          payload.archetypeId === 'does_nothing_dave' ? -5 : 15,
          `Hired ${payload.name} (${payload.title})`,
        );
        this.evaluateAwards();
      }),

      this.events.on('event:brainrot_resolved', () => {
        this.evaluateAwards();
      }),

      this.events.on('prestige:ascended', () => {
        this.applyAura(100, 'Completed Aura Ascension');
        this.evaluateAwards();
      }),
    ];

    this.evaluateAwards();
  }

  applyAura(delta: number, reason: string): number {
    const newAura = this.store.adjustAura(delta, reason);
    this.events.emit('culture:aura_changed', {delta, newAura, reason});
    if (!this.evaluating) {
      this.evaluateAwards();
    }
    return newAura;
  }

  unlockCommunityYapperAward(): void {
    this.grantAwards(['ceo_of_yapping']);
  }

  evaluateAwards(): void {
    if (this.evaluating) return;
    this.evaluating = true;
    try {
      const state = this.store.getState();
      const candidates: string[] = [];

    if (state.empire.hqUnlocked && state.lifetimeCookiesBaked >= 500) {
      candidates.push('let_him_bake');
    }
    if (state.stats.totalTaps >= 250) {
      candidates.push('cookie_addict');
    }
    if (state.stats.goldenCookiesClicked >= 5) {
      candidates.push('golden_reflexes');
    }
    if (state.culture.lowestAura < 0 || state.culture.auraScore < 0) {
      candidates.push('negative_aura_investor');
    }
    if (getTotalBurntCookies(state) >= 250) {
      candidates.push('certified_menace');
    }
    if (state.culture.recoveredFromThrottle) {
      candidates.push('zero_crumb_comeback');
    }
    const employees = Object.values(state.empire.employeesById);
    if (employees.length >= 3) {
      candidates.push('crew_whisperer');
    }
    if (employees.some((e) => e.archetypeId === 'does_nothing_dave')) {
      candidates.push('vibing_on_payroll');
    }
    if (
      Object.values(state.empire.factoriesById).some(
        (f) => f.highQualityReported,
      )
    ) {
      candidates.push('quality_freak');
    }
    if (state.culture.peakAura >= 700) {
      candidates.push('most_goated_bakery');
    }
    if (
      Boolean(state.empire.factoriesById.factory_ohio_giga) ||
      state.culture.eventsResolvedCount >= 3
    ) {
      candidates.push('survived_ohio');
    }
    if (state.culture.publishedPublicProfile) {
      candidates.push('ceo_of_yapping');
    }
    if (state.prestige.ascensions >= 1) {
      candidates.push('ascended_legend');
    }

    this.grantAwards(candidates);
    } finally {
      this.evaluating = false;
    }
  }

  private grantAwards(ids: string[]): void {
    const newlyUnlocked = this.store.unlockBrainrotAwards(ids);
    for (const awardId of newlyUnlocked) {
      const def = BRAINROT_AWARD_BY_ID[awardId];
      if (!def) continue;
      if (def.auraReward > 0) {
        this.applyAura(def.auraReward, `Award: ${def.name}`);
      }
      this.events.emit('culture:award_unlocked', {
        awardId: def.id,
        name: def.name,
        title: def.title,
        description: def.description,
      });
    }
  }

  dispose(): void {
    for (const unsub of this.unsubs) {
      unsub();
    }
    this.unsubs = [];
  }
}
