import {Sparkles, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import {getGameKernel} from '../../core';
import {BRAINROT_EVENT_BY_ID} from '../../data';
import {ActionButton} from '../components/ActionButton';
import {useGameState} from '../hooks/useGameState';

export function BrainrotEventBanner() {
  const state = useGameState();
  const kernel = getGameKernel();
  const active = state.activeBrainrotEvent;
  const [expanded, setExpanded] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setExpanded(false);
  }, [active?.instanceId]);

  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [active]);

  if (!active) return null;
  const def = BRAINROT_EVENT_BY_ID[active.eventId];
  if (!def) return null;

  const remainingSec = Math.max(1, Math.ceil((active.expiresAt - now) / 1000));

  return (
    <div
      className="pointer-events-auto mx-auto mt-2 w-full max-w-md rounded-2xl border-[2.5px] border-[#3B2114] bg-[#FFF5CF] p-2.5 shadow-[0_4px_0_#3B2114]"
      role="region"
      aria-label={`Live Bakery Event: ${def.title}`}
    >
      {!expanded ? (
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="font-mono tabular-nums text-[10px] font-extrabold uppercase tracking-wide text-[#8A4F00]">
              {def.tag} · {remainingSec}s
            </p>
            <p className="truncate font-display text-xs font-bold text-[#3B2114]">
              {def.title}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="toy-btn flex min-h-12 items-center gap-1 rounded-xl bg-[#FFC83D] px-3 font-display text-xs font-bold text-[#3B2114] hover:bg-[#F5B922]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Decide</span>
            </button>
            <button
              type="button"
              onClick={() => kernel.dismissBrainrotEvent()}
              aria-label="Skip event"
              className="flex min-h-12 min-w-12 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFFDF7] text-[#3B2114] hover:bg-[#F4E4C8]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono tabular-nums text-[10px] font-extrabold uppercase tracking-wide text-[#8A4F00]">
                {def.tag} · {remainingSec}s left
              </p>
              <p className="font-display text-sm font-bold text-[#3B2114]">
                {def.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => kernel.dismissBrainrotEvent()}
              aria-label="Dismiss event"
              className="flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFFDF7] text-[#3B2114]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="text-xs font-semibold leading-relaxed text-[#3B2114]">
            {def.prompt(state.empire.brand.name, active.crewName)}
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {def.choices.map((choice, idx) => (
              <ActionButton
                key={choice.id}
                variant={idx === 0 ? 'buy' : 'golden'}
                className="flex-col items-start gap-0.5 px-3 py-2 text-left"
                onClick={() => kernel.resolveBrainrotEvent(choice.id)}
              >
                <span className="font-display text-xs font-bold leading-tight">
                  {choice.label}
                </span>
                <span className="font-mono text-[10px] font-bold opacity-90">
                  {choice.hint}
                </span>
              </ActionButton>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
