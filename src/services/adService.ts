import {getPrivacyState, isOnlineEligible} from './privacyService';

export type AdProviderKind = 'crazygames' | 'poki' | 'adsense' | 'preview';

export type RewardedPlacementId =
  | 'cps_2x'
  | 'offline_2x'
  | 'factory_tuneup'
  | 'golden_summon';

export interface RewardedPlacementMeta {
  readonly id: RewardedPlacementId;
  readonly title: string;
  readonly rewardLabel: string;
  readonly description: string;
  readonly cooldownSeconds: number;
}

export const REWARDED_PLACEMENTS: Readonly<
  Record<RewardedPlacementId, RewardedPlacementMeta>
> = {
  cps_2x: {
    id: 'cps_2x',
    title: '2× Bakery Boost',
    rewardLabel: '2× CPS for 20 min',
    description: 'Doubles passive cookie output for 20 minutes (stacks with Frenzy).',
    cooldownSeconds: 10 * 60,
  },
  offline_2x: {
    id: 'offline_2x',
    title: '2× Offline Earnings',
    rewardLabel: 'Double away haul',
    description: 'Doubles your offline cookies and business cash for this session.',
    cooldownSeconds: 0,
  },
  factory_tuneup: {
    id: 'factory_tuneup',
    title: 'Free Factory Tune-Up',
    rewardLabel: '100% Repair & Clear Faults',
    description: 'Instantly restores your most-worn factory and clears active faults.',
    cooldownSeconds: 15 * 60,
  },
  golden_summon: {
    id: 'golden_summon',
    title: 'Summon Golden Cookie',
    rewardLabel: 'Instant Golden Spawn',
    description: 'Drops a fresh Golden Cookie onto the bakery stage immediately.',
    cooldownSeconds: 10 * 60,
  },
};

export interface AdResult {
  readonly completed: boolean;
  readonly provider: AdProviderKind;
  readonly reason?: string;
}

export interface PreviewAdRequest {
  readonly placement: RewardedPlacementMeta;
  readonly durationSeconds: number;
  readonly resolve: (completed: boolean) => void;
}

interface CrazyGamesWindow extends Window {
  CrazyGames?: {
    SDK?: {
      ad?: {
        requestAd: (
          type: 'midgame' | 'rewarded',
          callbacks: {
            adStarted?: () => void;
            adFinished?: () => void;
            adError?: (error: unknown) => void;
          },
        ) => void;
      };
    };
  };
  PokiSDK?: {
    rewardedBreak: (onStart?: () => void) => Promise<boolean>;
  };
  adBreak?: (config: {
    type: 'reward' | 'browse' | 'next';
    name: string;
    beforeAd?: () => void;
    afterAd?: () => void;
    beforeReward?: (showAdFn: () => void) => void;
    adDismissed?: () => void;
    adViewed?: () => void;
    adBreakDone?: (info: {breakStatus?: string}) => void;
  }) => void;
  adsbygoogle?: unknown[];
}

const COOLDOWN_STORAGE_KEY = 'brainrot_ad_cooldowns_v1';

type PreviewHandler = (request: PreviewAdRequest) => void;
let previewHandler: PreviewHandler | null = null;

export function registerPreviewAdHandler(handler: PreviewHandler | null): void {
  previewHandler = handler;
}

export function getAdSenseConfig(): {client: string; slot: string} | null {
  const env = (import.meta as unknown as {env?: Record<string, string | undefined>})
    .env;
  const client = env?.VITE_ADSENSE_CLIENT?.trim() ?? '';
  const slot = env?.VITE_ADSENSE_SLOT?.trim() ?? '';
  if (!client || !slot) return null;
  return {client, slot};
}

export function detectAdProvider(): AdProviderKind {
  const env = (import.meta as unknown as {env?: Record<string, string | undefined>})
    .env;
  const forced = env?.VITE_AD_PROVIDER?.trim().toLowerCase();
  if (
    forced === 'crazygames' ||
    forced === 'poki' ||
    forced === 'adsense' ||
    forced === 'preview'
  ) {
    return forced;
  }

  if (typeof window === 'undefined') return 'preview';
  const win = window as CrazyGamesWindow;
  if (win.CrazyGames?.SDK?.ad?.requestAd) return 'crazygames';
  if (win.PokiSDK?.rewardedBreak) return 'poki';
  if (typeof win.adBreak === 'function') return 'adsense';
  return 'preview';
}

function readCooldowns(): Partial<Record<RewardedPlacementId, number>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(COOLDOWN_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<Record<RewardedPlacementId, number>>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeCooldowns(map: Partial<Record<RewardedPlacementId, number>>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COOLDOWN_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage failures.
  }
}

export function getPlacementCooldownRemaining(
  placementId: RewardedPlacementId,
  now = Date.now(),
): number {
  const map = readCooldowns();
  const readyAt = map[placementId] ?? 0;
  return Math.max(0, Math.ceil((readyAt - now) / 1000));
}

export function markPlacementUsed(
  placementId: RewardedPlacementId,
  now = Date.now(),
): void {
  const meta = REWARDED_PLACEMENTS[placementId];
  if (meta.cooldownSeconds <= 0) return;
  const map = readCooldowns();
  map[placementId] = now + meta.cooldownSeconds * 1000;
  writeCooldowns(map);
}

export function formatCooldownShort(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  if (mins <= 0) return `${rem}s`;
  return `${mins}m ${String(rem).padStart(2, '0')}s`;
}

export async function requestRewardedAd(
  placementId: RewardedPlacementId,
): Promise<AdResult> {
  const privacy = getPrivacyState();
  if (!isOnlineEligible(privacy) || !privacy.rewardedAdsConsent) {
    return {
      completed: false,
      provider: 'preview',
      reason: 'Optional rewarded sponsor breaks are disabled in Privacy Settings.',
    };
  }
  const placement = REWARDED_PLACEMENTS[placementId];
  const provider = detectAdProvider();
  const win = typeof window !== 'undefined' ? (window as CrazyGamesWindow) : null;

  if (provider === 'crazygames' && win?.CrazyGames?.SDK?.ad?.requestAd) {
    const completed = await new Promise<boolean>((resolve) => {
      win.CrazyGames!.SDK!.ad!.requestAd('rewarded', {
        adFinished: () => resolve(true),
        adError: () => resolve(false),
      });
    });
    if (completed) markPlacementUsed(placementId);
    return {completed, provider};
  }

  if (provider === 'poki' && win?.PokiSDK?.rewardedBreak) {
    try {
      const completed = await win.PokiSDK.rewardedBreak();
      if (completed) markPlacementUsed(placementId);
      return {completed, provider};
    } catch {
      return {completed: false, provider, reason: 'Ad unavailable right now.'};
    }
  }

  if (provider === 'adsense' && typeof win?.adBreak === 'function') {
    const completed = await new Promise<boolean>((resolve) => {
      let settled = false;
      const done = (val: boolean) => {
        if (settled) return;
        settled = true;
        resolve(val);
      };
      win.adBreak!({
        type: 'reward',
        name: placementId,
        beforeReward: (showAdFn) => showAdFn(),
        adViewed: () => done(true),
        adDismissed: () => done(false),
        adBreakDone: (info) => {
          if (info?.breakStatus !== 'viewed') done(false);
        },
      });
    });
    if (completed) markPlacementUsed(placementId);
    return {completed, provider};
  }

  // Fallback sponsor preview break when running outside a game portal / AdSense host
  if (previewHandler) {
    const completed = await new Promise<boolean>((resolve) => {
      previewHandler!({
        placement,
        durationSeconds: 5,
        resolve,
      });
    });
    if (completed) markPlacementUsed(placementId);
    return {completed, provider: 'preview'};
  }

  return {
    completed: false,
    provider: 'preview',
    reason: 'Rewarded sponsor break is unavailable.',
  };
}
