export type BrainrotTermTone = 'hype' | 'chaos' | 'roast' | 'absurd';

export interface BrainrotTermEntry {
  readonly id: string;
  readonly term: string;
  readonly tone: BrainrotTermTone;
  readonly note: string;
}

export type DialogueContextKey =
  | 'hq_founded'
  | 'building_milestone'
  | 'expensive_purchase'
  | 'upgrade_bought'
  | 'cash_throttled'
  | 'cash_recovered'
  | 'golden_claimed'
  | 'ascension';

export interface DialogueTemplate {
  readonly id: string;
  readonly context: DialogueContextKey;
  readonly label: string;
  readonly template: string;
}

export interface SatireHeadline {
  readonly id: string;
  readonly label: 'Rival Desk' | 'Business Wire' | 'Bakery Alert';
  readonly text: string;
}

export interface TriggeredDialogueLine {
  readonly id: string;
  readonly templateId: string;
  readonly context: DialogueContextKey;
  readonly label: string;
  readonly text: string;
  readonly timestamp: number;
}

export const BRAINROT_VOCABULARY: readonly BrainrotTermEntry[] = [
  {id: 'aura', term: 'aura', tone: 'hype', note: 'Reputation energy and main-character presence.'},
  {id: 'rizz', term: 'rizz', tone: 'hype', note: 'Unexplained bakery charm that wins customers.'},
  {id: 'sigma', term: 'sigma', tone: 'hype', note: 'Unbothered grindset bakery leadership.'},
  {id: 'cooked', term: 'cooked', tone: 'roast', note: 'When ovens, budgets, or rivals are completely doomed.'},
  {id: 'goated', term: 'goated', tone: 'hype', note: 'Peak cookie-baking greatness.'},
  {id: 'glazing', term: 'glazing', tone: 'roast', note: 'Over-the-top praise from bakery critics or frosting fans.'},
  {id: 'crash_out', term: 'crash out', tone: 'chaos', note: 'Dramatic financial or operational meltdown.'},
  {id: 'delulu', term: 'delulu', tone: 'absurd', note: 'Wildly optimistic expansion plans that somehow work.'},
  {id: 'yap', term: 'yap', tone: 'chaos', note: 'Endless corporate meetings and press releases.'},
  {id: 'npc', term: 'NPC', tone: 'roast', note: 'Rival bakeries stuck selling plain biscuits.'},
  {id: 'fanum_tax', term: 'Fanum tax', tone: 'chaos', note: 'Mysteriously missing cookies from the cooling rack.'},
  {id: 'let_him_cook', term: 'let him cook', tone: 'hype', note: 'Trusting an unhinged bakery upgrade.'},
  {id: 'skill_issue', term: 'skill issue', tone: 'roast', note: 'Playful excuse when rival factories fall behind.'},
  {id: 'locked_in', term: 'locked in', tone: 'hype', note: 'Maximum focus during oven overdrive.'},
  {id: 'negative_aura', term: 'negative aura', tone: 'roast', note: 'Embarrassing cash crunch or burnt batch.'},
  {id: 'six_seven', term: '6-7', tone: 'absurd', note: 'Deadpan rating from chronically online food critics.'},
  {id: 'ohio', term: 'Ohio', tone: 'absurd', note: 'Inexplicable supply chain anomalies.'},
];

export const DIALOGUE_TEMPLATES: readonly DialogueTemplate[] = [
  {
    id: 'hq_1',
    context: 'hq_founded',
    label: 'HQ Launch',
    template: '{brand} just opened Headquarters. Bro is actually building an empire.',
  },
  {
    id: 'hq_2',
    context: 'hq_founded',
    label: 'HQ Launch',
    template: 'LET HIM BAKE: {brand} officially entered the big leagues.',
  },
  {
    id: 'milestone_1',
    context: 'building_milestone',
    label: 'Factory Prime',
    template: '{brand} now runs {count} {item}s. Your baking division has officially entered its prime.',
  },
  {
    id: 'milestone_2',
    context: 'building_milestone',
    label: 'Expansion',
    template: '{count} {item}s online at {brand}. Rival bakeries are calling this a skill issue.',
  },
  {
    id: 'milestone_3',
    context: 'building_milestone',
    label: 'Locked In',
    template: '{brand} hit {count} {item}s. Critics gave it a solid 6-7 out of 6.',
  },
  {
    id: 'expensive_1',
    context: 'expensive_purchase',
    label: 'Big Spend',
    template: 'Your wallet just crashed out buying {item} for {cost}. Worth it.',
  },
  {
    id: 'expensive_2',
    context: 'expensive_purchase',
    label: 'Big Spend',
    template: 'Accountants are shaking after {brand} dropped {cost} on {item}. Let him cook.',
  },
  {
    id: 'expensive_3',
    context: 'expensive_purchase',
    label: 'Big Spend',
    template: 'Delulu budget approved: {brand} spent {cost} on {item} without blinking.',
  },
  {
    id: 'upgrade_1',
    context: 'upgrade_bought',
    label: 'Upgrade',
    template: 'LET HIM COOK: {item} just unlocked at {brand}.',
  },
  {
    id: 'upgrade_2',
    context: 'upgrade_bought',
    label: 'Upgrade',
    template: '{item} installed. The bakery aura is immaculate right now.',
  },
  {
    id: 'upgrade_3',
    context: 'upgrade_bought',
    label: 'Upgrade',
    template: '{brand} is fully locked in after grabbing {item}.',
  },
  {
    id: 'throttle_1',
    context: 'cash_throttled',
    label: 'Cash Alert',
    template: '{brand} register hit $0. That cash flow is cooked — tap to bounce back.',
  },
  {
    id: 'throttle_2',
    context: 'cash_throttled',
    label: 'Cash Alert',
    template: 'Negative aura alert: {brand} switched ovens to eco pace until sales refill the register.',
  },
  {
    id: 'recover_1',
    context: 'cash_recovered',
    label: 'Comeback',
    template: '{brand} beat the cash crunch. Goated financial recovery.',
  },
  {
    id: 'recover_2',
    context: 'cash_recovered',
    label: 'Comeback',
    template: 'Register refilled at {brand}. Local sigma remains unbothered.',
  },
  {
    id: 'golden_1',
    context: 'golden_claimed',
    label: 'Golden Hit',
    template: 'Pure rizz on that Golden Cookie grab — {item} is active.',
  },
  {
    id: 'golden_2',
    context: 'golden_claimed',
    label: 'Golden Hit',
    template: 'Locked in: {brand} snagged {item} before it vanished.',
  },
  {
    id: 'ascend_1',
    context: 'ascension',
    label: 'Ascension',
    template: '{brand} ascended with +{count} Aura Shards. Critics will not stop glazing.',
  },
  {
    id: 'ascend_2',
    context: 'ascension',
    label: 'Ascension',
    template: 'Ascension complete. {brand} reset the ovens and kept all the aura.',
  },
];

// Clearly fictional business-world satire (never attributes fake player quotes or fake player stats)
export const COMPETITOR_SATIRE_HEADLINES: readonly SatireHeadline[] = [
  {
    id: 'satire_bankruptcy',
    label: 'Rival Desk',
    text: 'Rival bakery declares bankruptcy after forgetting to preheat the oven.',
  },
  {
    id: 'satire_intern_ceo',
    label: 'Business Wire',
    text: 'Breaking: Unpaid intern promoted to CEO after finding the Settings menu.',
  },
  {
    id: 'satire_fanum_lunch',
    label: 'Bakery Alert',
    text: 'Competitor HQ accused of Fanum taxing warm cookies off the cooling rack.',
  },
  {
    id: 'satire_ohio_flour',
    label: 'Business Wire',
    text: 'Flour shipment rerouted through Ohio arrives smelling faintly of caramel.',
  },
  {
    id: 'satire_yap_meeting',
    label: 'Rival Desk',
    text: 'Rival executive holds four-hour yap session; zero cookies baked.',
  },
  {
    id: 'satire_npc_biscuit',
    label: 'Rival Desk',
    text: 'Food critics call rival plain-biscuit launch "peak NPC energy."',
  },
  {
    id: 'satire_sprinkle_audit',
    label: 'Business Wire',
    text: 'Regional Bakery Guild investigates suspiciously high rainbow sprinkle spending.',
  },
  {
    id: 'satire_six_seven',
    label: 'Bakery Alert',
    text: 'Cookie Market Index closes at 6-7; analysts refuse to explain why.',
  },
];

export function pickContextualDialogue(
  context: DialogueContextKey,
  vars: Record<string, string>,
  recentTemplateIds: readonly string[] = [],
): {templateId: string; label: string; text: string} | null {
  const pool = DIALOGUE_TEMPLATES.filter((t) => t.context === context);
  if (pool.length === 0) return null;

  const fresh = pool.filter((t) => !recentTemplateIds.includes(t.id));
  const candidates = fresh.length > 0 ? fresh : pool;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];

  const text = chosen.template.replace(/\{(\w+)\}/g, (_match, key: string) => {
    return vars[key] ?? '';
  });

  return {
    templateId: chosen.id,
    label: chosen.label,
    text,
  };
}
