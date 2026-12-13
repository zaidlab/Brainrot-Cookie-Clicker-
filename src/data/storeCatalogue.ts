import type {BackgroundThemeId, CookieStyleId} from './customization';

export type StoreCategoryId =
  | 'featured'
  | 'boosters'
  | 'cookie_skins'
  | 'bakery_decorations'
  | 'bundles'
  | 'seasonal'
  | 'owned';

export type StoreProductPrimaryCategory =
  | 'boosters'
  | 'cookie_skins'
  | 'bakery_decorations'
  | 'bundles'
  | 'seasonal';

export type StorePurchaseKind =
  | 'permanent'
  | 'consumable_capped'
  | 'one_time_bundle';

export interface StoreProductDefinition {
  readonly id: string;
  readonly skuPlayBilling: string;
  readonly skuStripeLookupKey: string;
  readonly name: string;
  readonly tagline: string;
  readonly description: string;
  readonly category: StoreProductPrimaryCategory;
  readonly featured?: boolean;
  readonly purchaseKind: StorePurchaseKind;
  readonly hypothesisPriceUsdCents: number;
  readonly contents: readonly string[];
  readonly fairPlayNote: string;
  readonly dailyCapMinutes?: number;
  readonly seasonalArchiveNote?: string;
  readonly swatchGradient: readonly [string, string];
  readonly previewCookieStyleId?: CookieStyleId;
  readonly previewBackgroundThemeId?: BackgroundThemeId;
}

export const STORE_TABS: ReadonlyArray<{
  readonly id: StoreCategoryId;
  readonly label: string;
}> = [
  {id: 'featured', label: 'Featured'},
  {id: 'boosters', label: 'Boosters'},
  {id: 'cookie_skins', label: 'Cookie Skins'},
  {id: 'bakery_decorations', label: 'Decorations'},
  {id: 'bundles', label: 'Bundles'},
  {id: 'seasonal', label: 'Seasonal'},
  {id: 'owned', label: 'Owned'},
];

export const PAID_BOOSTER_DAILY_CAP_MINUTES = 120;

export const STORE_CATALOGUE: readonly StoreProductDefinition[] = [
  {
    id: 'bundle_artisan_starter',
    skuPlayBilling: 'bcc_bundle_artisan_starter_v1',
    skuStripeLookupKey: 'bcc_bundle_artisan_starter_v1',
    name: 'Artisan Starter Pack',
    tagline: 'One-time welcome bundle with exclusive glaze & oven tokens',
    description:
      'A transparent one-time starter pack celebrating your bakery launch with permanent visual flair and two short solo baking boosts.',
    category: 'bundles',
    featured: true,
    purchaseKind: 'one_time_bundle',
    hypothesisPriceUsdCents: 299,
    contents: [
      'Gilded Glaze Cookie Skin (Permanent cosmetic)',
      'Warm Neon Bakery Sign Prop (Permanent decoration)',
      '2x 15-Min Oven Surge Tokens (Solo capped boosters)',
    ],
    fairPlayNote:
      'One purchase per account. Included boosters are excluded from Bakeoff and Aura leaderboards.',
    dailyCapMinutes: PAID_BOOSTER_DAILY_CAP_MINUTES,
    swatchGradient: ['#FFC83D', '#E88B14'],
    previewCookieStyleId: 'golden_cookie',
  },
  {
    id: 'seasonal_butter_crisis_set',
    skuPlayBilling: 'bcc_seasonal_butter_crisis_v1',
    skuStripeLookupKey: 'bcc_seasonal_butter_crisis_v1',
    name: 'Butter Crisis Commemorative Set',
    tagline: 'Seasonal cosmetic companion to The Great Butter Crisis',
    description:
      'Celebrate the seasonal Bakeoff with a golden butter-glaze cookie finish and a commemorative bakery counter plaque.',
    category: 'seasonal',
    featured: true,
    purchaseKind: 'permanent',
    hypothesisPriceUsdCents: 299,
    contents: [
      'Clarified Butter Glaze Skin (Permanent cosmetic)',
      'Butter Crisis 2026 Counter Plaque (Permanent decoration)',
    ],
    fairPlayNote:
      '100% cosmetic. All Bakeoff gameplay rewards remain earnable for free.',
    seasonalArchiveNote:
      'Returns in future seasonal archive rotations so newer players are never permanently locked out.',
    swatchGradient: ['#FDE68A', '#D97706'],
    previewCookieStyleId: 'vanilla_sugar',
  },
  {
    id: 'booster_oven_surge_1',
    skuPlayBilling: 'bcc_booster_oven_surge_1_v1',
    skuStripeLookupKey: 'bcc_booster_oven_surge_1_v1',
    name: '15-Min Oven Surge',
    tagline: '2x solo passive CpS for 15 minutes',
    description:
      'A short, strictly capped solo baking burst for busy sessions. Never required to finish any progression tier.',
    category: 'boosters',
    featured: true,
    purchaseKind: 'consumable_capped',
    hypothesisPriceUsdCents: 99,
    contents: ['1x Oven Surge Token (2x solo CpS for 15 minutes)'],
    fairPlayNote:
      'Max 1 active paid booster at a time, capped at 2 hours/day, and excluded from Bakeoff & Aura leaderboards.',
    dailyCapMinutes: PAID_BOOSTER_DAILY_CAP_MINUTES,
    swatchGradient: ['#FF9F43', '#D93855'],
  },
  {
    id: 'booster_oven_surge_3',
    skuPlayBilling: 'bcc_booster_oven_surge_3_v1',
    skuStripeLookupKey: 'bcc_booster_oven_surge_3_v1',
    name: 'Oven Surge 3-Pack',
    tagline: 'Three 15-minute solo 2x CpS tokens',
    description:
      'Stock three capped solo Oven Surge tokens to trigger whenever you want a focused baking session.',
    category: 'boosters',
    purchaseKind: 'consumable_capped',
    hypothesisPriceUsdCents: 249,
    contents: ['3x Oven Surge Tokens (15 minutes each, solo only)'],
    fairPlayNote:
      'Subject to the same 2-hour/day cap and excluded from competitive leaderboard scores.',
    dailyCapMinutes: PAID_BOOSTER_DAILY_CAP_MINUTES,
    swatchGradient: ['#F59E0B', '#B91C1C'],
  },
  {
    id: 'booster_golden_magnet',
    skuPlayBilling: 'bcc_booster_golden_magnet_v1',
    skuStripeLookupKey: 'bcc_booster_golden_magnet_v1',
    name: 'Golden Crumb Magnet',
    tagline: '+35% Golden Cookie spawn chance for 20 minutes',
    description:
      'Gently attracts more Golden Cookies during active play without overriding natural golden spawns.',
    category: 'boosters',
    purchaseKind: 'consumable_capped',
    hypothesisPriceUsdCents: 99,
    contents: ['1x Golden Crumb Magnet Token (20 minutes, solo play)'],
    fairPlayNote:
      'Max 1 active paid booster at a time, 2-hour/day cap, excluded from Bakeoff Golden Cookie tally.',
    dailyCapMinutes: PAID_BOOSTER_DAILY_CAP_MINUTES,
    swatchGradient: ['#FDE047', '#CA8A04'],
  },
  {
    id: 'skin_diamond_frost',
    skuPlayBilling: 'bcc_skin_diamond_frost_v1',
    skuStripeLookupKey: 'bcc_skin_diamond_frost_v1',
    name: 'Diamond Frost Cookie',
    tagline: 'Faceted sugar-crystal shell with icy sparkle crumbs',
    description:
      'A crisp translucent frosted finish for your 3D cookie centerpiece with shimmering ice-sugar particle bursts.',
    category: 'cookie_skins',
    featured: true,
    purchaseKind: 'permanent',
    hypothesisPriceUsdCents: 299,
    contents: [
      'Diamond Frost 3D Cookie Skin (Permanent)',
      'Matching Ice-Sugar Crumb Burst Style',
    ],
    fairPlayNote: 'Purely cosmetic — zero CpS, click, or leaderboard bonus.',
    swatchGradient: ['#BAE6FD', '#38BDF8'],
    previewCookieStyleId: 'rainbow_sprinkle',
  },
  {
    id: 'skin_matcha_whirl',
    skuPlayBilling: 'bcc_skin_matcha_whirl_v1',
    skuStripeLookupKey: 'bcc_skin_matcha_whirl_v1',
    name: 'Matcha Whirl Cookie',
    tagline: 'Velvety ceremonial green tea dough with white choc chunks',
    description:
      'Crafted for calm aesthetic bakeries with soft jade dough and creamy vanilla morsels.',
    category: 'cookie_skins',
    purchaseKind: 'permanent',
    hypothesisPriceUsdCents: 199,
    contents: ['Matcha Whirl 3D Cookie Skin (Permanent)'],
    fairPlayNote: 'Purely cosmetic — zero CpS, click, or leaderboard bonus.',
    swatchGradient: ['#A7F3D0', '#129A63'],
    previewCookieStyleId: 'classic_choc_chip',
  },
  {
    id: 'skin_obsidian_lava',
    skuPlayBilling: 'bcc_skin_obsidian_lava_v1',
    skuStripeLookupKey: 'bcc_skin_obsidian_lava_v1',
    name: 'Obsidian Lava Cookie',
    tagline: 'Dark volcanic cocoa crust with glowing caramel fissures',
    description:
      'A dramatic molten-caramel finish built for late-night baking sessions.',
    category: 'cookie_skins',
    purchaseKind: 'permanent',
    hypothesisPriceUsdCents: 399,
    contents: [
      'Obsidian Lava 3D Cookie Skin (Permanent)',
      'Warm Amber Crumb Sparkle Style',
    ],
    fairPlayNote: 'Purely cosmetic — zero CpS, click, or leaderboard bonus.',
    swatchGradient: ['#542B1B', '#EA580C'],
    previewCookieStyleId: 'double_chocolate',
  },
  {
    id: 'skin_holo_crumb',
    skuPlayBilling: 'bcc_skin_holo_crumb_v1',
    skuStripeLookupKey: 'bcc_skin_holo_crumb_v1',
    name: 'Holo Crumb Cookie',
    tagline: 'Iridescent pastel foil sheen for certified aura collectors',
    description:
      'A collector-grade iridescent glaze that shimmers softly as your 3D cookie tilts.',
    category: 'cookie_skins',
    purchaseKind: 'permanent',
    hypothesisPriceUsdCents: 399,
    contents: ['Holo Crumb 3D Cookie Skin (Permanent)'],
    fairPlayNote: 'Purely cosmetic — zero CpS, click, or leaderboard bonus.',
    swatchGradient: ['#F9A8D4', '#8B5CF6'],
    previewCookieStyleId: 'brainrot_rizz',
  },
  {
    id: 'decor_golden_whisk_arch',
    skuPlayBilling: 'bcc_decor_golden_whisk_arch_v1',
    skuStripeLookupKey: 'bcc_decor_golden_whisk_arch_v1',
    name: 'Golden Whisk Archway',
    tagline: 'Artisan brass bakery arch framing your 3D stage',
    description:
      'Elevates your bakery backdrop and Title Screen showcase with a sculpted brass pastry arch.',
    category: 'bakery_decorations',
    purchaseKind: 'permanent',
    hypothesisPriceUsdCents: 299,
    contents: ['Golden Whisk Archway 3D Bakery Prop (Permanent)'],
    fairPlayNote: 'Purely cosmetic — all 8 base bakery themes stay free.',
    swatchGradient: ['#FDE68A', '#B45309'],
    previewBackgroundThemeId: 'cozy_bakery',
  },
  {
    id: 'decor_macaron_lights',
    skuPlayBilling: 'bcc_decor_macaron_lights_v1',
    skuStripeLookupKey: 'bcc_decor_macaron_lights_v1',
    name: 'Floating Macaron Lights',
    tagline: 'Warm pastel lantern string above the cookie counter',
    description:
      'Adds gentle bakery string lights across your cozy kitchen and title screen showcase.',
    category: 'bakery_decorations',
    purchaseKind: 'permanent',
    hypothesisPriceUsdCents: 199,
    contents: ['Floating Macaron Lanterns 3D Prop (Permanent)'],
    fairPlayNote: 'Purely cosmetic — respects Reduced Animation mode.',
    swatchGradient: ['#FBCFE8', '#93C5FD'],
    previewBackgroundThemeId: 'pastel_kitchen',
  },
  {
    id: 'decor_starlight_bakery',
    skuPlayBilling: 'bcc_decor_starlight_bakery_v1',
    skuStripeLookupKey: 'bcc_decor_starlight_bakery_v1',
    name: 'Starlight Conservatory Theme',
    tagline: 'Glass-roof twilight bakery under a quiet starry dome',
    description:
      'A serene deluxe 3D environment with warm lantern glow and soft skylight reflections.',
    category: 'bakery_decorations',
    purchaseKind: 'permanent',
    hypothesisPriceUsdCents: 399,
    contents: ['Starlight Conservatory 3D Backdrop (Permanent)'],
    fairPlayNote: 'Purely cosmetic — zero gameplay advantage.',
    swatchGradient: ['#312E81', '#6366F1'],
    previewBackgroundThemeId: 'night_bakery',
  },
  {
    id: 'bundle_master_decorator',
    skuPlayBilling: 'bcc_bundle_master_decorator_v1',
    skuStripeLookupKey: 'bcc_bundle_master_decorator_v1',
    name: 'Master Decorator Set',
    tagline: 'Curated cosmetic collection (~20% honest bundle savings)',
    description:
      'Combines our favorite permanent skins and bakery decorations into one clear package with duplicate-ownership protection.',
    category: 'bundles',
    purchaseKind: 'permanent',
    hypothesisPriceUsdCents: 699,
    contents: [
      'Diamond Frost Cookie Skin',
      'Matcha Whirl Cookie Skin',
      'Golden Whisk Archway Prop',
      'Floating Macaron Lights Prop',
    ],
    fairPlayNote:
      'Purely cosmetic permanent bundle. Honest pricing with no fake countdown timers.',
    swatchGradient: ['#F472B6', '#D98200'],
    previewCookieStyleId: 'strawberry_frosted',
  },
];

export const STORE_PRODUCT_BY_ID: Readonly<
  Record<string, StoreProductDefinition>
> = Object.fromEntries(STORE_CATALOGUE.map((item) => [item.id, item]));

export function formatUsdPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
