import type {EventBus} from '../core/eventBus';
import {
  getActiveAlchemyMutation,
  getCookiesPerClick,
  getTotalBuildingsOwned,
  type GameStore,
} from '../core/gameStore';
import type {GameSystem} from '../core/system';
import {
  ALCHEMY_COOLDOWN_SECONDS,
  CRUMB_CHARM_BY_ID,
  FALLBACK_ALCHEMY_RECIPE,
  MAX_EQUIPPED_CHARMS,
  SECRET_FEAT_BY_ID,
  findAlchemyRecipe,
  type ActiveAlchemyMutation,
} from '../data';
import type {CultureSystem} from './cultureSystem';

export interface BrewMutationResult {
  readonly ok: boolean;
  readonly error?: string;
  readonly mutation?: ActiveAlchemyMutation;
  readonly isNewDiscovery?: boolean;
}

export class CollectionSystem implements GameSystem {
  readonly id = 'collection';
  private unsubs: Array<() => void> = [];
  private splitTapCounter = 0;

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
    private readonly culture: CultureSystem,
  ) {}

  init(): void {
    this.unsubs = [
      this.events.on('economy:cookies_earned', (payload) => {
        if (payload.source === 'tap') {
          this.handleSplitTapBonus(payload.screenX, payload.screenY);
        }
        this.store.recordBakeoffProgress(payload.amount, 0);
        this.evaluateDiscoveries();
      }),
      this.events.on('economy:building_purchased', () => {
        this.evaluateDiscoveries();
      }),
      this.events.on('bakery:hq_founded', () => {
        this.evaluateDiscoveries();
      }),
      this.events.on('golden:claimed', () => {
        this.store.recordBakeoffProgress(0, 1);
        this.evaluateDiscoveries();
      }),
      this.events.on('factory:purchased', () => {
        this.evaluateDiscoveries();
      }),
      this.events.on('factory:batch_completed', (payload) => {
        if (
          payload.batch.quality === 'burnt' ||
          payload.batch.quality === 'cursed'
        ) {
          this.grantCharms(['cursed_pickle']);
        }
        this.evaluateDiscoveries();
      }),
      this.events.on('crew:hired', (payload) => {
        if (payload.archetypeId === 'does_nothing_dave') {
          this.grantCharms(['daves_mug']);
        }
        this.evaluateDiscoveries();
      }),
      this.events.on('culture:aura_changed', () => {
        this.evaluateDiscoveries();
      }),
      this.events.on('heist:completed', (payload) => {
        if (payload.locksCracked >= 1) {
          this.grantCharms(['safe_dial']);
          this.grantSecrets(['secret_vault_breaker']);
        }
        if (payload.locksCracked >= 3) {
          this.grantSecrets(['secret_master_heist']);
        }
        this.evaluateDiscoveries();
      }),
      this.events.on('multiverse:dimension_changed', (payload) => {
        if (payload.dimensionId !== 'prime_bakery') {
          this.grantSecrets(['secret_timeline_hopper']);
        }
      }),
      this.events.on('multiverse:dimension_completed', () => {
        this.evaluateDiscoveries();
      }),
    ];

    this.evaluateDiscoveries();
  }

  update(): void {
    const expiredId = this.store.clearExpiredAlchemyMutation(Date.now());
    if (expiredId) {
      this.events.emit('alchemy:mutation_ended', {recipeId: expiredId});
    }
  }

  private handleSplitTapBonus(screenX?: number, screenY?: number): void {
    const now = Date.now();
    const state = this.store.getState();
    const mut = getActiveAlchemyMutation(state, now);
    if (!mut?.splitTapEvery) {
      this.splitTapCounter = 0;
      return;
    }
    this.splitTapCounter += 1;
    if (this.splitTapCounter >= mut.splitTapEvery) {
      this.splitTapCounter = 0;
      const bonus = Math.max(2, Math.floor(getCookiesPerClick(state, now) * 1.5));
      this.store.addCookies(bonus, false);
      this.events.emit('economy:cookies_earned', {
        amount: bonus,
        source: 'golden',
        screenX,
        screenY,
      });
    }
  }

  grantCharms(charmIds: string[], markVintage = false): string[] {
    const valid = charmIds.filter((id) => id in CRUMB_CHARM_BY_ID);
    const added = this.store.discoverCharms(valid, markVintage);
    for (const id of added) {
      const def = CRUMB_CHARM_BY_ID[id];
      if (!def) continue;
      this.events.emit('collection:charm_discovered', {
        charmId: def.id,
        name: def.name,
        rarity: def.rarity,
      });
    }
    if (added.length > 0) {
      this.events.emit('collection:charms_equipped', {
        equippedCharmIds: this.store.getState().collection.equippedCharmIds,
      });
    }
    return added;
  }

  toggleCharmEquip(charmId: string): boolean {
    const next = this.store.toggleEquippedCharm(charmId);
    if (!next) return false;
    this.events.emit('collection:charms_equipped', {
      equippedCharmIds: next,
    });
    if (next.length >= MAX_EQUIPPED_CHARMS) {
      this.grantSecrets(['secret_full_orbit']);
    }
    return true;
  }

  recordTickerInteraction(): void {
    const clicks = this.store.incrementTickerClicks();
    if (clicks >= 3) {
      this.grantSecrets(['secret_anchor_poke']);
    }
  }

  claimVintageVaultCharm(charmId: string): {ok: boolean; error?: string} {
    const def = CRUMB_CHARM_BY_ID[charmId];
    if (!def || def.rarity !== 'seasonal') {
      return {ok: false, error: 'Item is not in the Vintage Vault.'};
    }
    const state = this.store.getState();
    if (state.collection.discoveredCharmIds.includes(charmId)) {
      return {ok: false, error: 'Already in your Crumb Dex.'};
    }
    const meetsCookies =
      def.vintageMinLifetimeCookies !== undefined &&
      state.lifetimeCookiesBaked >= def.vintageMinLifetimeCookies;
    const meetsGoldens =
      def.vintageMinGoldenClicks !== undefined &&
      state.stats.goldenCookiesClicked >= def.vintageMinGoldenClicks;
    if (!meetsCookies && !meetsGoldens) {
      return {
        ok: false,
        error:
          def.vintageRequirementLabel ??
          'Keep baking to unlock this Vintage Vault keepsake.',
      };
    }
    this.grantCharms([charmId], true);
    this.grantSecrets(['secret_vintage_archivist']);
    return {ok: true};
  }

  brewAlchemyMutation(
    charmA: string,
    charmB: string,
    now = Date.now(),
  ): BrewMutationResult {
    const state = this.store.getState();
    if (!charmA || !charmB || charmA === charmB) {
      return {ok: false, error: 'Choose 2 different discovered charms.'};
    }
    const discovered = state.collection.discoveredCharmIds;
    if (!discovered.includes(charmA) || !discovered.includes(charmB)) {
      return {ok: false, error: 'Both charms must be discovered first.'};
    }
    const active = getActiveAlchemyMutation(state, now);
    if (active) {
      return {
        ok: false,
        error: `${active.name} is already active on your cookie.`,
      };
    }
    if (state.collection.mutationCooldownEndsAt > now) {
      const waitSec = Math.ceil(
        (state.collection.mutationCooldownEndsAt - now) / 1000,
      );
      return {
        ok: false,
        error: `Alchemy mixer cooling down (${waitSec}s left).`,
      };
    }

    const matched = findAlchemyRecipe(charmA, charmB);
    const recipe = matched ?? FALLBACK_ALCHEMY_RECIPE;
    const expiresAt = now + recipe.durationSeconds * 1000;
    const cooldownEndsAt = expiresAt + ALCHEMY_COOLDOWN_SECONDS * 1000;
    const mutation: ActiveAlchemyMutation = {
      recipeId: recipe.id,
      name: recipe.name,
      ingredients: [charmA, charmB],
      visualStyle: recipe.visualStyle,
      tintHex: recipe.tintHex,
      emissiveHex: recipe.emissiveHex,
      cpsMultiplier: recipe.cpsMultiplier,
      clickMultiplier: recipe.clickMultiplier,
      goldenRateMultiplier: recipe.goldenRateMultiplier,
      vaultOddsMultiplier: recipe.vaultOddsMultiplier,
      splitTapEvery: recipe.splitTapEvery,
      startedAt: now,
      expiresAt,
    };

    const isNewDiscovery = this.store.startAlchemyMutation(
      mutation,
      Boolean(matched),
      cooldownEndsAt,
    );

    this.culture.applyAura(
      isNewDiscovery ? 30 : 10,
      `Brewed ${recipe.name} mutation`,
    );
    this.grantSecrets(['secret_first_brew']);
    if (this.store.getState().collection.discoveredRecipeIds.length >= 3) {
      this.grantSecrets(['secret_recipe_hunter']);
    }

    this.events.emit('alchemy:mutation_started', {
      recipeId: recipe.id,
      name: recipe.name,
      visualStyle: recipe.visualStyle,
      isNewDiscovery,
      snnReaction: recipe.snnReaction,
    });

    return {ok: true, mutation, isNewDiscovery};
  }

  evaluateDiscoveries(): void {
    const state = this.store.getState();
    const candidates: string[] = [];

    if (
      state.stats.goldenCookiesClicked >= 1 ||
      state.stats.totalTaps >= 30
    ) {
      candidates.push('golden_whisk');
    }
    if (state.empire.hqUnlocked || getTotalBuildingsOwned(state) >= 10) {
      candidates.push('espresso_bean');
    }
    if (
      Object.values(state.empire.employeesById).some(
        (e) => e.archetypeId === 'does_nothing_dave',
      )
    ) {
      candidates.push('daves_mug');
    }
    if (
      state.stats.goldenCookiesClicked >= 3 ||
      state.stats.totalTaps >= 150
    ) {
      candidates.push('glitched_chip');
    }
    if (state.culture.lowestAura < 0 || state.culture.auraScore < 0) {
      candidates.push('cursed_pickle');
    }
    if (
      state.lifetimeCookiesBaked >= 25_000 ||
      Object.keys(state.empire.factoriesById).length >= 1
    ) {
      candidates.push('butter_brick');
    }
    if (state.heistStats.lifetimeCompleted >= 1) {
      candidates.push('safe_dial');
    }
    if (
      state.culture.peakAura >= 300 ||
      getTotalBuildingsOwned(state) >= 35
    ) {
      candidates.push('crown_crumb');
    }
    if (state.multiverse.completedDimensionIds.includes('ohio_low_gravity')) {
      candidates.push('ohio_orb');
    }
    if (state.multiverse.completedDimensionIds.includes('sigma_overclock')) {
      candidates.push('sigma_stopwatch');
    }
    if (state.multiverse.completedDimensionIds.includes('midnight_arcade')) {
      candidates.push('arcade_token');
    }

    this.grantCharms(candidates);

    const secretCandidates: string[] = [];
    if (state.collection.equippedCharmIds.length >= MAX_EQUIPPED_CHARMS) {
      secretCandidates.push('secret_full_orbit');
    }
    if (state.collection.discoveredRecipeIds.length >= 3) {
      secretCandidates.push('secret_recipe_hunter');
    }
    if (state.collection.tickerClickCount >= 3 || state.broadcast.digestOpensCount >= 2) {
      secretCandidates.push('secret_anchor_poke');
    }
    if (state.collection.vintageUnlockedIds.length >= 1) {
      secretCandidates.push('secret_vintage_archivist');
    }
    this.grantSecrets(secretCandidates);
  }

  private grantSecrets(secretIds: string[]): void {
    const added = this.store.unlockSecretFeats(secretIds);
    for (const id of added) {
      const def = SECRET_FEAT_BY_ID[id];
      if (!def) continue;
      if (def.rewardCharmId) {
        this.grantCharms([def.rewardCharmId]);
      }
      if (def.auraReward > 0) {
        this.culture.applyAura(def.auraReward, `Secret Feat: ${def.name}`);
      }
      this.events.emit('collection:secret_unlocked', {
        secretId: def.id,
        name: def.name,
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
