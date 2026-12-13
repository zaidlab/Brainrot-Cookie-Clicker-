import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import type {GameState} from '../core';
import {
  ACTIVE_BAKEOFF_SEASON,
  BAKEOFF_BRACKETS,
  getAscensionBracket,
  type BakeoffBracketId,
  type BakeryLogoId,
} from '../data';
import {CommunityActionError} from './communityQuoteService';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebaseClient';
import {sanitizeDisplayNameSuggestion} from './quoteValidation';

export interface BakeoffSeasonSnapshot {
  seasonId: string;
  title: string;
  globalTargetCookies: number;
  globalCookiesTotal: number;
  participantsCount: number;
  updatedAtMs: number;
}

export interface BakeoffEntryRecord {
  id: string;
  seasonId: string;
  uid: string;
  bakeryName: string;
  logoId: BakeryLogoId;
  bracket: BakeoffBracketId;
  score: number;
  goldenCount: number;
  lastSubmitAtMs: number;
  updatedAtMs: number;
}

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  return Date.now();
}

function mapSeasonDoc(data: DocumentData): BakeoffSeasonSnapshot {
  return {
    seasonId: String(data.seasonId ?? ACTIVE_BAKEOFF_SEASON.id),
    title: String(data.title ?? ACTIVE_BAKEOFF_SEASON.title),
    globalTargetCookies: Number(
      data.globalTargetCookies ?? ACTIVE_BAKEOFF_SEASON.globalTargetCookies,
    ),
    globalCookiesTotal: Number(data.globalCookiesTotal ?? 0),
    participantsCount: Number(data.participantsCount ?? 0),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapEntryDoc(id: string, data: DocumentData): BakeoffEntryRecord {
  return {
    id,
    seasonId: String(data.seasonId ?? ACTIVE_BAKEOFF_SEASON.id),
    uid: String(data.uid ?? ''),
    bakeryName: String(data.bakeryName ?? 'Neighborhood Bakery'),
    logoId: (data.logoId as BakeryLogoId) ?? 'golden_cookie',
    bracket: (data.bracket as BakeoffBracketId) ?? 'fresh',
    score: Number(data.score ?? 0),
    goldenCount: Number(data.goldenCount ?? 0),
    lastSubmitAtMs: toMillis(data.lastSubmitAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function fetchBakeoffSeasonSnapshot(
  seasonId = ACTIVE_BAKEOFF_SEASON.id,
): Promise<BakeoffSeasonSnapshot> {
  const path = `bakeoffSeasons/${seasonId}`;
  try {
    const snap = await getDoc(doc(db, 'bakeoffSeasons', seasonId));
    if (!snap.exists()) {
      return {
        seasonId,
        title: ACTIVE_BAKEOFF_SEASON.title,
        globalTargetCookies: ACTIVE_BAKEOFF_SEASON.globalTargetCookies,
        globalCookiesTotal: 0,
        participantsCount: 0,
        updatedAtMs: Date.now(),
      };
    }
    return mapSeasonDoc(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchBakeoffBracketLeaderboard(
  bracket: BakeoffBracketId,
  seasonId = ACTIVE_BAKEOFF_SEASON.id,
): Promise<BakeoffEntryRecord[]> {
  const path = 'bakeoffEntries';
  try {
    const q = query(
      collection(db, 'bakeoffEntries'),
      where('seasonId', '==', seasonId),
      where('bracket', '==', bracket),
      orderBy('score', 'desc'),
      limit(25),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapEntryDoc(d.id, d.data()));
  } catch (error) {
    // Fallback client-side sort if composite index is still building
    try {
      const qFallback = query(
        collection(db, 'bakeoffEntries'),
        where('seasonId', '==', seasonId),
        limit(60),
      );
      const snap = await getDocs(qFallback);
      return snap.docs
        .map((d) => mapEntryDoc(d.id, d.data()))
        .filter((e) => e.bracket === bracket)
        .sort((a, b) => b.score - a.score)
        .slice(0, 25);
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function fetchMyBakeoffEntry(
  uid: string,
  seasonId = ACTIVE_BAKEOFF_SEASON.id,
): Promise<BakeoffEntryRecord | null> {
  const entryId = `${seasonId}_${uid}`;
  const path = `bakeoffEntries/${entryId}`;
  try {
    const snap = await getDoc(doc(db, 'bakeoffEntries', entryId));
    if (!snap.exists()) return null;
    return mapEntryDoc(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncBakeoffContribution(
  state: GameState,
  seasonId = ACTIVE_BAKEOFF_SEASON.id,
): Promise<{
  cookiesSynced: number;
  goldensSynced: number;
  totalScore: number;
}> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new CommunityActionError(
      'Sign in with a verified Google account to sync your Bakeoff contribution.',
    );
  }

  const bracket = getAscensionBracket(state.prestige.ascensions);
  const maxDelta = BAKEOFF_BRACKETS[bracket].maxSyncDeltaPerSubmit;
  const rawDelta = Math.floor(Math.max(0, state.bakeoff.seasonCookiesDelta));
  const rawGoldens = Math.floor(Math.max(0, state.bakeoff.seasonGoldensDelta));
  const cookiesToSync = Math.min(rawDelta, maxDelta);
  const goldensToSync = Math.min(rawGoldens, 500);

  if (cookiesToSync <= 0 && goldensToSync <= 0) {
    throw new CommunityActionError(
      'Bake a few cookies while opted in before syncing your contribution.',
    );
  }

  const entryId = `${seasonId}_${user.uid}`;
  const entryRef = doc(db, 'bakeoffEntries', entryId);
  const seasonRef = doc(db, 'bakeoffSeasons', seasonId);

  const rawBakeryName = state.empire.hqUnlocked
    ? state.empire.brand.name
    : user.displayName ?? 'Neighborhood Bakery';
  const safeBakeryName = sanitizeDisplayNameSuggestion(rawBakeryName).slice(
    0,
    28,
  );
  const bakeryName =
    safeBakeryName.length >= 2 ? safeBakeryName : 'Neighborhood Bakery';

  try {
    const [entrySnap, seasonSnap] = await Promise.all([
      getDoc(entryRef),
      getDoc(seasonRef),
    ]);

    const existingScore = entrySnap.exists()
      ? Math.floor(Number(entrySnap.data().score ?? 0))
      : 0;
    const existingGoldens = entrySnap.exists()
      ? Math.floor(Number(entrySnap.data().goldenCount ?? 0))
      : 0;

    if (entrySnap.exists()) {
      const lastMs = toMillis(entrySnap.data().lastSubmitAt);
      const elapsedSec = (Date.now() - lastMs) / 1000;
      if (elapsedSec < 20) {
        const waitSec = Math.ceil(20 - elapsedSec);
        throw new CommunityActionError(
          `Bakeoff scoreboard cooling down—try syncing again in ${waitSec}s.`,
        );
      }
    }

    const nextScore = existingScore + cookiesToSync;
    const nextGoldens = existingGoldens + goldensToSync;

    const batch = writeBatch(db);

    batch.set(entryRef, {
      seasonId,
      uid: user.uid,
      bakeryName,
      logoId: state.empire.brand.logoId,
      bracket,
      score: nextScore,
      goldenCount: nextGoldens,
      lastSubmitAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (seasonSnap.exists()) {
      const prevTotal = Math.floor(
        Number(seasonSnap.data().globalCookiesTotal ?? 0),
      );
      const prevParticipants = Math.floor(
        Number(seasonSnap.data().participantsCount ?? 0),
      );
      batch.update(seasonRef, {
        globalCookiesTotal: prevTotal + cookiesToSync,
        participantsCount: entrySnap.exists()
          ? prevParticipants
          : prevParticipants + 1,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(seasonRef, {
        seasonId,
        title: ACTIVE_BAKEOFF_SEASON.title,
        globalTargetCookies: ACTIVE_BAKEOFF_SEASON.globalTargetCookies,
        globalCookiesTotal: cookiesToSync,
        participantsCount: 1,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return {
      cookiesSynced: cookiesToSync,
      goldensSynced: goldensToSync,
      totalScore: nextScore,
    };
  } catch (error) {
    if (error instanceof CommunityActionError) throw error;
    handleFirestoreError(error, OperationType.WRITE, `bakeoffEntries/${entryId}`);
  }
}
