import {GAME_CONFIG} from '../config/gameConfig';
import type {EventBus} from '../core/eventBus';
import {getCookiesPerSecond, type GameStore} from '../core/gameStore';
import type {GameSystem} from '../core/system';

export class IdleSystem implements GameSystem {
  readonly id = 'idle';
  private accumulator = 0;

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    this.accumulator = 0;
  }

  update(dt: number): void {
    this.accumulator += dt;
    const step = GAME_CONFIG.loop.idleTickIntervalSeconds;
    if (this.accumulator < step) return;

    const elapsed = this.accumulator;
    this.accumulator = 0;

    const now = Date.now();
    this.store.pruneExpiredBuffs(now);

    const cps = getCookiesPerSecond(this.store.getState(), now);
    if (cps <= 0) return;

    const earned = cps * elapsed;
    this.store.addCookies(earned, false);
    this.events.emit('economy:cookies_earned', {
      amount: earned,
      source: 'idle',
    });
  }

  dispose(): void {
    this.accumulator = 0;
  }
}
