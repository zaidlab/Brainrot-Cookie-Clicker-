export type AnimationIntensity = 'calm' | 'lively' | 'reduced';

export type CookieStyleId =
  | 'classic_choc_chip'
  | 'double_chocolate'
  | 'rainbow_sprinkle'
  | 'strawberry_frosted'
  | 'vanilla_sugar'
  | 'oreo_inspired'
  | 'golden_cookie'
  | 'brainrot_rizz';

export type BackgroundThemeId =
  | 'cozy_bakery'
  | 'candyland'
  | 'pastel_kitchen'
  | 'chocolate_factory'
  | 'countryside'
  | 'night_bakery'
  | 'retro_arcade'
  | 'brainrot_world';

export type VisualLuminance = 'light' | 'medium' | 'dark';

export interface CookieStyleDefinition {
  readonly id: CookieStyleId;
  readonly name: string;
  readonly description: string;
  readonly starter?: boolean;
  readonly cookieCost: number;
  readonly cashCost?: number;
  readonly luminance: VisualLuminance;
  readonly doughStops: readonly [string, string, string, string];
  readonly speckleDark: string;
  readonly speckleLight: string;
  readonly roughness: number;
  readonly metalness: number;
  readonly bumpScale: number;
  readonly crumbColors: readonly [string, string, string, string];
  readonly previewBg: string;
}

export interface BackgroundThemeDefinition {
  readonly id: BackgroundThemeId;
  readonly name: string;
  readonly description: string;
  readonly starter?: boolean;
  readonly cookieCost: number;
  readonly cashCost?: number;
  readonly luminance: VisualLuminance;
  readonly baseHex: string;
  readonly skyStops: readonly [string, string, string, string];
  readonly fogHex: string;
  readonly fogNear: number;
  readonly fogFar: number;
  readonly hemiSkyHex: string;
  readonly hemiGroundHex: string;
  readonly hemiIntensity: number;
  readonly keyHex: string;
  readonly keyIntensity: number;
  readonly rimHex: string;
  readonly rimIntensity: number;
  readonly shadowOpacity: number;
  readonly previewAccent: string;
}

export interface CustomizationState {
  equippedCookieStyleId: CookieStyleId;
  equippedBackgroundThemeId: BackgroundThemeId;
  unlockedCookieStyleIds: CookieStyleId[];
  unlockedBackgroundThemeIds: BackgroundThemeId[];
}

export interface AppearancePreviewState {
  cookieStyleId?: CookieStyleId;
  backgroundThemeId?: BackgroundThemeId;
}

export const COOKIE_STYLE_DEFINITIONS: readonly CookieStyleDefinition[] = [
  {
    id: 'classic_choc_chip',
    name: 'Classic Choc Chip',
    description: 'Golden baked dough loaded with glossy dark and caramel chunks.',
    starter: true,
    cookieCost: 0,
    luminance: 'medium',
    doughStops: ['#E8AE68', '#D99347', '#BE732C', '#9E551C'],
    speckleDark: 'rgba(92, 44, 14, 0.16)',
    speckleLight: 'rgba(255, 238, 204, 0.18)',
    roughness: 0.74,
    metalness: 0.0,
    bumpScale: 0.032,
    crumbColors: ['#E8AE68', '#381D11', '#C2610C', '#FDE68A'],
    previewBg: '#FFF0D6',
  },
  {
    id: 'double_chocolate',
    name: 'Double Chocolate',
    description: 'Velvety dark cocoa dough studded with fudge and white choc chips.',
    cookieCost: 250,
    luminance: 'dark',
    doughStops: ['#6B3B26', '#542B1B', '#3E1E12', '#2B130B'],
    speckleDark: 'rgba(28, 12, 6, 0.25)',
    speckleLight: 'rgba(168, 112, 82, 0.16)',
    roughness: 0.78,
    metalness: 0.02,
    bumpScale: 0.036,
    crumbColors: ['#542B1B', '#2B130B', '#FFF8EB', '#8C5232'],
    previewBg: '#EBD9CC',
  },
  {
    id: 'rainbow_sprinkle',
    name: 'Rainbow Sprinkle',
    description: 'Soft butter-vanilla cookie bursting with colorful party sprinkles.',
    cookieCost: 600,
    luminance: 'light',
    doughStops: ['#F7DFB2', '#ECCB8E', '#D9B16C', '#C49650'],
    speckleDark: 'rgba(156, 108, 48, 0.12)',
    speckleLight: 'rgba(255, 250, 235, 0.28)',
    roughness: 0.68,
    metalness: 0.0,
    bumpScale: 0.024,
    crumbColors: ['#F7DFB2', '#FF5D8F', '#34D399', '#38BDF8'],
    previewBg: '#E6F5FF',
  },
  {
    id: 'strawberry_frosted',
    name: 'Strawberry Frosted',
    description: 'Warm bakery biscuit glazed in glossy pink strawberry icing.',
    cookieCost: 1_500,
    cashCost: 40,
    luminance: 'light',
    doughStops: ['#EBC084', '#DBA664', '#C48A45', '#A96F2E'],
    speckleDark: 'rgba(130, 74, 24, 0.14)',
    speckleLight: 'rgba(255, 242, 218, 0.22)',
    roughness: 0.72,
    metalness: 0.0,
    bumpScale: 0.026,
    crumbColors: ['#FF80AB', '#EBC084', '#FFF8EB', '#F43F5E'],
    previewBg: '#FFE3EC',
  },
  {
    id: 'vanilla_sugar',
    name: 'Vanilla Sugar',
    description: 'Delicate golden shortbread dusted in sparkling sugar crystals.',
    cookieCost: 3_000,
    cashCost: 75,
    luminance: 'light',
    doughStops: ['#FFF1CC', '#F5DFAA', '#E5C887', '#CFAF6B'],
    speckleDark: 'rgba(166, 128, 66, 0.12)',
    speckleLight: 'rgba(255, 255, 255, 0.35)',
    roughness: 0.62,
    metalness: 0.04,
    bumpScale: 0.02,
    crumbColors: ['#FFF1CC', '#FFFFFF', '#FDE68A', '#E5C887'],
    previewBg: '#FFF7DF',
  },
  {
    id: 'oreo_inspired',
    name: 'Creme Sandwich',
    description: 'Crisp embossed cocoa wafers hugging a thick vanilla creme center.',
    cookieCost: 8_000,
    cashCost: 150,
    luminance: 'dark',
    doughStops: ['#382824', '#2C1F1C', '#221715', '#170F0E'],
    speckleDark: 'rgba(10, 6, 5, 0.3)',
    speckleLight: 'rgba(110, 86, 78, 0.2)',
    roughness: 0.82,
    metalness: 0.02,
    bumpScale: 0.04,
    crumbColors: ['#2C1F1C', '#FFFDF7', '#4A3631', '#E7E5E4'],
    previewBg: '#E6E2E0',
  },
  {
    id: 'golden_cookie',
    name: '24K Golden Cookie',
    description: 'Radiant brushed-gold pastry crafted for true bakery royalty.',
    cookieCost: 25_000,
    cashCost: 400,
    luminance: 'light',
    doughStops: ['#FFF0A6', '#F9C94E', '#DF9D1F', '#B6720B'],
    speckleDark: 'rgba(128, 72, 6, 0.18)',
    speckleLight: 'rgba(255, 252, 224, 0.38)',
    roughness: 0.24,
    metalness: 0.78,
    bumpScale: 0.022,
    crumbColors: ['#FDE047', '#F59E0B', '#FFFBEB', '#D97706'],
    previewBg: '#FFF4C2',
  },
  {
    id: 'brainrot_rizz',
    name: 'Sigma Swirl Cookie',
    description: 'Chaotic pastel swirl dough topped with glossy aura star candies.',
    cookieCost: 60_000,
    cashCost: 900,
    luminance: 'medium',
    doughStops: ['#F9A8D4', '#C4B5FD', '#7DD3FC', '#6EE7B7'],
    speckleDark: 'rgba(88, 44, 130, 0.16)',
    speckleLight: 'rgba(255, 255, 255, 0.3)',
    roughness: 0.48,
    metalness: 0.08,
    bumpScale: 0.025,
    crumbColors: ['#F472B6', '#A78BFA', '#34D399', '#FDE047'],
    previewBg: '#EFE5FF',
  },
];

export const COOKIE_STYLE_BY_ID: Readonly<
  Record<CookieStyleId, CookieStyleDefinition>
> = Object.fromEntries(
  COOKIE_STYLE_DEFINITIONS.map((item) => [item.id, item]),
) as Record<CookieStyleId, CookieStyleDefinition>;

export const BACKGROUND_THEME_DEFINITIONS: readonly BackgroundThemeDefinition[] = [
  {
    id: 'cozy_bakery',
    name: 'Cozy Bakery',
    description: 'Warm sunlit wood counter, soft cream wall, and gentle oven glow.',
    starter: true,
    cookieCost: 0,
    luminance: 'medium',
    baseHex: '#EAD5B8',
    skyStops: ['#F9E8CE', '#F0D5B2', '#DEC09A', '#C8A27A'],
    fogHex: '#EED8BC',
    fogNear: 14,
    fogFar: 38,
    hemiSkyHex: '#FFF5E4',
    hemiGroundHex: '#C48A5A',
    hemiIntensity: 1.05,
    keyHex: '#FFF2D6',
    keyIntensity: 1.95,
    rimHex: '#FFE4B8',
    rimIntensity: 0.78,
    shadowOpacity: 0.42,
    previewAccent: '#B8763C',
  },
  {
    id: 'candyland',
    name: 'Candyland',
    description: 'Peaceful pastel sky, strawberry hills, and resting candy treats.',
    starter: true,
    cookieCost: 0,
    luminance: 'light',
    baseHex: '#93D6FF',
    skyStops: ['#65BAFA', '#98D8FF', '#D5F0FF', '#FFE6F0'],
    fogHex: '#D8F1FF',
    fogNear: 15,
    fogFar: 42,
    hemiSkyHex: '#D1F0FF',
    hemiGroundHex: '#FFB6D0',
    hemiIntensity: 1.0,
    keyHex: '#FFF5E0',
    keyIntensity: 1.9,
    rimHex: '#FFD1E6',
    rimIntensity: 0.75,
    shadowOpacity: 0.38,
    previewAccent: '#FF7EA3',
  },
  {
    id: 'pastel_kitchen',
    name: 'Pastel Kitchen',
    description: 'Airy mint-and-buttercream tiled kitchen bathed in morning light.',
    cookieCost: 400,
    luminance: 'light',
    baseHex: '#D8F3E6',
    skyStops: ['#E7FAF0', '#D0F0E2', '#FFF6E3', '#F5E4C8'],
    fogHex: '#E2F5EB',
    fogNear: 14,
    fogFar: 36,
    hemiSkyHex: '#FFFFFF',
    hemiGroundHex: '#A7E3C6',
    hemiIntensity: 1.08,
    keyHex: '#FFFDF5',
    keyIntensity: 1.75,
    rimHex: '#C7F9DF',
    rimIntensity: 0.65,
    shadowOpacity: 0.4,
    previewAccent: '#34B37E',
  },
  {
    id: 'chocolate_factory',
    name: 'Chocolate Factory',
    description: 'Rich cocoa workshop with brass pipes and warm caramel reflections.',
    cookieCost: 1_200,
    cashCost: 35,
    luminance: 'dark',
    baseHex: '#4A2B1D',
    skyStops: ['#3D2216', '#573220', '#704229', '#4A2918'],
    fogHex: '#4D2B1B',
    fogNear: 13,
    fogFar: 36,
    hemiSkyHex: '#FFD7A8',
    hemiGroundHex: '#3B1E10',
    hemiIntensity: 0.9,
    keyHex: '#FFE2B3',
    keyIntensity: 2.15,
    rimHex: '#F59E0B',
    rimIntensity: 0.95,
    shadowOpacity: 0.5,
    previewAccent: '#C97B36',
  },
  {
    id: 'countryside',
    name: 'Countryside',
    description: 'Golden-hour rolling meadows, wooden fences, and distant windmill.',
    cookieCost: 2_500,
    cashCost: 65,
    luminance: 'medium',
    baseHex: '#B6DDF5',
    skyStops: ['#79BCE8', '#B8E0F5', '#FFECC4', '#FFD9A0'],
    fogHex: '#EBDDBB',
    fogNear: 15,
    fogFar: 42,
    hemiSkyHex: '#D8F0FF',
    hemiGroundHex: '#7CB368',
    hemiIntensity: 1.0,
    keyHex: '#FFE8B8',
    keyIntensity: 2.0,
    rimHex: '#FFF0C2',
    rimIntensity: 0.72,
    shadowOpacity: 0.4,
    previewAccent: '#65A355',
  },
  {
    id: 'night_bakery',
    name: 'Night Bakery',
    description: 'Serene starry twilight over quiet glowing bakery windows.',
    cookieCost: 6_500,
    cashCost: 140,
    luminance: 'dark',
    baseHex: '#1F2647',
    skyStops: ['#121833', '#1E274D', '#2D3A69', '#3D4875'],
    fogHex: '#222B52',
    fogNear: 14,
    fogFar: 40,
    hemiSkyHex: '#93B4FF',
    hemiGroundHex: '#4F3424',
    hemiIntensity: 0.85,
    keyHex: '#FFE8BA',
    keyIntensity: 2.1,
    rimHex: '#A5C4FF',
    rimIntensity: 1.05,
    shadowOpacity: 0.52,
    previewAccent: '#6384D8',
  },
  {
    id: 'retro_arcade',
    name: 'Retro Arcade',
    description: 'Calm dusk-violet horizon with a clean nostalgic perspective grid.',
    cookieCost: 18_000,
    cashCost: 320,
    luminance: 'dark',
    baseHex: '#2B204A',
    skyStops: ['#1B1436', '#2E2154', '#5A326B', '#8E496E'],
    fogHex: '#332459',
    fogNear: 14,
    fogFar: 38,
    hemiSkyHex: '#C4B5FD',
    hemiGroundHex: '#5B2E6E',
    hemiIntensity: 0.9,
    keyHex: '#FFF1D6',
    keyIntensity: 2.05,
    rimHex: '#7DD3FC',
    rimIntensity: 1.0,
    shadowOpacity: 0.48,
    previewAccent: '#EC4899',
  },
  {
    id: 'brainrot_world',
    name: 'Brainrot World',
    description: 'Surreal lavender-peach horizon with wafer arches and resting gremlins.',
    cookieCost: 45_000,
    cashCost: 750,
    luminance: 'light',
    baseHex: '#CDBBF7',
    skyStops: ['#A78BFA', '#CDBBF7', '#FBCFE8', '#FEF3C7'],
    fogHex: '#E7D8FA',
    fogNear: 15,
    fogFar: 42,
    hemiSkyHex: '#EDE9FE',
    hemiGroundHex: '#F9A8D4',
    hemiIntensity: 1.02,
    keyHex: '#FFF6E0',
    keyIntensity: 1.9,
    rimHex: '#A5F3FC',
    rimIntensity: 0.82,
    shadowOpacity: 0.38,
    previewAccent: '#8B5CF6',
  },
];

export const BACKGROUND_THEME_BY_ID: Readonly<
  Record<BackgroundThemeId, BackgroundThemeDefinition>
> = Object.fromEntries(
  BACKGROUND_THEME_DEFINITIONS.map((item) => [item.id, item]),
) as Record<BackgroundThemeId, BackgroundThemeDefinition>;
