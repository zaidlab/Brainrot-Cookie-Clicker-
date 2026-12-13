import {GAME_CONFIG} from '../config/gameConfig';
import {
  GOLDEN_COOKIE_EFFECTS,
  type ActiveBuff,
  type GoldenCookieEffectType,
  type GoldenCookieSpawn,
} from '../data';
import type {EventBus} from '../core/eventBus';
import {
  getActiveAlchemyMutation,
  getActiveDimensionDefinition,
  getBaseCookiesPerSecond,
  type GameStore,
} from '../core/gameStore';
import type {GameSystem} from '../core/system';

let nextGoldenId = 1;

export class GoldenCookieSystem implements GameSystem {
  readonly id = 'golden_cookie';
  private secondsUntilSpawn = 0;
  private onVaultBreachClaimed?: () => void;

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  setVaultBreachHandler(handler: () => void): void {
    this.onVaultBreachClaimed = handler;
  }

  init(): void {
    this.scheduleNextSpawn();
  }

  private scheduleNextSpawn(): void {
    const state = this.store.getState();
    const dim = getActiveDimensionDefinition(state);
    const mut = getActiveAlchemyMutation(state);
    const rateMult = Math.max(
      1,
      dim.goldenRateMultiplier * (mut?.goldenRateMultiplier ?? 1),
    );
    const {minSpawnDelaySeconds, maxSpawnDelaySeconds} =
      GAME_CONFIG.goldenCookie;
    const baseDelay =
      minSpawnDelaySeconds +
      Math.random() * (maxSpawnDelaySeconds - minSpawnDelaySeconds);
    this.secondsUntilSpawn = Math.max(12, baseDelay / rateMult);
  }

  update(dt: number): void {
    const state = this.store.getState();
    const now = Date.now();

    if (state.activeVaultHeist) {
      return;
    }

    if (state.activeGoldenCookie) {
      if (now >= state.activeGoldenCookie.expiresAt) {
        this.store.setGoldenCookie(null);
        this.scheduleNextSpawn();
      }
      return;
    }

    this.secondsUntilSpawn -= dt;
    if (this.secondsUntilSpawn <= 0) {
      this.spawnNow(now);
    }
  }

  spawnNow(
    now = Date.now(),
    forcedVariant?: 'classic' | 'vault_breach',
  ): GoldenCookieSpawn {
    const state = this.store.getState();
    const dim = getActiveDimensionDefinition(state);
    const mut = getActiveAlchemyMutation(state, now);
    const vaultChance = Math.min(
      0.65,
      0.22 * dim.vaultOddsMultiplier * (mut?.vaultOddsMultiplier ?? 1),
    );
    const variant: 'classic' | 'vault_breach' =
      forcedVariant ??
      (state.lifetimeCookiesBaked >= 200 && Math.random() < vaultChance
        ? 'vault_breach'
        : 'classic');

    const spawn: GoldenCookieSpawn = {
      id: `golden_${nextGoldenId++}`,
      xPercent: 18 + Math.random() * 64,
      yPercent: 25 + Math.random() * 40,
      spawnedAt: now,
      expiresAt: now + GAME_CONFIG.goldenCookie.lifetimeSeconds * 1000,
      variant,
    };
    this.store.setGoldenCookie(spawn);
    this.events.emit('golden:spawned', {spawn});
    return spawn;
  }

  claim(forcedEffect?: GoldenCookieEffectType): boolean {
    const state = this.store.getState();
    const active = state.activeGoldenCookie;
    if (!active) return false;

    if (active.variant === 'vault_breach' && !forcedEffect) {
      this.store.recordGoldenCookieClaim(undefined, 0);
      this.events.emit('golden:claimed', {
        effectType: 'lucky',
        label: 'Vault Breach! Crack the rival safe in 20s!',
      });
      this.onVaultBreachClaimed?.();
      this.scheduleNextSpawn();
      return true;
    }

    const now = Date.now();
    const effect = forcedEffect ?? this.rollEffect();

    if (effect === 'frenzy') {
      const durationSeconds = GAME_CONFIG.goldenCookie.frenzyDurationSeconds;
      const buff: ActiveBuff = {
        id: `buff_${now}`,
        type: 'frenzy',
        label: `Frenzy ${GAME_CONFIG.goldenCookie.frenzyMultiplier}x CPS`,
        multiplier: GAME_CONFIG.goldenCookie.frenzyMultiplier,
        startedAt: now,
        expiresAt: now + durationSeconds * 1000,
      };
      this.store.recordGoldenCookieClaim(buff, 0);
      this.events.emit('golden:claimed', {
        effectType: 'frenzy',
        label: `Frenzy! ${buff.multiplier}x CPS for ${durationSeconds}s`,
        durationSeconds,
      });
    } else if (effect === 'click_frenzy') {
      const durationSeconds =
        GAME_CONFIG.goldenCookie.clickFrenzyDurationSeconds;
      const buff: ActiveBuff = {
        id: `buff_${now}`,
        type: 'click_frenzy',
        label: `Click Frenzy ${GAME_CONFIG.goldenCookie.clickFrenzyMultiplier}x`,
        multiplier: GAME_CONFIG.goldenCookie.clickFrenzyMultiplier,
        startedAt: now,
        expiresAt: now + durationSeconds * 1000,
      };
      this.store.recordGoldenCookieClaim(buff, 0);
      this.events.emit('golden:claimed', {
        effectType: 'click_frenzy',
        label: `Click Frenzy! ${buff.multiplier}x clicks for ${durationSeconds}s`,
        durationSeconds,
      });
    } else {
      const baseCps = getBaseCookiesPerSecond(state);
      const bankPortion =
        state.cookies * GAME_CONFIG.goldenCookie.luckyBankFraction;
      const cpsCap = baseCps * GAME_CONFIG.goldenCookie.luckyCpsSeconds + 13;
      const bonusCookies = Math.max(
        GAME_CONFIG.goldenCookie.luckyMinimumCookies,
        Math.floor(Math.min(bankPortion + 13, cpsCap)),
      );
      this.store.recordGoldenCookieClaim(undefined, bonusCookies);
      this.events.emit('economy:cookies_earned', {
        amount: bonusCookies,
        source: 'golden',
      });
      this.events.emit('golden:claimed', {
        effectType: 'lucky',
        label: `Lucky! +${bonusCookies.toLocaleString('en-US')} cookies`,
        bonusCookies,
      });
    }

    this.scheduleNextSpawn();
    return true;
  }

  private rollEffect(): GoldenCookieEffectType {
    const totalWeight = GOLDEN_COOKIE_EFFECTS.reduce(
      (sum, item) => sum + item.weight,
      0,
    );
    let roll = Math.random() * totalWeight;
    for (const item of GOLDEN_COOKIE_EFFECTS) {
      roll -= item.weight;
      if (roll <= 0) return item.type;
    }
    return 'frenzy';
  }

  dispose(): void {
    // No external listeners.
  }
}
