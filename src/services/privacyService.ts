import {deleteUser} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {GAME_CONFIG} from '../config/gameConfig';
import {getCurrentIsoWeekId, ACTIVE_BAKEOFF_SEASON} from '../data';
import {auth, db, signOutUser} from './firebaseClient';

export const POLICY_VERSION = '2026.1';
export const AGE_GATE_VERSION = '2026.1';
export const MINIMUM_ELIGIBLE_AGE = 13;

export const PRIVACY_STORAGE_KEY = 'brainrot_privacy_consent_v1';
const LEGACY_GAME_SAVE_STORAGE_KEY = 'brainrot_cookie_clicker_save_v1';
const AD_COOLDOWN_STORAGE_KEY = 'brainrot_ad_cooldowns_v1';

export type AgeBand = 'unknown' | 'under_13' | 'eligible_13_plus';

export type RuntimePlatformKind =
  | 'android_twa'
  | 'installed_pwa'
  | 'web_browser';

export type ConsentUpdateSource = 'onboarding' | 'settings' | 'web_banner';

export interface ConsentHistoryEntry {
  readonly timestampIso: string;
  readonly policyVersion: string;
  readonly analyticsConsent: boolean;
  readonly rewardedAdsConsent: boolean;
  readonly source: ConsentUpdateSource;
}

export interface PrivacyConsentState {
  readonly ageGateVersion: string;
  readonly ageBand: AgeBand;
  readonly ageCheckedAtIso: string | null;
  readonly analyticsConsent: boolean;
  readonly rewardedAdsConsent: boolean;
  readonly webPrivacyReviewed: boolean;
  readonly policyVersion: string;
  readonly consentUpdatedAtIso: string | null;
  readonly consentHistory: readonly ConsentHistoryEntry[];
}

export interface AccountDeletionResult {
  readonly ok: boolean;
  readonly requiresReauth?: boolean;
  readonly deletedDocsCount: number;
  readonly message: string;
}

const DEFAULT_PRIVACY_STATE: PrivacyConsentState = {
  ageGateVersion: AGE_GATE_VERSION,
  ageBand: 'unknown',
  ageCheckedAtIso: null,
  analyticsConsent: false,
  rewardedAdsConsent: false,
  webPrivacyReviewed: false,
  policyVersion: POLICY_VERSION,
  consentUpdatedAtIso: null,
  consentHistory: [],
};

type PrivacyListener = (state: PrivacyConsentState) => void;
const listeners = new Set<PrivacyListener>();

export function detectRuntimePlatform(): RuntimePlatformKind {
  if (typeof window === 'undefined') return 'web_browser';
  const hasDigitalGoods = 'getDigitalGoodsService' in window;
  const fromAndroidApp =
    typeof document !== 'undefined' &&
    document.referrer.startsWith('android-app://');
  if (hasDigitalGoods || fromAndroidApp) {
    return 'android_twa';
  }
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & {standalone?: boolean}).standalone ===
      true;
  if (isStandalone) {
    return 'installed_pwa';
  }
  return 'web_browser';
}

export function shouldShowWebPrivacyBanner(state: PrivacyConsentState): boolean {
  if (state.ageBand !== 'eligible_13_plus') return false;
  if (state.webPrivacyReviewed) return false;
  return detectRuntimePlatform() === 'web_browser';
}

function sanitizeStoredState(raw: unknown): PrivacyConsentState {
  if (!raw || typeof raw !== 'object') return DEFAULT_PRIVACY_STATE;
  const obj = raw as Record<string, unknown>;
  const ageBand: AgeBand =
    obj.ageBand === 'under_13' || obj.ageBand === 'eligible_13_plus'
      ? obj.ageBand
      : 'unknown';

  const isEligible = ageBand === 'eligible_13_plus';
  const historyRaw = Array.isArray(obj.consentHistory)
    ? obj.consentHistory
    : [];
  const consentHistory: ConsentHistoryEntry[] = historyRaw
    .filter((item): item is ConsentHistoryEntry => {
      if (!item || typeof item !== 'object') return false;
      const entry = item as Record<string, unknown>;
      return (
        typeof entry.timestampIso === 'string' &&
        typeof entry.policyVersion === 'string' &&
        typeof entry.analyticsConsent === 'boolean' &&
        typeof entry.rewardedAdsConsent === 'boolean' &&
        (entry.source === 'onboarding' ||
          entry.source === 'settings' ||
          entry.source === 'web_banner')
      );
    })
    .slice(0, 12);

  return {
    ageGateVersion:
      typeof obj.ageGateVersion === 'string'
        ? obj.ageGateVersion
        : AGE_GATE_VERSION,
    ageBand,
    ageCheckedAtIso:
      typeof obj.ageCheckedAtIso === 'string' ? obj.ageCheckedAtIso : null,
    analyticsConsent: isEligible && obj.analyticsConsent === true,
    rewardedAdsConsent: isEligible && obj.rewardedAdsConsent === true,
    webPrivacyReviewed: obj.webPrivacyReviewed === true,
    policyVersion:
      typeof obj.policyVersion === 'string'
        ? obj.policyVersion
        : POLICY_VERSION,
    consentUpdatedAtIso:
      typeof obj.consentUpdatedAtIso === 'string'
        ? obj.consentUpdatedAtIso
        : null,
    consentHistory,
  };
}

function loadFromStorage(): PrivacyConsentState {
  if (typeof window === 'undefined') return DEFAULT_PRIVACY_STATE;
  try {
    const raw = window.localStorage.getItem(PRIVACY_STORAGE_KEY);
    if (!raw) return DEFAULT_PRIVACY_STATE;
    return sanitizeStoredState(JSON.parse(raw));
  } catch {
    return DEFAULT_PRIVACY_STATE;
  }
}

let currentState: PrivacyConsentState = loadFromStorage();

function persistAndNotify(next: PrivacyConsentState): void {
  currentState = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PRIVACY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors.
    }
  }
  for (const listener of listeners) {
    listener(currentState);
  }
}

export function getPrivacyState(): PrivacyConsentState {
  return currentState;
}

export function subscribePrivacyState(listener: PrivacyListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isOnlineEligible(
  state: PrivacyConsentState = currentState,
): boolean {
  return state.ageBand === 'eligible_13_plus';
}

/**
 * Evaluates minimum age eligibility using only birth month and year,
 * conservatively treating the birth month as the end of the month so
 * underage players are never mistakenly passed. Callers must immediately
 * discard birthYear and birthMonth after this check.
 */
export function evaluateBirthMonthYear(
  birthYear: number,
  birthMonth: number,
  now = new Date(),
): 'under_13' | 'eligible_13_plus' {
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const ageYears = currentYear - birthYear;

  if (ageYears > MINIMUM_ELIGIBLE_AGE) return 'eligible_13_plus';
  if (ageYears < MINIMUM_ELIGIBLE_AGE) return 'under_13';
  return birthMonth <= currentMonth ? 'eligible_13_plus' : 'under_13';
}

export function recordNeutralAgeCheck(
  birthYear: number,
  birthMonth: number,
): PrivacyConsentState {
  // Never allow settings or repeated prompts to downgrade an existing under_13 lock.
  if (currentState.ageBand === 'under_13') {
    return currentState;
  }

  const band = evaluateBirthMonthYear(birthYear, birthMonth);
  const nowIso = new Date().toISOString();
  const platform = detectRuntimePlatform();

  const next: PrivacyConsentState = {
    ...currentState,
    ageGateVersion: AGE_GATE_VERSION,
    ageBand: band,
    ageCheckedAtIso: nowIso,
    analyticsConsent: false,
    rewardedAdsConsent: false,
    webPrivacyReviewed: platform !== 'web_browser',
    policyVersion: POLICY_VERSION,
    consentUpdatedAtIso: nowIso,
    consentHistory: [
      {
        timestampIso: nowIso,
        policyVersion: POLICY_VERSION,
        analyticsConsent: false,
        rewardedAdsConsent: false,
        source: 'onboarding' as const,
      },
      ...currentState.consentHistory,
    ].slice(0, 12),
  };

  persistAndNotify(next);
  return next;
}

export function updateConsentPreferences(params: {
  analyticsConsent?: boolean;
  rewardedAdsConsent?: boolean;
  webPrivacyReviewed?: boolean;
  source: ConsentUpdateSource;
}): PrivacyConsentState {
  if (currentState.ageBand !== 'eligible_13_plus') {
    return currentState;
  }

  const nextAnalytics =
    params.analyticsConsent ?? currentState.analyticsConsent;
  const nextAds = params.rewardedAdsConsent ?? currentState.rewardedAdsConsent;
  const nextReviewed =
    params.webPrivacyReviewed ?? currentState.webPrivacyReviewed;
  const nowIso = new Date().toISOString();

  const changed =
    nextAnalytics !== currentState.analyticsConsent ||
    nextAds !== currentState.rewardedAdsConsent ||
    currentState.consentUpdatedAtIso === null;

  const nextHistory = changed
    ? [
        {
          timestampIso: nowIso,
          policyVersion: POLICY_VERSION,
          analyticsConsent: nextAnalytics,
          rewardedAdsConsent: nextAds,
          source: params.source,
        },
        ...currentState.consentHistory,
      ].slice(0, 12)
    : currentState.consentHistory;

  const next: PrivacyConsentState = {
    ...currentState,
    analyticsConsent: nextAnalytics,
    rewardedAdsConsent: nextAds,
    webPrivacyReviewed: nextReviewed,
    policyVersion: POLICY_VERSION,
    consentUpdatedAtIso: nowIso,
    consentHistory: nextHistory,
  };

  persistAndNotify(next);

  const user = auth.currentUser;
  if (user && user.emailVerified) {
    void syncPrivacyProfileToFirestore(user.uid, next);
  }

  return next;
}

export async function syncPrivacyProfileToFirestore(
  uid: string,
  state: PrivacyConsentState = currentState,
): Promise<void> {
  if (state.ageBand !== 'eligible_13_plus') return;
  try {
    await setDoc(
      doc(db, 'userPrivacyProfiles', uid),
      {
        uid,
        ageBand: 'eligible_13_plus',
        policyVersion: state.policyVersion,
        analyticsConsent: state.analyticsConsent,
        rewardedAdsConsent: state.rewardedAdsConsent,
        updatedAt: serverTimestamp(),
      },
      {merge: true},
    );
  } catch {
    // Non-blocking sync; local preferences remain authoritative offline.
  }
}

export function clearLocalDataExceptAgeLock(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GAME_CONFIG.app.storageKey);
    window.localStorage.removeItem(LEGACY_GAME_SAVE_STORAGE_KEY);
    window.localStorage.removeItem(AD_COOLDOWN_STORAGE_KEY);
    if (currentState.ageBand !== 'under_13') {
      const resetConsent: PrivacyConsentState = {
        ...currentState,
        analyticsConsent: false,
        rewardedAdsConsent: false,
        consentUpdatedAtIso: new Date().toISOString(),
      };
      persistAndNotify(resetConsent);
    }
  } catch {
    // Ignore storage errors.
  }
}

export async function deleteAccountAndCloudData(options: {
  alsoClearLocalSave: boolean;
}): Promise<AccountDeletionResult> {
  const user = auth.currentUser;
  if (!user) {
    return {
      ok: false,
      deletedDocsCount: 0,
      message: 'No cloud account is currently signed in.',
    };
  }

  const uid = user.uid;
  let deletedDocsCount = 0;

  // 1. Delete user-owned Firestore documents before deleting Firebase Auth identity.
  const directDocRefs = [
    doc(db, 'publicBakeries', uid),
    doc(db, 'weeklySnapshots', `${getCurrentIsoWeekId()}_${uid}`),
    doc(db, 'bakeoffEntries', `${ACTIVE_BAKEOFF_SEASON.id}_${uid}`),
    doc(db, 'userPrivacyProfiles', uid),
  ];

  for (const ref of directDocRefs) {
    try {
      await deleteDoc(ref);
      deletedDocsCount += 1;
    } catch {
      // Document may not exist or already be deleted.
    }
  }

  // 2. Delete user's pending community quotes and associated duplicate fingerprints.
  try {
    const pendingQuery = query(
      collection(db, 'communityQuotes'),
      where('authorUid', '==', uid),
      where('status', '==', 'pending'),
      limit(25),
    );
    const snap = await getDocs(pendingQuery);
    if (!snap.empty) {
      const batch = writeBatch(db);
      for (const quoteDoc of snap.docs) {
        const data = quoteDoc.data();
        batch.delete(quoteDoc.ref);
        if (typeof data.normalizedHash === 'string' && data.normalizedHash) {
          batch.delete(doc(db, 'quoteFingerprints', data.normalizedHash));
        }
        deletedDocsCount += 1;
      }
      await batch.commit();
    }
  } catch {
    // Continue deletion even if pending query fails.
  }

  // 3. Delete Firebase Auth account (may require recent login per Firebase security rules).
  try {
    await deleteUser(user);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as {code?: unknown}).code)
        : '';
    if (code === 'auth/requires-recent-login') {
      return {
        ok: false,
        requiresReauth: true,
        deletedDocsCount,
        message:
          'Cloud profile data was removed, but Firebase requires a fresh sign-in to permanently delete your authentication record. Sign out, sign back in, and click Delete Account again.',
      };
    }
    await signOutUser().catch(() => {});
    return {
      ok: false,
      deletedDocsCount,
      message:
        'Cloud profile documents were removed and you were signed out, but account deletion could not finish right now. Please try again.',
    };
  }

  if (options.alsoClearLocalSave) {
    clearLocalDataExceptAgeLock();
  }

  return {
    ok: true,
    deletedDocsCount,
    message:
      'Your cloud account, public bakery profile, seasonal entries, and privacy record have been permanently deleted.',
  };
}
