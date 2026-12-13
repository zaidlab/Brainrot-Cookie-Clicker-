import type {EventBus} from '../core/eventBus';
import type {GameStore} from '../core/gameStore';
import type {GameSystem} from '../core/system';
import {
  playAchievementDing,
  playCookieCrunch,
  playGoldenFanfare,
  playPurchaseChime,
} from '../resources/audioRecipes';

export class AudioSystem implements GameSystem {
  readonly id = 'audio';
  private context: AudioContext | null = null;
  private unsubscribers: Array<() => void> = [];

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    this.unsubscribers.push(
      this.events.on('economy:cookies_earned', (payload) => {
        if (payload.source !== 'tap') return;
        this.play(playCookieCrunch);
      }),
      this.events.on('economy:building_purchased', () => {
        this.play(playPurchaseChime);
      }),
      this.events.on('economy:upgrade_purchased', () => {
        this.play(playPurchaseChime);
      }),
      this.events.on('golden:claimed', () => {
        this.play(playGoldenFanfare);
      }),
      this.events.on('achievement:unlocked', () => {
        this.play(playAchievementDing);
      }),
      this.events.on('bakery:hq_founded', () => {
        this.play(playGoldenFanfare);
      }),
      this.events.on('finance:hq_upgrade_purchased', () => {
        this.play(playPurchaseChime);
      }),
      this.events.on('appearance:unlocked', () => {
        this.play(playPurchaseChime);
      }),
    );
  }

  private play(recipe: (ctx: AudioContext) => void): void {
    const settings = this.store.getState().settings;
    if (settings.muted) return;
    if (
      settings.muteInBackground &&
      typeof document !== 'undefined' &&
      document.hidden
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (ctx) recipe(ctx);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.context) {
      const AudioCtor =
        window.AudioContext ??
        (window as unknown as {webkitAudioContext?: typeof AudioContext})
          .webkitAudioContext;
      if (!AudioCtor) return null;
      this.context = new AudioCtor();
    }
    if (this.context.state === 'suspended') {
      void this.context.resume();
    }
    return this.context;
  }

  dispose(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
    if (this.context) {
      void this.context.close();
      this.context = null;
    }
  }
}
