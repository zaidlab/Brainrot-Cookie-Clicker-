import {useEffect, useState} from 'react';
import {getGameKernel} from '../../core';
import {AuraShardSvg, AwardMedalSvg} from '../components/GameArtIcons';
import {useGameState} from '../hooks/useGameState';

interface ToastMessage {
  id: number;
  kind: 'golden' | 'achievement' | 'prestige';
  title: string;
  subtitle?: string;
}

let nextToastId = 1;

export function GoldenCookieOverlay() {
  const state = useGameState();
  const kernel = getGameKernel();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const timers = new Set<number>();

    const pushToast = (toast: Omit<ToastMessage, 'id'>) => {
      const id = nextToastId++;
      setToasts((prev) => [...prev.slice(-2), {...toast, id}]);
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
      timers.add(timer);
    };

    const unsubGolden = kernel.events.on('golden:claimed', (payload) => {
      pushToast({
        kind: 'golden',
        title: 'Golden Cookie!',
        subtitle: payload.label,
      });
    });

    const unsubAchievement = kernel.events.on(
      'achievement:unlocked',
      (payload) => {
        pushToast({
          kind: 'achievement',
          title: `Award: ${payload.name}`,
          subtitle: payload.description,
        });
      },
    );

    const unsubPrestige = kernel.events.on('prestige:ascended', (payload) => {
      pushToast({
        kind: 'prestige',
        title: `Ascended (+${payload.shardsGained} Aura Shards)`,
        subtitle: 'Permanent global bonus active',
      });
    });

    return () => {
      unsubGolden();
      unsubAchievement();
      unsubPrestige();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [kernel]);

  const golden = state.activeGoldenCookie;

  return (
    <>
      {golden && (
        <button
          type="button"
          onClick={() => kernel.claimGoldenCookie()}
          aria-label="Tap Golden Cookie for bonus"
          className="animate-golden-bob fixed z-30 flex h-17 w-17 items-center justify-center rounded-full border-[3px] border-[#3B2114] bg-[#FFC83D] shadow-[0_5px_0_#3B2114,0_0_24px_rgba(255,214,68,0.85)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
          style={{
            left: `${golden.xPercent}%`,
            top: `${golden.yPercent}%`,
          }}
        >
          <svg
            viewBox="0 0 64 64"
            className="h-13 w-13"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="32" cy="32" r="27" fill="#F5A623" stroke="#3B2114" strokeWidth="3" />
            <circle cx="32" cy="32" r="21" fill="#FFD95A" />
            <ellipse
              cx="23"
              cy="20"
              rx="8"
              ry="4.5"
              transform="rotate(-25 23 20)"
              fill="#FFFCE0"
              opacity="0.9"
            />
            <circle cx="24" cy="30" r="3.8" fill="#6E3B08" />
            <circle cx="39" cy="24" r="3.4" fill="#6E3B08" />
            <circle cx="42" cy="39" r="4" fill="#6E3B08" />
            <circle cx="26" cy="43" r="3.2" fill="#6E3B08" />
          </svg>
        </button>
      )}

      {toasts.length > 0 && (
        <div
          className="pointer-events-none fixed inset-x-0 top-27 z-40 flex flex-col items-center gap-2 px-4"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="animate-toast-pop toy-panel flex w-full max-w-sm items-center gap-3 rounded-2xl px-3.5 py-2.5"
            >
              {toast.kind === 'achievement' ? (
                <AwardMedalSvg unlocked />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFF0B8]">
                  <AuraShardSvg className="h-7 w-7" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-bold text-[#3B2114]">
                  {toast.title}
                </p>
                {toast.subtitle && (
                  <p className="truncate text-xs font-semibold text-[#6E4731]">
                    {toast.subtitle}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
