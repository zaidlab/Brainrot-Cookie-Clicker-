import {Palette} from 'lucide-react';
import {useEffect, useState} from 'react';
import {GAME_CONFIG} from '../../config/gameConfig';
import {
  canUnlockHQ,
  formatCash,
  formatCashRate,
  formatCookies,
  formatRate,
  getActiveAlchemyMutation,
  getActiveDimensionDefinition,
  getCookiesPerClick,
  getCookiesPerSecond,
  getFactoryAlertCount,
  getFinanceSnapshot,
} from '../../core';
import {EmpireHQButtonSvg} from '../components/EmpireArtIcons';
import {GearToySvg} from '../components/GameArtIcons';
import {IconButton} from '../components/IconButton';
import {MetricReadout} from '../components/MetricReadout';
import {useGameState} from '../hooks/useGameState';
import {BrainrotEventBanner} from './BrainrotEventBanner';
import {NewsTickerBar} from './NewsTickerBar';

interface GameHUDProps {
  isDesktop?: boolean;
  onOpenEmpire: () => void;
  onOpenAppearance?: () => void;
  onOpenNews: () => void;
  onOpenCommunity: () => void;
  onOpenMorningShow?: () => void;
  onOpenSettings: () => void;
}

export function GameHUD({
  isDesktop = false,
  onOpenEmpire,
  onOpenAppearance,
  onOpenNews,
  onOpenCommunity,
  onOpenMorningShow,
  onOpenSettings,
}: GameHUDProps) {
  const state = useGameState();
  const [now, setNow] = useState(() => Date.now());

  const hasTimedEffects =
    state.activeBuffs.length > 0 || Boolean(state.collection.activeMutation);
  useEffect(() => {
    if (!hasTimedEffects) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [hasTimedEffects]);

  const cps = getCookiesPerSecond(state, now);
  const cpc = getCookiesPerClick(state, now);
  const activeBuffs = state.activeBuffs.filter((b) => b.expiresAt > now);
  const activeMutation = getActiveAlchemyMutation(state, now);
  const activeDim = getActiveDimensionDefinition(state);
  const hqReady = canUnlockHQ(state);
  const hqUnlocked = state.empire.hqUnlocked;
  const finance = hqUnlocked ? getFinanceSnapshot(state, now) : null;
  const unreadNews = state.empire.unreadNewsCount;
  const factoryAlerts = hqUnlocked ? getFactoryAlertCount(state, now) : 0;

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-30 pt-safe px-3">
      <div className="mx-auto grid w-full max-w-md grid-cols-[48px_1fr_48px] items-start gap-2">
        <div className="pointer-events-auto relative flex justify-start">
          {isDesktop && onOpenAppearance ? (
            <IconButton
              label="Customize cookie style and background (Shortcut: C)"
              onClick={onOpenAppearance}
              className="bg-[#FFF8EB] text-[#3B2114]"
            >
              <Palette className="h-5 w-5" aria-hidden="true" />
            </IconButton>
          ) : (
            <>
              <IconButton
                label={
                  hqUnlocked
                    ? `Open ${state.empire.brand.name} HQ, Factories & News`
                    : 'Open Bakery Headquarters'
                }
                onClick={onOpenEmpire}
                className={hqReady ? 'bg-[#FFC83D]' : ''}
              >
                <EmpireHQButtonSvg className="h-6 w-6" />
              </IconButton>
              {hqReady && (
                <span className="pointer-events-none absolute -top-2 -right-2 rounded-lg border-2 border-[#3B2114] bg-[#CC2E4B] px-1.5 py-0.25 font-display text-[10px] font-bold leading-tight text-white">
                  HQ!
                </span>
              )}
              {!hqReady && factoryAlerts > 0 && (
                <span
                  className="pointer-events-none absolute -top-2 -right-2 rounded-lg border-2 border-[#3B2114] bg-[#CC2E4B] px-1.5 py-0.25 font-mono tabular-nums text-[10px] font-extrabold leading-tight text-white"
                  aria-label={`${factoryAlerts} factories need maintenance`}
                >
                  !{factoryAlerts}
                </span>
              )}
              {!hqReady && factoryAlerts === 0 && unreadNews > 0 && (
                <span
                  className="pointer-events-none absolute -top-2 -right-2 rounded-lg border-2 border-[#3B2114] bg-[#FFC83D] px-1.5 py-0.25 font-mono tabular-nums text-[10px] font-extrabold leading-tight text-[#3B2114]"
                  aria-label={`${unreadNews} unread news articles`}
                >
                  {unreadNews > 9 ? '9+' : unreadNews}
                </span>
              )}
            </>
          )}
        </div>

        <div className="flex flex-col items-center">
          <MetricReadout
            value={formatCookies(state.cookies)}
            label="cookies"
            cpsText={`${formatRate(cps)}/s`}
            cpcText={`+${formatCookies(cpc)}/tap`}
            cashText={hqUnlocked ? formatCash(state.empire.finance.cash) : undefined}
            cashRateText={
              finance ? formatCashRate(finance.netCashPerSec) : undefined
            }
            isThrottled={finance?.isThrottled}
          />

          {hqReady && (
            <button
              type="button"
              onClick={onOpenEmpire}
              className="toy-btn pointer-events-auto mt-2 min-h-10 rounded-2xl bg-[#FFC83D] px-3.5 py-1 font-display text-xs font-bold text-[#3B2114] hover:bg-[#F5B922]"
            >
              Found Bakery HQ ({formatCookies(GAME_CONFIG.empire.hqUnlockCookies)} baked!)
            </button>
          )}

          {(activeBuffs.length > 0 ||
            activeMutation ||
            activeDim.id !== 'prime_bakery') && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              {activeDim.id !== 'prime_bakery' && (
                <span className="rounded-xl border-2 border-[#3B2114] bg-[#F3E8FF] px-2.5 py-0.5 font-display text-xs font-bold text-[#5A318C] shadow-[0_2px_0_#3B2114]">
                  {activeDim.name}
                </span>
              )}
              {activeMutation && (
                <span className="rounded-xl border-2 border-[#3B2114] bg-[#CCFBF1] px-2.5 py-0.5 font-mono tabular-nums text-xs font-extrabold text-[#115E59] shadow-[0_2px_0_#3B2114]">
                  {activeMutation.name} ·{' '}
                  {Math.max(
                    1,
                    Math.ceil((activeMutation.expiresAt - now) / 1000),
                  )}
                  s
                </span>
              )}
              {activeBuffs.map((buff) => {
                const remaining = Math.max(
                  1,
                  Math.ceil((buff.expiresAt - now) / 1000),
                );
                return (
                  <span
                    key={buff.id}
                    className="rounded-xl border-2 border-[#3B2114] bg-[#FFC83D] px-2.5 py-0.5 font-mono tabular-nums text-xs font-extrabold text-[#3B2114] shadow-[0_2px_0_#3B2114]"
                  >
                    {buff.label} · {remaining}s
                  </span>
                );
              })}
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex justify-end">
          <IconButton label="Open settings" onClick={onOpenSettings}>
            <GearToySvg className="h-6 w-6" />
          </IconButton>
        </div>
      </div>

      <NewsTickerBar
        onOpenCommunity={onOpenCommunity}
        onOpenNews={onOpenNews}
        onOpenMorningShow={onOpenMorningShow}
      />
      <BrainrotEventBanner />
    </header>
  );
}
