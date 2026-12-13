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
import {
  CommunityActionError,
  deleteMyPendingQuote,
  fetchApprovedQuotes,
  fetchMyQuotes,
  reportApprovedQuote,
  submitCommunityQuote,
  type CommunityQuoteRecord,
} from '../../services/communityQuoteService';
import {
  auth,
  checkIsAdmin,
  signInWithGoogle,
  signOutUser,
} from '../../services/firebaseClient';
import type {
  QuoteAttributionMode,
  QuoteReportReason,
} from '../../services/quoteValidation';

export interface CommunityContextValue {
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  approvedQuotes: CommunityQuoteRecord[];
  myQuotes: CommunityQuoteRecord[];
  loadingApproved: boolean;
  loadingMine: boolean;
  reportedQuoteIds: ReadonlySet<string>;
  signIn: () => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshApproved: () => Promise<void>;
  refreshMine: () => Promise<void>;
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
}

const DEFAULT_CONTEXT: CommunityContextValue = {
  authReady: false,
  user: null,
  isAdmin: false,
  approvedQuotes: [],
  myQuotes: [],
  loadingApproved: false,
  loadingMine: false,
  reportedQuoteIds: new Set<string>(),
  signIn: async () => false,
  signOut: async () => {},
  refreshApproved: async () => {},
  refreshMine: async () => {},
  submitQuote: async () => {
    throw new CommunityActionError('Community service is unavailable.');
  },
  deletePendingQuote: async () => {},
  reportQuote: async () => {},
};

const CommunityContext = createContext<CommunityContextValue>(DEFAULT_CONTEXT);

export function CommunityProvider({children}: {children: ReactNode}) {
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

  const refreshApproved = useCallback(async () => {
    setLoadingApproved(true);
    try {
      const list = await fetchApprovedQuotes(30);
      setApprovedQuotes(list);
    } catch {
      // Keep existing approved quotes intact if offline or unavailable.
    } finally {
      setLoadingApproved(false);
    }
  }, []);

  const refreshMine = useCallback(async () => {
    const activeUser = auth.currentUser;
    if (!activeUser || !activeUser.emailVerified) {
      setMyQuotes([]);
      return;
    }
    setLoadingMine(true);
    try {
      const list = await fetchMyQuotes(activeUser.uid, 20);
      setMyQuotes(list);
    } catch {
      // Keep existing list on transient error.
    } finally {
      setLoadingMine(false);
    }
  }, []);

  useEffect(() => {
    void refreshApproved();
  }, [refreshApproved]);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser && nextUser.emailVerified) {
        void checkIsAdmin(nextUser).then((admin) => {
          if (active) setIsAdmin(admin);
        });
        void refreshMine();
      } else {
        setIsAdmin(false);
        setMyQuotes([]);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [refreshMine]);

  const signIn = useCallback(async () => {
    try {
      const signedInUser = await signInWithGoogle();
      setUser(signedInUser);
      const admin = await checkIsAdmin(signedInUser);
      setIsAdmin(admin);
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

  const value = useMemo<CommunityContextValue>(
    () => ({
      authReady,
      user,
      isAdmin,
      approvedQuotes,
      myQuotes,
      loadingApproved,
      loadingMine,
      reportedQuoteIds,
      signIn,
      signOut,
      refreshApproved,
      refreshMine,
      submitQuote,
      deletePendingQuote,
      reportQuote,
    }),
    [
      authReady,
      user,
      isAdmin,
      approvedQuotes,
      myQuotes,
      loadingApproved,
      loadingMine,
      reportedQuoteIds,
      signIn,
      signOut,
      refreshApproved,
      refreshMine,
      submitQuote,
      deletePendingQuote,
      reportQuote,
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
