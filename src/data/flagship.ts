import type {BackgroundThemeId} from './customization';

export type CrumbCharmRarity = 'common' | 'rare' | 'mythic' | 'seasonal';

export type CharmMeshKind =
  | 'whisk'
  | 'coffee_bean'
  | 'mug'
  | 'holo_chip'
  | 'pickle'
  | 'butter_bar'
  | 'safe_dial'
  | 'crown'
  | 'gravity_orb'
  | 'stopwatch'
  | 'arcade_token'
  | 'trophy';

export interface CrumbCharmDefinition {
  readonly id: string;
  readonly name: string;
  readonly rarity: CrumbCharmRarity;
  readonly tagline: string;
  readonly sourceHint: string;
  readonly meshKind: CharmMeshKind;
  readonly primaryColor: string;
  readonly accentColor: string;
  readonly seasonalSeasonId?: string;
  readonly vintageRequirementLabel?: string;
  readonly vintageMinLifetimeCookies?: number;
  readonly vintageMinGoldenClicks?: number;
}

export interface SecretFeatDefinition {
  readonly id: string;
  readonly name: string;
  readonly hint: string;
  readonly description: string;
  readonly rewardCharmId?: string;
  readonly auraReward: number;
}

export type AlchemyVisualStyle =
  | 'glitch_neon'
  | 'pickle_gold'
  | 'molten_gold'
  | 'espresso_steam'
  | 'vault_cobalt'
  | 'ohio_anomaly'
  | 'crumb_fizz';

export interface AlchemyRecipeDefinition {
  readonly id: string;
  readonly name: string;
  readonly ingredients: readonly [string, string];
  readonly description: string;
  readonly snnReaction: string;
  readonly durationSeconds: number;
  readonly visualStyle: AlchemyVisualStyle;
  readonly tintHex: string;
  readonly emissiveHex: string;
  readonly cpsMultiplier: number;
  readonly clickMultiplier: number;
  readonly goldenRateMultiplier: number;
  readonly vaultOddsMultiplier: number;
  readonly splitTapEvery?: number;
}

export interface ActiveAlchemyMutation {
  readonly recipeId: string;
  readonly name: string;
  readonly ingredients: readonly [string, string];
  readonly visualStyle: AlchemyVisualStyle;
  readonly tintHex: string;
  readonly emissiveHex: string;
  readonly cpsMultiplier: number;
  readonly clickMultiplier: number;
  readonly goldenRateMultiplier: number;
  readonly vaultOddsMultiplier: number;
  readonly splitTapEvery?: number;
  readonly startedAt: number;
  readonly expiresAt: number;
}

export interface CollectionState {
  discoveredCharmIds: string[];
  equippedCharmIds: string[];
  unlockedSecretIds: string[];
  discoveredRecipeIds: string[];
  activeMutation: ActiveAlchemyMutation | null;
  mutationCooldownEndsAt: number;
  vintageUnlockedIds: string[];
  tickerClickCount: number;
}

export interface ActiveVaultHeist {
  readonly id: string;
  readonly rivalId: string;
  readonly rivalName: string;
  readonly rivalCeo: string;
  readonly startedAt: number;
  readonly expiresAt: number;
  locksCracked: number;
  tapsInCurrentLock: number;
  tapsRequiredPerLock: number;
  totalBonusCookies: number;
}

export interface HeistStatsState {
  lifetimeCompleted: number;
  bestTier: number;
  totalVaultCookiesLooted: number;
}

export type MultiverseDimensionId =
  | 'prime_bakery'
  | 'ohio_low_gravity'
  | 'sigma_overclock'
  | 'midnight_arcade';

export interface MultiverseDimensionDefinition {
  readonly id: MultiverseDimensionId;
  readonly name: string;
  readonly subtitle: string;
  readonly twistSummary: string;
  readonly goalLabel: string;
  readonly goalRunCookies: number;
  readonly relicCharmId?: string;
  readonly relicName: string;
  readonly relicBonusSummary: string;
  readonly cpsMultiplier: number;
  readonly clickMultiplier: number;
  readonly goldenRateMultiplier: number;
  readonly vaultOddsMultiplier: number;
  readonly relicPermanentCpsBonus: number;
  readonly relicPermanentClickBonus: number;
  readonly relicShardBonus: number;
  readonly skyboxThemeId: BackgroundThemeId;
  readonly accentHex: string;
  readonly fogTintHex: string;
  readonly rimTintHex: string;
  readonly lowGravitySpin?: boolean;
}

export interface MultiverseState {
  activeDimensionId: MultiverseDimensionId;
  completedDimensionIds: MultiverseDimensionId[];
  unlockedRelicIds: string[];
}

export interface BroadcastState {
  lastSeenBroadcastAt: number;
  digestOpensCount: number;
}

export type BakeoffBracketId = 'fresh' | 'rising' | 'titan';

export interface BakeoffMilestoneDefinition {
  readonly id: string;
  readonly label: string;
  readonly targetScore: number;
  readonly rewardText: string;
  readonly rewardCharmId?: string;
  readonly auraReward: number;
}

export interface BakeoffSeasonDefinition {
  readonly id: string;
  readonly title: string;
  readonly themeLine: string;
  readonly anchorIntro: string;
  readonly startsAtIso: string;
  readonly endsAtIso: string;
  readonly globalTargetCookies: number;
  readonly globalRewardCharmId: string;
  readonly personalMilestones: readonly BakeoffMilestoneDefinition[];
}

export interface BakeoffLocalState {
  optedInSeasonId: string | null;
  seasonCookiesDelta: number;
  seasonGoldensDelta: number;
  syncedSeasonScore: number;
  syncedSeasonGoldens: number;
  lastSyncedAt: number;
  claimedMilestoneIds: string[];
  claimedGlobalRewardSeasonIds: string[];
}

export const MAX_EQUIPPED_CHARMS = 3;
export const COLLECTION_MASTERY_BONUS_PER_CHARM = 0.02;
export const ALCHEMY_COOLDOWN_SECONDS = 45;
export const VAULT_HEIST_DURATION_SECONDS = 20;

export const CRUMB_CHARMS: readonly CrumbCharmDefinition[] = [
  {
    id: 'golden_whisk',
    name: 'Golden Whisk',
    rarity: 'common',
    tagline: 'Whisks batter at suspiciously crisp velocities.',
    sourceHint: 'Catch your first Golden Cookie or reach 30 taps.',
    meshKind: 'whisk',
    primaryColor: '#F59E0B',
    accentColor: '#FEF3C7',
  },
  {
    id: 'espresso_bean',
    name: 'Hyper Espresso Bean',
    rarity: 'common',
    tagline: 'Single-origin bean vibrating at 140 BPM.',
    sourceHint: 'Found Bakery HQ or own 10 total bakery buildings.',
    meshKind: 'coffee_bean',
    primaryColor: '#5C3118',
    accentColor: '#D98200',
  },
  {
    id: 'daves_mug',
    name: "Dave's Cold Mug",
    rarity: 'rare',
    tagline: 'Half-full since Tuesday. Radiates immaculate calm.',
    sourceHint: 'Hire Does-Nothing Dave onto your bakery crew.',
    meshKind: 'mug',
    primaryColor: '#E2E8F0',
    accentColor: '#3B82F6',
  },
  {
    id: 'glitched_chip',
    name: 'Glitched Holo-Chip',
    rarity: 'rare',
    tagline: 'Renders in 4 dimensions when nobody is looking.',
    sourceHint: 'Catch 3 Golden Cookies or reach 150 giant cookie taps.',
    meshKind: 'holo_chip',
    primaryColor: '#06B6D4',
    accentColor: '#A855F7',
  },
  {
    id: 'cursed_pickle',
    name: 'Cursed Pickle Slice',
    rarity: 'rare',
    tagline: 'Legally not a dessert topping, yet strangely lucky.',
    sourceHint: 'Dip into negative Aura or bake a burnt/cursed batch.',
    meshKind: 'pickle',
    primaryColor: '#16A34A',
    accentColor: '#86EFAC',
  },
  {
    id: 'butter_brick',
    name: '24K Butter Brick',
    rarity: 'rare',
    tagline: 'Cultured European butter forged into bullion.',
    sourceHint: 'Bake 25,000 lifetime cookies or open a standalone factory.',
    meshKind: 'butter_bar',
    primaryColor: '#FACC15',
    accentColor: '#FEF08A',
  },
  {
    id: 'safe_dial',
    name: 'Rival Safe Dial',
    rarity: 'mythic',
    tagline: 'Souvenir from cracking a competitor cookie vault.',
    sourceHint: 'Complete a 20-second Cookie Vault Heist.',
    meshKind: 'safe_dial',
    primaryColor: '#2563EB',
    accentColor: '#93C5FD',
  },
  {
    id: 'crown_crumb',
    name: 'Crown of Crumbs',
    rarity: 'mythic',
    tagline: 'Worn by bakers whose storefront aura breaks local thermometers.',
    sourceHint: 'Reach 300 Peak Aura or own 35 total buildings.',
    meshKind: 'crown',
    primaryColor: '#EAB308',
    accentColor: '#D93855',
  },
  {
    id: 'ohio_orb',
    name: 'Ohio Gravity Orb',
    rarity: 'mythic',
    tagline: 'A floating dough sphere harvested from Ohio Low-Gravity.',
    sourceHint: 'Complete the Ohio Low-Gravity Dimension Ascension goal.',
    meshKind: 'gravity_orb',
    primaryColor: '#8B5CF6',
    accentColor: '#38BDF8',
  },
  {
    id: 'sigma_stopwatch',
    name: 'Sigma Overclock Dial',
    rarity: 'mythic',
    tagline: 'Ticks twice per second purely out of discipline.',
    sourceHint: 'Complete the Sigma Overclock Dimension Ascension goal.',
    meshKind: 'stopwatch',
    primaryColor: '#F97316',
    accentColor: '#FDE047',
  },
  {
    id: 'arcade_token',
    name: 'Midnight Arcade Token',
    rarity: 'mythic',
    tagline: 'Insert to continue baking across neon timelines.',
    sourceHint: 'Complete the Midnight Arcade Dimension Ascension goal.',
    meshKind: 'arcade_token',
    primaryColor: '#EC4899',
    accentColor: '#22D3EE',
  },
  {
    id: 'bakeoff_trophy_s1',
    name: 'Great Butter Crisis Cup',
    rarity: 'seasonal',
    tagline: 'Commemorative chalice from Season 1 of The Great Brainrot Bakeoff.',
    sourceHint: 'Earn in the Great Brainrot Bakeoff or unlock anytime in the Vintage Vault.',
    meshKind: 'trophy',
    primaryColor: '#D97706',
    accentColor: '#FDE68A',
    seasonalSeasonId: 'season_butter_crisis',
    vintageRequirementLabel: 'Bake 100K lifetime cookies or catch 8 Golden Cookies',
    vintageMinLifetimeCookies: 100_000,
    vintageMinGoldenClicks: 8,
  },
];

export const CRUMB_CHARM_BY_ID: Readonly<Record<string, CrumbCharmDefinition>> =
  Object.fromEntries(CRUMB_CHARMS.map((c) => [c.id, c]));

export const SECRET_FEATS: readonly SecretFeatDefinition[] = [
  {
    id: 'secret_anchor_poke',
    name: 'Press Pass Pest',
    hint: 'The SNN broadcast bar has seen you before...',
    description: 'Opened the Morning Crumb Show or tapped SNN dispatches 3+ times.',
    auraReward: 20,
  },
  {
    id: 'secret_first_brew',
    name: 'Kitchen Chemist',
    hint: 'Mix two Crumb Dex discoveries into the giant cookie.',
    description: 'Brewed your first Cursed Cookie Alchemy mutation.',
    auraReward: 25,
  },
  {
    id: 'secret_recipe_hunter',
    name: 'Forbidden Cookbook',
    hint: 'Find three named combinations in the Alchemy lab.',
    description: 'Discovered 3 named Cursed Cookie Alchemy recipes.',
    auraReward: 45,
  },
  {
    id: 'secret_full_orbit',
    name: 'Orbital Flex',
    hint: 'Fill every floating charm slot around your giant cookie.',
    description: 'Equipped 3 simultaneous 3D Orbiting Charms.',
    auraReward: 25,
  },
  {
    id: 'secret_vault_breaker',
    name: 'Smooth Crumb Criminal',
    hint: 'Crack a rival safe when an armored cookie drifts past.',
    description: 'Completed a 20-second Cookie Vault Heist.',
    rewardCharmId: 'safe_dial',
    auraReward: 35,
  },
  {
    id: 'secret_timeline_hopper',
    name: 'Timeline Tourist',
    hint: 'Step outside Prime Bakery during Ascension.',
    description: 'Ascended into an alternate Prestige Multiverse dimension.',
    auraReward: 50,
  },
  {
    id: 'secret_vintage_archivist',
    name: 'Vintage Vault Archivist',
    hint: 'Claim a seasonal keepsake from the Vintage Vault.',
    description: 'Unlocked a commemorative charm through the Vintage Vault.',
    auraReward: 30,
  },
  {
    id: 'secret_master_heist',
    name: 'Three-Lock Legend',
    hint: 'Crack all three vault tumblers before the 20s alarm trips.',
    description: 'Achieved a Tier 3 Jackpot inside a Cookie Vault Heist.',
    auraReward: 60,
  },
];

export const SECRET_FEAT_BY_ID: Readonly<Record<string, SecretFeatDefinition>> =
  Object.fromEntries(SECRET_FEATS.map((f) => [f.id, f]));

export const ALCHEMY_RECIPES: readonly AlchemyRecipeDefinition[] = [
  {
    id: 'hyper_jitter_glitch',
    name: 'Hyper-Jitter Glitch',
    ingredients: ['espresso_bean', 'glitched_chip'],
    description: '2.5x tap power & every 5th tap splits into a bonus crumb burst.',
    snnReaction: 'Breaking: Local giant cookie began vibrating into a cyan wireframe; tap output spiked 250%.',
    durationSeconds: 180,
    visualStyle: 'glitch_neon',
    tintHex: '#22D3EE',
    emissiveHex: '#0E7490',
    cpsMultiplier: 1.15,
    clickMultiplier: 2.5,
    goldenRateMultiplier: 1.0,
    vaultOddsMultiplier: 1.0,
    splitTapEvery: 5,
  },
  {
    id: 'questionable_synergy',
    name: 'Questionable Pickle Glaze',
    ingredients: ['cursed_pickle', 'golden_whisk'],
    description: '2x Golden Cookie spawn speed & +35% CPS while customers debate the flavor.',
    snnReaction: 'Food critics are speechless after a pickle-glazed batch somehow doubled Golden Cookie sightings.',
    durationSeconds: 180,
    visualStyle: 'pickle_gold',
    tintHex: '#84CC16',
    emissiveHex: '#3F6212',
    cpsMultiplier: 1.35,
    clickMultiplier: 1.15,
    goldenRateMultiplier: 2.0,
    vaultOddsMultiplier: 1.25,
  },
  {
    id: 'liquid_butter_overdrive',
    name: '24K Butter Overdrive',
    ingredients: ['butter_brick', 'crown_crumb'],
    description: '+85% CPS & +40% tap power with molten gold glaze sheen.',
    snnReaction: 'Market Watch: Pure 24K butter infusion sent neighborhood cookie output soaring +85%.',
    durationSeconds: 180,
    visualStyle: 'molten_gold',
    tintHex: '#FACC15',
    emissiveHex: '#B45309',
    cpsMultiplier: 1.85,
    clickMultiplier: 1.4,
    goldenRateMultiplier: 1.15,
    vaultOddsMultiplier: 1.0,
  },
  {
    id: 'dave_woke_up',
    name: 'Dave Actually Woke Up',
    ingredients: ['daves_mug', 'espresso_bean'],
    description: '+65% CPS & 2x tap power after Dave accidentally drank hot espresso.',
    snnReaction: 'Eyewitnesses confirm Does-Nothing Dave stood up, baked 400 trays in silence, and sat back down.',
    durationSeconds: 180,
    visualStyle: 'espresso_steam',
    tintHex: '#F59E0B',
    emissiveHex: '#78350F',
    cpsMultiplier: 1.65,
    clickMultiplier: 2.0,
    goldenRateMultiplier: 1.1,
    vaultOddsMultiplier: 1.0,
  },
  {
    id: 'vault_magnet_overclock',
    name: 'Vault Magnet Overclock',
    ingredients: ['glitched_chip', 'safe_dial'],
    description: '2.5x Cookie Vault Heist odds, 1.5x Golden speed & +50% tap power.',
    snnReaction: 'Rival bakeries report their vault doors humming mysteriously toward your storefront.',
    durationSeconds: 180,
    visualStyle: 'vault_cobalt',
    tintHex: '#60A5FA',
    emissiveHex: '#1D4ED8',
    cpsMultiplier: 1.2,
    clickMultiplier: 1.5,
    goldenRateMultiplier: 1.5,
    vaultOddsMultiplier: 2.5,
  },
  {
    id: 'ohio_anomaly_dough',
    name: 'Ohio Anomaly Dough',
    ingredients: ['cursed_pickle', 'ohio_orb'],
    description: '2x CPS & 2x tap power inside a surreal low-gravity dough warp.',
    snnReaction: 'SNN Science Desk advises tying down your mixing bowls during active Ohio Anomaly Dough.',
    durationSeconds: 180,
    visualStyle: 'ohio_anomaly',
    tintHex: '#C084FC',
    emissiveHex: '#6D28D9',
    cpsMultiplier: 2.0,
    clickMultiplier: 2.0,
    goldenRateMultiplier: 1.25,
    vaultOddsMultiplier: 1.25,
    splitTapEvery: 6,
  },
];

export const FALLBACK_ALCHEMY_RECIPE: AlchemyRecipeDefinition = {
  id: 'chaotic_crumb_fizz',
  name: 'Chaotic Crumb Fizz',
  ingredients: ['any', 'any'],
  description: 'Experimental mystery blend: +25% CPS & +35% tap power for 2 minutes.',
  snnReaction: 'Experimental kitchen alchemy produced a fizzy, sparkly cookie that somehow still tastes incredible.',
  durationSeconds: 120,
  visualStyle: 'crumb_fizz',
  tintHex: '#F472B6',
  emissiveHex: '#9D174D',
  cpsMultiplier: 1.25,
  clickMultiplier: 1.35,
  goldenRateMultiplier: 1.15,
  vaultOddsMultiplier: 1.1,
};

export function findAlchemyRecipe(
  charmA: string,
  charmB: string,
): AlchemyRecipeDefinition | null {
  const pair = [charmA, charmB].sort();
  for (const recipe of ALCHEMY_RECIPES) {
    const target = [...recipe.ingredients].sort();
    if (pair[0] === target[0] && pair[1] === target[1]) {
      return recipe;
    }
  }
  return null;
}

export const MULTIVERSE_DIMENSIONS: readonly MultiverseDimensionDefinition[] = [
  {
    id: 'prime_bakery',
    name: 'Prime Bakery',
    subtitle: 'Original cozy timeline',
    twistSummary: 'Balanced classic Cookie Clicker physics with steady Golden Cookies and calm bakery lighting.',
    goalLabel: 'Home timeline (always open)',
    goalRunCookies: 0,
    relicName: 'Starter Rolling Pin',
    relicBonusSummary: 'Standard baseline timeline.',
    cpsMultiplier: 1.0,
    clickMultiplier: 1.0,
    goldenRateMultiplier: 1.0,
    vaultOddsMultiplier: 1.0,
    relicPermanentCpsBonus: 0,
    relicPermanentClickBonus: 0,
    relicShardBonus: 0,
    skyboxThemeId: 'cozy_bakery',
    accentHex: '#D98200',
    fogTintHex: '#F3DCBE',
    rimTintHex: '#FFE4A3',
  },
  {
    id: 'ohio_low_gravity',
    name: 'Ohio Low-Gravity',
    subtitle: 'Floaty dough anomaly',
    twistSummary: '1.6x faster Golden Cookie spawns & surreal floaty zero-gravity giant cookie drift.',
    goalLabel: 'Bake 250K cookies in this dimension',
    goalRunCookies: 250_000,
    relicCharmId: 'ohio_orb',
    relicName: 'Ohio Gravity Orb',
    relicBonusSummary: 'Permanent +18% global CPS across all timelines + 3D Orbiting Orb.',
    cpsMultiplier: 1.15,
    clickMultiplier: 1.1,
    goldenRateMultiplier: 1.6,
    vaultOddsMultiplier: 1.2,
    relicPermanentCpsBonus: 0.18,
    relicPermanentClickBonus: 0,
    relicShardBonus: 0,
    skyboxThemeId: 'brainrot_world',
    accentHex: '#7C3AED',
    fogTintHex: '#D8C7FF',
    rimTintHex: '#38BDF8',
    lowGravitySpin: true,
  },
  {
    id: 'sigma_overclock',
    name: 'Sigma Overclock',
    subtitle: 'Relentless tap hustle',
    twistSummary: '2.2x tap power & hyper-warm amber studio glow for active clickers.',
    goalLabel: 'Bake 750K cookies in this dimension',
    goalRunCookies: 750_000,
    relicCharmId: 'sigma_stopwatch',
    relicName: 'Sigma Overclock Dial',
    relicBonusSummary: 'Permanent +25% tap power & +15% global CPS across all timelines.',
    cpsMultiplier: 1.1,
    clickMultiplier: 2.2,
    goldenRateMultiplier: 1.15,
    vaultOddsMultiplier: 1.25,
    relicPermanentCpsBonus: 0.15,
    relicPermanentClickBonus: 0.25,
    relicShardBonus: 0,
    skyboxThemeId: 'chocolate_factory',
    accentHex: '#EA580C',
    fogTintHex: '#633722',
    rimTintHex: '#FACC15',
  },
  {
    id: 'midnight_arcade',
    name: 'Midnight Arcade',
    subtitle: 'High-stakes neon bakehouse',
    twistSummary: '+45% CPS & 1.6x Cookie Vault Heist odds under midnight neon lighting.',
    goalLabel: 'Bake 1.5M cookies in this dimension',
    goalRunCookies: 1_500_000,
    relicCharmId: 'arcade_token',
    relicName: 'Midnight Arcade Token',
    relicBonusSummary: 'Permanent +30% global CPS & +20% Aura Shard gain on future Ascensions.',
    cpsMultiplier: 1.45,
    clickMultiplier: 1.25,
    goldenRateMultiplier: 1.25,
    vaultOddsMultiplier: 1.6,
    relicPermanentCpsBonus: 0.3,
    relicPermanentClickBonus: 0,
    relicShardBonus: 0.2,
    skyboxThemeId: 'retro_arcade',
    accentHex: '#DB2777',
    fogTintHex: '#362362',
    rimTintHex: '#22D3EE',
  },
];

export const MULTIVERSE_DIMENSION_BY_ID: Readonly<
  Record<MultiverseDimensionId, MultiverseDimensionDefinition>
> = Object.fromEntries(
  MULTIVERSE_DIMENSIONS.map((d) => [d.id, d]),
) as Record<MultiverseDimensionId, MultiverseDimensionDefinition>;

export const BAKEOFF_BRACKETS: Readonly<
  Record<
    BakeoffBracketId,
    {
      readonly id: BakeoffBracketId;
      readonly label: string;
      readonly requirement: string;
      readonly maxSyncDeltaPerSubmit: number;
    }
  >
> = {
  fresh: {
    id: 'fresh',
    label: 'Fresh Ovens',
    requirement: '0 Ascensions',
    maxSyncDeltaPerSubmit: 25_000_000,
  },
  rising: {
    id: 'rising',
    label: 'Rising Empires',
    requirement: '1–2 Ascensions',
    maxSyncDeltaPerSubmit: 500_000_000,
  },
  titan: {
    id: 'titan',
    label: 'Multiverse Titans',
    requirement: '3+ Ascensions',
    maxSyncDeltaPerSubmit: 25_000_000_000,
  },
};

export function getAscensionBracket(ascensions: number): BakeoffBracketId {
  if (ascensions >= 3) return 'titan';
  if (ascensions >= 1) return 'rising';
  return 'fresh';
}

export const ACTIVE_BAKEOFF_SEASON: BakeoffSeasonDefinition = {
  id: 'season_butter_crisis',
  title: 'The Great Butter Crisis',
  themeLine:
    'Rival bakeries hoarded the butter supply—bake cookies together to keep Sunny Candy Town fed.',
  anchorIntro:
    'Chad Crumbly live at SNN: Every bakery opted into Season 1 feeds the Global Butter Reserve!',
  startsAtIso: '2026-01-01T00:00:00Z',
  endsAtIso: '2027-01-01T00:00:00Z',
  globalTargetCookies: 5_000_000,
  globalRewardCharmId: 'bakeoff_trophy_s1',
  personalMilestones: [
    {
      id: 's1_tier_1',
      label: 'Warm-Up Tray',
      targetScore: 5_000,
      rewardText: '+30 Aura & SNN Bakeoff Mention',
      auraReward: 30,
    },
    {
      id: 's1_tier_2',
      label: 'Butter Brigadier',
      targetScore: 50_000,
      rewardText: '+60 Aura & Golden Whisk Unlock',
      rewardCharmId: 'golden_whisk',
      auraReward: 60,
    },
    {
      id: 's1_tier_3',
      label: 'Crisis Champion',
      targetScore: 250_000,
      rewardText: 'Great Butter Crisis Cup (3D Charm) & +120 Aura',
      rewardCharmId: 'bakeoff_trophy_s1',
      auraReward: 120,
    },
  ],
};

export function createInitialCollectionState(): CollectionState {
  return {
    discoveredCharmIds: [],
    equippedCharmIds: [],
    unlockedSecretIds: [],
    discoveredRecipeIds: [],
    activeMutation: null,
    mutationCooldownEndsAt: 0,
    vintageUnlockedIds: [],
    tickerClickCount: 0,
  };
}

export function createInitialHeistStatsState(): HeistStatsState {
  return {
    lifetimeCompleted: 0,
    bestTier: 0,
    totalVaultCookiesLooted: 0,
  };
}

export function createInitialMultiverseState(): MultiverseState {
  return {
    activeDimensionId: 'prime_bakery',
    completedDimensionIds: [],
    unlockedRelicIds: [],
  };
}

export function createInitialBroadcastState(now = Date.now()): BroadcastState {
  return {
    lastSeenBroadcastAt: now,
    digestOpensCount: 0,
  };
}

export function createInitialBakeoffLocalState(): BakeoffLocalState {
  return {
    optedInSeasonId: null,
    seasonCookiesDelta: 0,
    seasonGoldensDelta: 0,
    syncedSeasonScore: 0,
    syncedSeasonGoldens: 0,
    lastSyncedAt: 0,
    claimedMilestoneIds: [],
    claimedGlobalRewardSeasonIds: [],
  };
}
