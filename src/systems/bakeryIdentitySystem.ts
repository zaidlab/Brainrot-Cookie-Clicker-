import {GAME_CONFIG} from '../config/gameConfig';
import {canUnlockHQ} from '../core/empireSelectors';
import type {EventBus} from '../core/eventBus';
import type {GameStore} from '../core/gameStore';
import type {GameSystem} from '../core/system';
import {
  BAKERY_LOGOS,
  BAKERY_THEME_BY_ID,
  type BakeryLogoId,
  type BakeryThemeId,
} from '../data';

const VALID_LOGOS = new Set<string>(BAKERY_LOGOS.map((l) => l.id));

function sanitizeBakeryName(raw: string): string {
  const trimmed = raw.replace(/\s+/g, ' ').trim().slice(0, 28);
  return trimmed.length > 0 ? trimmed : GAME_CONFIG.empire.defaultBakeryName;
}

export class BakeryIdentitySystem implements GameSystem {
  readonly id = 'bakery_identity';

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    // Actions are invoked via explicit HQ founding and customization commands.
  }

  foundHQ(
    rawName: string,
    logoId: BakeryLogoId,
    themeId: BakeryThemeId,
  ): boolean {
    const state = this.store.getState();
    if (!canUnlockHQ(state)) return false;

    const name = sanitizeBakeryName(rawName);
    const safeLogo: BakeryLogoId = VALID_LOGOS.has(logoId)
      ? logoId
      : 'golden_cookie';
    const safeTheme: BakeryThemeId = BAKERY_THEME_BY_ID[themeId]
      ? themeId
      : 'strawberry_glaze';

    this.store.foundBakeryHQ(name, safeLogo, safeTheme);
    this.events.emit('bakery:hq_founded', {
      name,
      logoId: safeLogo,
      themeId: safeTheme,
    });
    this.events.emit('finance:cash_earned', {
      amount: GAME_CONFIG.empire.starterCashGrant,
      source: 'grant',
    });
    return true;
  }

  updateBrand(patch: {
    name?: string;
    logoId?: BakeryLogoId;
    themeId?: BakeryThemeId;
  }): boolean {
    const state = this.store.getState();
    if (!state.empire.hqUnlocked) return false;

    const nextPatch: {
      name?: string;
      logoId?: BakeryLogoId;
      themeId?: BakeryThemeId;
    } = {};

    if (patch.name !== undefined) {
      nextPatch.name = sanitizeBakeryName(patch.name);
    }
    if (patch.logoId !== undefined && VALID_LOGOS.has(patch.logoId)) {
      nextPatch.logoId = patch.logoId;
    }
    if (patch.themeId !== undefined && BAKERY_THEME_BY_ID[patch.themeId]) {
      nextPatch.themeId = patch.themeId;
    }

    const nextBrand = this.store.updateBakeryBrand(nextPatch);
    this.events.emit('bakery:brand_updated', {
      name: nextBrand.name,
      logoId: nextBrand.logoId,
      themeId: nextBrand.themeId,
    });
    return true;
  }

  dispose(): void {
    // No external listeners.
  }
}
