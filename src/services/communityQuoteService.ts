import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebaseClient';
import {
  hashNormalizedQuote,
  normalizeQuoteText,
  QUOTE_COOLDOWN_SECONDS,
  QUOTE_DAILY_LIMIT,
  validateQuoteSubmission,
  validateReportDetails,
  type QuoteAttributionMode,
  type QuoteReportReason,
} from './quoteValidation';

export type QuoteStatus = 'pending' | 'approved' | 'rejected' | 'removed';

export interface CommunityQuoteRecord {
  id: string;
  text: string;
  normalizedHash: string;
  authorUid: string;
  attributionMode: QuoteAttributionMode;
  publicAuthorName: string;
  status: QuoteStatus;
  reportCount: number;
  upvoteCount: number;
  featured: boolean;
  featuredAtMs?: number;
  createdAtMs: number;
  reviewedAtMs?: number;
  reviewedByUid?: string;
  rejectionReason?: string;
}

export interface QuoteReportRecord {
  id: string;
  quoteId: string;
  reporterUid: string;
  reason: QuoteReportReason;
  details?: string;
  status: 'open' | 'resolved';
  createdAtMs: number;
  resolvedAtMs?: number;
  resolvedByUid?: string;
}

export class CommunityActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CommunityActionError';
  }
}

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

function mapQuoteDoc(id: string, data: DocumentData): CommunityQuoteRecord {
  return {
    id,
    text: String(data.text ?? ''),
    normalizedHash: String(data.normalizedHash ?? ''),
    authorUid: String(data.authorUid ?? ''),
    attributionMode:
      data.attributionMode === 'anonymous' ? 'anonymous' : 'display_name',
    publicAuthorName: String(data.publicAuthorName ?? 'Anonymous Baker'),
    status: (data.status as QuoteStatus) ?? 'pending',
    reportCount: typeof data.reportCount === 'number' ? data.reportCount : 0,
    upvoteCount: typeof data.upvoteCount === 'number' ? data.upvoteCount : 0,
    featured: Boolean(data.featured),
    featuredAtMs: data.featuredAt ? timestampToMs(data.featuredAt) : undefined,
    createdAtMs: timestampToMs(data.createdAt),
    reviewedAtMs: data.reviewedAt ? timestampToMs(data.reviewedAt) : undefined,
    reviewedByUid:
      typeof data.reviewedByUid === 'string' ? data.reviewedByUid : undefined,
    rejectionReason:
      typeof data.rejectionReason === 'string'
        ? data.rejectionReason
        : undefined,
  };
}

function mapReportDoc(id: string, data: DocumentData): QuoteReportRecord {
  return {
    id,
    quoteId: String(data.quoteId ?? ''),
    reporterUid: String(data.reporterUid ?? ''),
    reason: (data.reason as QuoteReportReason) ?? 'inappropriate',
    details: typeof data.details === 'string' ? data.details : undefined,
    status: data.status === 'resolved' ? 'resolved' : 'open',
    createdAtMs: timestampToMs(data.createdAt),
    resolvedAtMs: data.resolvedAt ? timestampToMs(data.resolvedAt) : undefined,
    resolvedByUid:
      typeof data.resolvedByUid === 'string' ? data.resolvedByUid : undefined,
  };
}

function createQuoteId(): string {
  const rand = Math.random().toString(16).slice(2, 10);
  return `q_${Date.now()}_${rand}`;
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

export async function fetchApprovedQuotes(
  maxCount = 30,
): Promise<CommunityQuoteRecord[]> {
  try {
    const q = query(
      collection(db, 'communityQuotes'),
      where('status', '==', 'approved'),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapQuoteDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'communityQuotes');
  }
}

export async function fetchMyQuotes(
  uid: string,
  maxCount = 20,
): Promise<CommunityQuoteRecord[]> {
  try {
    const q = query(
      collection(db, 'communityQuotes'),
      where('authorUid', '==', uid),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapQuoteDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'communityQuotes');
  }
}

export interface SubmitQuoteParams {
  text: string;
  attributionMode: QuoteAttributionMode;
  displayName: string;
  isAdmin: boolean;
}

export async function submitCommunityQuote(
  params: SubmitQuoteParams,
): Promise<CommunityQuoteRecord> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new CommunityActionError(
      'Sign in with a verified Google account to submit quotes.',
    );
  }

  const validation = validateQuoteSubmission(
    params.text,
    params.attributionMode,
    params.displayName,
  );
  if (!validation.ok) {
    throw new CommunityActionError(validation.error);
  }

  const {text, attributionMode, publicAuthorName} = validation.data;
  const normalizedHash = await hashNormalizedQuote(text);

  const limitRef = doc(db, 'submissionLimits', user.uid);
  let limitSnap;
  try {
    limitSnap = await getDoc(limitRef);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      `submissionLimits/${user.uid}`,
    );
  }

  const nowMs = Date.now();
  const limitExists = limitSnap.exists();
  let isNewWindow = true;
  let existingDailyCount = 0;
  let existingWindowStartedAt: unknown = null;

  if (limitSnap.exists()) {
    const data = limitSnap.data();
    const lastMs = timestampToMs(data.lastSubmittedAt);
    const windowMs = timestampToMs(data.windowStartedAt);
    existingWindowStartedAt = data.windowStartedAt;
    existingDailyCount =
      typeof data.dailyCount === 'number' ? data.dailyCount : 1;

    const secondsSinceLast = (nowMs - lastMs) / 1000;
    const windowElapsedMs = nowMs - windowMs;
    isNewWindow = windowElapsedMs >= 86400 * 1000;

    if (!params.isAdmin) {
      if (secondsSinceLast < QUOTE_COOLDOWN_SECONDS) {
        const waitSec = Math.max(
          1,
          Math.ceil(QUOTE_COOLDOWN_SECONDS - secondsSinceLast),
        );
        throw new CommunityActionError(
          `Slow down chef — wait ${waitSec}s before submitting another quote.`,
        );
      }
      if (!isNewWindow && existingDailyCount >= QUOTE_DAILY_LIMIT) {
        throw new CommunityActionError(
          `You've reached the daily limit of ${QUOTE_DAILY_LIMIT} quote submissions. Try again tomorrow!`,
        );
      }
    }
  }

  const quoteId = createQuoteId();
  const quoteRef = doc(db, 'communityQuotes', quoteId);
  const fingerprintRef = doc(db, 'quoteFingerprints', normalizedHash);

  const batch = writeBatch(db);
  batch.set(quoteRef, {
    text,
    normalizedHash,
    authorUid: user.uid,
    attributionMode,
    publicAuthorName,
    status: 'pending',
    reportCount: 0,
    upvoteCount: 0,
    createdAt: serverTimestamp(),
  });

  batch.set(fingerprintRef, {
    quoteId,
    authorUid: user.uid,
    createdAt: serverTimestamp(),
  });

  if (!limitExists) {
    batch.set(limitRef, {
      userId: user.uid,
      lastSubmittedAt: serverTimestamp(),
      windowStartedAt: serverTimestamp(),
      dailyCount: 1,
    });
  } else if (isNewWindow) {
    batch.update(limitRef, {
      lastSubmittedAt: serverTimestamp(),
      windowStartedAt: serverTimestamp(),
      dailyCount: 1,
    });
  } else {
    const nextCount = params.isAdmin
      ? Math.min(QUOTE_DAILY_LIMIT, existingDailyCount + 1)
      : existingDailyCount + 1;
    batch.update(limitRef, {
      lastSubmittedAt: serverTimestamp(),
      windowStartedAt: existingWindowStartedAt,
      dailyCount: nextCount,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      throw new CommunityActionError(
        'This quote was already submitted (or your cooldown is still active). Try a fresh one!',
      );
    }
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `communityQuotes/${quoteId}`,
    );
  }

  return {
    id: quoteId,
    text,
    normalizedHash,
    authorUid: user.uid,
    attributionMode,
    publicAuthorName,
    status: 'pending',
    reportCount: 0,
    upvoteCount: 0,
    featured: false,
    createdAtMs: nowMs,
  };
}

export async function deleteMyPendingQuote(
  quote: CommunityQuoteRecord,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new CommunityActionError('Sign in to manage your submissions.');
  }
  if (quote.authorUid !== user.uid || quote.status !== 'pending') {
    throw new CommunityActionError(
      'Only your own pending quotes can be deleted.',
    );
  }

  const batch = writeBatch(db);
  batch.delete(doc(db, 'communityQuotes', quote.id));
  if (quote.normalizedHash) {
    batch.delete(doc(db, 'quoteFingerprints', quote.normalizedHash));
  }

  try {
    await batch.commit();
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      throw new CommunityActionError(
        'Could not delete this submission — it may have already been reviewed.',
      );
    }
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `communityQuotes/${quote.id}`,
    );
  }
}

export async function reportApprovedQuote(
  quoteId: string,
  reason: QuoteReportReason,
  rawDetails?: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new CommunityActionError(
      'Sign in with Google to report inappropriate quotes.',
    );
  }

  const detailsCheck = validateReportDetails(rawDetails);
  if (!detailsCheck.ok) {
    throw new CommunityActionError(detailsCheck.error ?? 'Invalid note.');
  }

  const reportId = `${quoteId}_${user.uid}`;
  const reportRef = doc(db, 'quoteReports', reportId);
  const quoteRef = doc(db, 'communityQuotes', quoteId);

  const reportPayload: Record<string, unknown> = {
    quoteId,
    reporterUid: user.uid,
    reason,
    status: 'open',
    createdAt: serverTimestamp(),
  };
  if (detailsCheck.details) {
    reportPayload.details = detailsCheck.details;
  }

  const batch = writeBatch(db);
  batch.set(reportRef, reportPayload);
  batch.update(quoteRef, {
    reportCount: increment(1),
  });

  try {
    await batch.commit();
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      throw new CommunityActionError(
        "You've already reported this quote, or it was already removed.",
      );
    }
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `quoteReports/${reportId}`,
    );
  }
}

export async function fetchModerationQuotes(
  maxCount = 50,
): Promise<CommunityQuoteRecord[]> {
  try {
    const q = query(collection(db, 'communityQuotes'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapQuoteDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'communityQuotes');
  }
}

export async function fetchOpenReports(
  maxCount = 50,
): Promise<QuoteReportRecord[]> {
  try {
    const q = query(
      collection(db, 'quoteReports'),
      where('status', '==', 'open'),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapReportDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'quoteReports');
  }
}

export async function moderateQuoteStatus(
  quoteId: string,
  nextStatus: QuoteStatus,
  options?: {rejectionReason?: string; clearReports?: boolean},
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new CommunityActionError('Admin sign-in required.');
  }

  const updatePayload: Record<string, unknown> = {
    status: nextStatus,
    reviewedAt: serverTimestamp(),
    reviewedByUid: user.uid,
  };

  if (options?.rejectionReason !== undefined) {
    const cleaned = normalizeQuoteText(options.rejectionReason)
      .replace(/[<>]/g, '')
      .slice(0, 120);
    if (cleaned) {
      updatePayload.rejectionReason = cleaned;
    }
  }

  if (options?.clearReports) {
    updatePayload.reportCount = 0;
  }

  try {
    await updateDoc(doc(db, 'communityQuotes', quoteId), updatePayload);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `communityQuotes/${quoteId}`,
    );
  }
}

export async function resolveQuoteReports(
  reportIds: string[],
  quoteId?: string,
  clearReportCount = false,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new CommunityActionError('Admin sign-in required.');
  }

  const batch = writeBatch(db);
  for (const reportId of reportIds) {
    batch.update(doc(db, 'quoteReports', reportId), {
      status: 'resolved',
      resolvedAt: serverTimestamp(),
      resolvedByUid: user.uid,
    });
  }
  if (quoteId && clearReportCount) {
    batch.update(doc(db, 'communityQuotes', quoteId), {
      reportCount: 0,
      reviewedAt: serverTimestamp(),
      reviewedByUid: user.uid,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'quoteReports');
  }
}

export async function fetchMyQuoteVoteIds(uid: string): Promise<Set<string>> {
  try {
    const q = query(
      collection(db, 'quoteVotes'),
      where('voterUid', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    const set = new Set<string>();
    for (const d of snap.docs) {
      const qid = d.data().quoteId;
      if (typeof qid === 'string') set.add(qid);
    }
    return set;
  } catch {
    return new Set<string>();
  }
}

export async function upvoteApprovedQuote(quoteId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new CommunityActionError(
      'Sign in with a verified Google account to upvote quotes.',
    );
  }

  const voteId = `${quoteId}_${user.uid}`;
  const voteRef = doc(db, 'quoteVotes', voteId);
  const quoteRef = doc(db, 'communityQuotes', quoteId);

  const batch = writeBatch(db);
  batch.set(voteRef, {
    quoteId,
    voterUid: user.uid,
    createdAt: serverTimestamp(),
  });
  batch.update(quoteRef, {
    upvoteCount: increment(1),
  });

  try {
    await batch.commit();
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      throw new CommunityActionError(
        "You've already upvoted this quote (or it's no longer active).",
      );
    }
    handleFirestoreError(error, OperationType.CREATE, `quoteVotes/${voteId}`);
  }
}

export async function setQuoteFeatured(
  quoteId: string,
  featured: boolean,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new CommunityActionError('Admin sign-in required.');
  }

  const payload: Record<string, unknown> = {
    featured,
    reviewedAt: serverTimestamp(),
    reviewedByUid: user.uid,
  };
  if (featured) {
    payload.featuredAt = serverTimestamp();
  }

  try {
    await updateDoc(doc(db, 'communityQuotes', quoteId), payload);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `communityQuotes/${quoteId}`,
    );
  }
}
