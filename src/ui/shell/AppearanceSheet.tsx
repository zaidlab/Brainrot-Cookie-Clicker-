import {Check, Lock, Palette, Sparkles} from 'lucide-react';
import {useEffect, useState} from 'react';
import {formatCash, formatCookies, getGameKernel} from '../../core';
import {
  BACKGROUND_THEME_BY_ID,
  BACKGROUND_THEME_DEFINITIONS,
  COOKIE_STYLE_BY_ID,
  COOKIE_STYLE_DEFINITIONS,
  type BackgroundThemeId,
  type CookieStyleId,
} from '../../data';
import {ActionButton} from '../components/ActionButton';
import {
  BackgroundPreviewSvg,
  CookiePreviewSvg,
} from '../components/AppearancePreviews';
import {CloseToySvg} from '../components/GameArtIcons';
import {IconButton} from '../components/IconButton';
import {useGameState} from '../hooks/useGameState';

interface AppearanceSheetProps {
  open: boolean;
  onClose: () => void;
}

type AppearanceTab = 'cookie' | 'background';

export function AppearanceSheet({open, onClose}: AppearanceSheetProps) {
  const state = useGameState();
  const kernel = getGameKernel();

  const [tab, setTab] = useState<AppearanceTab>('cookie');
  const [selectedCookieId, setSelectedCookieId] = useState<CookieStyleId>(
    state.customization.equippedCookieStyleId,
  );
  const [selectedBgId, setSelectedBgId] = useState<BackgroundThemeId>(
    state.customization.equippedBackgroundThemeId,
  );

  useEffect(() => {
    if (open) {
      const current = kernel.store.getState().customization;
      setSelectedCookieId(current.equippedCookieStyleId);
      setSelectedBgId(current.equippedBackgroundThemeId);
      return;
    }
    kernel.setAppearancePreview(null);
  }, [open, kernel]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        kernel.setAppearancePreview(null);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, kernel]);

  useEffect(() => {
    return () => {
      kernel.setAppearancePreview(null);
    };
  }, [kernel]);

  if (!open) return null;

  const handleClose = () => {
    kernel.setAppearancePreview(null);
    onClose();
  };

  const handleSelectCookie = (id: CookieStyleId) => {
    setSelectedCookieId(id);
    kernel.setAppearancePreview({
      cookieStyleId: id,
      backgroundThemeId: selectedBgId,
    });
  };

  const handleSelectBackground = (id: BackgroundThemeId) => {
    setSelectedBgId(id);
    kernel.setAppearancePreview({
      cookieStyleId: selectedCookieId,
      backgroundThemeId: id,
    });
  };

  const unlockedCookies = state.customization.unlockedCookieStyleIds;
  const unlockedBgs = state.customization.unlockedBackgroundThemeIds;
  const hqUnlocked = state.empire.hqUnlocked;

  const activeCookieDef = COOKIE_STYLE_BY_ID[selectedCookieId];
  const activeBgDef = BACKGROUND_THEME_BY_ID[selectedBgId];

  const isCookieUnlocked = unlockedCookies.includes(selectedCookieId);
  const isCookieEquipped =
    state.customization.equippedCookieStyleId === selectedCookieId;

  const isBgUnlocked = unlockedBgs.includes(selectedBgId);
  const isBgEquipped =
    state.customization.equippedBackgroundThemeId === selectedBgId;

  const currentItem =
    tab === 'cookie'
      ? {
          name: activeCookieDef.name,
          description: activeCookieDef.description,
          cookieCost: activeCookieDef.cookieCost,
          cashCost: activeCookieDef.cashCost,
          unlocked: isCookieUnlocked,
          equipped: isCookieEquipped,
          onApply: () => {
            kernel.equipCookieStyle(selectedCookieId);
          },
          onUnlockCookies: () => {
            kernel.unlockCookieStyle(selectedCookieId, 'cookies');
          },
          onUnlockCash: () => {
            kernel.unlockCookieStyle(selectedCookieId, 'cash');
          },
        }
      : {
          name: activeBgDef.name,
          description: activeBgDef.description,
          cookieCost: activeBgDef.cookieCost,
          cashCost: activeBgDef.cashCost,
          unlocked: isBgUnlocked,
          equipped: isBgEquipped,
          onApply: () => {
            kernel.equipBackgroundTheme(selectedBgId);
          },
          onUnlockCookies: () => {
            kernel.unlockBackgroundTheme(selectedBgId, 'cookies');
          },
          onUnlockCash: () => {
            kernel.unlockBackgroundTheme(selectedBgId, 'cash');
          },
        };

  const canAffordCookies = state.cookies >= currentItem.cookieCost;
  const showCashOption = hqUnlocked && currentItem.cashCost !== undefined;
  const canAffordCash =
    showCashOption && state.empire.finance.cash >= (currentItem.cashCost ?? 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#231209]/14 px-2"
      role="dialog"
      aria-modal="true"
      aria-label="Customize Appearance"
      onClick={handleClose}
    >
      <div
        className="animate-drawer-in flex max-h-[58dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border-t-[3px] border-x-[3px] border-[#3B2114] bg-[#FFF8EB] pb-safe shadow-[0_-6px_28px_rgba(59,33,20,0.28)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b-[3px] border-[#3B2114] bg-[#5C3118] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-[#FFC83D]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold tracking-wide text-[#FFF8EB]">
              Customize Look
            </h2>
          </div>
          <IconButton
            label="Close appearance studio"
            onClick={handleClose}
            className="min-h-12 min-w-12 bg-[#FFF8EB] text-[#3B2114]"
          >
            <CloseToySvg className="h-5 w-5" />
          </IconButton>
        </div>

        {/* Independent Cookie Styles / Background Themes tabs */}
        <div
          role="tablist"
          aria-label="Customization sections"
          className="grid shrink-0 grid-cols-2 gap-2 border-b-2 border-[#E3CCA6] bg-[#F4E4C8] px-3 py-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'cookie'}
            onClick={() => setTab('cookie')}
            className={`min-h-12 rounded-2xl border-2 font-display text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114] ${
              tab === 'cookie'
                ? 'border-[#3B2114] bg-[#FFC83D] text-[#3B2114] shadow-[0_2px_0_#3B2114]'
                : 'border-[#C9AC82] bg-[#FFF8EB] text-[#5C3A21] hover:bg-[#FFF0D6]'
            }`}
          >
            Cookie Styles ({unlockedCookies.length}/
            {COOKIE_STYLE_DEFINITIONS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'background'}
            onClick={() => setTab('background')}
            className={`min-h-12 rounded-2xl border-2 font-display text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114] ${
              tab === 'background'
                ? 'border-[#3B2114] bg-[#FFC83D] text-[#3B2114] shadow-[0_2px_0_#3B2114]'
                : 'border-[#C9AC82] bg-[#FFF8EB] text-[#5C3A21] hover:bg-[#FFF0D6]'
            }`}
          >
            Backgrounds ({unlockedBgs.length}/
            {BACKGROUND_THEME_DEFINITIONS.length})
          </button>
        </div>

        {/* Visual preview card grid */}
        <div className="flex-1 overflow-y-auto p-3">
          {tab === 'cookie' ? (
            <div className="grid grid-cols-2 gap-2.5">
              {COOKIE_STYLE_DEFINITIONS.map((style) => {
                const unlocked = unlockedCookies.includes(style.id);
                const equipped =
                  state.customization.equippedCookieStyleId === style.id;
                const previewing = selectedCookieId === style.id;

                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => handleSelectCookie(style.id)}
                    aria-pressed={previewing}
                    className={`flex min-h-12 flex-col items-center rounded-2xl border-2 p-2.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114] ${
                      previewing
                        ? 'border-[#3B2114] bg-[#FFF0C2] shadow-[0_3px_0_#3B2114]'
                        : 'border-[#D8BF98] bg-[#FFFDF8] hover:border-[#8C6239]'
                    }`}
                  >
                    <div className="relative flex h-16 w-full items-center justify-center rounded-xl bg-[#F6E8CE]/60">
                      <CookiePreviewSvg
                        styleId={style.id}
                        className="h-14 w-14"
                      />
                      {equipped && (
                        <span
                          aria-label="Equipped"
                          className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#3B2114] bg-[#0F8052] text-white"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      )}
                      {!unlocked && (
                        <span
                          aria-label="Locked"
                          className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full border border-[#3B2114] bg-[#FFF8EB] text-[#5C3A21]"
                        >
                          <Lock className="h-3 w-3" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <span className="mt-2 font-display text-xs font-bold text-[#3B2114]">
                      {style.name}
                    </span>
                    <span className="mt-0.5 font-mono text-[11px] font-bold text-[#6E4731] tabular-nums">
                      {equipped
                        ? 'Equipped'
                        : unlocked
                          ? 'Owned'
                          : `${formatCookies(style.cookieCost)} cookies`}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {BACKGROUND_THEME_DEFINITIONS.map((theme) => {
                const unlocked = unlockedBgs.includes(theme.id);
                const equipped =
                  state.customization.equippedBackgroundThemeId === theme.id;
                const previewing = selectedBgId === theme.id;

                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => handleSelectBackground(theme.id)}
                    aria-pressed={previewing}
                    className={`flex min-h-12 flex-col items-center rounded-2xl border-2 p-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114] ${
                      previewing
                        ? 'border-[#3B2114] bg-[#FFF0C2] shadow-[0_3px_0_#3B2114]'
                        : 'border-[#D8BF98] bg-[#FFFDF8] hover:border-[#8C6239]'
                    }`}
                  >
                    <div className="relative h-16 w-full overflow-hidden rounded-xl border border-[#3B2114]/25">
                      <BackgroundPreviewSvg
                        themeId={theme.id}
                        className="h-full w-full"
                      />
                      {equipped && (
                        <span
                          aria-label="Equipped"
                          className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#3B2114] bg-[#0F8052] text-white"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      )}
                      {!unlocked && (
                        <span
                          aria-label="Locked"
                          className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full border border-[#3B2114] bg-[#FFF8EB] text-[#5C3A21]"
                        >
                          <Lock className="h-3 w-3" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <span className="mt-2 font-display text-xs font-bold text-[#3B2114]">
                      {theme.name}
                    </span>
                    <span className="mt-0.5 font-mono text-[11px] font-bold text-[#6E4731] tabular-nums">
                      {equipped
                        ? 'Equipped'
                        : unlocked
                          ? 'Owned'
                          : `${formatCookies(theme.cookieCost)} cookies`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Live Preview Action Bar */}
        <div className="shrink-0 space-y-2 border-t-2 border-[#E3CCA6] bg-[#F4E4C8] px-3.5 py-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-[#3B2114]">
                {currentItem.name}
              </p>
              <p className="text-xs font-semibold text-[#5C3A21]">
                {currentItem.description}
              </p>
            </div>
            <span className="shrink-0 font-mono text-[11px] font-bold text-[#6E4731]">
              Live Preview
            </span>
          </div>

          {currentItem.equipped ? (
            <ActionButton variant="secondary" disabled className="w-full">
              <Check className="h-4 w-4" aria-hidden="true" />
              Currently Equipped
            </ActionButton>
          ) : currentItem.unlocked ? (
            <ActionButton
              variant="buy"
              onClick={currentItem.onApply}
              className="w-full"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {tab === 'cookie' ? 'Apply Cookie Style' : 'Apply Background'}
            </ActionButton>
          ) : (
            <div className="flex items-center gap-2">
              <ActionButton
                variant="golden"
                disabled={!canAffordCookies}
                onClick={currentItem.onUnlockCookies}
                className="flex-1"
              >
                {formatCookies(currentItem.cookieCost)} Cookies
              </ActionButton>
              {showCashOption && currentItem.cashCost !== undefined && (
                <ActionButton
                  variant="buy"
                  disabled={!canAffordCash}
                  onClick={currentItem.onUnlockCash}
                  className="flex-1"
                >
                  {formatCash(currentItem.cashCost)} Cash
                </ActionButton>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
