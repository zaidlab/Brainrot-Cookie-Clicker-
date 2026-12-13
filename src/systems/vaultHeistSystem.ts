import type {EventBus} from '../core/eventBus';
import {
  getBaseCookiesPerClick,
  getBaseCookiesPerSecond,
  type GameStore,
} from '../core/gameStore';
import type {GameSystem} from '../core/system';
import {
  RIVAL_BAKERIES,
  VAULT_HEIST_DURATION_SECONDS,
  type ActiveVaultHeist,
} from '../data';
import type {CultureSystem} from './cultureSystem';

let nextHeistId = 1;

export class VaultHeistSystem implements GameSystem {
  readonly id = 'vault_heist';
  private unsubs: Array<() => void> = [];

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
    private readonly culture: CultureSystem,
  ) {}

  init(): void {
    this.unsubs = [
      this.events.on('input:cookie_tapped', () => {
        if (this.store.getState().activeVaultHeist) {
          this.registerVaultTap();
        }
      }),
    ];
  }

  update(): void {
    const heist = this.store.getState().activeVaultHeist;
    if (!heist) return;
    if (Date.now() >= heist.expiresAt) {
      this.finishHeist();
    }
  }

  startHeist(now = Date.now()): ActiveVaultHeist | null {
    const state = this.store.getState();
    if (state.activeVaultHeist) return state.activeVaultHeist;

    const rival =
      RIVAL_BAKERIES[Math.floor(Math.random() * RIVAL_BAKERIES.length)] ??
      RIVAL_BAKERIES[0];
    const rivalCeo = `${rival.name} Chief`;

    const heist: ActiveVaultHeist = {
      id: `heist_${nextHeistId++}`,
      rivalId: rival.id,
      rivalName: rival.name,
      rivalCeo,
      startedAt: now,
      expiresAt: now + VAULT_HEIST_DURATION_SECONDS * 1000,
      locksCracked: 0,
      tapsInCurrentLock: 0,
      tapsRequiredPerLock: 7,
      totalBonusCookies: 0,
    };

    this.store.setActiveVaultHeist(heist);
    this.events.emit('heist:started', {
      rivalId: rival.id,
      rivalName: rival.name,
      rivalCeo,
    });
    return heist;
  }

  registerVaultTap(hitTumblerButton = false): boolean {
    const state = this.store.getState();
    const heist = state.activeVaultHeist;
    if (!heist) return false;

    const progressGain = hitTumblerButton ? 3 : 1;
    const nextTaps = heist.tapsInCurrentLock + progressGain;

    if (nextTaps >= heist.tapsRequiredPerLock) {
      const nextLocks = heist.locksCracked + 1;
      const baseCps = getBaseCookiesPerSecond(state);
      const baseCpc = getBaseCookiesPerClick(state);
      const tierMultiplier = nextLocks === 3 ? 28 : nextLocks === 2 ? 16 : 9;
      const bonusCookies = Math.max(
        Math.ceil(baseCpc * 18 * nextLocks),
        Math.floor(baseCps * tierMultiplier) + 85 * nextLocks,
      );

      this.store.addCookies(bonusCookies, false);
      this.events.emit('economy:cookies_earned', {
        amount: bonusCookies,
        source: 'golden',
      });

      const updated: ActiveVaultHeist = {
        ...heist,
        locksCracked: nextLocks,
        tapsInCurrentLock: 0,
        tapsRequiredPerLock: nextLocks === 1 ? 9 : 11,
        totalBonusCookies: heist.totalBonusCookies + bonusCookies,
      };
      this.store.setActiveVaultHeist(updated);
      this.events.emit('heist:lock_cracked', {
        locksCracked: nextLocks,
        bonusCookies,
      });

      if (nextLocks >= 3) {
        this.finishHeist();
      }
      return true;
    }

    this.store.setActiveVaultHeist({
      ...heist,
      tapsInCurrentLock: nextTaps,
    });
    return true;
  }

  finishHeist(): void {
    const heist = this.store.getState().activeVaultHeist;
    if (!heist) return;

    const auraReward =
      heist.locksCracked >= 3
        ? 55
        : heist.locksCracked === 2
          ? 35
          : heist.locksCracked === 1
            ? 20
            : 5;

    this.store.recordHeistCompletion(heist.locksCracked, heist.totalBonusCookies);
    this.culture.applyAura(
      auraReward,
      `Raided ${heist.rivalName}'s cookie vault (Tier ${heist.locksCracked})`,
    );
    this.events.emit('heist:completed', {
      rivalName: heist.rivalName,
      rivalCeo: heist.rivalCeo,
      locksCracked: heist.locksCracked,
      totalBonusCookies: heist.totalBonusCookies,
    });
  }

  dispose(): void {
    for (const unsub of this.unsubs) {
      unsub();
    }
    this.unsubs = [];
  }
}
