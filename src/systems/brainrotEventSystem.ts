import {getFinanceSnapshot} from '../core/empireSelectors';
import type {EventBus} from '../core/eventBus';
import {
  getBaseCookiesPerSecond,
  type GameStore,
} from '../core/gameStore';
import type {GameSystem} from '../core/system';
import {
  BRAINROT_EVENTS,
  BRAINROT_EVENT_BY_ID,
  type ActiveBrainrotEvent,
  type BrainrotEventDefinition,
} from '../data';

const INITIAL_GRACE_SECONDS = 90;
const MIN_COOLDOWN_SECONDS = 540; // 9 min
const MAX_COOLDOWN_SECONDS = 840; // 14 min
const EVENT_LIFETIME_MS = 95_000;

export class BrainrotEventSystem implements GameSystem {
  readonly id = 'brainrot_events';
  private elapsedSeconds = 0;
  private nextTriggerAtSeconds = 600;
  private recentEventIds: string[] = [];

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    this.elapsedSeconds = 0;
    this.nextTriggerAtSeconds =
      INITIAL_GRACE_SECONDS +
      Math.floor(Math.random() * 240) +
      360;
  }

  update(dtSeconds: number): void {
    const now = Date.now();
    const state = this.store.getState();

    if (state.activeBrainrotEvent) {
      if (state.activeBrainrotEvent.expiresAt <= now) {
        this.store.setActiveBrainrotEvent(null);
      }
      return;
    }

    if (state.lifetimeCookiesBaked < 60) {
      return;
    }

    this.elapsedSeconds += dtSeconds;
    if (this.elapsedSeconds >= this.nextTriggerAtSeconds) {
      this.triggerRandomEvent(now);
      this.scheduleNextTrigger();
    }
  }

  triggerRandomEvent(
    now = Date.now(),
    forcedEventId?: string,
  ): ActiveBrainrotEvent | null {
    const state = this.store.getState();
    const employees = Object.values(state.empire.employeesById);

    let chosen: BrainrotEventDefinition | undefined;
    if (forcedEventId) {
      chosen = BRAINROT_EVENT_BY_ID[forcedEventId];
    } else {
      const eligible = BRAINROT_EVENTS.filter((ev) => {
        if (ev.requiresHQ && !state.empire.hqUnlocked) return false;
        if (ev.requiresCrew && employees.length === 0) return false;
        return true;
      });
      if (eligible.length === 0) return null;
      const nonRecent = eligible.filter(
        (ev) => !this.recentEventIds.includes(ev.id),
      );
      const pool = nonRecent.length > 0 ? nonRecent : eligible;
      chosen = pool[Math.floor(Math.random() * pool.length)];
    }

    if (!chosen) return null;

    const crewName =
      employees.length > 0
        ? employees[Math.floor(Math.random() * employees.length)].name
        : undefined;

    const active: ActiveBrainrotEvent = {
      instanceId: `bevt_${now}_${Math.random().toString(36).slice(2, 6)}`,
      eventId: chosen.id,
      triggeredAt: now,
      expiresAt: now + EVENT_LIFETIME_MS,
      crewName,
    };

    this.recentEventIds = [chosen.id, ...this.recentEventIds].slice(0, 3);
    this.store.setActiveBrainrotEvent(active);
    this.events.emit('event:brainrot_triggered', {
      eventId: chosen.id,
      title: chosen.title,
    });
    return active;
  }

  resolveEvent(choiceId: string, now = Date.now()): boolean {
    const state = this.store.getState();
    const active = state.activeBrainrotEvent;
    if (!active) return false;

    const def = BRAINROT_EVENT_BY_ID[active.eventId];
    if (!def) {
      this.store.setActiveBrainrotEvent(null);
      return false;
    }

    const choice = def.choices.find((c) => c.id === choiceId);
    if (!choice) return false;

    const brand = state.empire.brand.name;

    if (choice.reward.kind === 'buff') {
      this.store.addTimedBuff({
        id: `evt_buff_${now}`,
        type: choice.reward.buffType,
        label: choice.reward.label,
        multiplier: choice.reward.multiplier,
        startedAt: now,
        expiresAt: now + choice.reward.durationSeconds * 1000,
      });
    } else if (choice.reward.kind === 'cash_percent') {
      if (state.empire.hqUnlocked) {
        const snap = getFinanceSnapshot(state, now);
        const cashGain = Math.max(
          choice.reward.minCash,
          Math.round(
            Math.max(0, snap.grossRevenuePerSec) *
              choice.reward.multiplierOfRateSeconds,
          ),
        );
        this.store.addFactoryCash(cashGain);
        this.events.emit('finance:cash_earned', {
          amount: cashGain,
          source: 'grant',
        });
      } else {
        const cookieFallback = Math.max(
          200,
          Math.round(getBaseCookiesPerSecond(state) * 35),
        );
        this.store.addCookies(cookieFallback, false);
        this.events.emit('economy:cookies_earned', {
          amount: cookieFallback,
          source: 'golden',
        });
      }
    } else if (choice.reward.kind === 'cookies_seconds') {
      const cookieGain = Math.max(
        choice.reward.minCookies,
        Math.round(
          getBaseCookiesPerSecond(state) * choice.reward.secondsOfCps,
        ),
      );
      this.store.addCookies(cookieGain, false);
      this.events.emit('economy:cookies_earned', {
        amount: cookieGain,
        source: 'golden',
      });
    }

    if (choice.auraDelta !== 0) {
      const newAura = this.store.adjustAura(
        choice.auraDelta,
        `${def.title}: ${choice.label}`,
        now,
      );
      this.events.emit('culture:aura_changed', {
        delta: choice.auraDelta,
        newAura,
        reason: `${def.title}: ${choice.label}`,
      });
    }

    this.store.setActiveBrainrotEvent(null);
    this.store.incrementEventsResolved();

    this.events.emit('event:brainrot_resolved', {
      eventId: def.id,
      choiceId: choice.id,
      auraDelta: choice.auraDelta,
      headline: choice.outcomeHeadline(brand),
      body: choice.outcomeBody(brand),
    });

    return true;
  }

  dismissEvent(): void {
    this.store.setActiveBrainrotEvent(null);
  }

  private scheduleNextTrigger(): void {
    const span = MAX_COOLDOWN_SECONDS - MIN_COOLDOWN_SECONDS;
    this.nextTriggerAtSeconds =
      this.elapsedSeconds +
      MIN_COOLDOWN_SECONDS +
      Math.floor(Math.random() * span);
  }

  dispose(): void {
    // No global timers to clean up.
  }
}
