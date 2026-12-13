import type {EventBus} from '../core/eventBus';
import {getCookiesPerClick, type GameStore} from '../core/gameStore';
import type {GameSystem} from '../core/system';

export class ClickSystem implements GameSystem {
  readonly id = 'click';
  private unsubTap: (() => void) | null = null;

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    this.unsubTap = this.events.on('input:cookie_tapped', (payload) => {
      const amount = getCookiesPerClick(this.store.getState());
      this.store.addCookies(amount, true);
      this.events.emit('economy:cookies_earned', {
        amount,
        source: 'tap',
        screenX: payload.screenX,
        screenY: payload.screenY,
      });
    });
  }

  dispose(): void {
    this.unsubTap?.();
    this.unsubTap = null;
  }
}
