import {GAME_CONFIG} from '../config/gameConfig';
import {getFinanceSnapshot} from '../core/empireSelectors';
import type {EventBus} from '../core/eventBus';
import {getCookiesPerSecond, type GameStore} from '../core/gameStore';
import type {GameSystem} from '../core/system';
import {HQ_UPGRADE_BY_ID} from '../data';

export class FinanceSystem implements GameSystem {
  readonly id = 'finance';
  private accumulator = 0;
  private unsubCookies: (() => void) | null = null;
  private lastThrottled = false;

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    this.accumulator = 0;
    this.lastThrottled = this.store.getState().empire.finance.isThrottled;

    this.unsubCookies = this.events.on('economy:cookies_earned', (payload) => {
      if (payload.source !== 'tap') return;
      const state = this.store.getState();
      if (!state.empire.hqUnlocked) return;

      const snap = getFinanceSnapshot(state);
      if (snap.cashPerTap <= 0) return;

      this.store.addTapCash(snap.cashPerTap);
      this.events.emit('finance:cash_earned', {
        amount: snap.cashPerTap,
        source: 'tap',
      });
    });
  }

  update(dt: number): void {
    const state = this.store.getState();
    if (!state.empire.hqUnlocked) return;

    this.accumulator += dt;
    const step = GAME_CONFIG.loop.idleTickIntervalSeconds;
    if (this.accumulator < step) return;

    const elapsed = this.accumulator;
    this.accumulator = 0;

    const now = Date.now();
    const snap = getFinanceSnapshot(state, now);
    const grossEarned = snap.grossRevenuePerSec * elapsed;
    const expenses = snap.totalExpensesPerSec * elapsed;
    const cookiesSold = getCookiesPerSecond(state, now) * elapsed;

    if (grossEarned <= 0 && expenses <= 0) return;

    this.store.applyFinanceTick(
      grossEarned,
      expenses,
      snap.isThrottled,
      cookiesSold,
      snap.grossRevenuePerSec,
    );

    if (grossEarned > 0) {
      this.events.emit('finance:cash_earned', {
        amount: grossEarned,
        source: 'sales',
      });
    }

    if (snap.isThrottled !== this.lastThrottled) {
      this.lastThrottled = snap.isThrottled;
      this.events.emit('finance:efficiency_changed', {
        isThrottled: snap.isThrottled,
        efficiencyMultiplier: snap.efficiencyMultiplier,
      });
    }
  }

  purchaseHQUpgrade(upgradeId: string): boolean {
    const state = this.store.getState();
    if (!state.empire.hqUnlocked) return false;
    if (state.empire.purchasedHQUpgradeIds.includes(upgradeId)) return false;

    const upgrade = HQ_UPGRADE_BY_ID[upgradeId];
    if (!upgrade) return false;
    if (state.empire.finance.cash < upgrade.cashCost) return false;

    this.store.applyHQUpgradePurchase(upgrade.id, upgrade.cashCost);
    this.events.emit('finance:hq_upgrade_purchased', {
      upgradeId: upgrade.id,
      name: upgrade.name,
      cashPaid: upgrade.cashCost,
    });
    return true;
  }

  dispose(): void {
    this.accumulator = 0;
    this.unsubCookies?.();
    this.unsubCookies = null;
  }
}
