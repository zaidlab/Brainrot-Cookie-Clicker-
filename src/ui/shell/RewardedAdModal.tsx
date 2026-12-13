import {PlayCircle, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import {
  registerPreviewAdHandler,
  type PreviewAdRequest,
} from '../../services/adService';
import {ActionButton} from '../components/ActionButton';

export function RewardedAdModal() {
  const [request, setRequest] = useState<PreviewAdRequest | null>(null);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    registerPreviewAdHandler((nextReq) => {
      setRequest(nextReq);
      setRemaining(nextReq.durationSeconds);
    });
    return () => registerPreviewAdHandler(null);
  }, []);

  useEffect(() => {
    if (!request || remaining <= 0) return;
    const id = window.setTimeout(() => {
      setRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [request, remaining]);

  if (!request) return null;

  const readyToClaim = remaining <= 0;
  const pct = Math.min(
    100,
    Math.round(
      ((request.durationSeconds - remaining) /
        Math.max(1, request.durationSeconds)) *
        100,
    ),
  );

  const handleClose = (completed: boolean) => {
    const resolve = request.resolve;
    setRequest(null);
    resolve(completed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B2114]/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rewarded-ad-title"
    >
      <div className="toy-panel w-full max-w-sm overflow-hidden rounded-3xl bg-[#FFF8EB]">
        <div className="flex items-center justify-between border-b-[3px] border-[#3B2114] bg-[#5C3118] px-4 py-3 text-[#FFF8EB]">
          <div className="flex items-center gap-2">
            <PlayCircle className="h-5 w-5 text-[#FFC83D]" aria-hidden="true" />
            <h2
              id="rewarded-ad-title"
              className="font-display text-base font-bold tracking-wide"
            >
              Sponsor Break
            </h2>
          </div>
          <button
            type="button"
            onClick={() => handleClose(false)}
            aria-label="Cancel sponsor break"
            className="flex min-h-10 min-w-10 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFF8EB] text-[#3B2114] hover:bg-[#F4E4C8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-4">
          <div className="rounded-2xl border-2 border-[#3B2114] bg-[#FFF5CF] p-3.5 text-center">
            <p className="font-display text-xs font-bold uppercase tracking-wider text-[#6E4731]">
              Opt-In Reward
            </p>
            <p className="mt-0.5 font-display text-lg font-bold text-[#3B2114]">
              {request.placement.title}
            </p>
            <p className="mt-1 text-xs font-semibold text-[#6E4731]">
              {request.placement.description}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono tabular-nums text-xs font-bold text-[#3B2114]">
              <span>
                {readyToClaim ? 'Reward Ready' : 'Sponsor Preview'}
              </span>
              <span>{readyToClaim ? 'Done' : `${remaining}s`}</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[#3B2114] bg-[#EADBC2]">
              <div
                className="h-full rounded-full bg-[#19B574] transition-all duration-300"
                style={{width: `${pct}%`}}
              />
            </div>
            <p className="text-[11px] font-semibold text-[#6E4731]">
              When deployed to CrazyGames, Poki, or Google H5 Ads, this slot
              automatically runs their native rewarded video SDK.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <ActionButton
              variant="secondary"
              className="flex-1"
              onClick={() => handleClose(false)}
            >
              Skip
            </ActionButton>
            <ActionButton
              variant="buy"
              disabled={!readyToClaim}
              className="flex-1"
              onClick={() => handleClose(true)}
            >
              {readyToClaim ? 'Claim Reward' : `Wait ${remaining}s`}
            </ActionButton>
          </div>
        </div>
      </div>
    </div>
  );
}
