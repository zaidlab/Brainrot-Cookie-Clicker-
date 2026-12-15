import {GAME_CONFIG} from '../config/gameConfig';
import type {BuildingDefinition} from './schemas';

const M = GAME_CONFIG.economy.buildingCostMultiplier;
const BASE_URL = import.meta.env.BASE_URL ?? '/';

function resolveAssetPath(relativePath: string): string {
  return `${BASE_URL.endsWith('/') ? BASE_URL : `${BASE_URL}/`}${relativePath.replace(/^\/+/, '')}`;
}

export const BUILDING_DEFINITIONS: readonly BuildingDefinition[] = [
  {
    id: 'doomscroll_cursor',
    name: 'Doomscroll Cursor',
    classicCounterpart: 'Cursor',
    tagline: 'Auto-taps the cookie on autopilot while you zone out.',
    baseCost: 15,
    costMultiplier: M,
    baseCps: 0.1,
    iconKey: 'pointer',
    accentColor: '#CC2E4B',
    imageUrl: resolveAssetPath(
      'src/assets/images/building_doomscroll_cursor_1797124794775.jpg',
    ),
  },
  {
    id: 'sigma_grandma',
    name: 'Sigma Grandma',
    classicCounterpart: 'Grandma',
    tagline: 'Bakes unhinged golden batches at suspiciously elite speed.',
    baseCost: 100,
    costMultiplier: M,
    baseCps: 1,
    iconKey: 'chef',
    accentColor: '#C47100',
    imageUrl: resolveAssetPath(
      'src/assets/images/building_sigma_grandma_1797124796651.jpg',
    ),
  },
  {
    id: 'ohio_farm',
    name: 'Ohio Dough Farm',
    classicCounterpart: 'Farm',
    tagline: 'Harvests organically chaotic chocolate chips by the acre.',
    baseCost: 1_100,
    costMultiplier: M,
    baseCps: 8,
    iconKey: 'sprout',
    accentColor: '#0F8052',
    imageUrl: resolveAssetPath(
      'src/assets/images/building_ohio_farm_1797124795609.jpg',
    ),
  },
  {
    id: 'rizz_mine',
    name: 'Rizz Sugar Mine',
    classicCounterpart: 'Mine',
    tagline: 'Excavates weaponized brown sugar veins deep underground.',
    baseCost: 12_000,
    costMultiplier: M,
    baseCps: 47,
    iconKey: 'pickaxe',
    accentColor: '#6D4C41',
    imageUrl: resolveAssetPath(
      'src/assets/images/building_rizz_mine_1797124797805.jpg',
    ),
  },
  {
    id: 'skibidi_factory',
    name: 'Skibidi Oven Factory',
    classicCounterpart: 'Factory',
    tagline: 'Industrial conveyor belts churning out nonstop crunch.',
    baseCost: 130_000,
    costMultiplier: M,
    baseCps: 260,
    iconKey: 'factory',
    accentColor: '#B84A14',
    imageUrl: resolveAssetPath(
      'src/assets/images/building_skibidi_factory_1797124797132.jpg',
    ),
  },
  {
    id: 'aura_bank',
    name: 'Aura Cookie Bank',
    classicCounterpart: 'Bank',
    tagline: 'Compounds baked interest at maximum brainrot yields.',
    baseCost: 1_400_000,
    costMultiplier: M,
    baseCps: 1_400,
    iconKey: 'landmark',
    accentColor: '#1D62B8',
    imageUrl: resolveAssetPath(
      'src/assets/images/building_aura_bank_1797124797076.jpg',
    ),
  },
  {
    id: 'delulu_temple',
    name: 'Delulu Crumb Temple',
    classicCounterpart: 'Temple',
    tagline: 'Ancient pastry shrine manifesting cookies out of pure delusion.',
    baseCost: 20_000_000,
    costMultiplier: M,
    baseCps: 7_800,
    iconKey: 'flame',
    accentColor: '#B91C1C',
  },
  {
    id: 'mewing_tower',
    name: 'Mewing Wizard Tower',
    classicCounterpart: 'Wizard Tower',
    tagline: 'Conjures arcane triple-chip cookies through sheer jawline focus.',
    baseCost: 330_000_000,
    costMultiplier: M,
    baseCps: 44_000,
    iconKey: 'sparkles',
    accentColor: '#6D28D9',
  },
];

export const BUILDING_BY_ID: Readonly<Record<string, BuildingDefinition>> =
  Object.fromEntries(BUILDING_DEFINITIONS.map((item) => [item.id, item]));
