import {
  Flag,
  LogIn,
  MessageSquarePlus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {useEffect, useState} from 'react';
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
import {useCommunity} from '../context/CommunityContext';
import {useGameState} from '../hooks/useGameState';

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
    myQuotes,
    loadingApproved,
    reportedQuoteIds,
    signIn,
    refreshApproved,
    submitQuote,
    deletePendingQuote,
    reportQuote,
  } = useCommunity();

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

  const [reportingQuoteId, setReportingQuoteId] = useState<string | null>(null);
  const [reportReason, setReportReason] =
    useState<QuoteReportReason>('inappropriate');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  useEffect(() => {
    const suggested = sanitizeDisplayNameSuggestion(
      state.empire.hqUnlocked
        ? state.empire.brand.name
        : user?.displayName ?? state.empire.brand.name,
    );
    setDisplayName((prev) => (prev.trim() ? prev : suggested));
  }, [state.empire.brand.name, state.empire.hqUnlocked, user?.displayName]);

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

  const handleSubmitReport = async (quoteId: string) => {
    setReportBusy(true);
    setReportFeedback(null);
    try {
      await reportQuote(quoteId, reportReason, reportDetails);
      setReportingQuoteId(null);
      setReportDetails('');
      setReportFeedback('Report sent to moderation. Thank you!');
    } catch (error) {
      setReportFeedback(
        error instanceof CommunityActionError
          ? error.message
          : 'Could not send report right now.',
      );
    } finally {
      setReportBusy(false);
    }
  };

  const publicApprovedQuotes = approvedQuotes.filter(
    (q) => q.status === 'approved',
  );

  return (
    <div className="space-y-3">
      {/* Header action bar */}
      <div className="toy-card space-y-2 rounded-2xl bg-[#FFF8EB] p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-[#3B2114]">
              Community Quote Board
            </p>
            <p className="text-xs font-semibold text-[#6E4731]">
              Approved player quotes appear here &amp; on the bakery news ticker.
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
            Sign in with Google to Submit Quotes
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

      {reportFeedback && (
        <div
          role="status"
          className="rounded-2xl border-2 border-[#3B2114] bg-[#FFF0B8] px-3 py-2 text-xs font-bold text-[#3B2114]"
        >
          {reportFeedback}
        </div>
      )}

      {/* Submission form */}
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
              placeholder="e.g. I hired 12 employees and somehow production went DOWN."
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
              <div>
                <label
                  htmlFor="community-author-name"
                  className="sr-only"
                >
                  Public display name
                </label>
                <input
                  id="community-author-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={AUTHOR_MAX_LEN}
                  placeholder="Your public bakery name"
                  className="min-h-12 w-full rounded-xl border-2 border-[#3B2114] bg-[#FFF8EB] px-3 text-xs font-bold text-[#3B2114] placeholder:text-[#8A6146]"
                />
              </div>
            )}
          </div>

          <p className="text-[11px] font-semibold leading-snug text-[#6E4731]">
            Quotes are reviewed before going public. No links, personal info, or
            profanity. Max 5 submissions per day.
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

      {/* User's own submissions (pending / approved / rejected) */}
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

      {/* Approved public quote board */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-display text-xs font-bold uppercase tracking-wide text-[#5C3118]">
            Approved Quotes ({publicApprovedQuotes.length})
          </h3>
        </div>

        {publicApprovedQuotes.length === 0 ? (
          <div className="toy-card rounded-2xl bg-[#FFFDF7] p-4 text-center">
            <p className="font-display text-sm font-bold text-[#3B2114]">
              {loadingApproved
                ? 'Loading community quotes...'
                : 'No approved quotes yet'}
            </p>
            <p className="mt-1 text-xs font-semibold text-[#6E4731]">
              Be the first baker on the board — submit a quote for moderation!
            </p>
          </div>
        ) : (
          publicApprovedQuotes.map((quote) => {
            const isReporting = reportingQuoteId === quote.id;
            const alreadyReported = reportedQuoteIds.has(quote.id);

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

                  <button
                    type="button"
                    disabled={alreadyReported}
                    onClick={() => {
                      setReportFeedback(null);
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
  );
}
