import {
  Flag,
  Flame,
  Globe,
  LogIn,
  MessageSquarePlus,
  RefreshCw,
  Stamp,
  ThumbsUp,
  Trash2,
  Trophy,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {formatCookies} from '../../core';
import {BAKERY_STAMPS, type BakeryStampId} from '../../data';
import {
  CommunityActionError,
  type CommunityQuoteRecord,
} from '../../services/communityQuoteService';
import {
  ANONYMOUS_AUTHOR_NAME,
  AUTHOR_MAX_LEN,
  QUOTE_MAX_LEN,
  REPORT_DETAILS_MAX_LEN,
  REPORT_REASON_OPTIONS,
  sanitizeDisplayNameSuggestion,
  validateQuoteSubmission,
  type QuoteAttributionMode,
  type QuoteReportReason,
} from '../../services/quoteValidation';
import {ActionButton} from '../components/ActionButton';
import {BakeryLogoSvg} from '../components/EmpireArtIcons';
import {useCommunity} from '../context/CommunityContext';
import {useGameState} from '../hooks/useGameState';
import {BakeoffPanel} from './BakeoffPanel';

type CommunitySubTab = 'quotes' | 'rankings' | 'weekly' | 'bakeoff';
type QuoteSortMode = 'newest' | 'top';
type RankingMode = 'aura' | 'cookies' | 'chaos';

function formatRelativeTime(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function CommunityQuotesPanel() {
  const state = useGameState();
  const {
    user,
    approvedQuotes,
    featuredQuote,
    myQuotes,
    loadingApproved,
    reportedQuoteIds,
    votedQuoteIds,
    publicBakeries,
    myPublicProfile,
    weeklyAwards,
    myStampsByTargetUid,
    loadingBoard,
    signIn,
    refreshApproved,
    refreshCommunityBoard,
    submitQuote,
    deletePendingQuote,
    reportQuote,
    upvoteQuote,
    publishMyBakery,
    unpublishMyBakery,
    stampBakery,
  } = useCommunity();

  const [subTab, setSubTab] = useState<CommunitySubTab>('quotes');
  const [quoteSort, setQuoteSort] = useState<QuoteSortMode>('top');
  const [rankingMode, setRankingMode] = useState<RankingMode>('aura');

  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [quoteText, setQuoteText] = useState('');
  const [attributionMode, setAttributionMode] =
    useState<QuoteAttributionMode>('display_name');
  const [displayName, setDisplayName] = useState(() =>
    sanitizeDisplayNameSuggestion(state.empire.brand.name),
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [votingId, setVotingId] = useState<string | null>(null);

  const [reportingQuoteId, setReportingQuoteId] = useState<string | null>(null);
  const [reportReason, setReportReason] =
    useState<QuoteReportReason>('inappropriate');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const [publishBusy, setPublishBusy] = useState(false);
  const [stampingTargetUid, setStampingTargetUid] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const suggested = sanitizeDisplayNameSuggestion(
      state.empire.hqUnlocked
        ? state.empire.brand.name
        : user?.displayName ?? state.empire.brand.name,
    );
    setDisplayName((prev) => (prev.trim() ? prev : suggested));
  }, [state.empire.brand.name, state.empire.hqUnlocked, user?.displayName]);

  const sortedQuotes = useMemo(() => {
    const approved = approvedQuotes.filter((q) => q.status === 'approved');
    if (quoteSort === 'top') {
      return [...approved].sort(
        (a, b) =>
          b.upvoteCount - a.upvoteCount || b.createdAtMs - a.createdAtMs,
      );
    }
    return [...approved].sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [approvedQuotes, quoteSort]);

  const rankedBakeries = useMemo(() => {
    const list = [...publicBakeries];
    if (rankingMode === 'aura') {
      return list.sort((a, b) => b.auraScore - a.auraScore);
    }
    if (rankingMode === 'cookies') {
      return list.sort((a, b) => b.lifetimeCookies - a.lifetimeCookies);
    }
    return list.sort((a, b) => b.lifetimeBurntCookies - a.lifetimeBurntCookies);
  }, [publicBakeries, rankingMode]);

  const handleSignInAndOpenForm = async () => {
    setFormError(null);
    const ok = await signIn();
    if (ok) {
      setShowSubmitForm(true);
    } else {
      setFormError('Google sign-in was cancelled or blocked.');
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const check = validateQuoteSubmission(
      quoteText,
      attributionMode,
      displayName,
    );
    if (!check.ok) {
      setFormError(check.error);
      return;
    }

    setSubmitting(true);
    try {
      await submitQuote({
        text: quoteText,
        attributionMode,
        displayName,
      });
      setQuoteText('');
      setFormSuccess(
        'Submitted! Your quote is in the moderation queue and will appear once approved.',
      );
      setShowSubmitForm(false);
    } catch (error) {
      if (error instanceof CommunityActionError) {
        setFormError(error.message);
      } else {
        setFormError('Could not submit right now. Please try again shortly.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePending = async (quote: CommunityQuoteRecord) => {
    setDeletingId(quote.id);
    setFormError(null);
    try {
      await deletePendingQuote(quote);
    } catch (error) {
      setFormError(
        error instanceof CommunityActionError
          ? error.message
          : 'Could not delete pending quote.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleUpvote = async (quoteId: string) => {
    setFeedbackBanner(null);
    if (!user) {
      const ok = await signIn();
      if (!ok) return;
    }
    setVotingId(quoteId);
    try {
      await upvoteQuote(quoteId);
    } catch (error) {
      setFeedbackBanner(
        error instanceof CommunityActionError
          ? error.message
          : 'Could not register upvote right now.',
      );
    } finally {
      setVotingId(null);
    }
  };

  const handleSubmitReport = async (quoteId: string) => {
    setReportBusy(true);
    setFeedbackBanner(null);
    try {
      await reportQuote(quoteId, reportReason, reportDetails);
      setReportingQuoteId(null);
      setReportDetails('');
      setFeedbackBanner('Report sent to moderation. Thank you!');
    } catch (error) {
      setFeedbackBanner(
        error instanceof CommunityActionError
          ? error.message
          : 'Could not send report right now.',
      );
    } finally {
      setReportBusy(false);
    }
  };

  const handlePublishOrSync = async () => {
    setPublishBusy(true);
    setFeedbackBanner(null);
    try {
      if (!user) {
        const ok = await signIn();
        if (!ok) return;
      }
      await publishMyBakery(state);
      setFeedbackBanner(
        myPublicProfile
          ? 'Your Public Bakery Card stats are synced!'
          : 'Your Public Bakery Card is now live on Rankings!',
      );
    } catch (error) {
      setFeedbackBanner(
        error instanceof CommunityActionError
          ? error.message
          : 'Could not publish right now.',
      );
    } finally {
      setPublishBusy(false);
    }
  };

  const handleUnpublish = async () => {
    setPublishBusy(true);
    setFeedbackBanner(null);
    try {
      await unpublishMyBakery();
      setFeedbackBanner('Public Bakery Card removed.');
    } catch (error) {
      setFeedbackBanner(
        error instanceof CommunityActionError
          ? error.message
          : 'Could not unpublish right now.',
      );
    } finally {
      setPublishBusy(false);
    }
  };

  const handleStamp = async (targetUid: string, stampId: BakeryStampId) => {
    setFeedbackBanner(null);
    if (!user) {
      const ok = await signIn();
      if (!ok) return;
    }
    setStampingTargetUid(targetUid);
    try {
      await stampBakery(targetUid, stampId);
      setFeedbackBanner('Bakery Stamp placed!');
    } catch (error) {
      setFeedbackBanner(
        error instanceof CommunityActionError
          ? error.message
          : 'Could not place stamp right now.',
      );
    } finally {
      setStampingTargetUid(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Community Hub Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Community Hub sections"
        className="grid grid-cols-4 gap-1 rounded-2xl border-2 border-[#3B2114] bg-[#FFF8EB] p-1"
      >
        {(
          [
            {id: 'quotes', label: 'Quotes'},
            {id: 'rankings', label: `Ranks (${publicBakeries.length})`},
            {id: 'weekly', label: 'Weekly'},
            {id: 'bakeoff', label: 'Bakeoff'},
          ] as const
        ).map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSubTab(tab.id);
                setFeedbackBanner(null);
              }}
              className={`min-h-12 rounded-xl px-1 font-display text-[11px] font-bold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#5C3118] text-[#FFF8EB]'
                  : 'text-[#3B2114] hover:bg-[#F4E4C8]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {feedbackBanner && (
        <div
          role="status"
          className="rounded-2xl border-2 border-[#3B2114] bg-[#FFF0B8] px-3 py-2 text-xs font-bold text-[#3B2114]"
        >
          {feedbackBanner}
        </div>
      )}

      {/* ==================== QUOTES TAB (F1) ==================== */}
      {subTab === 'quotes' && (
        <div className="space-y-3">
          {featuredQuote && (
            <div className="toy-card space-y-1.5 rounded-2xl bg-[#FFF5CF] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[11px] font-bold uppercase tracking-wide text-[#8A4F00]">
                  SNN Quote of the Day
                </span>
                <span className="font-mono tabular-nums text-[11px] font-extrabold text-[#3B2114]">
                  {featuredQuote.upvoteCount} upvotes
                </span>
              </div>
              <p className="text-xs font-bold leading-relaxed text-[#3B2114]">
                &ldquo;{featuredQuote.text}&rdquo;
              </p>
              <p className="text-[11px] font-semibold text-[#6E4731]">
                &mdash; {featuredQuote.publicAuthorName}
              </p>
            </div>
          )}

          <div className="toy-card space-y-2 rounded-2xl bg-[#FFF8EB] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#3B2114]">
                  Community Quote Board
                </p>
                <p className="text-xs font-semibold text-[#6E4731]">
                  Moderated player quotes featured on the SNN ticker.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void refreshApproved()}
                disabled={loadingApproved}
                aria-label="Refresh community quotes"
                className="flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFFDF7] text-[#3B2114] hover:bg-[#F4E4C8] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loadingApproved ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            {user ? (
              <ActionButton
                variant={showSubmitForm ? 'secondary' : 'golden'}
                className="w-full"
                onClick={() => {
                  setFormError(null);
                  setFormSuccess(null);
                  setShowSubmitForm((prev) => !prev);
                }}
              >
                <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                {showSubmitForm ? 'Close Quote Form' : 'Submit a Funny Quote'}
              </ActionButton>
            ) : (
              <ActionButton
                variant="golden"
                className="w-full"
                onClick={() => void handleSignInAndOpenForm()}
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign in with Google to Submit &amp; Upvote
              </ActionButton>
            )}
          </div>

          {formSuccess && (
            <div
              role="status"
              className="rounded-2xl border-2 border-[#0F8052] bg-[#D6F7E8] px-3 py-2 text-xs font-bold text-[#0B5E3C]"
            >
              {formSuccess}
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="rounded-2xl border-2 border-[#9E1F38] bg-[#FFE5EA] px-3 py-2 text-xs font-bold text-[#8A162D]"
            >
              {formError}
            </div>
          )}

          {user && showSubmitForm && (
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3"
            >
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="community-quote-input"
                    className="font-display text-xs font-bold text-[#3B2114]"
                  >
                    Your Bakery Quote
                  </label>
                  <span className="font-mono tabular-nums text-[11px] font-bold text-[#6E4731]">
                    {quoteText.trim().length} / {QUOTE_MAX_LEN}
                  </span>
                </div>
                <textarea
                  id="community-quote-input"
                  value={quoteText}
                  onChange={(e) => setQuoteText(e.target.value)}
                  maxLength={QUOTE_MAX_LEN}
                  rows={3}
                  placeholder="e.g. I hired Dave and somehow my Aura went up."
                  className="w-full resize-none rounded-xl border-2 border-[#3B2114] bg-[#FFF8EB] p-2.5 text-xs font-semibold text-[#3B2114] placeholder:text-[#8A6146] focus:outline-2 focus:outline-[#0F8052]"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block font-display text-xs font-bold text-[#3B2114]">
                  Attribution
                </span>
                <div
                  role="group"
                  aria-label="Quote attribution mode"
                  className="grid grid-cols-2 gap-1.5"
                >
                  <button
                    type="button"
                    aria-pressed={attributionMode === 'display_name'}
                    onClick={() => setAttributionMode('display_name')}
                    className={`min-h-12 rounded-xl border-2 px-2 font-display text-xs font-bold ${
                      attributionMode === 'display_name'
                        ? 'border-[#3B2114] bg-[#0F8052] text-white'
                        : 'border-[#D4BA92] bg-[#FFF8EB] text-[#3B2114]'
                    }`}
                  >
                    Public Name
                  </button>
                  <button
                    type="button"
                    aria-pressed={attributionMode === 'anonymous'}
                    onClick={() => setAttributionMode('anonymous')}
                    className={`min-h-12 rounded-xl border-2 px-2 font-display text-xs font-bold ${
                      attributionMode === 'anonymous'
                        ? 'border-[#3B2114] bg-[#0F8052] text-white'
                        : 'border-[#D4BA92] bg-[#FFF8EB] text-[#3B2114]'
                    }`}
                  >
                    {ANONYMOUS_AUTHOR_NAME}
                  </button>
                </div>

                {attributionMode === 'display_name' && (
                  <input
                    id="community-author-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={AUTHOR_MAX_LEN}
                    placeholder="Your public bakery name"
                    aria-label="Public display name"
                    className="min-h-12 w-full rounded-xl border-2 border-[#3B2114] bg-[#FFF8EB] px-3 text-xs font-bold text-[#3B2114] placeholder:text-[#8A6146]"
                  />
                )}
              </div>

              <p className="text-[11px] font-semibold leading-snug text-[#6E4731]">
                Quotes are reviewed before going public. No links, personal
                info, or profanity. Max 5 submissions per day.
              </p>

              <ActionButton
                type="submit"
                variant="buy"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? 'Submitting...' : 'Submit for Review'}
              </ActionButton>
            </form>
          )}

          {user && myQuotes.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="px-1 font-display text-xs font-bold uppercase tracking-wide text-[#5C3118]">
                My Submissions ({myQuotes.length})
              </h3>
              {myQuotes.map((quote) => {
                const isPending = quote.status === 'pending';
                const statusText =
                  quote.status === 'approved'
                    ? 'Approved'
                    : quote.status === 'rejected'
                      ? 'Rejected'
                      : quote.status === 'removed'
                        ? 'Removed'
                        : 'Pending Review';
                const statusColor =
                  quote.status === 'approved'
                    ? 'text-[#0F8052]'
                    : quote.status === 'rejected' || quote.status === 'removed'
                      ? 'text-[#9E1F38]'
                      : 'text-[#9A5300]';

                return (
                  <div
                    key={quote.id}
                    className="toy-card flex items-start justify-between gap-2 rounded-2xl bg-[#FFFDF7] p-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold leading-snug text-[#3B2114]">
                        &ldquo;{quote.text}&rdquo;
                      </p>
                      <p className="mt-1 text-[11px] font-semibold text-[#6E4731]">
                        <span className={`font-bold ${statusColor}`}>
                          {statusText}
                        </span>
                        {' · '}
                        {quote.publicAuthorName}
                        {' · '}
                        {formatRelativeTime(quote.createdAtMs)}
                      </p>
                      {quote.rejectionReason && (
                        <p className="mt-0.5 text-[11px] font-semibold text-[#9E1F38]">
                          Note: {quote.rejectionReason}
                        </p>
                      )}
                    </div>

                    {isPending && (
                      <button
                        type="button"
                        disabled={deletingId === quote.id}
                        onClick={() => void handleDeletePending(quote)}
                        aria-label="Delete pending quote"
                        className="flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFE5EA] text-[#8A162D] hover:bg-[#FFD0DA] disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <h3 className="font-display text-xs font-bold uppercase tracking-wide text-[#5C3118]">
                Approved ({sortedQuotes.length})
              </h3>
              <div
                role="group"
                aria-label="Sort quotes"
                className="flex items-center gap-1"
              >
                <button
                  type="button"
                  aria-pressed={quoteSort === 'top'}
                  onClick={() => setQuoteSort('top')}
                  className={`min-h-10 rounded-lg border border-[#3B2114] px-2 font-display text-[11px] font-bold ${
                    quoteSort === 'top'
                      ? 'bg-[#FFC83D] text-[#3B2114]'
                      : 'bg-[#FFFDF7] text-[#3B2114]'
                  }`}
                >
                  Top Bangers
                </button>
                <button
                  type="button"
                  aria-pressed={quoteSort === 'newest'}
                  onClick={() => setQuoteSort('newest')}
                  className={`min-h-10 rounded-lg border border-[#3B2114] px-2 font-display text-[11px] font-bold ${
                    quoteSort === 'newest'
                      ? 'bg-[#FFC83D] text-[#3B2114]'
                      : 'bg-[#FFFDF7] text-[#3B2114]'
                  }`}
                >
                  Newest
                </button>
              </div>
            </div>

            {sortedQuotes.length === 0 ? (
              <div className="toy-card rounded-2xl bg-[#FFFDF7] p-4 text-center">
                <p className="font-display text-sm font-bold text-[#3B2114]">
                  {loadingApproved
                    ? 'Loading community quotes...'
                    : 'No approved quotes yet'}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#6E4731]">
                  Be the first baker on the board — submit a quote for
                  moderation!
                </p>
              </div>
            ) : (
              sortedQuotes.map((quote) => {
                const isReporting = reportingQuoteId === quote.id;
                const alreadyReported = reportedQuoteIds.has(quote.id);
                const alreadyVoted = votedQuoteIds.has(quote.id);

                return (
                  <article
                    key={quote.id}
                    className="toy-card space-y-2 rounded-2xl bg-[#FFFDF7] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold leading-relaxed text-[#3B2114]">
                          &ldquo;{quote.text}&rdquo;
                        </p>
                        <p className="mt-1 text-[11px] font-semibold text-[#6E4731]">
                          &mdash; {quote.publicAuthorName} &middot;{' '}
                          {formatRelativeTime(quote.createdAtMs)}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={alreadyVoted || votingId === quote.id}
                          onClick={() => void handleUpvote(quote.id)}
                          aria-label={
                            alreadyVoted
                              ? `Already upvoted (${quote.upvoteCount})`
                              : `Upvote quote by ${quote.publicAuthorName}`
                          }
                          className={`flex min-h-12 items-center gap-1 rounded-xl border-2 border-[#3B2114] px-2.5 font-mono tabular-nums text-xs font-extrabold ${
                            alreadyVoted
                              ? 'bg-[#D6F7E8] text-[#0A4A30]'
                              : 'bg-[#FFF8EB] text-[#3B2114] hover:bg-[#FFC83D]'
                          }`}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{quote.upvoteCount}</span>
                        </button>

                        <button
                          type="button"
                          disabled={alreadyReported}
                          onClick={() => {
                            setFeedbackBanner(null);
                            setReportingQuoteId(isReporting ? null : quote.id);
                          }}
                          aria-label={
                            alreadyReported
                              ? 'Quote already reported'
                              : `Report quote by ${quote.publicAuthorName}`
                          }
                          className="flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl border border-[#DFC7A0] bg-[#FFF8EB] text-[#6E4731] hover:bg-[#F4E4C8] disabled:opacity-45"
                        >
                          <Flag className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {isReporting && (
                      <div className="space-y-2 border-t border-[#E5D3B5] pt-2">
                        {!user ? (
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-[#6E4731]">
                              Sign in with Google to report quotes.
                            </p>
                            <ActionButton
                              variant="golden"
                              className="shrink-0 px-3"
                              onClick={() => void signIn()}
                            >
                              Sign In
                            </ActionButton>
                          </div>
                        ) : (
                          <>
                            <p className="font-display text-xs font-bold text-[#3B2114]">
                              Why are you reporting this quote?
                            </p>
                            <div className="grid grid-cols-2 gap-1.5">
                              {REPORT_REASON_OPTIONS.map((option) => (
                                <button
                                  key={option.id}
                                  type="button"
                                  aria-pressed={reportReason === option.id}
                                  onClick={() => setReportReason(option.id)}
                                  className={`min-h-12 rounded-xl border-2 px-2 py-1 text-left text-[11px] font-bold ${
                                    reportReason === option.id
                                      ? 'border-[#3B2114] bg-[#FFE5EA] text-[#8A162D]'
                                      : 'border-[#D4BA92] bg-[#FFF8EB] text-[#3B2114]'
                                  }`}
                                >
                                  {option.label}
                                </button>
                              ))}
                            </div>
                            <input
                              type="text"
                              value={reportDetails}
                              onChange={(e) => setReportDetails(e.target.value)}
                              maxLength={REPORT_DETAILS_MAX_LEN}
                              placeholder="Optional details..."
                              aria-label="Optional report details"
                              className="min-h-12 w-full rounded-xl border-2 border-[#3B2114] bg-[#FFF8EB] px-3 text-xs font-semibold text-[#3B2114]"
                            />
                            <div className="flex items-center gap-2">
                              <ActionButton
                                variant="secondary"
                                className="flex-1"
                                onClick={() => setReportingQuoteId(null)}
                              >
                                Cancel
                              </ActionButton>
                              <ActionButton
                                variant="danger"
                                className="flex-1"
                                disabled={reportBusy}
                                onClick={() => void handleSubmitReport(quote.id)}
                              >
                                {reportBusy ? 'Sending...' : 'Submit Report'}
                              </ActionButton>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ==================== RANKINGS & STAMPS TAB (G1 + H1) ==================== */}
      {subTab === 'rankings' && (
        <div className="space-y-3">
          <div className="toy-card space-y-2 rounded-2xl bg-[#FFF8EB] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#3B2114]">
                  Opt-In Public Bakeries &amp; Stamps
                </p>
                <p className="text-xs font-semibold text-[#6E4731]">
                  Real players only. Leave safe preset Bakery Stamps on other
                  bakeries!
                </p>
              </div>
              <button
                type="button"
                onClick={() => void refreshCommunityBoard()}
                disabled={loadingBoard}
                aria-label="Refresh public bakeries"
                className="flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFFDF7] text-[#3B2114] hover:bg-[#F4E4C8] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loadingBoard ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <ActionButton
                variant="buy"
                disabled={publishBusy}
                className="flex-1"
                onClick={() => void handlePublishOrSync()}
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
                {publishBusy
                  ? 'Syncing...'
                  : myPublicProfile
                    ? 'Sync My Bakery Card'
                    : 'Publish My Bakery Card'}
              </ActionButton>
              {myPublicProfile && (
                <ActionButton
                  variant="secondary"
                  disabled={publishBusy}
                  onClick={() => void handleUnpublish()}
                >
                  Unpublish
                </ActionButton>
              )}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Leaderboard category"
            className="grid grid-cols-3 gap-1.5"
          >
            {(
              [
                {id: 'aura', label: 'Top Aura'},
                {id: 'cookies', label: 'Most Goated'},
                {id: 'chaos', label: 'Most Burnt'},
              ] as const
            ).map((mode) => {
              const active = rankingMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRankingMode(mode.id)}
                  className={`min-h-11 rounded-xl border-2 border-[#3B2114] px-1.5 font-display text-xs font-bold ${
                    active
                      ? 'bg-[#FFC83D] text-[#3B2114]'
                      : 'bg-[#FFFDF7] text-[#3B2114] hover:bg-[#F4E4C8]'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          {rankedBakeries.length === 0 ? (
            <div className="toy-card rounded-2xl bg-[#FFFDF7] p-5 text-center">
              <p className="font-display text-sm font-bold text-[#3B2114]">
                {loadingBoard
                  ? 'Loading bakeries...'
                  : 'No Public Bakeries Listed Yet'}
              </p>
              <p className="mt-1 text-xs font-semibold text-[#6E4731]">
                We never add fake bot bakeries. Publish your own Bakery Card
                above to claim #1!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {rankedBakeries.map((bakery, idx) => {
                const isMine = user?.uid === bakery.uid;
                const myStamp = myStampsByTargetUid[bakery.uid];
                const totalStamps = Object.values(bakery.stampCounts).reduce(
                  (sum, v) => sum + v,
                  0,
                );

                return (
                  <article
                    key={bakery.uid}
                    className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="relative shrink-0">
                        <BakeryLogoSvg
                          logoId={bakery.logoId}
                          className="h-10 w-10"
                        />
                        <span className="absolute -top-1.5 -left-1.5 rounded-md border border-[#3B2114] bg-[#FFC83D] px-1 font-mono text-[10px] font-extrabold text-[#3B2114]">
                          #{idx + 1}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-bold text-[#3B2114]">
                          {bakery.bakeryName}
                          {isMine && (
                            <span className="ml-1.5 font-sans text-[11px] font-bold text-[#0F8052]">
                              (You)
                            </span>
                          )}
                        </p>
                        <p className="truncate text-[11px] font-semibold text-[#6E4731]">
                          {bakery.equippedTitle
                            ? `${bakery.equippedTitle} · `
                            : ''}
                          {bakery.auraRank} ·{' '}
                          {'★'.repeat(bakery.reputationStars)}
                        </p>
                        <p className="mt-0.5 font-mono tabular-nums text-[11px] font-bold text-[#5C3118]">
                          Aura {bakery.auraScore} ·{' '}
                          {formatCookies(bakery.lifetimeCookies)} baked ·{' '}
                          {formatCookies(bakery.lifetimeBurntCookies)} burnt
                        </p>
                      </div>
                    </div>

                    {/* Preset Bakery Stamps Row (H1) */}
                    <div className="space-y-1.5 border-t border-[#E5D3B5] pt-2">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#6E4731]">
                        <span className="flex items-center gap-1">
                          <Stamp className="h-3.5 w-3.5" aria-hidden="true" />
                          Bakery Stamps ({totalStamps})
                        </span>
                        {myStamp && (
                          <span className="text-[#0F8052]">Stamped!</span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {BAKERY_STAMPS.map((stamp) => {
                          const count = bakery.stampCounts[stamp.id] ?? 0;
                          const picked = myStamp === stamp.id;
                          const disabled =
                            isMine ||
                            Boolean(myStamp) ||
                            stampingTargetUid === bakery.uid;
                          return (
                            <button
                              key={stamp.id}
                              type="button"
                              disabled={disabled}
                              onClick={() =>
                                void handleStamp(bakery.uid, stamp.id)
                              }
                              aria-label={`Stamp ${bakery.bakeryName} with ${stamp.label}`}
                              className={`min-h-11 rounded-xl border-2 px-2 py-1 font-display text-[11px] font-bold transition-colors ${
                                picked
                                  ? 'border-[#3B2114] bg-[#FFC83D] text-[#3B2114]'
                                  : 'border-[#D4BA92] bg-[#FFF8EB] text-[#3B2114] hover:border-[#3B2114] hover:bg-[#F4E4C8] disabled:opacity-70'
                              }`}
                            >
                              {stamp.shortLabel}{' '}
                              <span className="font-mono tabular-nums">
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== WEEKLY SNN AWARDS TAB (G2) ==================== */}
      {subTab === 'weekly' && (
        <div className="space-y-2.5">
          <div className="toy-card space-y-1 rounded-2xl bg-[#5C3118] p-3 text-center text-[#FFF8EB]">
            <p className="font-display text-base font-bold text-[#FFE07D]">
              SNN Weekly Community Awards
            </p>
            <p className="font-mono text-xs font-semibold text-[#F4E4C8]">
              Broadcast Week {weeklyAwards.weekId} · 100% Real Opt-In Players
            </p>
          </div>

          <div className="toy-card space-y-1 rounded-2xl bg-[#FFFDF7] p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#5A318C]">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              <span>Biggest Aura of the Week</span>
            </div>
            {weeklyAwards.biggestAuraWinner ? (
              <>
                <p className="font-display text-sm font-bold text-[#3B2114]">
                  {weeklyAwards.biggestAuraWinner.bakeryName}
                  {weeklyAwards.biggestAuraWinner.equippedTitle && (
                    <span className="font-sans text-xs font-semibold text-[#6E4731]">
                      {' '}
                      · {weeklyAwards.biggestAuraWinner.equippedTitle}
                    </span>
                  )}
                </p>
                <p className="font-mono tabular-nums text-xs font-bold text-[#0F8052]">
                  {weeklyAwards.biggestAuraWinner.weeklyAura >= 0 ? '+' : ''}
                  {weeklyAwards.biggestAuraWinner.weeklyAura} weekly Aura
                </p>
              </>
            ) : (
              <p className="text-xs font-semibold text-[#6E4731]">
                No opt-in bakeries synced this week yet. Publish your Bakery
                Card on the Rankings tab to enter!
              </p>
            )}
          </div>

          <div className="toy-card space-y-1 rounded-2xl bg-[#FFFDF7] p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#B82540]">
              <Flame className="h-4 w-4" aria-hidden="true" />
              <span>Biggest L of the Week (Most Burnt Cookies)</span>
            </div>
            {weeklyAwards.biggestLWinner ? (
              <>
                <p className="font-display text-sm font-bold text-[#3B2114]">
                  {weeklyAwards.biggestLWinner.bakeryName}
                </p>
                <p className="font-mono tabular-nums text-xs font-bold text-[#B82540]">
                  {formatCookies(
                    weeklyAwards.biggestLWinner.weeklyBurntCookies,
                  )}{' '}
                  cookies scorched this week
                </p>
              </>
            ) : (
              <p className="text-xs font-semibold text-[#6E4731]">
                Nobody has burnt a factory batch on record this week yet.
                Suspiciously competent ovens!
              </p>
            )}
          </div>

          <div className="toy-card space-y-1 rounded-2xl bg-[#FFFDF7] p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#8A4F00]">
              <ThumbsUp className="h-4 w-4" aria-hidden="true" />
              <span>CEO of Yapping (Top Upvoted Quote)</span>
            </div>
            {weeklyAwards.ceoOfYappingWinner ? (
              <>
                <p className="text-xs font-bold leading-snug text-[#3B2114]">
                  &ldquo;{weeklyAwards.ceoOfYappingWinner.quoteText}&rdquo;
                </p>
                <p className="font-mono tabular-nums text-xs font-semibold text-[#6E4731]">
                  &mdash; {weeklyAwards.ceoOfYappingWinner.authorName} ·{' '}
                  {weeklyAwards.ceoOfYappingWinner.upvotes} upvotes
                </p>
              </>
            ) : (
              <p className="text-xs font-semibold text-[#6E4731]">
                No upvoted quotes yet! Head to the Quotes tab and upvote your
                favorite banger.
              </p>
            )}
          </div>
        </div>
      )}

      {subTab === 'bakeoff' && <BakeoffPanel />}
    </div>
  );
}
