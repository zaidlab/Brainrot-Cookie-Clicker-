import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  Home,
  LogIn,
  LogOut,
  Newspaper,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {useState} from 'react';
import {formatCookies, getGameKernel} from '../../core';
import {
  BACKGROUND_THEME_BY_ID,
  COOKIE_STYLE_BY_ID,
  type AnimationIntensity,
} from '../../data';
import type {LegalDocumentId} from '../../data/legalDocuments';
import {trackAnalyticsEvent} from '../../services/analyticsService';
import {
  detectRuntimePlatform,
  updateConsentPreferences,
} from '../../services/privacyService';
import {ActionButton} from '../components/ActionButton';
import {AdSlotCard} from '../components/AdSlotCard';
import {
  BackgroundPreviewSvg,
  CookiePreviewSvg,
} from '../components/AppearancePreviews';
import {BottomSheet} from '../components/BottomSheet';
import {PWAInstallButton} from '../components/PWAInstallButton';
import {useCommunity} from '../context/CommunityContext';
import {useGameState} from '../hooks/useGameState';
import {usePrivacyState} from '../hooks/usePrivacyState';
import {LegalDocumentSheet} from './LegalDocumentSheet';

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  onOpenAppearance: () => void;
  onOpenModeration: () => void;
  onOpenDemoStory?: () => void;
  onReturnToTitle?: () => void;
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

function formatShortDate(iso: string | null): string {
  if (!iso) return 'Not recorded';
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function SettingsSheet({
  open,
  onClose,
  onOpenAppearance,
  onOpenModeration,
  onOpenDemoStory,
  onReturnToTitle,
}: SettingsSheetProps) {
  const state = useGameState();
  const privacy = usePrivacyState();
  const kernel = getGameKernel();
  const {user, isAdmin, signIn, signOut, deleteAccount} = useCommunity();
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [alsoEraseLocalOnDelete, setAlsoEraseLocalOnDelete] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteResult, setDeleteResult] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [showConsentHistory, setShowConsentHistory] = useState(false);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocumentId | null>(
    null,
  );
  const [justSaved, setJustSaved] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [saveCodeInput, setSaveCodeInput] = useState('');
  const [saveMessage, setSaveMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const platform = detectRuntimePlatform();
  const platformLabel =
    platform === 'android_twa'
      ? 'Android App (TWA)'
      : platform === 'installed_pwa'
        ? 'Installed App (PWA)'
        : 'Web Browser';

  const handleClose = () => {
    setConfirmReset(false);
    setConfirmDeleteAccount(false);
    setJustSaved(false);
    setSaveMessage(null);
    onClose();
  };

  const handleManualSave = () => {
    kernel.saveNow();
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
  };

  const handleExportSave = async () => {
    const code = kernel.exportSaveCode();
    setSaveCodeInput(code);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        setSaveMessage({ok: true, text: 'Save code copied to clipboard!'});
        return;
      }
    } catch {
      // Clipboard blocked; leave code in text area for manual copy.
    }
    setSaveMessage({
      ok: true,
      text: 'Save code ready below — copy it to back up.',
    });
  };

  const handleImportSave = () => {
    const result = kernel.importSaveCode(saveCodeInput);
    if (result.ok) {
      setSaveMessage({ok: true, text: 'Save imported! Progress restored.'});
      setSaveCodeInput('');
    } else {
      setSaveMessage({
        ok: false,
        text: result.error ?? 'Could not import that save code.',
      });
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteBusy(true);
    setDeleteResult(null);
    try {
      const res = await deleteAccount(alsoEraseLocalOnDelete);
      setDeleteResult({ok: res.ok, text: res.message});
      if (res.ok) {
        setConfirmDeleteAccount(false);
        setAlsoEraseLocalOnDelete(false);
      }
    } finally {
      setDeleteBusy(false);
    }
  };

  const activeCookie =
    COOKIE_STYLE_BY_ID[state.customization.equippedCookieStyleId];
  const activeBg =
    BACKGROUND_THEME_BY_ID[state.customization.equippedBackgroundThemeId];
  const currentMotion =
    MOTION_OPTIONS.find((m) => m.id === state.settings.animationIntensity) ??
    MOTION_OPTIONS[0];

  return (
    <>
      <BottomSheet open={open} title="Bakery Settings" onClose={handleClose}>
        {onReturnToTitle && (
          <ActionButton
            variant="secondary"
            className="w-full"
            onClick={() => {
              handleClose();
              onReturnToTitle();
            }}
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Return to Title Screen
          </ActionButton>
        )}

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
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#E6F5FF] text-[#3B2114]">
                <VolumeX className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-[#3B2114]">
                  Mute Background Tab
                </p>
                <p className="text-xs font-semibold text-[#6E4731]">
                  Quiet audio while baking in another tab
                </p>
              </div>
            </div>
            <ActionButton
              variant={state.settings.muteInBackground ? 'buy' : 'secondary'}
              onClick={() => kernel.toggleMuteInBackground()}
              className="min-w-20"
            >
              {state.settings.muteInBackground ? 'On' : 'Off'}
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

          {/* Community Account */}
          <div className="toy-card space-y-2.5 rounded-2xl p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#3B2114]">
                  Community Account
                </p>
                <p className="truncate text-xs font-semibold text-[#6E4731]">
                  {user
                    ? `Signed in as ${user.displayName ?? 'Verified Baker'}`
                    : 'Optional Google sign-in for quotes & leaderboards (13+)'}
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

        {/* Privacy, Consent & Legal */}
        <section
          aria-label="Privacy, Consent and Legal"
          className="toy-card space-y-3 rounded-2xl p-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#3B2114]">
                Privacy, Consent &amp; Legal
              </h3>
              <p className="text-xs font-semibold text-[#6E4731]">
                {platformLabel} &middot; Policy v{privacy.policyVersion} &middot;
                Age Status: 13+ Verified
              </p>
            </div>
            <ShieldCheck
              className="h-5 w-5 shrink-0 text-[#0A6B43]"
              aria-hidden="true"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DFC7A0] bg-[#FFFDF7] px-3 py-2">
              <div className="min-w-0">
                <p className="font-display text-xs font-bold text-[#3B2114]">
                  Optional Gameplay Metrics
                </p>
                <p className="text-[11px] font-semibold text-[#6E4731]">
                  First-party non-PII counters only (no third-party SDKs)
                </p>
              </div>
              <ActionButton
                variant={privacy.analyticsConsent ? 'buy' : 'secondary'}
                onClick={() => {
                  const next = !privacy.analyticsConsent;
                  updateConsentPreferences({
                    analyticsConsent: next,
                    source: 'settings',
                  });
                  if (next) {
                    trackAnalyticsEvent('consent_updated', {
                      analytics: true,
                    });
                  }
                }}
                className="min-w-20 shrink-0"
              >
                {privacy.analyticsConsent ? 'On' : 'Off'}
              </ActionButton>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DFC7A0] bg-[#FFFDF7] px-3 py-2">
              <div className="min-w-0">
                <p className="font-display text-xs font-bold text-[#3B2114]">
                  Optional Rewarded Sponsor Boosts
                </p>
                <p className="text-[11px] font-semibold text-[#6E4731]">
                  Opt-in sponsor breaks for bonus boosts (off by default)
                </p>
              </div>
              <ActionButton
                variant={privacy.rewardedAdsConsent ? 'buy' : 'secondary'}
                onClick={() => {
                  updateConsentPreferences({
                    rewardedAdsConsent: !privacy.rewardedAdsConsent,
                    source: 'settings',
                  });
                }}
                className="min-w-20 shrink-0"
              >
                {privacy.rewardedAdsConsent ? 'On' : 'Off'}
              </ActionButton>
            </div>
          </div>

          {/* Legal Document Links */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveLegalDoc('privacy_policy')}
              className="toy-btn flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[#FFF8EB] px-2.5 py-2 font-display text-xs font-bold text-[#3B2114] hover:bg-[#F4E4C8]"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Privacy Policy</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveLegalDoc('terms_of_service')}
              className="toy-btn flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[#FFF8EB] px-2.5 py-2 font-display text-xs font-bold text-[#3B2114] hover:bg-[#F4E4C8]"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Terms of Service</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveLegalDoc('eula')}
              className="toy-btn flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[#FFF8EB] px-2.5 py-2 font-display text-xs font-bold text-[#3B2114] hover:bg-[#F4E4C8]"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>EULA</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveLegalDoc('data_disclosure')}
              className="toy-btn flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[#FFF8EB] px-2.5 py-2 font-display text-xs font-bold text-[#3B2114] hover:bg-[#F4E4C8]"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Data Disclosure</span>
            </button>
          </div>

          {/* Consent History */}
          <div>
            <button
              type="button"
              aria-expanded={showConsentHistory}
              onClick={() => setShowConsentHistory((v) => !v)}
              className="flex min-h-10 w-full items-center justify-between rounded-xl border border-[#DFC7A0] bg-[#F4E4C8]/70 px-3 py-2 text-xs font-bold text-[#3B2114]"
            >
              <span>
                Consent History ({privacy.consentHistory.length}) &middot;
                Updated {formatShortDate(privacy.consentUpdatedAtIso)}
              </span>
              {showConsentHistory ? (
                <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </button>

            {showConsentHistory && (
              <div className="mt-2 space-y-1.5 rounded-xl border border-[#DFC7A0] bg-[#FFFDF7] p-2.5 text-[11px] font-semibold text-[#5C3118]">
                {privacy.consentHistory.length === 0 ? (
                  <p>No consent updates recorded yet.</p>
                ) : (
                  privacy.consentHistory.map((entry, idx) => (
                    <div
                      key={`${entry.timestampIso}_${idx}`}
                      className="flex flex-wrap items-center justify-between gap-1 border-b border-[#EFE0C6] pb-1 last:border-b-0 last:pb-0"
                    >
                      <span className="font-mono text-[#3B2114]">
                        {formatShortDate(entry.timestampIso)}
                      </span>
                      <span>
                        Metrics: {entry.analyticsConsent ? 'On' : 'Off'} &middot;
                        Boosts: {entry.rewardedAdsConsent ? 'On' : 'Off'} (v
                        {entry.policyVersion})
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Cloud Account & Data Deletion */}
          <div className="space-y-2 border-t border-[#E6D2B2] pt-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-display text-xs font-bold text-[#3B2114]">
                  Account &amp; Cloud Data Deletion
                </p>
                <p className="text-[11px] font-semibold text-[#6E4731]">
                  Permanently purges your cloud profile, Bakeoff entries,
                  pending quotes, consent record, and Firebase Auth account.
                </p>
              </div>
            </div>

            {deleteResult && (
              <p
                role="status"
                className={`rounded-xl border px-2.5 py-2 text-xs font-bold ${
                  deleteResult.ok
                    ? 'border-[#0A6B43] bg-[#E5FAEF] text-[#0A6B43]'
                    : 'border-[#9E1F38] bg-[#FFE8ED] text-[#9E1F38]'
                }`}
              >
                {deleteResult.text}
              </p>
            )}

            {user ? (
              !confirmDeleteAccount ? (
                <ActionButton
                  variant="secondary"
                  className="w-full"
                  onClick={() => {
                    setDeleteResult(null);
                    setConfirmDeleteAccount(true);
                  }}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete Cloud Account &amp; Data
                </ActionButton>
              ) : (
                <div className="space-y-2 rounded-xl border-2 border-[#9E1F38] bg-[#FFF2F4] p-3">
                  <p className="text-xs font-bold text-[#9E1F38]">
                    This permanently deletes your Google-linked bakery account
                    and cloud records. This cannot be undone.
                  </p>
                  <label className="flex min-h-10 cursor-pointer items-center gap-2 text-xs font-bold text-[#3B2114]">
                    <input
                      type="checkbox"
                      checked={alsoEraseLocalOnDelete}
                      onChange={(e) =>
                        setAlsoEraseLocalOnDelete(e.target.checked)
                      }
                      className="h-4 w-4 accent-[#9E1F38]"
                    />
                    Also erase local bakery save on this device
                  </label>
                  <div className="flex items-center gap-2">
                    <ActionButton
                      variant="secondary"
                      className="flex-1"
                      disabled={deleteBusy}
                      onClick={() => setConfirmDeleteAccount(false)}
                    >
                      Cancel
                    </ActionButton>
                    <ActionButton
                      variant="danger"
                      className="flex-1"
                      disabled={deleteBusy}
                      onClick={() => void handleDeleteAccount()}
                    >
                      {deleteBusy ? 'Deleting...' : 'Confirm Delete'}
                    </ActionButton>
                  </div>
                </div>
              )
            ) : (
              <p className="rounded-xl bg-[#F4E4C8]/75 px-3 py-2 text-[11px] font-semibold text-[#5C3118]">
                Not signed in to a cloud account. Your game progress lives only
                on this device and can be cleared below using Wipe Save Data.
              </p>
            )}
          </div>
        </section>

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

        <div className="toy-card space-y-2 rounded-2xl p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-display text-sm font-bold text-[#3B2114]">
                Export / Import Save
              </p>
              <p className="text-xs font-semibold text-[#6E4731]">
                Move progress between browsers or back up your bakery
              </p>
            </div>
          </div>
          <textarea
            value={saveCodeInput}
            onChange={(e) => setSaveCodeInput(e.target.value)}
            rows={2}
            placeholder="Click Export to generate a code, or paste a BCC1:... save code here"
            aria-label="Save code export and import field"
            className="w-full rounded-xl border-2 border-[#3B2114] bg-[#FFFDF7] px-2.5 py-2 font-mono text-xs text-[#3B2114] placeholder:text-[#8E694F] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3B2114]"
          />
          {saveMessage && (
            <p
              className={`text-xs font-bold ${
                saveMessage.ok ? 'text-[#0F8052]' : 'text-[#CC2E4B]'
              }`}
            >
              {saveMessage.text}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <ActionButton
              variant="secondary"
              onClick={() => void handleExportSave()}
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              Export Copy
            </ActionButton>
            <ActionButton
              variant="buy"
              disabled={!saveCodeInput.trim()}
              onClick={handleImportSave}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Import Save
            </ActionButton>
          </div>
        </div>

        <AdSlotCard />

        <PWAInstallButton />

        {onOpenDemoStory && (
          <ActionButton
            variant="secondary"
            className="w-full"
            onClick={onOpenDemoStory}
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            About This AI Demo
          </ActionButton>
        )}

        <div className="pt-1">
          {!confirmReset ? (
            <ActionButton
              variant="secondary"
              className="w-full"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Wipe Local Save Data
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

      <LegalDocumentSheet
        documentId={activeLegalDoc}
        onClose={() => setActiveLegalDoc(null)}
      />
    </>
  );
}
