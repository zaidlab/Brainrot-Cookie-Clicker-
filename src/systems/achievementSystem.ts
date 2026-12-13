import {ACHIEVEMENT_DEFINITIONS} from '../data';
import type {EventBus} from '../core/eventBus';
import {
  getBaseCookiesPerSecond,
  getTotalBuildingsOwned,
  type GameStore,
} from '../core/gameStore';
import type {GameSystem} from '../core/system';

export class AchievementSystem implements GameSystem {
  readonly id = 'achievements';
  private unsubscribers: Array<() => void> = [];

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    const check = () => this.evaluateAll();
    this.unsubscribers.push(
      this.events.on('economy:cookies_earned', check),
      this.events.on('economy:building_purchased', check),
      this.events.on('economy:upgrade_purchased', check),
      this.events.on('golden:claimed', check),
      this.events.on('prestige:ascended', check),
    );
  }

  evaluateAll(): string[] {
    const state = this.store.getState();
    const unlockedSet = new Set(state.unlockedAchievementIds);
    const newlyUnlocked: string[] = [];
    const baseCps = getBaseCookiesPerSecond(state);
    const totalBuildings = getTotalBuildingsOwned(state);

    for (const def of ACHIEVEMENT_DEFINITIONS) {
      if (unlockedSet.has(def.id)) continue;

      let passed = false;
      switch (def.category) {
        case 'clicks':
          passed = state.stats.totalTaps >= def.threshold;
          break;
        case 'cookies':
          passed = state.lifetimeCookiesBaked >= def.threshold;
          break;
        case 'cps':
          passed = baseCps >= def.threshold;
          break;
        case 'buildings':
          passed = def.targetBuildingId
            ? (state.buildings[def.targetBuildingId] ?? 0) >= def.threshold
            : totalBuildings >= def.threshold;
          break;
        case 'golden':
          passed = state.stats.goldenCookiesClicked >= def.threshold;
          break;
        case 'prestige':
          passed = state.prestige.ascensions >= def.threshold;
          break;
      }

      if (passed) {
        newlyUnlocked.push(def.id);
      }
    }

    if (newlyUnlocked.length > 0) {
      this.store.unlockAchievements(newlyUnlocked);
      for (const id of newlyUnlocked) {
        const def = ACHIEVEMENT_DEFINITIONS.find((a) => a.id === id);
        if (def) {
          this.events.emit('achievement:unlocked', {
            achievementId: def.id,
            name: def.name,
            description: def.description,
          });
        }
      }
    }

    return newlyUnlocked;
  }

  dispose(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
  }
}
