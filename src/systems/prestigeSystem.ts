import type {EventBus} from '../core/eventBus';
import {
  getActiveDimensionDefinition,
  getPendingAuraShards,
  type GameStore,
} from '../core/gameStore';
import type {GameSystem} from '../core/system';
import {
  MULTIVERSE_DIMENSION_BY_ID,
  type MultiverseDimensionId,
} from '../data';

export class PrestigeSystem implements GameSystem {
  readonly id = 'prestige';
  private unsubs: Array<() => void> = [];

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    this.unsubs = [
      this.events.on('economy:cookies_earned', () => {
        this.evaluateDimensionGoal();
      }),
    ];
    this.evaluateDimensionGoal();
  }

  ascend(targetDimensionId?: MultiverseDimensionId): boolean {
    const state = this.store.getState();
    const pendingShards = getPendingAuraShards(state);
    if (pendingShards <= 0) return false;

    const chosenDimension =
      targetDimensionId && targetDimensionId in MULTIVERSE_DIMENSION_BY_ID
        ? targetDimensionId
        : state.multiverse.activeDimensionId;

    const dimDef = MULTIVERSE_DIMENSION_BY_ID[chosenDimension];
    const nextPrestige = this.store.applyAscension(
      pendingShards,
      chosenDimension,
    );

    this.events.emit('prestige:ascended', {
      shardsGained: pendingShards,
      totalShards: nextPrestige.auraShards,
      ascensions: nextPrestige.ascensions,
    });
    this.events.emit('multiverse:dimension_changed', {
      dimensionId: dimDef.id,
      dimensionName: dimDef.name,
    });
    return true;
  }

  evaluateDimensionGoal(): void {
    const state = this.store.getState();
    const dim = getActiveDimensionDefinition(state);
    if (dim.id === 'prime_bakery' || dim.goalRunCookies <= 0) return;
    if (state.multiverse.completedDimensionIds.includes(dim.id)) return;
    if (state.cookiesBakedThisRun < dim.goalRunCookies) return;

    const newlyCompleted = this.store.markDimensionCompleted(
      dim.id,
      dim.relicCharmId,
    );
    if (newlyCompleted) {
      this.events.emit('multiverse:dimension_completed', {
        dimensionId: dim.id,
        dimensionName: dim.name,
        relicName: dim.relicName,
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
