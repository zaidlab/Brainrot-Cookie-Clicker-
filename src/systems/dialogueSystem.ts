import {formatCash} from '../core/empireSelectors';
import type {EventBus} from '../core/eventBus';
import {formatCookies, type GameStore} from '../core/gameStore';
import type {GameSystem} from '../core/system';
import {
  BUILDING_BY_ID,
  UPGRADE_DEFINITIONS,
  pickContextualDialogue,
  type DialogueContextKey,
  type TriggeredDialogueLine,
} from '../data';

const UPGRADE_NAME_BY_ID: Record<string, string> = Object.fromEntries(
  UPGRADE_DEFINITIONS.map((u) => [u.id, u.name]),
);

const BUILDING_MILESTONES = new Set([5, 10, 25, 50, 100]);
const MAX_RECENT_LINES = 14;
const CONTEXT_COOLDOWN_MS = 10_000;

let lineSeq = 1;

export class BrainrotDialogueSystem implements GameSystem {
  readonly id = 'brainrot_dialogue';
  private unsubs: Array<() => void> = [];
  private recentLines: TriggeredDialogueLine[] = [];
  private recentTemplateIds: string[] = [];
  private lastTriggeredByContext = new Map<DialogueContextKey, number>();

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    this.unsubs = [
      this.events.on('bakery:hq_founded', ({name}) => {
        this.trigger('hq_founded', {brand: name}, true);
      }),

      this.events.on('economy:building_purchased', (payload) => {
        const state = this.store.getState();
        const def = BUILDING_BY_ID[payload.buildingId];
        if (!def) return;
        const brand = state.empire.brand.name;

        if (BUILDING_MILESTONES.has(payload.newCount)) {
          this.trigger('building_milestone', {
            brand,
            item: def.name,
            count: String(payload.newCount),
          });
          return;
        }

        // Trigger "expensive purchase" quip when spending >= 65% of prior cookie balance on big items
        const balanceBefore = state.cookies + payload.costPaid;
        if (payload.costPaid >= 500 && payload.costPaid >= balanceBefore * 0.65) {
          this.trigger('expensive_purchase', {
            brand,
            item: def.name,
            cost: `${formatCookies(payload.costPaid)} cookies`,
          });
        }
      }),

      this.events.on('economy:upgrade_purchased', (payload) => {
        const brand = this.store.getState().empire.brand.name;
        const name = UPGRADE_NAME_BY_ID[payload.upgradeId] ?? 'Bakery Upgrade';
        this.trigger('upgrade_bought', {
          brand,
          item: name,
          cost: `${formatCookies(payload.costPaid)} cookies`,
        });
      }),

      this.events.on('finance:hq_upgrade_purchased', (payload) => {
        const brand = this.store.getState().empire.brand.name;
        this.trigger('expensive_purchase', {
          brand,
          item: payload.name,
          cost: formatCash(payload.cashPaid),
        });
      }),

      this.events.on('finance:efficiency_changed', ({isThrottled}) => {
        const brand = this.store.getState().empire.brand.name;
        this.trigger(isThrottled ? 'cash_throttled' : 'cash_recovered', {brand}, true);
      }),

      this.events.on('golden:claimed', (payload) => {
        const brand = this.store.getState().empire.brand.name;
        this.trigger('golden_claimed', {brand, item: payload.label}, true);
      }),

      this.events.on('prestige:ascended', (payload) => {
        const brand = this.store.getState().empire.brand.name;
        this.trigger(
          'ascension',
          {brand, count: formatCookies(payload.shardsGained)},
          true,
        );
      }),

      this.events.on('factory:purchased', ({factoryName, tier}) => {
        const now = Date.now();
        const line: TriggeredDialogueLine = {
          id: `quip_${now}_${lineSeq++}`,
          templateId: 'factory_purchased',
          context: 'building_milestone',
          label: 'Expansion',
          text: `${factoryName.toUpperCase()} (TIER ${tier}) IS NOW ONLINE. OVENS ARE WARMING UP.`,
          timestamp: now,
        };
        this.recentLines = [line, ...this.recentLines].slice(0, MAX_RECENT_LINES);
        this.events.emit('dialogue:line_triggered', {line});
      }),

      this.events.on('factory:incident_occurred', ({factoryName, incident}) => {
        const now = Date.now();
        const label =
          incident.severity === 'critical'
            ? 'Factory Alert'
            : incident.severity === 'major'
              ? 'Oven Desk'
              : 'Quality Watch';
        const line: TriggeredDialogueLine = {
          id: `quip_${now}_${lineSeq++}`,
          templateId: `factory_${incident.type}`,
          context: 'cash_throttled',
          label,
          text:
            incident.type === 'oven_malfunction'
              ? `LOCAL OVEN AT ${factoryName.toUpperCase()} DECLARED WAR ON MANAGEMENT.`
              : incident.type === 'employee_mistake'
                ? `EMPLOYEE AT ${factoryName.toUpperCase()} FORGOT THE OVEN WAS ON. AGAIN.`
                : incident.type === 'temporary_shutdown'
                  ? `${factoryName.toUpperCase()} HAS BEEN TEMPORARILY SHUT DOWN.`
                  : incident.headline,
          timestamp: now,
        };
        this.recentLines = [line, ...this.recentLines].slice(0, MAX_RECENT_LINES);
        this.events.emit('dialogue:line_triggered', {line});
      }),

      this.events.on('factory:quality_milestone', ({factoryName, qualityRating}) => {
        const now = Date.now();
        const line: TriggeredDialogueLine = {
          id: `quip_${now}_${lineSeq++}`,
          templateId: 'factory_quality_milestone',
          context: 'building_milestone',
          label: 'Quality Control',
          text: `${factoryName.toUpperCase()} ACHIEVED ${qualityRating}% PRODUCTION QUALITY!`,
          timestamp: now,
        };
        this.recentLines = [line, ...this.recentLines].slice(0, MAX_RECENT_LINES);
        this.events.emit('dialogue:line_triggered', {line});
      }),

      this.events.on('state:reset', () => {
        this.recentLines = [];
        this.recentTemplateIds = [];
        this.lastTriggeredByContext.clear();
      }),
    ];
  }

  getRecentLines(): readonly TriggeredDialogueLine[] {
    return this.recentLines;
  }

  private trigger(
    context: DialogueContextKey,
    vars: Record<string, string>,
    bypassCooldown = false,
  ): void {
    const now = Date.now();
    if (!bypassCooldown) {
      const last = this.lastTriggeredByContext.get(context) ?? 0;
      if (now - last < CONTEXT_COOLDOWN_MS) return;
    }

    const picked = pickContextualDialogue(context, vars, this.recentTemplateIds);
    if (!picked) return;

    this.lastTriggeredByContext.set(context, now);
    this.recentTemplateIds = [
      picked.templateId,
      ...this.recentTemplateIds.slice(0, 5),
    ];

    const line: TriggeredDialogueLine = {
      id: `quip_${now}_${lineSeq++}`,
      templateId: picked.templateId,
      context,
      label: picked.label,
      text: picked.text,
      timestamp: now,
    };

    this.recentLines = [line, ...this.recentLines].slice(0, MAX_RECENT_LINES);
    this.events.emit('dialogue:line_triggered', {line});
  }

  dispose(): void {
    for (const unsub of this.unsubs) {
      unsub();
    }
    this.unsubs = [];
  }
}
