import {BUILDING_BY_ID, UPGRADE_BY_ID} from '../data';
import type {EventBus} from '../core/eventBus';
import {
  getBulkBuildingCost,
  getMaxAffordableBuildingQuantity,
  isUpgradeUnlocked,
  type GameStore,
} from '../core/gameStore';
import type {GameSystem} from '../core/system';

export type BuyQuantityMode = 1 | 10 | 'max';

export class EconomySystem implements GameSystem {
  readonly id = 'economy';

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    // Responds to direct purchase actions and emits domain events.
  }

  purchaseBuilding(buildingId: string, mode: BuyQuantityMode = 1): boolean {
    const def = BUILDING_BY_ID[buildingId];
    if (!def) return false;

    const state = this.store.getState();
    const owned = state.buildings[buildingId] ?? 0;

    const quantity =
      mode === 'max'
        ? getMaxAffordableBuildingQuantity(state.cookies, buildingId, owned)
        : mode;

    if (quantity <= 0) return false;

    const cost = getBulkBuildingCost(buildingId, owned, quantity);
    if (state.cookies < cost) return false;

    const newCount = this.store.applyBuildingPurchase(
      buildingId,
      quantity,
      cost,
    );

    this.events.emit('economy:building_purchased', {
      buildingId,
      quantity,
      newCount,
      costPaid: cost,
    });
    return true;
  }

  purchaseUpgrade(upgradeId: string): boolean {
    const def = UPGRADE_BY_ID[upgradeId];
    if (!def) return false;

    const state = this.store.getState();
    if (state.purchasedUpgradeIds.includes(upgradeId)) return false;
    if (!isUpgradeUnlocked(state, def)) return false;
    if (state.cookies < def.cost) return false;

    this.store.applyUpgradePurchase(upgradeId, def.cost);
    this.events.emit('economy:upgrade_purchased', {
      upgradeId,
      costPaid: def.cost,
    });
    return true;
  }

  dispose(): void {
    // No external listeners.
  }
}
