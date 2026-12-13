import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import {
  getAuraSummary,
  getReputationSummary,
  getTotalBurntCookies,
  type GameState,
} from '../core';
import {
  getCurrentIsoWeekId,
  type BakeryLogoId,
  type BakeryStampId,
  type BakeryThemeId,
} from '../data';
import {
  CommunityActionError,
  type CommunityQuoteRecord,
} from './communityQuoteService';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebaseClient';

export type BakeryStampCounts = Record<BakeryStampId, number>;

export interface PublicBakeryProfileRecord {
  uid: string;
  bakeryName: string;
  logoId: BakeryLogoId;
  themeId: BakeryThemeId;
  equippedTitle: string;
  auraScore: number;
  auraRank: string;
  reputationStars: number;
  lifetimeCookies: number;
  lifetimeBurntCookies: number;
  factoriesOwned: number;
  stampCounts: BakeryStampCounts;
  updatedAtMs: number;
}

export interface WeeklySnapshotRecord {
  id: string;
  weekId: string;
  uid: string;
  bakeryName: string;
  equippedTitle: string;
  weeklyAura: number;
  weeklyBurntCookies: number;
  updatedAtMs: number;
}

export interface WeeklyCommunityAwardsSummary {
  weekId: string;
  biggestAuraWinner: WeeklySnapshotRecord | null;
  biggestLWinner: WeeklySnapshotRecord | null;
  ceoOfYappingWinner: {
    authorName: string;
    quoteText: string;
    upvotes: number;
  } | null;
}

const ZERO_STAMPS: BakeryStampCounts = {
  let_him_bake: 0,
  immaculate_aura: 0,
  health_inspector: 0,
  solid_six_seven: 0,
  certified_menace: 0,
};

function timestampToMs(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as {toMillis: unknown}).toMillis === 'function'
  ) {
    return (value as {toMillis: () => number}).toMillis();
  }
  return Date.now();
}

function sanitizeSafeLabel(raw: string, fallback: string, maxLen: number): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9 _\-'.!]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
  return cleaned.length >= 2 ? cleaned : fallback;
}

function sanitizeOptionalTitle(raw: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/[^a-zA-Z0-9 _\-'.!]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 32);
}

function mapPublicBakeryDoc(
  uid: string,
  data: DocumentData,
): PublicBakeryProfileRecord {
  const rawStamps = (data.stampCounts ?? {}) as Partial<BakeryStampCounts>;
  return {
    uid,
    bakeryName: String(data.bakeryName ?? 'Cookie HQ'),
    logoId: (data.logoId as BakeryLogoId) ?? 'golden_cookie',
    themeId: (data.themeId as BakeryThemeId) ?? 'strawberry_glaze',
    equippedTitle: String(data.equippedTitle ?? ''),
    auraScore: typeof data.auraScore === 'number' ? Math.round(data.auraScore) : 0,
    auraRank: String(data.auraRank ?? 'NPC Energy'),
    reputationStars:
      typeof data.reputationStars === 'number' ? data.reputationStars : 1,
    lifetimeCookies:
      typeof data.lifetimeCookies === 'number' ? data.lifetimeCookies : 0,
    lifetimeBurntCookies:
      typeof data.lifetimeBurntCookies === 'number'
        ? data.lifetimeBurntCookies
        : 0,
    factoriesOwned:
      typeof data.factoriesOwned === 'number' ? data.factoriesOwned : 0,
    stampCounts: {
      let_him_bake: Number(rawStamps.let_him_bake ?? 0) || 0,
      immaculate_aura: Number(rawStamps.immaculate_aura ?? 0) || 0,
      health_inspector: Number(rawStamps.health_inspector ?? 0) || 0,
      solid_six_seven: Number(rawStamps.solid_six_seven ?? 0) || 0,
      certified_menace: Number(rawStamps.certified_menace ?? 0) || 0,
    },
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

function mapWeeklySnapshotDoc(
  id: string,
  data: DocumentData,
): WeeklySnapshotRecord {
  return {
    id,
    weekId: String(data.weekId ?? ''),
    uid: String(data.uid ?? ''),
    bakeryName: String(data.bakeryName ?? 'Cookie HQ'),
    equippedTitle: String(data.equippedTitle ?? ''),
    weeklyAura:
      typeof data.weeklyAura === 'number' ? Math.round(data.weeklyAura) : 0,
    weeklyBurntCookies:
      typeof data.weeklyBurntCookies === 'number' ? data.weeklyBurntCookies : 0,
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

function isPermissionDeniedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as {code: unknown}).code) : '';
  const msg = error instanceof Error ? error.message : String(error);
  return (
    code === 'permission-denied' ||
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('PERMISSION_DENIED')
  );
}

export async function fetchPublicBakeries(
  maxCount = 40,
): Promise<PublicBakeryProfileRecord[]> {
  try {
    const q = query(collection(db, 'publicBakeries'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapPublicBakeryDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'publicBakeries');
  }
}

export async function fetchWeeklySnapshots(
  weekId = getCurrentIsoWeekId(),
  maxCount = 40,
): Promise<WeeklySnapshotRecord[]> {
  try {
    const q = query(
      collection(db, 'weeklySnapshots'),
      where('weekId', '==', weekId),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapWeeklySnapshotDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'weeklySnapshots');
  }
}

export async function fetchMyBakeryStamps(
  uid: string,
): Promise<Record<string, BakeryStampId>> {
  try {
    const q = query(
      collection(db, 'bakeryStamps'),
      where('voterUid', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    const result: Record<string, BakeryStampId> = {};
    for (const d of snap.docs) {
      const data = d.data();
      if (
        typeof data.targetUid === 'string' &&
        typeof data.stampId === 'string'
      ) {
        result[data.targetUid] = data.stampId as BakeryStampId;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export async function publishOrSyncPublicBakery(
  state: GameState,
): Promise<PublicBakeryProfileRecord> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new CommunityActionError(
      'Sign in with a verified Google account to publish your Bakery Card.',
    );
  }

  const aura = getAuraSummary(state);
  const rep = getReputationSummary(state);
  const totalBurnt = getTotalBurntCookies(state);
  const bakeryName = sanitizeSafeLabel(
    state.empire.brand.name,
    'Cookie HQ',
    28,
  );
  const equippedTitle = sanitizeOptionalTitle(aura.equippedTitle);
  const auraRank = sanitizeSafeLabel(aura.rank.label, 'NPC Energy', 32);
  const factoriesOwned = Math.min(
    10,
    Object.keys(state.empire.factoriesById).length,
  );
  const lifetimeCookies = Math.max(
    0,
    Math.min(1_000_000_000_000_000, Math.floor(state.lifetimeCookiesBaked)),
  );
  const lifetimeBurntCookies = Math.max(0, Math.min(1_000_000_000_000_000, totalBurnt));
  const auraScore = Math.max(-1_000_000, Math.min(1_000_000, Math.round(aura.score)));

  const profileRef = doc(db, 'publicBakeries', user.uid);
  let existingSnap;
  try {
    existingSnap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      `publicBakeries/${user.uid}`,
    );
  }

  const sharedFields = {
    bakeryName,
    logoId: state.empire.brand.logoId,
    themeId: state.empire.brand.themeId,
    equippedTitle,
    auraScore,
    auraRank,
    reputationStars: Math.max(1, Math.min(5, rep.stars)),
    lifetimeCookies,
    lifetimeBurntCookies,
    factoriesOwned,
    updatedAt: serverTimestamp(),
  };

  let stampCounts: BakeryStampCounts = {...ZERO_STAMPS};
  try {
    if (existingSnap.exists()) {
      stampCounts = mapPublicBakeryDoc(user.uid, existingSnap.data()).stampCounts;
      await updateDoc(profileRef, sharedFields);
    } else {
      await setDoc(profileRef, {
        uid: user.uid,
        ...sharedFields,
        stampCounts: {...ZERO_STAMPS},
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      `publicBakeries/${user.uid}`,
    );
  }

  // Also sync opt-in weekly snapshot for current ISO week
  const weekId = getCurrentIsoWeekId();
  const weeklyAura = Math.max(
    -1_000_000,
    Math.min(
      1_000_000,
      Math.round(
        state.culture.weeklyBaseline.weekId === weekId
          ? auraScore - state.culture.weeklyBaseline.startAura
          : auraScore,
      ),
    ),
  );
  const weeklyBurntCookies = Math.max(
    0,
    Math.min(
      1e18,
      state.culture.weeklyBaseline.weekId === weekId
        ? Math.max(0, totalBurnt - state.culture.weeklyBaseline.startBurntCookies)
        : totalBurnt,
    ),
  );

  const snapshotId = `${weekId}_${user.uid}`;
  const snapshotRef = doc(db, 'weeklySnapshots', snapshotId);
  try {
    const snapExisting = await getDoc(snapshotRef);
    if (snapExisting.exists()) {
      await updateDoc(snapshotRef, {
        bakeryName,
        equippedTitle,
        weeklyAura,
        weeklyBurntCookies,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(snapshotRef, {
        weekId,
        uid: user.uid,
        bakeryName,
        equippedTitle,
        weeklyAura,
        weeklyBurntCookies,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Weekly snapshot sync is non-blocking if transient error occurs.
  }

  return {
    uid: user.uid,
    bakeryName,
    logoId: state.empire.brand.logoId,
    themeId: state.empire.brand.themeId,
    equippedTitle,
    auraScore,
    auraRank,
    reputationStars: Math.max(1, Math.min(5, rep.stars)),
    lifetimeCookies,
    lifetimeBurntCookies,
    factoriesOwned,
    stampCounts,
    updatedAtMs: Date.now(),
  };
}

export async function unpublishPublicBakery(): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new CommunityActionError('Sign in to manage your public Bakery Card.');
  }

  const weekId = getCurrentIsoWeekId();
  try {
    await deleteDoc(doc(db, 'publicBakeries', user.uid));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `publicBakeries/${user.uid}`,
    );
  }
  try {
    await deleteDoc(doc(db, 'weeklySnapshots', `${weekId}_${user.uid}`));
  } catch {
    // Snapshot may not exist; ignore safely.
  }
}

export async function stampPublicBakery(
  targetUid: string,
  stampId: BakeryStampId,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new CommunityActionError(
      'Sign in with a verified Google account to stamp other bakeries.',
    );
  }
  if (targetUid === user.uid) {
    throw new CommunityActionError("You can't stamp your own bakery!");
  }

  const docId = `${targetUid}_${user.uid}`;
  const stampRef = doc(db, 'bakeryStamps', docId);
  const bakeryRef = doc(db, 'publicBakeries', targetUid);

  const batch = writeBatch(db);
  batch.set(stampRef, {
    targetUid,
    voterUid: user.uid,
    stampId,
    createdAt: serverTimestamp(),
  });
  batch.update(bakeryRef, {
    [`stampCounts.${stampId}`]: increment(1),
  });

  try {
    await batch.commit();
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      throw new CommunityActionError(
        "You've already stamped this bakery (or it was unpublished).",
      );
    }
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `bakeryStamps/${docId}`,
    );
  }
}

export function computeWeeklyAwards(
  snapshots: readonly WeeklySnapshotRecord[],
  approvedQuotes: readonly CommunityQuoteRecord[],
  weekId = getCurrentIsoWeekId(),
): WeeklyCommunityAwardsSummary {
  let biggestAuraWinner: WeeklySnapshotRecord | null = null;
  let biggestLWinner: WeeklySnapshotRecord | null = null;

  for (const snap of snapshots) {
    if (
      !biggestAuraWinner ||
      snap.weeklyAura > biggestAuraWinner.weeklyAura
    ) {
      biggestAuraWinner = snap;
    }
    if (
      snap.weeklyBurntCookies > 0 &&
      (!biggestLWinner ||
        snap.weeklyBurntCookies > biggestLWinner.weeklyBurntCookies)
    ) {
      biggestLWinner = snap;
    }
  }

  let topQuote: CommunityQuoteRecord | null = null;
  for (const q of approvedQuotes) {
    if (
      q.upvoteCount > 0 &&
      (!topQuote || q.upvoteCount > topQuote.upvoteCount)
    ) {
      topQuote = q;
    }
  }

  return {
    weekId,
    biggestAuraWinner,
    biggestLWinner,
    ceoOfYappingWinner: topQuote
      ? {
          authorName: topQuote.publicAuthorName,
          quoteText: topQuote.text,
          upvotes: topQuote.upvoteCount,
        }
      : null,
  };
}
