import type {EventBus} from '../core/eventBus';
import {getPendingAuraShards, type GameStore} from '../core/gameStore';
import type {GameSystem} from '../core/system';

export class PrestigeSystem implements GameSystem {
  readonly id = 'prestige';

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    // Triggered via explicit ascend() action.
  }

  ascend(): boolean {
    const state = this.store.getState();
    const pendingShards = getPendingAuraShards(state);
    if (pendingShards <= 0) return false;

    const nextPrestige = this.store.applyAscension(pendingShards);
    this.events.emit('prestige:ascended', {
      shardsGained: pendingShards,
      totalShards: nextPrestige.auraShards,
      ascensions: nextPrestige.ascensions,
    });
    return true;
  }

  dispose(): void {
    // No external listeners.
  }
}
