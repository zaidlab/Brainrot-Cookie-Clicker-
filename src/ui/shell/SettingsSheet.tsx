import {
  LogIn,
  LogOut,
  Newspaper,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {useState} from 'react';
import {formatCookies, getGameKernel} from '../../core';
import {
  BACKGROUND_THEME_BY_ID,
  COOKIE_STYLE_BY_ID,
  type AnimationIntensity,
} from '../../data';
import {ActionButton} from '../components/ActionButton';
import {
  BackgroundPreviewSvg,
  CookiePreviewSvg,
} from '../components/AppearancePreviews';
import {BottomSheet} from '../components/BottomSheet';
import {PWAInstallButton} from '../components/PWAInstallButton';
import {useCommunity} from '../context/CommunityContext';
import {useGameState} from '../hooks/useGameState';

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  onOpenAppearance: () => void;
  onOpenModeration: () => void;
}

const MOTION_OPTIONS: ReadonlyArray<{
  id: AnimationIntensity;
  label: string;
  hint: string;
}> = [
  {
    id: 'calm',
    label: 'Calm',
    hint: 'Steady scenery, subtle cookie breath, crisp tap bursts.',
  },
  {
    id: 'lively',
    label: 'Lively',
    hint: 'Gentle background drift, playful float, soft parallax.',
  },
  {
    id: 'reduced',
    label: 'Reduced',
    hint: 'Static backdrop and minimal motion for comfort & battery.',
  },
];

export function SettingsSheet({
  open,
  onClose,
  onOpenAppearance,
  onOpenModeration,
}: SettingsSheetProps) {
  const state = useGameState();
  const kernel = getGameKernel();
  const {user, isAdmin, signIn, signOut} = useCommunity();
  const [confirmReset, setConfirmReset] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const handleClose = () => {
    setConfirmReset(false);
    setJustSaved(false);
    onClose();
  };

  const handleManualSave = () => {
    kernel.saveNow();
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
  };

  const activeCookie =
    COOKIE_STYLE_BY_ID[state.customization.equippedCookieStyleId];
  const activeBg =
    BACKGROUND_THEME_BY_ID[state.customization.equippedBackgroundThemeId];
  const currentMotion =
    MOTION_OPTIONS.find((m) => m.id === state.settings.animationIntensity) ??
    MOTION_OPTIONS[0];

  return (
    <BottomSheet open={open} title="Bakery Settings" onClose={handleClose}>
      {/* Appearance & Motion */}
      <div className="space-y-2.5">
        <div className="toy-card rounded-2xl p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFE6F0] text-[#3B2114]">
                <Palette className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#3B2114]">
                  Appearance
                </p>
                <p className="truncate text-xs font-semibold text-[#6E4731]">
                  {activeCookie.name} &middot; {activeBg.name}
                </p>
              </div>
            </div>
            <ActionButton
              variant="golden"
              onClick={() => {
                handleClose();
                onOpenAppearance();
              }}
              className="shrink-0 px-3"
            >
              Customize
            </ActionButton>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-[#DFC7A0] bg-[#FFFDF8] p-1.5">
              <CookiePreviewSvg
                styleId={activeCookie.id}
                className="h-9 w-9 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#6E4731]">
                  Cookie
                </p>
                <p className="truncate font-display text-xs font-bold text-[#3B2114]">
                  {activeCookie.name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-[#DFC7A0] bg-[#FFFDF8] p-1.5">
              <div className="h-9 w-11 shrink-0 overflow-hidden rounded-lg border border-[#3B2114]/25">
                <BackgroundPreviewSvg
                  themeId={activeBg.id}
                  className="h-full w-full"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#6E4731]">
                  Theme
                </p>
                <p className="truncate font-display text-xs font-bold text-[#3B2114]">
                  {activeBg.name}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="toy-card rounded-2xl p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#E6F5FF] text-[#3B2114]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-[#3B2114]">
                Animation Intensity
              </p>
              <p className="text-xs font-semibold text-[#6E4731]">
                {currentMotion.hint}
              </p>
            </div>
          </div>
          <div
            role="group"
            aria-label="Animation intensity"
            className="mt-2.5 grid grid-cols-3 gap-1.5"
          >
            {MOTION_OPTIONS.map((option) => {
              const selected = state.settings.animationIntensity === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => kernel.setAnimationIntensity(option.id)}
                  className={`min-h-12 rounded-xl border-2 font-display text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114] ${
                    selected
                      ? 'border-[#3B2114] bg-[#0F8052] text-white shadow-[0_2px_0_#3B2114]'
                      : 'border-[#D4BA92] bg-[#FFF8EB] text-[#3B2114] hover:bg-[#F4E4C8]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="toy-card flex items-center justify-between rounded-2xl px-3.5 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFF0B8] text-[#3B2114]">
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-[#3B2114]">
                Sound
              </p>
              <p className="text-xs font-semibold text-[#6E4731]">
                Crunch, chimes, fanfare
              </p>
            </div>
          </div>
          <ActionButton
            variant={state.settings.muted ? 'secondary' : 'buy'}
            onClick={() => kernel.toggleMute()}
            className="min-w-20"
          >
            {state.settings.muted ? 'Off' : 'On'}
          </ActionButton>
        </div>

        <div className="toy-card flex items-center justify-between rounded-2xl px-3.5 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#D6F7E8] text-[#3B2114]">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-[#3B2114]">
                Haptics
              </p>
              <p className="text-xs font-semibold text-[#6E4731]">
                Android touch vibration
              </p>
            </div>
          </div>
          <ActionButton
            variant={state.settings.hapticsEnabled ? 'buy' : 'secondary'}
            onClick={() => kernel.toggleHaptics()}
            className="min-w-20"
          >
            {state.settings.hapticsEnabled ? 'On' : 'Off'}
          </ActionButton>
        </div>

        <div className="toy-card flex items-center justify-between rounded-2xl px-3.5 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFE8CC] text-[#3B2114]">
              <Newspaper className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-[#3B2114]">
                News Ticker
              </p>
              <p className="text-xs font-semibold text-[#6E4731]">
                Headlines &amp; community quotes
              </p>
            </div>
          </div>
          <ActionButton
            variant={state.settings.newsTickerEnabled ? 'buy' : 'secondary'}
            onClick={() => kernel.toggleNewsTicker()}
            className="min-w-20"
          >
            {state.settings.newsTickerEnabled ? 'On' : 'Off'}
          </ActionButton>
        </div>

        <div className="toy-card space-y-2.5 rounded-2xl p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-[#3B2114]">
                Community Account
              </p>
              <p className="truncate text-xs font-semibold text-[#6E4731]">
                {user
                  ? `Signed in as ${user.displayName ?? 'Verified Baker'}`
                  : 'Optional sign-in to submit or report quotes'}
              </p>
            </div>
            {user ? (
              <ActionButton
                variant="secondary"
                disabled={authBusy}
                onClick={async () => {
                  setAuthBusy(true);
                  try {
                    await signOut();
                  } finally {
                    setAuthBusy(false);
                  }
                }}
                className="shrink-0 px-3"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </ActionButton>
            ) : (
              <ActionButton
                variant="golden"
                disabled={authBusy}
                onClick={async () => {
                  setAuthBusy(true);
                  try {
                    await signIn();
                  } finally {
                    setAuthBusy(false);
                  }
                }}
                className="shrink-0 px-3"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign In
              </ActionButton>
            )}
          </div>

          {isAdmin && (
            <ActionButton
              variant="golden"
              className="w-full"
              onClick={() => {
                handleClose();
                onOpenModeration();
              }}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Open Moderation Queue
            </ActionButton>
          )}
        </div>
      </div>

      <div className="toy-card grid grid-cols-3 gap-2 rounded-2xl bg-[#F4E4C8] p-3 text-center font-mono tabular-nums">
        <div>
          <p className="text-[11px] font-bold text-[#6E4731]">Taps</p>
          <p className="text-sm font-extrabold text-[#3B2114]">
            {formatCookies(state.stats.totalTaps)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold text-[#6E4731]">Golden</p>
          <p className="text-sm font-extrabold text-[#3B2114]">
            {state.stats.goldenCookiesClicked}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold text-[#6E4731]">Lifetime</p>
          <p className="text-sm font-extrabold text-[#3B2114]">
            {formatCookies(state.lifetimeCookiesBaked)}
          </p>
        </div>
      </div>

      <ActionButton
        variant="golden"
        className="w-full"
        onClick={handleManualSave}
      >
        <Save className="h-4 w-4" aria-hidden="true" />
        {justSaved ? 'Saved Locally!' : 'Save Now'}
      </ActionButton>

      <PWAInstallButton />

      <div className="pt-1">
        {!confirmReset ? (
          <ActionButton
            variant="secondary"
            className="w-full"
            onClick={() => setConfirmReset(true)}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Wipe Save Data
          </ActionButton>
        ) : (
          <div className="flex items-center gap-2">
            <ActionButton
              variant="secondary"
              className="flex-1"
              onClick={() => setConfirmReset(false)}
            >
              Cancel
            </ActionButton>
            <ActionButton
              variant="danger"
              className="flex-1"
              onClick={() => {
                kernel.resetProgress();
                setConfirmReset(false);
                onClose();
              }}
            >
              Confirm Wipe
            </ActionButton>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
