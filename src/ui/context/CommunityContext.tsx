import {onAuthStateChanged, type User} from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {getGameKernel, type GameState} from '../../core';
import {getCurrentIsoWeekId, type BakeryStampId} from '../../data';
import {
  computeWeeklyAwards,
  fetchMyBakeryStamps,
  fetchPublicBakeries,
  fetchWeeklySnapshots,
  publishOrSyncPublicBakery,
  stampPublicBakery,
  unpublishPublicBakery,
  type PublicBakeryProfileRecord,
  type WeeklyCommunityAwardsSummary,
  type WeeklySnapshotRecord,
} from '../../services/communityCultureService';
import {
  CommunityActionError,
  deleteMyPendingQuote,
  fetchApprovedQuotes,
  fetchMyQuotes,
  fetchMyQuoteVoteIds,
  reportApprovedQuote,
  setQuoteFeatured,
  submitCommunityQuote,
  upvoteApprovedQuote,
  type CommunityQuoteRecord,
} from '../../services/communityQuoteService';
import {
  auth,
  checkIsAdmin,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from '../../services/firebaseClient';
import {
  deleteAccountAndCloudData,
  getPrivacyState,
  isOnlineEligible,
  syncPrivacyProfileToFirestore,
  type AccountDeletionResult,
} from '../../services/privacyService';
import type {
  QuoteAttributionMode,
  QuoteReportReason,
} from '../../services/quoteValidation';
import {usePrivacyState} from '../hooks/usePrivacyState';

export interface CommunityContextValue {
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  approvedQuotes: CommunityQuoteRecord[];
  featuredQuote: CommunityQuoteRecord | null;
  myQuotes: CommunityQuoteRecord[];
  loadingApproved: boolean;
  loadingMine: boolean;
  reportedQuoteIds: ReadonlySet<string>;
  votedQuoteIds: ReadonlySet<string>;
  publicBakeries: PublicBakeryProfileRecord[];
  myPublicProfile: PublicBakeryProfileRecord | null;
  weeklySnapshots: WeeklySnapshotRecord[];
  weeklyAwards: WeeklyCommunityAwardsSummary;
  myStampsByTargetUid: Readonly<Record<string, BakeryStampId>>;
  loadingBoard: boolean;
  signIn: () => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshApproved: () => Promise<void>;
  refreshMine: () => Promise<void>;
  refreshCommunityBoard: () => Promise<void>;
  submitQuote: (params: {
    text: string;
    attributionMode: QuoteAttributionMode;
    displayName: string;
  }) => Promise<CommunityQuoteRecord>;
  deletePendingQuote: (quote: CommunityQuoteRecord) => Promise<void>;
  reportQuote: (
    quoteId: string,
    reason: QuoteReportReason,
    details?: string,
  ) => Promise<void>;
  upvoteQuote: (quoteId: string) => Promise<void>;
  toggleFeaturedQuote: (quoteId: string, featured: boolean) => Promise<void>;
  publishMyBakery: (state: GameState) => Promise<PublicBakeryProfileRecord>;
  unpublishMyBakery: () => Promise<void>;
  stampBakery: (targetUid: string, stampId: BakeryStampId) => Promise<void>;
  deleteAccount: (alsoClearLocalSave: boolean) => Promise<AccountDeletionResult>;
}

const EMPTY_WEEKLY_AWARDS: WeeklyCommunityAwardsSummary = {
  weekId: getCurrentIsoWeekId(),
  biggestAuraWinner: null,
  biggestLWinner: null,
  ceoOfYappingWinner: null,
};

const DEFAULT_CONTEXT: CommunityContextValue = {
  authReady: false,
  user: null,
  isAdmin: false,
  approvedQuotes: [],
  featuredQuote: null,
  myQuotes: [],
  loadingApproved: false,
  loadingMine: false,
  reportedQuoteIds: new Set<string>(),
  votedQuoteIds: new Set<string>(),
  publicBakeries: [],
  myPublicProfile: null,
  weeklySnapshots: [],
  weeklyAwards: EMPTY_WEEKLY_AWARDS,
  myStampsByTargetUid: {},
  loadingBoard: false,
  signIn: async () => false,
  signOut: async () => {},
  refreshApproved: async () => {},
  refreshMine: async () => {},
  refreshCommunityBoard: async () => {},
  submitQuote: async () => {
    throw new CommunityActionError('Community service is unavailable.');
  },
  deletePendingQuote: async () => {},
  reportQuote: async () => {},
  upvoteQuote: async () => {},
  toggleFeaturedQuote: async () => {},
  publishMyBakery: async () => {
    throw new CommunityActionError('Community service is unavailable.');
  },
  unpublishMyBakery: async () => {},
  stampBakery: async () => {},
  deleteAccount: async () => ({
    ok: false,
    deletedDocsCount: 0,
    message: 'Community service is unavailable.',
  }),
};

const CommunityContext = createContext<CommunityContextValue>(DEFAULT_CONTEXT);

export function CommunityProvider({children}: {children: ReactNode}) {
  const privacy = usePrivacyState();
  const onlineAllowed = isOnlineEligible(privacy);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [approvedQuotes, setApprovedQuotes] = useState<CommunityQuoteRecord[]>(
    [],
  );
  const [myQuotes, setMyQuotes] = useState<CommunityQuoteRecord[]>([]);
  const [loadingApproved, setLoadingApproved] = useState(false);
  const [loadingMine, setLoadingMine] = useState(false);
  const [reportedQuoteIds, setReportedQuoteIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [votedQuoteIds, setVotedQuoteIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [publicBakeries, setPublicBakeries] = useState<
    PublicBakeryProfileRecord[]
  >([]);
  const [weeklySnapshots, setWeeklySnapshots] = useState<
    WeeklySnapshotRecord[]
  >([]);
  const [myStampsByTargetUid, setMyStampsByTargetUid] = useState<
    Record<string, BakeryStampId>
  >({});
  const [loadingBoard, setLoadingBoard] = useState(false);

  const refreshApproved = useCallback(async () => {
    if (!isOnlineEligible(getPrivacyState())) return;
    setLoadingApproved(true);
    try {
      const list = await fetchApprovedQuotes(35);
      setApprovedQuotes(list);
    } catch {
      // Keep existing approved quotes intact if offline or unavailable.
    } finally {
      setLoadingApproved(false);
    }
  }, []);

  const refreshCommunityBoard = useCallback(async () => {
    if (!isOnlineEligible(getPrivacyState())) return;
    setLoadingBoard(true);
    try {
      const [bakeries, snapshots] = await Promise.all([
        fetchPublicBakeries(40),
        fetchWeeklySnapshots(getCurrentIsoWeekId(), 40),
      ]);
      setPublicBakeries(bakeries);
      setWeeklySnapshots(snapshots);
    } catch {
      // Keep existing directory intact if offline.
    } finally {
      setLoadingBoard(false);
    }
  }, []);

  const refreshMine = useCallback(async () => {
    if (!isOnlineEligible(getPrivacyState())) return;
    const activeUser = auth.currentUser;
    if (!activeUser || !activeUser.emailVerified) {
      setMyQuotes([]);
      setVotedQuoteIds(new Set());
      setMyStampsByTargetUid({});
      return;
    }
    setLoadingMine(true);
    try {
      const [quotes, votes, stamps] = await Promise.all([
        fetchMyQuotes(activeUser.uid, 20),
        fetchMyQuoteVoteIds(activeUser.uid),
        fetchMyBakeryStamps(activeUser.uid),
      ]);
      setMyQuotes(quotes);
      setVotedQuoteIds(votes);
      setMyStampsByTargetUid(stamps);
      if (quotes.some((q) => q.status === 'approved')) {
        getGameKernel().markCommunityYapper();
      }
    } catch {
      // Keep existing list on transient error.
    } finally {
      setLoadingMine(false);
    }
  }, []);

  useEffect(() => {
    if (!onlineAllowed) return;
    void testFirestoreConnection();
    void refreshApproved();
    void refreshCommunityBoard();
  }, [onlineAllowed, refreshApproved, refreshCommunityBoard]);

  useEffect(() => {
    if (!onlineAllowed) {
      setAuthReady(true);
      setUser(null);
      setIsAdmin(false);
      return;
    }
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser && nextUser.emailVerified) {
        void checkIsAdmin(nextUser).then((admin) => {
          if (active) setIsAdmin(admin);
        });
        void syncPrivacyProfileToFirestore(nextUser.uid);
        void refreshMine();
      } else {
        setIsAdmin(false);
        setMyQuotes([]);
        setVotedQuoteIds(new Set());
        setMyStampsByTargetUid({});
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [onlineAllowed, refreshMine]);

  const signIn = useCallback(async () => {
    if (!isOnlineEligible(getPrivacyState())) {
      return false;
    }
    try {
      const signedInUser = await signInWithGoogle();
      setUser(signedInUser);
      const admin = await checkIsAdmin(signedInUser);
      setIsAdmin(admin);
      if (signedInUser.emailVerified) {
        await syncPrivacyProfileToFirestore(signedInUser.uid);
      }
      await refreshMine();
      return true;
    } catch {
      return false;
    }
  }, [refreshMine]);

  const signOut = useCallback(async () => {
    await signOutUser();
    setUser(null);
    setIsAdmin(false);
    setMyQuotes([]);
    setVotedQuoteIds(new Set());
    setMyStampsByTargetUid({});
  }, []);

  const deleteAccount = useCallback(async (alsoClearLocalSave: boolean) => {
    const uid = auth.currentUser?.uid;
    const result = await deleteAccountAndCloudData({alsoClearLocalSave});
    if (result.ok) {
      setUser(null);
      setIsAdmin(false);
      setMyQuotes([]);
      setVotedQuoteIds(new Set());
      setMyStampsByTargetUid({});
      if (uid) {
        setPublicBakeries((prev) => prev.filter((b) => b.uid !== uid));
        setWeeklySnapshots((prev) => prev.filter((s) => s.uid !== uid));
      }
      getGameKernel().setPublishedPublicProfile(false);
      if (alsoClearLocalSave) {
        getGameKernel().resetProgress();
      }
    }
    return result;
  }, []);

  const submitQuote = useCallback(
    async (params: {
      text: string;
      attributionMode: QuoteAttributionMode;
      displayName: string;
    }) => {
      const created = await submitCommunityQuote({
        ...params,
        isAdmin,
      });
      setMyQuotes((prev) => [created, ...prev]);
      return created;
    },
    [isAdmin],
  );

  const deletePendingQuote = useCallback(
    async (quote: CommunityQuoteRecord) => {
      await deleteMyPendingQuote(quote);
      setMyQuotes((prev) => prev.filter((item) => item.id !== quote.id));
    },
    [],
  );

  const reportQuote = useCallback(
    async (quoteId: string, reason: QuoteReportReason, details?: string) => {
      await reportApprovedQuote(quoteId, reason, details);
      setReportedQuoteIds((prev) => {
        const next = new Set(prev);
        next.add(quoteId);
        return next;
      });
    },
    [],
  );

  const upvoteQuote = useCallback(async (quoteId: string) => {
    await upvoteApprovedQuote(quoteId);
    setVotedQuoteIds((prev) => {
      const next = new Set(prev);
      next.add(quoteId);
      return next;
    });
    setApprovedQuotes((prev) =>
      prev.map((item) =>
        item.id === quoteId
          ? {...item, upvoteCount: item.upvoteCount + 1}
          : item,
      ),
    );
  }, []);

  const toggleFeaturedQuote = useCallback(
    async (quoteId: string, featured: boolean) => {
      await setQuoteFeatured(quoteId, featured);
      const now = Date.now();
      setApprovedQuotes((prev) =>
        prev.map((item) =>
          item.id === quoteId
            ? {...item, featured, featuredAtMs: featured ? now : item.featuredAtMs}
            : item,
        ),
      );
    },
    [],
  );

  const publishMyBakery = useCallback(
    async (state: GameState) => {
      const record = await publishOrSyncPublicBakery(state);
      getGameKernel().setPublishedPublicProfile(true);
      setPublicBakeries((prev) => {
        const others = prev.filter((b) => b.uid !== record.uid);
        return [record, ...others];
      });
      void refreshCommunityBoard();
      return record;
    },
    [refreshCommunityBoard],
  );

  const unpublishMyBakery = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    await unpublishPublicBakery();
    getGameKernel().setPublishedPublicProfile(false);
    if (uid) {
      setPublicBakeries((prev) => prev.filter((b) => b.uid !== uid));
      setWeeklySnapshots((prev) => prev.filter((s) => s.uid !== uid));
    }
  }, []);

  const stampBakery = useCallback(
    async (targetUid: string, stampId: BakeryStampId) => {
      await stampPublicBakery(targetUid, stampId);
      setMyStampsByTargetUid((prev) => ({...prev, [targetUid]: stampId}));
      setPublicBakeries((prev) =>
        prev.map((item) =>
          item.uid === targetUid
            ? {
                ...item,
                stampCounts: {
                  ...item.stampCounts,
                  [stampId]: (item.stampCounts[stampId] ?? 0) + 1,
                },
              }
            : item,
        ),
      );
    },
    [],
  );

  const featuredQuote = useMemo(() => {
    const pinned = approvedQuotes
      .filter((q) => q.featured)
      .sort((a, b) => (b.featuredAtMs ?? b.createdAtMs) - (a.featuredAtMs ?? a.createdAtMs));
    return pinned[0] ?? null;
  }, [approvedQuotes]);

  const myPublicProfile = useMemo(() => {
    if (!user) return null;
    return publicBakeries.find((b) => b.uid === user.uid) ?? null;
  }, [publicBakeries, user]);

  const weeklyAwards = useMemo(
    () => computeWeeklyAwards(weeklySnapshots, approvedQuotes),
    [weeklySnapshots, approvedQuotes],
  );

  const value = useMemo<CommunityContextValue>(
    () => ({
      authReady,
      user,
      isAdmin,
      approvedQuotes,
      featuredQuote,
      myQuotes,
      loadingApproved,
      loadingMine,
      reportedQuoteIds,
      votedQuoteIds,
      publicBakeries,
      myPublicProfile,
      weeklySnapshots,
      weeklyAwards,
      myStampsByTargetUid,
      loadingBoard,
      signIn,
      signOut,
      refreshApproved,
      refreshMine,
      refreshCommunityBoard,
      submitQuote,
      deletePendingQuote,
      reportQuote,
      upvoteQuote,
      toggleFeaturedQuote,
      publishMyBakery,
      unpublishMyBakery,
      stampBakery,
      deleteAccount,
    }),
    [
      authReady,
      user,
      isAdmin,
      approvedQuotes,
      featuredQuote,
      myQuotes,
      loadingApproved,
      loadingMine,
      reportedQuoteIds,
      votedQuoteIds,
      publicBakeries,
      myPublicProfile,
      weeklySnapshots,
      weeklyAwards,
      myStampsByTargetUid,
      loadingBoard,
      signIn,
      signOut,
      refreshApproved,
      refreshMine,
      refreshCommunityBoard,
      submitQuote,
      deletePendingQuote,
      reportQuote,
      upvoteQuote,
      toggleFeaturedQuote,
      publishMyBakery,
      unpublishMyBakery,
      stampBakery,
      deleteAccount,
    ],
  );

  return (
    <CommunityContext.Provider value={value}>
      {children}
    </CommunityContext.Provider>
  );
}

export function useCommunity(): CommunityContextValue {
  return useContext(CommunityContext);
}
