import {Check, Pin, RefreshCw, ShieldCheck, Trash2, X} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  fetchModerationQuotes,
  fetchOpenReports,
  moderateQuoteStatus,
  resolveQuoteReports,
  type CommunityQuoteRecord,
  type QuoteReportRecord,
} from '../../services/communityQuoteService';
import {ActionButton} from '../components/ActionButton';
import {BottomSheet} from '../components/BottomSheet';
import {useCommunity} from '../context/CommunityContext';

interface ModerationSheetProps {
  open: boolean;
  onClose: () => void;
}

type ModerationTab = 'pending' | 'reported' | 'approved';

const REJECTION_PRESETS = [
  'Off-topic or not readable',
  'Inappropriate language',
  'Spam or duplicate',
];

export function ModerationSheet({open, onClose}: ModerationSheetProps) {
  const {isAdmin, refreshApproved, refreshMine, toggleFeaturedQuote} =
    useCommunity();
  const [tab, setTab] = useState<ModerationTab>('pending');
  const [quotes, setQuotes] = useState<CommunityQuoteRecord[]>([]);
  const [reports, setReports] = useState<QuoteReportRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setStatusMessage(null);
    try {
      const [allQuotes, openReports] = await Promise.all([
        fetchModerationQuotes(60),
        fetchOpenReports(60),
      ]);
      setQuotes(allQuotes);
      setReports(openReports);
    } catch {
      setStatusMessage('Could not load moderation queue. Check connection.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (open && isAdmin) {
      void loadQueue();
    }
  }, [open, isAdmin, loadQueue]);

  const reportsByQuoteId = useMemo(() => {
    const map = new Map<string, QuoteReportRecord[]>();
    for (const report of reports) {
      const list = map.get(report.quoteId) ?? [];
      list.push(report);
      map.set(report.quoteId, list);
    }
    return map;
  }, [reports]);

  const pendingQuotes = useMemo(
    () => quotes.filter((q) => q.status === 'pending'),
    [quotes],
  );
  const reportedQuotes = useMemo(
    () =>
      quotes.filter(
        (q) =>
          q.status === 'approved' &&
          (q.reportCount > 0 || (reportsByQuoteId.get(q.id)?.length ?? 0) > 0),
      ),
    [quotes, reportsByQuoteId],
  );
  const approvedQuotes = useMemo(
    () => quotes.filter((q) => q.status === 'approved'),
    [quotes],
  );

  if (!isAdmin) return null;

  const visibleQuotes =
    tab === 'pending'
      ? pendingQuotes
      : tab === 'reported'
        ? reportedQuotes
        : approvedQuotes;

  const handleApprove = async (quoteId: string) => {
    setBusyId(quoteId);
    setStatusMessage(null);
    try {
      await moderateQuoteStatus(quoteId, 'approved');
      await Promise.all([loadQueue(), refreshApproved(), refreshMine()]);
      setStatusMessage('Quote approved and live on the board!');
    } catch {
      setStatusMessage('Could not approve quote.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (quoteId: string) => {
    setBusyId(quoteId);
    setStatusMessage(null);
    try {
      await moderateQuoteStatus(quoteId, 'rejected', {
        rejectionReason: rejectionReason.trim() || 'Did not meet quote guidelines',
      });
      setRejectingId(null);
      setRejectionReason('');
      await Promise.all([loadQueue(), refreshApproved(), refreshMine()]);
      setStatusMessage('Quote rejected.');
    } catch {
      setStatusMessage('Could not reject quote.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (quoteId: string) => {
    setBusyId(quoteId);
    setStatusMessage(null);
    try {
      const openForQuote = reportsByQuoteId.get(quoteId) ?? [];
      await moderateQuoteStatus(quoteId, 'removed');
      if (openForQuote.length > 0) {
        await resolveQuoteReports(
          openForQuote.map((r) => r.id),
          quoteId,
          false,
        );
      }
      await Promise.all([loadQueue(), refreshApproved(), refreshMine()]);
      setStatusMessage('Quote removed from public feed.');
    } catch {
      setStatusMessage('Could not remove quote.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDismissReports = async (quoteId: string) => {
    setBusyId(quoteId);
    setStatusMessage(null);
    try {
      const openForQuote = reportsByQuoteId.get(quoteId) ?? [];
      await resolveQuoteReports(
        openForQuote.map((r) => r.id),
        quoteId,
        true,
      );
      await Promise.all([loadQueue(), refreshApproved()]);
      setStatusMessage('Reports dismissed and quote kept live.');
    } catch {
      setStatusMessage('Could not dismiss reports.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (quoteId: string, nextFeatured: boolean) => {
    setBusyId(quoteId);
    setStatusMessage(null);
    try {
      await toggleFeaturedQuote(quoteId, nextFeatured);
      await loadQueue();
      setStatusMessage(
        nextFeatured
          ? 'Pinned as SNN Quote of the Day!'
          : 'Unpinned from Quote of the Day.',
      );
    } catch {
      setStatusMessage('Could not update Quote of the Day status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <BottomSheet open={open} title="Moderation Queue" onClose={onClose}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#3B2114]">
          <ShieldCheck className="h-4 w-4 text-[#0F8052]" aria-hidden="true" />
          <span>Admin Review Desk</span>
        </div>
        <button
          type="button"
          onClick={() => void loadQueue()}
          disabled={loading}
          aria-label="Refresh moderation queue"
          className="flex min-h-12 min-w-12 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFF8EB] text-[#3B2114] hover:bg-[#F4E4C8] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Filter tabs */}
      <div
        role="tablist"
        aria-label="Moderation categories"
        className="grid grid-cols-3 gap-1.5"
      >
        {(
          [
            {id: 'pending', label: `Pending (${pendingQuotes.length})`},
            {id: 'reported', label: `Reported (${reportedQuotes.length})`},
            {id: 'approved', label: `Live (${approvedQuotes.length})`},
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTab(item.id);
                setRejectingId(null);
              }}
              className={`min-h-12 rounded-xl border-2 px-2 font-display text-xs font-bold ${
                active
                  ? 'border-[#3B2114] bg-[#5C3118] text-[#FFF8EB]'
                  : 'border-[#D4BA92] bg-[#FFF8EB] text-[#3B2114]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border-2 border-[#3B2114] bg-[#FFF0B8] px-3 py-2 text-xs font-bold text-[#3B2114]"
        >
          {statusMessage}
        </div>
      )}

      {visibleQuotes.length === 0 ? (
        <div className="toy-card rounded-2xl bg-[#FFFDF7] p-5 text-center">
          <p className="font-display text-sm font-bold text-[#3B2114]">
            {loading ? 'Loading queue...' : 'All clear!'}
          </p>
          <p className="mt-1 text-xs font-semibold text-[#6E4731]">
            {tab === 'pending'
              ? 'No pending quotes waiting for review.'
              : tab === 'reported'
                ? 'No open community reports right now.'
                : 'No approved quotes yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleQuotes.map((quote) => {
            const quoteReports = reportsByQuoteId.get(quote.id) ?? [];
            const isBusy = busyId === quote.id;
            const isRejecting = rejectingId === quote.id;

            return (
              <div
                key={quote.id}
                className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3"
              >
                <div>
                  <p className="text-xs font-bold leading-relaxed text-[#3B2114]">
                    &ldquo;{quote.text}&rdquo;
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-[#6E4731]">
                    By {quote.publicAuthorName} ({quote.attributionMode})
                    {quote.reportCount > 0 &&
                      ` · ${quote.reportCount} report${quote.reportCount === 1 ? '' : 's'}`}
                  </p>
                </div>

                {quoteReports.length > 0 && (
                  <div className="space-y-1 rounded-xl border border-[#E5B8C0] bg-[#FFF0F3] p-2">
                    <p className="font-display text-[11px] font-bold text-[#8A162D]">
                      Open Reports ({quoteReports.length})
                    </p>
                    {quoteReports.map((rep) => (
                      <p
                        key={rep.id}
                        className="text-[11px] font-semibold text-[#5C1A28]"
                      >
                        &bull; {rep.reason}
                        {rep.details ? `: "${rep.details}"` : ''}
                      </p>
                    ))}
                  </div>
                )}

                {tab === 'pending' && !isRejecting && (
                  <div className="flex items-center gap-2">
                    <ActionButton
                      variant="buy"
                      disabled={isBusy}
                      className="flex-1"
                      onClick={() => void handleApprove(quote.id)}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Approve
                    </ActionButton>
                    <ActionButton
                      variant="danger"
                      disabled={isBusy}
                      className="flex-1"
                      onClick={() => {
                        setRejectingId(quote.id);
                        setRejectionReason('');
                      }}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                      Reject
                    </ActionButton>
                  </div>
                )}

                {tab === 'pending' && isRejecting && (
                  <div className="space-y-2 border-t border-[#E5D3B5] pt-2">
                    <div className="flex flex-wrap gap-1.5">
                      {REJECTION_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setRejectionReason(preset)}
                          className="min-h-10 rounded-lg border border-[#D4BA92] bg-[#FFF8EB] px-2.5 text-[11px] font-bold text-[#3B2114] hover:bg-[#F4E4C8]"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      maxLength={120}
                      placeholder="Optional rejection reason..."
                      aria-label="Rejection reason"
                      className="min-h-12 w-full rounded-xl border-2 border-[#3B2114] bg-[#FFF8EB] px-3 text-xs font-semibold text-[#3B2114]"
                    />
                    <div className="flex items-center gap-2">
                      <ActionButton
                        variant="secondary"
                        className="flex-1"
                        onClick={() => setRejectingId(null)}
                      >
                        Cancel
                      </ActionButton>
                      <ActionButton
                        variant="danger"
                        disabled={isBusy}
                        className="flex-1"
                        onClick={() => void handleReject(quote.id)}
                      >
                        Confirm Reject
                      </ActionButton>
                    </div>
                  </div>
                )}

                {tab === 'reported' && (
                  <div className="flex items-center gap-2">
                    <ActionButton
                      variant="secondary"
                      disabled={isBusy}
                      className="flex-1"
                      onClick={() => void handleDismissReports(quote.id)}
                    >
                      Keep &amp; Dismiss
                    </ActionButton>
                    <ActionButton
                      variant="danger"
                      disabled={isBusy}
                      className="flex-1"
                      onClick={() => void handleRemove(quote.id)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Remove
                    </ActionButton>
                  </div>
                )}

                {tab === 'approved' && (
                  <div className="flex items-center gap-2">
                    <ActionButton
                      variant={quote.featured ? 'secondary' : 'golden'}
                      disabled={isBusy}
                      className="flex-1"
                      onClick={() =>
                        void handleToggleFeatured(quote.id, !quote.featured)
                      }
                    >
                      <Pin className="h-4 w-4" aria-hidden="true" />
                      {quote.featured ? 'Unpin QOTD' : 'Pin Quote of Day'}
                    </ActionButton>
                    <ActionButton
                      variant="danger"
                      disabled={isBusy}
                      className="flex-1"
                      onClick={() => void handleRemove(quote.id)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Remove
                    </ActionButton>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </BottomSheet>
  );
}
