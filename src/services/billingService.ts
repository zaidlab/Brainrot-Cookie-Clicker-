import {doc, getDoc} from 'firebase/firestore';
import {STORE_PRODUCT_BY_ID} from '../data/storeCatalogue';
import {db} from './firebaseClient';
import {getPrivacyState, isOnlineEligible} from './privacyService';

/**
 * Stage 4 Safety Gate:
 * Live real-money checkout stays strictly disabled until Stage 5
 * pricing, progression balance, and server billing webhooks are approved.
 */
export const STORE_BILLING_LIVE = false;

export type BillingProviderKind =
  | 'google_play_digital_goods'
  | 'stripe_web';

export interface BillingAdapterStatus {
  readonly isLive: boolean;
  readonly targetProvider: BillingProviderKind;
  readonly providerDisplayName: string;
  readonly statusMessage: string;
}

export interface EntitlementSnapshot {
  readonly ownedProductIds: readonly string[];
  readonly consumableBalances: Readonly<Record<string, number>>;
  readonly dailyPaidBoostMinutesUsed: number;
  readonly source: 'firestore_server_verified' | 'none';
  readonly lastSyncedAtIso: string | null;
}

export interface PurchaseAttemptResult {
  readonly status:
    | 'preview_gated'
    | 'age_restricted'
    | 'sign_in_required'
    | 'invalid_product'
    | 'already_owned';
  readonly message: string;
}

export interface RestorePurchasesResult {
  readonly ok: boolean;
  readonly entitlements: EntitlementSnapshot;
  readonly message: string;
}

export const EMPTY_ENTITLEMENTS: EntitlementSnapshot = {
  ownedProductIds: [],
  consumableBalances: {},
  dailyPaidBoostMinutesUsed: 0,
  source: 'none',
  lastSyncedAtIso: null,
};

export function detectBillingAdapter(): BillingAdapterStatus {
  const hasDigitalGoods =
    typeof window !== 'undefined' && 'getDigitalGoodsService' in window;
  const targetProvider: BillingProviderKind = hasDigitalGoods
    ? 'google_play_digital_goods'
    : 'stripe_web';

  return {
    isLive: STORE_BILLING_LIVE,
    targetProvider,
    providerDisplayName:
      targetProvider === 'google_play_digital_goods'
        ? 'Google Play Billing (TWA Digital Goods API)'
        : 'Stripe Checkout (Web Verified)',
    statusMessage: STORE_BILLING_LIVE
      ? 'Server-verified billing active.'
      : 'Storefront preview active — live purchases are disabled until pricing and server verification are approved.',
  };
}

/**
 * Reads the player's server-authoritative entitlements document from Firestore.
 * Clients can only read their own document; Firestore rules forbid client writes
 * so entitlements can only be granted or revoked by verified Stage 5 billing hooks.
 */
export async function fetchServerVerifiedEntitlements(
  uid: string,
): Promise<EntitlementSnapshot> {
  if (!isOnlineEligible(getPrivacyState())) {
    return EMPTY_ENTITLEMENTS;
  }

  try {
    const snap = await getDoc(doc(db, 'entitlements', uid));
    if (!snap.exists()) {
      return {
        ...EMPTY_ENTITLEMENTS,
        source: 'firestore_server_verified',
        lastSyncedAtIso: new Date().toISOString(),
      };
    }

    const data = snap.data();
    const ownedProductIds = Array.isArray(data.ownedProductIds)
      ? data.ownedProductIds.filter(
          (id): id is string =>
            typeof id === 'string' && Boolean(STORE_PRODUCT_BY_ID[id]),
        )
      : [];

    const rawBalances =
      data.consumableBalances && typeof data.consumableBalances === 'object'
        ? (data.consumableBalances as Record<string, unknown>)
        : {};
    const consumableBalances: Record<string, number> = {};
    for (const [key, val] of Object.entries(rawBalances)) {
      if (
        STORE_PRODUCT_BY_ID[key] &&
        typeof val === 'number' &&
        Number.isFinite(val) &&
        val >= 0
      ) {
        consumableBalances[key] = Math.floor(val);
      }
    }

    const dailyPaidBoostMinutesUsed =
      typeof data.dailyPaidBoostMinutesUsed === 'number' &&
      Number.isFinite(data.dailyPaidBoostMinutesUsed) &&
      data.dailyPaidBoostMinutesUsed >= 0
        ? Math.floor(data.dailyPaidBoostMinutesUsed)
        : 0;

    return {
      ownedProductIds,
      consumableBalances,
      dailyPaidBoostMinutesUsed,
      source: 'firestore_server_verified',
      lastSyncedAtIso: new Date().toISOString(),
    };
  } catch {
    return EMPTY_ENTITLEMENTS;
  }
}

export async function restoreServerVerifiedPurchases(
  uid: string | null,
): Promise<RestorePurchasesResult> {
  if (!isOnlineEligible(getPrivacyState())) {
    return {
      ok: false,
      entitlements: EMPTY_ENTITLEMENTS,
      message: 'Store restoration requires an age-eligible (13+) account.',
    };
  }

  if (!uid) {
    return {
      ok: false,
      entitlements: EMPTY_ENTITLEMENTS,
      message:
        'Sign in with Google to sync and restore server-verified purchases across devices.',
    };
  }

  const entitlements = await fetchServerVerifiedEntitlements(uid);
  const ownedCount = entitlements.ownedProductIds.length;
  const boosterCount = Object.values(entitlements.consumableBalances).reduce(
    (sum, n) => sum + n,
    0,
  );

  return {
    ok: true,
    entitlements,
    message:
      ownedCount > 0 || boosterCount > 0
        ? `Restored ${ownedCount} permanent item(s) and ${boosterCount} booster token(s).`
        : 'Checked your verified account ledger — no active paid entitlements found yet.',
  };
}

export async function requestStorePurchase(params: {
  productId: string;
  uid: string | null;
  entitlements: EntitlementSnapshot;
}): Promise<PurchaseAttemptResult> {
  const privacy = getPrivacyState();
  if (!isOnlineEligible(privacy)) {
    return {
      status: 'age_restricted',
      message: 'Store purchases are restricted to age-eligible (13+) players.',
    };
  }

  const product = STORE_PRODUCT_BY_ID[params.productId];
  if (!product) {
    return {
      status: 'invalid_product',
      message: 'Selected store product was not found in the catalogue.',
    };
  }

  if (
    product.purchaseKind !== 'consumable_capped' &&
    params.entitlements.ownedProductIds.includes(product.id)
  ) {
    return {
      status: 'already_owned',
      message: 'You already own this permanent item on your account.',
    };
  }

  const adapter = detectBillingAdapter();
  if (!adapter.isLive) {
    return {
      status: 'preview_gated',
      message: `Preview Mode: "${product.name}" is not charged yet. Real checkout via ${adapter.providerDisplayName} will activate only after Stage 5 balance and billing approval.`,
    };
  }

  if (!params.uid) {
    return {
      status: 'sign_in_required',
      message: 'Sign in with Google so your purchase is safely linked and restorable.',
    };
  }

  return {
    status: 'preview_gated',
    message: adapter.statusMessage,
  };
}
