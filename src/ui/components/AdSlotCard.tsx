import {Sparkles, Wrench, Zap} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {getGameKernel} from '../../core';
import {
  formatCooldownShort,
  getAdSenseConfig,
  getPlacementCooldownRemaining,
  requestRewardedAd,
  type RewardedPlacementId,
} from '../../services/adService';
import {
  isOnlineEligible,
  updateConsentPreferences,
} from '../../services/privacyService';
import {useGameState} from '../hooks/useGameState';
import {usePrivacyState} from '../hooks/usePrivacyState';

interface AdSlotCardProps {
  compact?: boolean;
}

export function AdSlotCard({compact = false}: AdSlotCardProps) {
  const state = useGameState();
  const privacy = usePrivacyState();
  const kernel = getGameKernel();
  const [busyId, setBusyId] = useState<RewardedPlacementId | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const adInsRef = useRef<HTMLModElement | null>(null);

  const adsAllowed = isOnlineEligible(privacy) && privacy.rewardedAdsConsent;
  const adSense = adsAllowed ? getAdSenseConfig() : null;

  useEffect(() => {
    if (!adsAllowed) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [adsAllowed]);

  useEffect(() => {
    if (!adSense || !adInsRef.current) return;
    try {
      const win = window as unknown as {adsbygoogle?: unknown[]};
      win.adsbygoogle = win.adsbygoogle ?? [];
      win.adsbygoogle.push({});
    } catch {
      // Ignore duplicate or blocked AdSense push.
    }
  }, [adSense]);

  if (!isOnlineEligible(privacy)) {
    return null;
  }

  if (!adsAllowed) {
    return (
      <section
        aria-label="Opt-in Sponsor Boosts"
        className={`border-t-[3px] border-[#3B2114] bg-[#FFF8EB] ${
          compact ? 'px-3 py-2.5' : 'rounded-2xl border-[3px] p-3'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-display text-xs font-bold text-[#3B2114]">
              Optional Rewarded Sponsor Boosts
            </p>
            <p className="text-[11px] font-semibold text-[#6E4731]">
              Currently off in your Privacy Settings. Enable only if you want optional rewarded boosts.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateConsentPreferences({
                rewardedAdsConsent: true,
                source: 'settings',
              })
            }
            className="toy-btn min-h-10 shrink-0 rounded-xl bg-[#FFF0B8] px-3 py-1.5 font-display text-xs font-bold text-[#3B2114] hover:bg-[#FFE38A]"
          >
            Enable Opt-In Boosts
          </button>
        </div>
      </section>
    );
  }

  const hasFactories = Object.keys(state.empire.factoriesById).length > 0;
  const hasActiveGolden = Boolean(state.activeGoldenCookie);
  const hasSponsorBoost = state.activeBuffs.some(
    (b) => b.type === 'sponsor_boost' && b.expiresAt > now,
  );

  const cpsCd = getPlacementCooldownRemaining('cps_2x', now);
  const tuneCd = getPlacementCooldownRemaining('factory_tuneup', now);
  const goldenCd = getPlacementCooldownRemaining('golden_summon', now);

  const triggerBoost = async (placementId: RewardedPlacementId) => {
    if (busyId) return;
    setBusyId(placementId);
    setFeedback(null);
    try {
      const res = await requestRewardedAd(placementId);
      if (!res.completed) {
        setFeedback(res.reason ?? 'Sponsor break skipped.');
        return;
      }

      if (placementId === 'cps_2x') {
        kernel.activateSponsorBoost(2, 20 * 60);
        setFeedback('2× Bakery Boost active for 20 minutes!');
      } else if (placementId === 'factory_tuneup') {
        const name = kernel.emergencyTuneUpFactory();
        setFeedback(
          name ? `${name} restored to 100%!` : 'No factories owned yet.',
        );
      } else if (placementId === 'golden_summon') {
        const spawned = kernel.summonGoldenCookie();
        setFeedback(
          spawned
            ? 'Golden Cookie dropped on the stage!'
            : 'Claim the active Golden Cookie first.',
        );
      }
      setNow(Date.now());
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      aria-label="Opt-in Sponsor Boosts"
      className={`border-t-[3px] border-[#3B2114] bg-[#FFF8EB] ${
        compact ? 'px-3 py-2.5' : 'rounded-2xl border-[3px] p-3'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-xs font-bold text-[#3B2114]">
          Opt-In Sponsor Boosts
        </p>
        {feedback && (
          <span className="truncate text-[11px] font-bold text-[#0F8052]">
            {feedback}
          </span>
        )}
      </div>

      <div className="mt-2 grid grid-cols-3 gap-1.5">
        <button
          type="button"
          disabled={Boolean(busyId) || cpsCd > 0 || hasSponsorBoost}
          onClick={() => void triggerBoost('cps_2x')}
          aria-label="Watch sponsor break for 2x CPS for 20 minutes"
          className="toy-btn flex min-h-12 flex-col items-center justify-center rounded-xl bg-[#FFF0B8] px-1.5 py-1.5 text-center text-[#3B2114] hover:bg-[#FFE38A] disabled:opacity-55"
        >
          <Zap className="h-4 w-4 text-[#B86300]" aria-hidden="true" />
          <span className="mt-0.5 font-display text-[11px] font-bold leading-tight whitespace-nowrap">
            2× CPS
          </span>
          <span className="font-mono tabular-nums text-[10px] font-bold text-[#6E4731]">
            {hasSponsorBoost
              ? 'Active'
              : cpsCd > 0
                ? formatCooldownShort(cpsCd)
                : '20 min'}
          </span>
        </button>

        <button
          type="button"
          disabled={Boolean(busyId) || goldenCd > 0 || hasActiveGolden}
          onClick={() => void triggerBoost('golden_summon')}
          aria-label="Watch sponsor break to summon a Golden Cookie"
          className="toy-btn flex min-h-12 flex-col items-center justify-center rounded-xl bg-[#FFE6F0] px-1.5 py-1.5 text-center text-[#3B2114] hover:bg-[#FFD1E3] disabled:opacity-55"
        >
          <Sparkles className="h-4 w-4 text-[#B82540]" aria-hidden="true" />
          <span className="mt-0.5 font-display text-[11px] font-bold leading-tight whitespace-nowrap">
            Golden
          </span>
          <span className="font-mono tabular-nums text-[10px] font-bold text-[#6E4731]">
            {hasActiveGolden
              ? 'On Stage'
              : goldenCd > 0
                ? formatCooldownShort(goldenCd)
                : 'Summon'}
          </span>
        </button>

        <button
          type="button"
          disabled={Boolean(busyId) || tuneCd > 0 || !hasFactories}
          onClick={() => void triggerBoost('factory_tuneup')}
          aria-label="Watch sponsor break for a free factory tune-up"
          className="toy-btn flex min-h-12 flex-col items-center justify-center rounded-xl bg-[#D6F7E8] px-1.5 py-1.5 text-center text-[#3B2114] hover:bg-[#BBEFD8] disabled:opacity-55"
        >
          <Wrench className="h-4 w-4 text-[#0A6B44]" aria-hidden="true" />
          <span className="mt-0.5 font-display text-[11px] font-bold leading-tight whitespace-nowrap">
            Tune-Up
          </span>
          <span className="font-mono tabular-nums text-[10px] font-bold text-[#6E4731]">
            {!hasFactories
              ? 'No Plant'
              : tuneCd > 0
                ? formatCooldownShort(tuneCd)
                : 'Free Fix'}
          </span>
        </button>
      </div>

      {adSense && (
        <div className="mt-2.5 overflow-hidden rounded-xl border border-[#DFC7A0] bg-[#FFFDF7] p-1 text-center">
          <ins
            ref={adInsRef}
            className="adsbygoogle block"
            style={{display: 'block', minHeight: '90px'}}
            data-ad-client={adSense.client}
            data-ad-slot={adSense.slot}
            data-ad-format="horizontal"
            data-full-width-responsive="true"
          />
        </div>
      )}
    </section>
  );
}
