import {GAME_CONFIG} from '../config/gameConfig';
import type {EventBus} from '../core/eventBus';
import type {GameStore} from '../core/gameStore';
import type {GameSystem} from '../core/system';

export class InputSystem implements GameSystem {
  readonly id = 'input';
  private unsubscribers: Array<() => void> = [];
  private keydownHandler: ((event: KeyboardEvent) => void) | null = null;

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    this.unsubscribers.push(
      this.events.on('economy:cookies_earned', (payload) => {
        if (payload.source === 'tap') {
          this.vibrate(GAME_CONFIG.input.hapticTapMs);
        }
      }),
      this.events.on('economy:building_purchased', () => {
        this.vibrate(GAME_CONFIG.input.hapticPurchaseMs);
      }),
      this.events.on('economy:upgrade_purchased', () => {
        this.vibrate(GAME_CONFIG.input.hapticPurchaseMs);
      }),
      this.events.on('golden:claimed', () => {
        this.vibrate(GAME_CONFIG.input.hapticGoldenMs);
      }),
    );

    if (typeof window !== 'undefined') {
      this.keydownHandler = (event: KeyboardEvent) => {
        if (event.repeat) return;
        const target = event.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'BUTTON' ||
            target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA')
        ) {
          return;
        }
        if (event.code === 'Space') {
          event.preventDefault();
          const stageEl = document.querySelector('[data-cookie-stage="true"]');
          const rect = stageEl?.getBoundingClientRect();
          const tapX = rect
            ? rect.left + rect.width * 0.5
            : window.innerWidth * 0.5;
          const tapY = rect
            ? rect.top + rect.height * 0.48
            : window.innerHeight * 0.44;
          this.dispatchCookieTap(tapX, tapY);
        }
      };
      window.addEventListener('keydown', this.keydownHandler);
    }
  }

  dispatchCookieTap(
    screenX: number,
    screenY: number,
    localX?: number,
    localY?: number,
    worldPoint?: {x: number; y: number; z: number},
  ): void {
    this.events.emit('input:cookie_tapped', {
      screenX,
      screenY,
      localX,
      localY,
      worldPoint,
    });
  }

  private vibrate(durationMs: number): void {
    if (!this.store.getState().settings.hapticsEnabled) return;
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      try {
        navigator.vibrate(durationMs);
      } catch {
        // Ignore restricted vibration environments.
      }
    }
  }

  dispose(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
    if (typeof window !== 'undefined' && this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
  }
}
