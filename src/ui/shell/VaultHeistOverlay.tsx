import {Lock, ShieldAlert, Unlock} from 'lucide-react';
import {useEffect, useState} from 'react';
import {formatCookies, getGameKernel} from '../../core';
import {useGameState} from '../hooks/useGameState';

export function VaultHeistOverlay() {
  const state = useGameState();
  const kernel = getGameKernel();
  const heist = state.activeVaultHeist;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!heist) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 120);
    return () => window.clearInterval(id);
  }, [heist?.id]);

  if (!heist) return null;

  const remainingMs = Math.max(0, heist.expiresAt - now);
  const remainingSec = (remainingMs / 1000).toFixed(1);
  const progressPct = Math.min(
    100,
    Math.round((heist.tapsInCurrentLock / heist.tapsRequiredPerLock) * 100),
  );

  return (
    <div
      role="region"
      aria-label="Cookie Vault Heist active"
      className="pointer-events-none absolute inset-x-0 bottom-20 z-30 flex justify-center px-3 sm:bottom-24"
    >
      <div className="toy-panel pointer-events-auto w-full max-w-md space-y-2 rounded-2xl border-[3px] border-[#3B2114] bg-[#EFF6FF] p-3 shadow-[0_6px_0_#3B2114]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#2563EB] text-white">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-[#1E3A8A]">
                Vault Heist · {heist.rivalName}
              </p>
              <p className="font-mono tabular-nums text-[11px] font-bold text-[#3B2114]">
                Looted +{formatCookies(heist.totalBonusCookies)} cookies
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-xl border-2 border-[#3B2114] bg-[#FFC83D] px-2.5 py-1 font-mono tabular-nums text-sm font-extrabold text-[#3B2114]">
            {remainingSec}s
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1" aria-label="Vault lock tiers">
            {[1, 2, 3].map((tier) => {
              const cracked = heist.locksCracked >= tier;
              return (
                <span
                  key={tier}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#3B2114] ${
                    cracked
                      ? 'bg-[#19B574] text-white'
                      : 'bg-[#FFF8EB] text-[#5C3118]'
                  }`}
                  aria-label={`Lock ${tier} ${cracked ? 'cracked' : 'locked'}`}
                >
                  {cracked ? (
                    <Unlock className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
              );
            })}
          </div>

          <div className="h-4 flex-1 overflow-hidden rounded-full border-2 border-[#3B2114] bg-[#DBEAFE]">
            <div
              className="h-full rounded-full bg-[#2563EB] transition-all duration-100"
              style={{width: `${progressPct}%`}}
            />
          </div>

          <button
            type="button"
            onClick={() => kernel.tapVaultTumbler()}
            aria-label="Crack vault tumbler lock for 3x progress"
            className="toy-btn min-h-12 shrink-0 rounded-xl bg-[#2563EB] px-3.5 font-display text-xs font-bold text-white hover:bg-[#1D4ED8] active:scale-95"
          >
            Crack Lock!
          </button>
        </div>

        <p className="text-center text-[11px] font-bold text-[#1E40AF]">
          Tap the giant cookie or slam Crack Lock before the 20s alarm!
        </p>
      </div>
    </div>
  );
}
