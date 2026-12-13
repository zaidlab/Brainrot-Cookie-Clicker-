import type {EmployeeRole} from './empireSchemas';

export type AuraRankId =
  | 'aura_debt'
  | 'npc_energy'
  | 'mildly_locked_in'
  | 'unspoken_rizz'
  | 'main_character'
  | 'certified_goated'
  | 'mythical_aura';

export interface AuraRankDefinition {
  readonly id: AuraRankId;
  readonly label: string;
  readonly minAura: number;
  readonly flavor: string;
  readonly accentClass: string;
}

export const AURA_RANKS: readonly AuraRankDefinition[] = [
  {
    id: 'aura_debt',
    label: 'Aura Debt',
    minAura: Number.NEGATIVE_INFINITY,
    flavor: 'Even the kitchen toaster is avoiding eye contact.',
    accentClass: 'text-[#B82540]',
  },
  {
    id: 'npc_energy',
    label: 'NPC Energy',
    minAura: 0,
    flavor: 'Respectfully mid. Ready for a glow-up.',
    accentClass: 'text-[#5A3925]',
  },
  {
    id: 'mildly_locked_in',
    label: 'Mildly Locked In',
    minAura: 50,
    flavor: 'Customers are starting to remember the bakery name.',
    accentClass: 'text-[#0F6B47]',
  },
  {
    id: 'unspoken_rizz',
    label: 'Unspoken Rizz',
    minAura: 150,
    flavor: 'Unlocks the Aura Halo emblem. Ovens preheat out of respect.',
    accentClass: 'text-[#0F6B47]',
  },
  {
    id: 'main_character',
    label: 'Main Character',
    minAura: 350,
    flavor: 'Unlocks the Mythic Gold HQ theme. Local headlines track every batch.',
    accentClass: 'text-[#8A4F00]',
  },
  {
    id: 'certified_goated',
    label: 'Certified Goated',
    minAura: 700,
    flavor: 'Unlocks the Certified GOAT emblem. Rivals are sweating profusely.',
    accentClass: 'text-[#5A318C]',
  },
  {
    id: 'mythical_aura',
    label: 'Mythical Aura',
    minAura: 1200,
    flavor: 'Peak cultural dominance. Skibidi News Network has a permanent camera van outside.',
    accentClass: 'text-[#5A318C]',
  },
];

export function getAuraRank(score: number): AuraRankDefinition {
  let matched = AURA_RANKS[0];
  for (const rank of AURA_RANKS) {
    if (score >= rank.minAura) {
      matched = rank;
    }
  }
  return matched;
}

export function getNextAuraRank(score: number): AuraRankDefinition | null {
  for (const rank of AURA_RANKS) {
    if (rank.minAura > score) {
      return rank;
    }
  }
  return null;
}

export interface AuraLogEntry {
  readonly id: string;
  readonly timestamp: number;
  readonly delta: number;
  readonly reason: string;
}

export type BrainrotAwardTone = 'clutch' | 'chaos' | 'grind' | 'community';

export interface BrainrotAwardDefinition {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly tone: BrainrotAwardTone;
  readonly auraReward: number;
}

export const BRAINROT_AWARDS: readonly BrainrotAwardDefinition[] = [
  {
    id: 'let_him_bake',
    name: 'Let Him Bake Award',
    title: 'Let Him Bake',
    description: 'Found your Bakery HQ and bake at least 500 lifetime cookies.',
    tone: 'clutch',
    auraReward: 30,
  },
  {
    id: 'cookie_addict',
    name: 'Professional Cookie Addict',
    title: 'Cookie Addict',
    description: 'Tap the giant cookie 250 times with your own two hands.',
    tone: 'grind',
    auraReward: 25,
  },
  {
    id: 'golden_reflexes',
    name: 'Golden Reflexes',
    title: 'Golden Catcher',
    description: 'Snag 5 Golden Cookies before they vanish.',
    tone: 'clutch',
    auraReward: 40,
  },
  {
    id: 'negative_aura_investor',
    name: 'Negative Aura Investor',
    title: 'Negative Aura Investor',
    description: 'Dip below 0 Aura from a glorious bakery blunder or cash crunch.',
    tone: 'chaos',
    auraReward: 15,
  },
  {
    id: 'certified_menace',
    name: 'Certified Menace',
    title: 'Certified Menace',
    description: 'Burn or waste 250+ cookies across your factories and keep baking anyway.',
    tone: 'chaos',
    auraReward: 25,
  },
  {
    id: 'zero_crumb_comeback',
    name: 'Zero Crumb Comeback',
    title: 'Comeback Baker',
    description: 'Recover HQ back to 100% speed after hitting a $0 eco-pace throttle.',
    tone: 'clutch',
    auraReward: 35,
  },
  {
    id: 'crew_whisperer',
    name: 'HR Nightmare Survivor',
    title: 'Shift Boss',
    description: 'Hire 3 named crew members to run your bakery empire.',
    tone: 'grind',
    auraReward: 30,
  },
  {
    id: 'vibing_on_payroll',
    name: 'Chief Vibes Officer',
    title: 'Vibes Director',
    description: 'Hire Dave Who Does Nothing and willingly keep him on payroll.',
    tone: 'chaos',
    auraReward: 20,
  },
  {
    id: 'quality_freak',
    name: 'Immortal Quality Inspector',
    title: 'Quality Freak',
    description: 'Hit a factory Quality Control milestone of 90%+ consistency.',
    tone: 'clutch',
    auraReward: 50,
  },
  {
    id: 'most_goated_bakery',
    name: 'Most Goated Bakery',
    title: 'Most Goated',
    description: 'Reach 700+ peak Aura through clutches, unlocks, and empire expansion.',
    tone: 'clutch',
    auraReward: 60,
  },
  {
    id: 'survived_ohio',
    name: 'Survived Ohio',
    title: 'Ohio Survivor',
    description: 'Unlock the Ohio Giga-Oven Plant or resolve 3 Brainrot Events.',
    tone: 'grind',
    auraReward: 55,
  },
  {
    id: 'ceo_of_yapping',
    name: 'CEO of Yapping',
    title: 'CEO of Yapping',
    description: 'Submit an approved Community Quote or publish your Public Bakery Card.',
    tone: 'community',
    auraReward: 35,
  },
  {
    id: 'ascended_legend',
    name: 'Ascended Crumb Lord',
    title: 'Ascended Legend',
    description: 'Complete your first Aura Ascension while keeping your brand intact.',
    tone: 'clutch',
    auraReward: 75,
  },
];

export const BRAINROT_AWARD_BY_ID: Readonly<
  Record<string, BrainrotAwardDefinition>
> = Object.fromEntries(BRAINROT_AWARDS.map((a) => [a.id, a]));

export type CrewPerkType =
  | 'tap_cash_bonus'
  | 'quality_bonus'
  | 'utility_discount'
  | 'upkeep_discount'
  | 'reputation_bonus'
  | 'vibes_only';

export interface CrewArchetypeDefinition {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly role: EmployeeRole;
  readonly hireCost: number;
  readonly wagePerSec: number;
  readonly perkType: CrewPerkType;
  readonly perkValue: number;
  readonly perkSummary: string;
  readonly bio: string;
  readonly incidentQuips: readonly string[];
}

export const CREW_ARCHETYPES: readonly CrewArchetypeDefinition[] = [
  {
    id: 'unpaid_intern',
    name: 'Kevin',
    title: 'The Unpaid Intern',
    role: 'baker',
    hireCost: 220,
    wagePerSec: 0.05,
    perkType: 'tap_cash_bonus',
    perkValue: 0.35,
    perkSummary: '+$0.35 walk-in tip cash per giant cookie tap',
    bio: 'Paid strictly in exposure and warm chocolate chips. Somehow carries half the morning rush.',
    incidentQuips: [
      'tried to speed-run preheating by opening all four doors at once.',
      'accidentally put espresso powder in the sugar bin during a livestream.',
      'swore the smoke detector was just "hyping up the batch."',
    ],
  },
  {
    id: 'quiet_quitting_cashier',
    name: 'Tyler',
    title: 'Quiet-Quitting Cashier',
    role: 'cashier',
    hireCost: 950,
    wagePerSec: 0.25,
    perkType: 'utility_discount',
    perkValue: 0.08,
    perkSummary: '-8% bakery utility & energy bills (turns lights off at 4:59 PM)',
    bio: 'Clocks out at the exact millisecond. Unmatched at powering down every appliance on schedule.',
    incidentQuips: [
      'watched the oven timer hit zero and calmly went on break.',
      'left a sticky note that just read "not my shift lol."',
      'declined to sprint toward the conveyor belt due to "work-life balance."',
    ],
  },
  {
    id: 'overqualified_grandma',
    name: 'Grandma Bertha',
    title: 'Overqualified Grandma',
    role: 'baker',
    hireCost: 3_400,
    wagePerSec: 0.75,
    perkType: 'quality_bonus',
    perkValue: 5,
    perkSummary: '+5% quality rating across all standalone factories',
    bio: 'Former pastry chef with 47 years of experience. Judges conveyor belts with a single raised eyebrow.',
    incidentQuips: [
      'insisted the industrial mixer was "missing love" and unplugged it.',
      'recalibrated the oven by vibes alone—worked 9 out of 10 times.',
      'gave the health inspector a lecture on real butter instead of watching the tray.',
    ],
  },
  {
    id: 'factory_menace',
    name: 'Chaos Greg',
    title: 'Factory Menace',
    role: 'factory_worker',
    hireCost: 7_500,
    wagePerSec: 1.1,
    perkType: 'tap_cash_bonus',
    perkValue: 1.4,
    perkSummary: '+$1.40 walk-in cash per tap (tourists pay to watch him work)',
    bio: 'Treats every safety manual as a mild suggestion. Customers line up outside just for the drama.',
    incidentQuips: [
      'overclocked the dough roller to "ludicrous" because it sounded cool.',
      'attempted a trick-shot cookie tray flip into Oven #2.',
      'replaced a squeaky conveyor bolt with a stale biscotti.',
    ],
  },
  {
    id: 'spreadsheet_goblin',
    name: 'Brenda',
    title: 'Spreadsheet Goblin',
    role: 'manager',
    hireCost: 22_000,
    wagePerSec: 2.2,
    perkType: 'upkeep_discount',
    perkValue: 0.12,
    perkSummary: '-12% HQ & factory upkeep costs via ruthless color-coded sheets',
    bio: 'Audits every chocolate chip to the fourth decimal place. Found $400 of lost butter in five minutes.',
    incidentQuips: [
      'paused the mixing line for 11 minutes to fix a broken VLOOKUP.',
      'flagged the burnt batch as "charcoal-flavored R&D" for tax purposes.',
      'sent a 19-slide deck explaining why the mixer snapped.',
    ],
  },
  {
    id: 'sigma_shift_lead',
    name: 'Marcus',
    title: 'Sigma Shift Lead',
    role: 'maintenance',
    hireCost: 65_000,
    wagePerSec: 4.5,
    perkType: 'reputation_bonus',
    perkValue: 0.12,
    perkSummary: '+12% bakery reputation cash multiplier across HQ sales',
    bio: 'Wakes up at 4:00 AM, ice-baths the dough, and refuses to blink until quality hits 95%.',
    incidentQuips: [
      'called the power outage a "character-building dark-mode shift."',
      'stared directly at the malfunctioning oven until it apologized.',
      'gave a motivational speech to the undercooked cookies before tossing them.',
    ],
  },
  {
    id: 'does_nothing_dave',
    name: 'Dave',
    title: 'Employee Who Does Nothing',
    role: 'cleaner',
    hireCost: 1_500,
    wagePerSec: 0.15,
    perkType: 'vibes_only',
    perkValue: 0,
    perkSummary: '+0% output · 100% inexplicable moral support (unlocks award)',
    bio: 'Nobody remembers interviewing Dave. He sits near the breakroom snack jar nodding slowly.',
    incidentQuips: [
      'was spotted nodding approvingly while the cookies smoked.',
      'pointed at the spilled dough and said "yeah that looks hot."',
      'declined comment because he was busy stirring an empty mug.',
    ],
  },
];

export const CREW_ARCHETYPE_BY_ID: Readonly<
  Record<string, CrewArchetypeDefinition>
> = Object.fromEntries(CREW_ARCHETYPES.map((c) => [c.id, c]));

export interface RivalStageBeat {
  readonly stage: number;
  readonly headline: (playerBrand: string) => string;
  readonly body: (playerBrand: string) => string;
}

export interface RivalBakeryDefinition {
  readonly id: string;
  readonly name: string;
  readonly tagline: string;
  readonly beats: readonly RivalStageBeat[];
}

export const RIVAL_BAKERIES: readonly RivalBakeryDefinition[] = [
  {
    id: 'beige_biscuit_corp',
    name: 'Beige Biscuit Corp',
    tagline: 'Sensibly dry wafers since 1998',
    beats: [
      {
        stage: 1,
        headline: (brand) =>
          `Beige Biscuit Corp Dismisses ${brand} as "A Passing Crumb Fad"`,
        body: (brand) =>
          `Executives at Beige Biscuit Corp told SNN they are "not remotely worried" about ${brand}'s new flagship counter while visibly clutching dry crackers.`,
      },
      {
        stage: 2,
        headline: (brand) =>
          `Beige Biscuit Corp Launches "Sad Chocolate Chip" to Copy ${brand}`,
        body: (brand) =>
          `After watching lines snake outside ${brand}, Beige Biscuit Corp unveiled a cookie containing exactly 1.5 regulation chocolate chips.`,
      },
      {
        stage: 3,
        headline: (brand) =>
          `Beige Biscuit CEO Spotted Secretly Eating ${brand} Cookies in Parking Lot`,
        body: (brand) =>
          `Grainy SNN dashcam footage shows the rival CEO rating ${brand}'s latest factory batch "an infuriatingly solid 9 out of 10."`,
      },
    ],
  },
  {
    id: 'cryptocrumb_llc',
    name: 'CryptoCrumb LLC',
    tagline: 'Blockchain-verified artisanal air',
    beats: [
      {
        stage: 1,
        headline: (brand) =>
          `CryptoCrumb LLC Promises "Web4 Dough" to Beat ${brand}`,
        body: (brand) =>
          `Despite having zero functioning ovens, CryptoCrumb LLC insists its whitepaper is already out-baking ${brand} in the metaverse.`,
      },
      {
        stage: 2,
        headline: (brand) =>
          `CryptoCrumb's Token Crashes 94% After ${brand} Opens Standalone Factory`,
        body: (brand) =>
          `Investors realized ${brand} actually bakes edible cookies while CryptoCrumb only shipped JPEG pictures of flour.`,
      },
      {
        stage: 3,
        headline: (brand) =>
          `CryptoCrumb LLC Pivots to "AI-Powered Apology Notes" After ${brand} Surge`,
        body: (brand) =>
          `Following ${brand}'s industrial expansion, CryptoCrumb announced it is now a podcast network about how cookies are overrated.`,
      },
    ],
  },
  {
    id: 'npc_pastries',
    name: 'NPC Pastries',
    tagline: 'Default dialogue, default muffins',
    beats: [
      {
        stage: 1,
        headline: (brand) =>
          `NPC Pastries Greets ${brand} With Exact Same Sentence Three Times`,
        body: (brand) =>
          `"Nice weather for baking! Nice weather for baking!" repeated NPC Pastries' manager when asked about ${brand}'s growing buzz.`,
      },
      {
        stage: 2,
        headline: (brand) =>
          `NPC Pastries Customers Walk Into Wall Trying to Reach ${brand}`,
        body: (brand) =>
          `Foot traffic across Candy Town shifted sharply toward ${brand} after NPC Pastries forgot to restock its display case for four days.`,
      },
      {
        stage: 3,
        headline: (brand) =>
          `NPC Pastries Updates Sign to "We Also Like ${brand}"`,
        body: (brand) =>
          `Unable to compete with ${brand}'s Aura, NPC Pastries quietly began reselling ${brand} crumbs at a 10% markup.`,
      },
    ],
  },
  {
    id: 'grandmas_hedge_fund',
    name: "Grandma's Hedge Fund",
    tagline: 'Shorting sugar futures since Bingo Night',
    beats: [
      {
        stage: 1,
        headline: (brand) =>
          `Grandma's Hedge Fund Shorts ${brand} Butter Reserves`,
        body: (brand) =>
          `A syndicate of retired baking champions bet against ${brand}'s early cash flow, citing "suspiciously ambitious frosting margins."`,
      },
      {
        stage: 2,
        headline: (brand) =>
          `Short Squeeze! ${brand} Expansion Costs Grandma's Hedge Fund 400 Tins of Yarn`,
        body: (brand) =>
          `SNN Finance Desk confirms ${brand}'s relentless cookie throughput forced Grandma's Hedge Fund to cover its positions at a loss.`,
      },
      {
        stage: 3,
        headline: (brand) =>
          `Grandma's Hedge Fund Upgrades ${brand} to "Strong Bake" Rating`,
        body: (brand) =>
          `After ${brand} ascended to legendary scale, the syndicate sent over a respectful casserole and officially surrendered the neighborhood.`,
      },
    ],
  },
];

export type BrainrotEventReward =
  | {
      readonly kind: 'buff';
      readonly buffType: 'frenzy' | 'click_frenzy';
      readonly label: string;
      readonly multiplier: number;
      readonly durationSeconds: number;
    }
  | {
      readonly kind: 'cash_percent';
      readonly multiplierOfRateSeconds: number;
      readonly minCash: number;
    }
  | {
      readonly kind: 'cookies_seconds';
      readonly secondsOfCps: number;
      readonly minCookies: number;
    }
  | {
      readonly kind: 'none';
    };

export interface BrainrotEventChoice {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly auraDelta: number;
  readonly reward: BrainrotEventReward;
  readonly outcomeHeadline: (brand: string) => string;
  readonly outcomeBody: (brand: string) => string;
}

export interface BrainrotEventDefinition {
  readonly id: string;
  readonly tag: string;
  readonly title: string;
  readonly prompt: (brand: string, crewName?: string) => string;
  readonly requiresHQ?: boolean;
  readonly requiresCrew?: boolean;
  readonly choices: readonly [BrainrotEventChoice, BrainrotEventChoice];
}

export const BRAINROT_EVENTS: readonly BrainrotEventDefinition[] = [
  {
    id: 'food_critic_six_seven',
    tag: 'SNN Live Drop-In',
    title: 'Food Critic "6-7" Inspection',
    prompt: (brand) =>
      `A sunglasses-wearing viral food critic just walked into ${brand} holding a ring light, muttering "looks like a solid 6-7." How do you respond?`,
    choices: [
      {
        id: 'fresh_tray',
        label: 'Serve Warm Oven Batch',
        hint: '+25 Aura · 3x CPS Frenzy (25s)',
        auraDelta: 25,
        reward: {
          kind: 'buff',
          buffType: 'frenzy',
          label: 'Critic Viral Frenzy 3x',
          multiplier: 3,
          durationSeconds: 25,
        },
        outcomeHeadline: (brand) =>
          `Viral Critic Rates ${brand} "9.8/10, Actually Cooked"`,
        outcomeBody: (brand) =>
          `One gooey bite completely broke the critic's deadpan persona. Foot traffic at ${brand} immediately tripled.`,
      },
      {
        id: 'double_down',
        label: 'Sell "$67 Limited Crumb"',
        hint: '-15 Aura · Quick Cash / Cookie Bag',
        auraDelta: -15,
        reward: {
          kind: 'cash_percent',
          multiplierOfRateSeconds: 35,
          minCash: 45,
        },
        outcomeHeadline: (brand) =>
          `${brand} Charges $67 for One Foil-Wrapped Cookie—And Someone Bought It`,
        outcomeBody: (brand) =>
          `Commenters called it shameless Aura Debt, but ${brand}'s register definitely didn't complain.`,
      },
    ],
  },
  {
    id: 'viral_short_rush',
    tag: 'Trending Clip',
    title: 'Short-Form Cookie Trend',
    prompt: (brand) =>
      `A 9-second clip of ${brand}'s chocolate chip stretch just hit 2M views. A swarm of teenagers with phones is jogging down Sunny Plaza.`,
    choices: [
      {
        id: 'lock_in_taps',
        label: 'Lock In Behind Counter',
        hint: '+20 Aura · 5x Tap Boost (20s)',
        auraDelta: 20,
        reward: {
          kind: 'buff',
          buffType: 'click_frenzy',
          label: 'Viral Rush 5x Taps',
          multiplier: 5,
          durationSeconds: 20,
        },
        outcomeHeadline: (brand) =>
          `${brand} Survives 2M-View Rush Without Dropping a Single Tray`,
        outcomeBody: (brand) =>
          `SNN cameras caught spotless counter speed at ${brand}. Local teens officially dubbed the spot "uncancellable."`,
      },
      {
        id: 'prebake_stash',
        label: 'Drop Secret Cookie Stash',
        hint: '+10 Aura · Instant Cookie Drop',
        auraDelta: 10,
        reward: {
          kind: 'cookies_seconds',
          secondsOfCps: 45,
          minCookies: 250,
        },
        outcomeHeadline: (brand) =>
          `${brand} Unloads Emergency Stash for Hungry Livestream Crowd`,
        outcomeBody: (brand) =>
          `Every spare tin flew off the shelf in 40 seconds flat, flooding ${brand}'s counters with fresh cookie momentum.`,
      },
    ],
  },
  {
    id: 'ohio_flour_delivery',
    tag: 'Suspicious Shipment',
    title: 'Mysterious Ohio Flour Crate',
    prompt: (brand) =>
      `An unmarked glowing crate labeled "100% Legit Ohio Grade-A Flour" arrived at ${brand}'s back door. It is humming softly.`,
    choices: [
      {
        id: 'bake_it',
        label: 'Bake With It Immediately',
        hint: '-20 Aura · 4x CPS Frenzy (22s)',
        auraDelta: -20,
        reward: {
          kind: 'buff',
          buffType: 'frenzy',
          label: 'Ohio Flour Surge 4x',
          multiplier: 4,
          durationSeconds: 22,
        },
        outcomeHeadline: (brand) =>
          `${brand} Uses Glowing Flour—Cookies Now Levitate Half an Inch`,
        outcomeBody: (brand) =>
          `Health inspectors are confused, Aura took a hit, and yet oven output at ${brand} briefly hit warp speed.`,
      },
      {
        id: 'return_to_sender',
        label: 'Decline & Call SNN',
        hint: '+30 Aura · Modest Cookie Bonus',
        auraDelta: 30,
        reward: {
          kind: 'cookies_seconds',
          secondsOfCps: 20,
          minCookies: 120,
        },
        outcomeHeadline: (brand) =>
          `${brand} Refuses Shady Flour Delivery—Earns Major Respect`,
        outcomeBody: (brand) =>
          `Anchor Chadwick Crumb praised ${brand}'s "rare common sense," sending grateful regulars back to the register.`,
      },
    ],
  },
  {
    id: 'employee_crash_out',
    tag: 'Backroom Drama',
    title: 'Mid-Shift Crew Crash-Out',
    prompt: (brand, crewName) =>
      `${crewName ?? 'A bakery shift worker'} just dramatic-sighed so loudly the sprinkles rattled at ${brand}, demanding either free snacks or a pep talk.`,
    requiresHQ: true,
    requiresCrew: true,
    choices: [
      {
        id: 'snack_break',
        label: 'Hand Over Warm Cookies',
        hint: '+25 Aura · 2.5x CPS Calm Flow (30s)',
        auraDelta: 25,
        reward: {
          kind: 'buff',
          buffType: 'frenzy',
          label: 'Morale Boost 2.5x',
          multiplier: 2.5,
          durationSeconds: 30,
        },
        outcomeHeadline: (brand) =>
          `${brand} Defuses Backroom Crash-Out With Fresh Chocolate Chips`,
        outcomeBody: (brand) =>
          `Morale snapped back to 100% instantly. Even Dave gave a silent thumbs-up from the breakroom.`,
      },
      {
        id: 'sigma_speech',
        label: 'Give Intense Grindset Speech',
        hint: '-10 Aura · 6x Tap Frenzy (16s)',
        auraDelta: -10,
        reward: {
          kind: 'buff',
          buffType: 'click_frenzy',
          label: 'Grindset 6x Taps',
          multiplier: 6,
          durationSeconds: 16,
        },
        outcomeHeadline: (brand) =>
          `${brand} Management Delivers 4 AM Podcast Speech at Noon`,
        outcomeBody: (brand) =>
          `The crew cringed hard enough to dent Aura, though the sheer awkward energy doubled tapping speed.`,
      },
    ],
  },
  {
    id: 'rival_sabotage_rumor',
    tag: 'Rival Drama',
    title: 'Rival Sabotage Rumor',
    prompt: (brand) =>
      `Field Reporter Lil Dough tipped off ${brand}: Beige Biscuit Corp is handing out free dry crackers right across the street.`,
    requiresHQ: true,
    choices: [
      {
        id: 'waft_scent',
        label: 'Aim Oven Vents Toward Street',
        hint: '+35 Aura · Register Cash Surge',
        auraDelta: 35,
        reward: {
          kind: 'cash_percent',
          multiplierOfRateSeconds: 30,
          minCash: 60,
        },
        outcomeHeadline: (brand) =>
          `${brand} Redirects Oven Aroma—Steals Entire Rival Crowd`,
        outcomeBody: (brand) =>
          `Within ninety seconds, pedestrians abandoned free crackers to follow the warm butter smell straight into ${brand}.`,
      },
      {
        id: 'petty_sign',
        label: 'Write Petty Chalkboard Diss',
        hint: '-10 Aura · Instant Cookie Bonus',
        auraDelta: -10,
        reward: {
          kind: 'cookies_seconds',
          secondsOfCps: 40,
          minCookies: 300,
        },
        outcomeHeadline: (brand) =>
          `${brand} Chalkboard Reads "Dry Crackers Are Illegal Vibes"`,
        outcomeBody: (brand) =>
          `SNN called the beef "gloriously petty." Passersby snapped photos and grabbed extra boxes on the way out.`,
      },
    ],
  },
  {
    id: 'intern_thermostat',
    tag: 'Kitchen Chaos',
    title: 'Someone Touched the Thermostat',
    prompt: (brand) =>
      `The main dough oven at ${brand} is somehow set to "Sun Surface" while a mystery playlist blasts from the kitchen speaker.`,
    choices: [
      {
        id: 'pull_early',
        label: 'Clutch Save the Tray',
        hint: '+20 Aura · Instant Cookie Save',
        auraDelta: 20,
        reward: {
          kind: 'cookies_seconds',
          secondsOfCps: 35,
          minCookies: 180,
        },
        outcomeHeadline: (brand) =>
          `Clutch Oven Save at ${brand} Produces Crispy-Edge Perfection`,
        outcomeBody: (brand) =>
          `Pulling the tray two seconds before disaster turned a near-crisis into ${brand}'s crunchiest batch of the week.`,
      },
      {
        id: 'ride_heat',
        label: 'Ride the Chaos Heat',
        hint: '-15 Aura · 4x Tap Power (20s)',
        auraDelta: -15,
        reward: {
          kind: 'buff',
          buffType: 'click_frenzy',
          label: 'Turbo Oven 4x Taps',
          multiplier: 4,
          durationSeconds: 20,
        },
        outcomeHeadline: (brand) =>
          `${brand} Leaves Oven on Turbo—Kitchen Briefly Resembles a Sauna`,
        outcomeBody: (brand) =>
          `SNN confirms eyebrows survived and tapping speed spiked while the fire extinguisher watched nervously.`,
      },
    ],
  },
];

export const BRAINROT_EVENT_BY_ID: Readonly<
  Record<string, BrainrotEventDefinition>
> = Object.fromEntries(BRAINROT_EVENTS.map((e) => [e.id, e]));

export interface ActiveBrainrotEvent {
  readonly instanceId: string;
  readonly eventId: string;
  readonly triggeredAt: number;
  readonly expiresAt: number;
  readonly crewName?: string;
}

export type BakeryStampId =
  | 'let_him_bake'
  | 'immaculate_aura'
  | 'health_inspector'
  | 'solid_six_seven'
  | 'certified_menace';

export interface BakeryStampDefinition {
  readonly id: BakeryStampId;
  readonly label: string;
  readonly shortLabel: string;
}

export const BAKERY_STAMPS: readonly BakeryStampDefinition[] = [
  {id: 'let_him_bake', label: 'Let Him Bake', shortLabel: 'Let Bake'},
  {id: 'immaculate_aura', label: 'Immaculate Aura', shortLabel: 'Max Aura'},
  {id: 'health_inspector', label: 'Call Health Inspector', shortLabel: 'Inspect!'},
  {id: 'solid_six_seven', label: 'Solid 6-7', shortLabel: 'Solid 6-7'},
  {id: 'certified_menace', label: 'Certified Menace', shortLabel: 'Menace'},
];

export const BAKERY_STAMP_BY_ID: Readonly<
  Record<BakeryStampId, BakeryStampDefinition>
> = Object.fromEntries(BAKERY_STAMPS.map((s) => [s.id, s])) as Readonly<
  Record<BakeryStampId, BakeryStampDefinition>
>;

export interface WeeklyBaselineState {
  weekId: string;
  startAura: number;
  startBurntCookies: number;
}

export interface CultureState {
  auraScore: number;
  peakAura: number;
  lowestAura: number;
  auraLog: AuraLogEntry[];
  unlockedAwardIds: string[];
  equippedTitleId: string | null;
  rivalStagesById: Record<string, number>;
  eventsResolvedCount: number;
  recoveredFromThrottle: boolean;
  publishedPublicProfile: boolean;
  weeklyBaseline: WeeklyBaselineState;
}

export function getCurrentIsoWeekId(now = Date.now()): string {
  const d = new Date(now);
  const utc = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
  );
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  );
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function createInitialCultureState(now = Date.now()): CultureState {
  return {
    auraScore: 0,
    peakAura: 0,
    lowestAura: 0,
    auraLog: [],
    unlockedAwardIds: [],
    equippedTitleId: null,
    rivalStagesById: {},
    eventsResolvedCount: 0,
    recoveredFromThrottle: false,
    publishedPublicProfile: false,
    weeklyBaseline: {
      weekId: getCurrentIsoWeekId(now),
      startAura: 0,
      startBurntCookies: 0,
    },
  };
}
