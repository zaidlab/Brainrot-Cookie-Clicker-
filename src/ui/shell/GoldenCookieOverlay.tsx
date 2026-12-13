import {ShieldAlert, Sparkles} from 'lucide-react';
import {useEffect, useState} from 'react';
import {formatCookies, getGameKernel} from '../../core';
import {AuraShardSvg, AwardMedalSvg} from '../components/GameArtIcons';
import {useGameState} from '../hooks/useGameState';

interface ToastMessage {
  id: number;
  kind: 'golden' | 'achievement' | 'prestige' | 'charm' | 'heist';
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

    const unsubs = [
      kernel.events.on('golden:claimed', (payload) => {
        pushToast({
          kind: 'golden',
          title: 'Golden Cookie!',
          subtitle: payload.label,
        });
      }),
      kernel.events.on('achievement:unlocked', (payload) => {
        pushToast({
          kind: 'achievement',
          title: `Award: ${payload.name}`,
          subtitle: payload.description,
        });
      }),
      kernel.events.on('prestige:ascended', (payload) => {
        pushToast({
          kind: 'prestige',
          title: `Ascended (+${payload.shardsGained} Aura Shards)`,
          subtitle: 'Permanent global bonus active',
        });
      }),
      kernel.events.on('collection:charm_discovered', (payload) => {
        pushToast({
          kind: 'charm',
          title: `Crumb Dex: ${payload.name}`,
          subtitle: '+2% permanent CPS · Equip in 3D Orbit!',
        });
      }),
      kernel.events.on('collection:secret_unlocked', (payload) => {
        pushToast({
          kind: 'achievement',
          title: `Secret Feat: ${payload.name}`,
          subtitle: payload.description,
        });
      }),
      kernel.events.on('alchemy:mutation_started', (payload) => {
        pushToast({
          kind: 'charm',
          title: `Mutation: ${payload.name}`,
          subtitle: payload.isNewDiscovery
            ? 'New Alchemy Recipe recorded!'
            : 'Cookie mutation active!',
        });
      }),
      kernel.events.on('heist:completed', (payload) => {
        pushToast({
          kind: 'heist',
          title: `Vault Heist Tier ${payload.locksCracked}!`,
          subtitle: `Looted +${formatCookies(payload.totalBonusCookies)} from ${payload.rivalName}`,
        });
      }),
      kernel.events.on('multiverse:dimension_completed', (payload) => {
        pushToast({
          kind: 'prestige',
          title: `Relic Unlocked: ${payload.relicName}`,
          subtitle: 'Permanent cross-timeline bonus earned!',
        });
      }),
    ];

    return () => {
      for (const unsub of unsubs) unsub();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [kernel]);

  const golden = state.activeGoldenCookie;
  const isVaultBreach = golden?.variant === 'vault_breach';

  return (
    <>
      {golden && (
        <button
          type="button"
          onClick={() => kernel.claimGoldenCookie()}
          aria-label={
            isVaultBreach
              ? 'Tap Armored Vault Cookie to launch 20-second Cookie Vault Heist'
              : 'Tap Golden Cookie for bonus'
          }
          className={`animate-golden-bob absolute z-30 flex h-17 w-17 items-center justify-center rounded-full border-[3px] border-[#3B2114] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114] ${
            isVaultBreach
              ? 'bg-[#2563EB] shadow-[0_5px_0_#3B2114,0_0_24px_rgba(59,130,246,0.9)]'
              : 'bg-[#FFC83D] shadow-[0_5px_0_#3B2114,0_0_24px_rgba(255,214,68,0.85)]'
          }`}
          style={{
            left: `${golden.xPercent}%`,
            top: `${golden.yPercent}%`,
          }}
        >
          {isVaultBreach ? (
            <div className="flex flex-col items-center justify-center text-white">
              <ShieldAlert className="h-7 w-7 text-[#FDE047]" aria-hidden="true" />
              <span className="font-display text-[9px] font-extrabold uppercase leading-none">
                VAULT
              </span>
            </div>
          ) : (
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
          )}
        </button>
      )}

      {toasts.length > 0 && (
        <div
          className="pointer-events-none absolute inset-x-0 top-27 z-40 flex flex-col items-center gap-2 px-4"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="animate-toast-pop toy-panel flex w-full max-w-sm items-center gap-3 rounded-2xl px-3.5 py-2.5"
            >
              {toast.kind === 'achievement' ? (
                <AwardMedalSvg unlocked />
              ) : toast.kind === 'heist' ? (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#2563EB] text-white">
                  <ShieldAlert className="h-6 w-6" aria-hidden="true" />
                </div>
              ) : toast.kind === 'charm' ? (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#F3E8FF] text-[#6B21A8]">
                  <Sparkles className="h-6 w-6" aria-hidden="true" />
                </div>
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
