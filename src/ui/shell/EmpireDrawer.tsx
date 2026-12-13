import {Factory, Globe, Sparkles, Star, Users} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {GAME_CONFIG} from '../../config/gameConfig';
import {
  canUnlockHQ,
  formatCash,
  formatCashRate,
  formatCookies,
  formatRate,
  formatRelativeTime,
  generateCustomerReviews,
  getAuraSummary,
  getFactoryAlertCount,
  getFactorySnapshot,
  getFinanceSnapshot,
  getGameKernel,
  getReputationSummary,
} from '../../core';
import {
  BAKERY_LOGOS,
  BAKERY_THEMES,
  BAKERY_THEME_BY_ID,
  HQ_UPGRADE_DEFINITIONS,
  RIVAL_BAKERIES,
  type BakeryLogoId,
  type BakeryThemeId,
  type NewsCategory,
} from '../../data';
import {CommunityActionError} from '../../services/communityQuoteService';
import {ActionButton} from '../components/ActionButton';
import {AdSlotCard} from '../components/AdSlotCard';
import {
  BakeryLogoSvg,
  CashStackSvg,
  EmpireHQButtonSvg,
  NewspaperSvg,
  TownMapButtonSvg,
} from '../components/EmpireArtIcons';
import {CloseToySvg} from '../components/GameArtIcons';
import {IconButton} from '../components/IconButton';
import {useCommunity} from '../context/CommunityContext';
import {useGameState} from '../hooks/useGameState';
import {CrewPanel} from './CrewPanel';
import {FactoryManagementPanel} from './FactoryManagementPanel';

export type EmpireSectionId = 'hq' | 'crew' | 'factories' | 'finances' | 'news';
type NewsDeskFilter = 'all' | 'breaking' | 'crew_rivals' | 'community';

interface EmpireDrawerProps {
  open: boolean;
  initialSection?: EmpireSectionId;
  initialFactoryId?: string | null;
  mode?: 'drawer' | 'docked';
  onSelectSection?: (section: EmpireSectionId) => void;
  onClose: () => void;
  onOpenMap: () => void;
}

const NEWS_CATEGORY_LABELS: Record<NewsCategory, string> = {
  opening: 'Grand Opening',
  milestone: 'Milestone',
  record: 'New Record',
  economy: 'Market Desk',
  factory: 'Factory Floor',
  golden: 'Golden Scoop',
  award: 'Awards Desk',
  ascension: 'Special Broadcast',
  crew: 'Crew Desk',
  rival: 'Rival Watch',
  event: 'Live Event',
  community: 'Community Desk',
};

export function EmpireDrawer({
  open,
  initialSection = 'hq',
  initialFactoryId = null,
  mode = 'drawer',
  onSelectSection,
  onClose,
  onOpenMap,
}: EmpireDrawerProps) {
  const state = useGameState();
  const kernel = getGameKernel();
  const {
    user,
    featuredQuote,
    myPublicProfile,
    signIn,
    publishMyBakery,
    unpublishMyBakery,
  } = useCommunity();
  const isDocked = mode === 'docked';
  const isVisible = isDocked || open;

  const [section, setSection] = useState<EmpireSectionId>(initialSection);
  const [selectedFactoryId, setSelectedFactoryId] = useState<string | null>(
    initialFactoryId,
  );
  const [newsFilter, setNewsFilter] = useState<NewsDeskFilter>('all');
  const [editingBrand, setEditingBrand] = useState(false);
  const [draftName, setDraftName] = useState(state.empire.brand.name);
  const [draftLogo, setDraftLogo] = useState<BakeryLogoId>(
    state.empire.brand.logoId,
  );
  const [draftTheme, setDraftTheme] = useState<BakeryThemeId>(
    state.empire.brand.themeId,
  );
  const [publicBusy, setPublicBusy] = useState(false);
  const [publicMsg, setPublicMsg] = useState<string | null>(null);

  const changeSection = (next: EmpireSectionId) => {
    setSection(next);
    onSelectSection?.(next);
  };

  useEffect(() => {
    if (!isVisible) return;
    setSection(initialSection);
    setSelectedFactoryId(initialFactoryId);
    setEditingBrand(false);
    setDraftName(state.empire.brand.name);
    setDraftLogo(state.empire.brand.logoId);
    setDraftTheme(state.empire.brand.themeId);
  }, [
    isVisible,
    initialSection,
    initialFactoryId,
    state.empire.brand.name,
    state.empire.brand.logoId,
    state.empire.brand.themeId,
  ]);

  useEffect(() => {
    if (isVisible && section === 'news' && state.empire.unreadNewsCount > 0) {
      kernel.markNewsRead();
    }
  }, [isVisible, section, state.empire.unreadNewsCount, kernel]);

  useEffect(() => {
    if (isDocked || !open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDocked, open, onClose]);

  const finance = getFinanceSnapshot(state);
  const factoriesList = Object.values(state.empire.factoriesById);
  const avgFactoryQuality = useMemo(() => {
    if (factoriesList.length === 0) return null;
    const total = factoriesList.reduce(
      (sum, f) => sum + getFactorySnapshot(state, f).qualityRating,
      0,
    );
    return total / factoriesList.length;
  }, [factoriesList, state]);

  const customerReviews = useMemo(
    () =>
      generateCustomerReviews(
        state,
        finance.retailPricePerCookie,
        avgFactoryQuality,
      ),
    [state, finance.retailPricePerCookie, avgFactoryQuality],
  );

  if (!isVisible) return null;

  const hqUnlocked = state.empire.hqUnlocked;
  const hqReady = canUnlockHQ(state);
  const unlockTarget = GAME_CONFIG.empire.hqUnlockCookies;
  const unlockProgressPct = Math.min(
    100,
    Math.floor((state.lifetimeCookiesBaked / Math.max(1, unlockTarget)) * 100),
  );

  const activeTheme =
    BAKERY_THEME_BY_ID[
      hqUnlocked && !editingBrand ? state.empire.brand.themeId : draftTheme
    ] ?? BAKERY_THEMES[0];

  const reputation = getReputationSummary(state);
  const aura = getAuraSummary(state);
  const hqProp = state.empire.propertiesById.hq;
  const factoryAlerts = getFactoryAlertCount(state);
  const crewCount = Object.keys(state.empire.employeesById).length;

  const filteredNews = state.empire.newsLog.filter((article) => {
    if (newsFilter === 'all') return true;
    const desk = article.desk ?? 'breaking';
    if (newsFilter === 'breaking') {
      return desk === 'breaking' || desk === 'market';
    }
    if (newsFilter === 'crew_rivals') {
      return desk === 'crew' || desk === 'rivals';
    }
    return desk === 'community';
  });

  const handleFoundHQ = () => {
    if (kernel.foundBakeryHQ(draftName, draftLogo, draftTheme)) {
      setSection('hq');
      setEditingBrand(false);
    }
  };

  const handleSaveBrand = () => {
    kernel.updateBakeryBrand({
      name: draftName,
      logoId: draftLogo,
      themeId: draftTheme,
    });
    setEditingBrand(false);
  };

  const handlePublishCard = async () => {
    setPublicBusy(true);
    setPublicMsg(null);
    try {
      if (!user) {
        const ok = await signIn();
        if (!ok) {
          setPublicMsg('Sign-in was cancelled.');
          return;
        }
      }
      await publishMyBakery(state);
      setPublicMsg(
        myPublicProfile
          ? 'Public Bakery Card synced with your latest stats!'
          : 'Public Bakery Card is now live on the Community Rankings!',
      );
    } catch (error) {
      setPublicMsg(
        error instanceof CommunityActionError
          ? error.message
          : 'Could not publish right now.',
      );
    } finally {
      setPublicBusy(false);
    }
  };

  const handleUnpublishCard = async () => {
    setPublicBusy(true);
    setPublicMsg(null);
    try {
      await unpublishMyBakery();
      setPublicMsg('Public Bakery Card removed. Your bakery is private again.');
    } catch (error) {
      setPublicMsg(
        error instanceof CommunityActionError
          ? error.message
          : 'Could not unpublish right now.',
      );
    } finally {
      setPublicBusy(false);
    }
  };

  const renderBrandEditorFields = () => (
    <div className="space-y-3">
      <div>
        <label
          htmlFor="bakery-name-input"
          className="block font-display text-xs font-bold text-[#3B2114]"
        >
          Bakery Name
        </label>
        <input
          id="bakery-name-input"
          type="text"
          maxLength={28}
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          placeholder="Brainrot Bakehouse"
          className="mt-1 min-h-12 w-full rounded-2xl border-[2.5px] border-[#3B2114] bg-[#FFFDF7] px-3.5 font-display text-sm font-bold text-[#3B2114] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
        />
      </div>

      <div>
        <p className="font-display text-xs font-bold text-[#3B2114]">
          Bakery Emblem
        </p>
        <div className="mt-1.5 grid grid-cols-3 gap-2">
          {BAKERY_LOGOS.map((logo) => {
            const locked =
              logo.requiredPeakAura !== undefined &&
              state.culture.peakAura < logo.requiredPeakAura;
            const selected = draftLogo === logo.id;
            return (
              <button
                key={logo.id}
                type="button"
                disabled={locked}
                onClick={() => setDraftLogo(logo.id)}
                className={`toy-btn flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl p-2 disabled:opacity-55 ${
                  selected
                    ? 'bg-[#FFC83D] text-[#3B2114]'
                    : 'bg-[#FFFDF7] text-[#3B2114] hover:bg-[#F4E4C8]'
                }`}
              >
                <BakeryLogoSvg logoId={logo.id} className="h-8 w-8" />
                <span className="font-display text-[11px] font-bold leading-none whitespace-nowrap">
                  {locked ? `${logo.requiredPeakAura} Aura` : logo.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="font-display text-xs font-bold text-[#3B2114]">
          Brand Theme
        </p>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          {BAKERY_THEMES.map((theme) => {
            const locked =
              theme.requiredPeakAura !== undefined &&
              state.culture.peakAura < theme.requiredPeakAura;
            const selected = draftTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                disabled={locked}
                onClick={() => setDraftTheme(theme.id)}
                className={`toy-btn flex min-h-12 items-center gap-2 rounded-2xl px-3 py-2 text-left disabled:opacity-55 ${
                  selected
                    ? 'bg-[#FFC83D] text-[#3B2114]'
                    : 'bg-[#FFFDF7] text-[#3B2114] hover:bg-[#F4E4C8]'
                }`}
              >
                <span
                  className="h-5 w-5 shrink-0 rounded-full border-2 border-[#3B2114]"
                  style={{backgroundColor: theme.headerBg}}
                  aria-hidden="true"
                />
                <span className="truncate font-display text-xs font-bold">
                  {locked ? `${theme.requiredPeakAura} Aura` : theme.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const panelContent = (
    <div
      className={
        isDocked
          ? 'flex h-full w-full flex-col overflow-hidden border-l-[3px] border-[#3B2114] bg-[#FFF8EB]'
          : 'animate-drawer-in flex max-h-[84dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border-t-[3px] border-x-[3px] border-[#3B2114] bg-[#FFF8EB] pb-safe shadow-[0_-8px_28px_rgba(59,33,20,0.35)]'
      }
      onClick={isDocked ? undefined : (e) => e.stopPropagation()}
    >
      <div
        className="flex shrink-0 items-center justify-between gap-3 border-b-[3px] border-[#3B2114] px-4 py-3"
        style={{
          backgroundColor: hqUnlocked ? activeTheme.headerBg : '#5C3118',
          color: hqUnlocked ? activeTheme.headerText : '#FFF8EB',
        }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {hqUnlocked ? (
            <BakeryLogoSvg
              logoId={state.empire.brand.logoId}
              className="h-10 w-10 shrink-0"
            />
          ) : (
            <EmpireHQButtonSvg className="h-9 w-9 shrink-0" />
          )}
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-bold leading-tight">
              {hqUnlocked ? state.empire.brand.name : 'Bakery Headquarters'}
            </h2>
            <p className="truncate text-xs font-semibold opacity-95">
              {hqUnlocked
                ? `${aura.equippedTitle ? `${aura.equippedTitle} · ` : ''}${aura.rank.label} · ${'★'.repeat(reputation.stars)}${'☆'.repeat(5 - reputation.stars)}`
                : 'Establish your cookie brand'}
            </p>
          </div>
        </div>

        {isDocked ? (
          <button
            type="button"
            onClick={onOpenMap}
            title="Open Town Map (Shortcut: M)"
            aria-label="Open Sunny Candy Town Map"
            className="toy-btn flex min-h-12 shrink-0 items-center gap-1.5 rounded-2xl bg-[#FFF8EB] px-3 py-1.5 font-display text-xs font-bold text-[#3B2114] hover:bg-[#F4E4C8]"
          >
            <TownMapButtonSvg className="h-5 w-5 shrink-0" />
            <span>Map</span>
          </button>
        ) : (
          <IconButton
            label="Close empire panel"
            onClick={onClose}
            className="min-h-12 min-w-12 shrink-0 bg-[#FFF8EB] text-[#3B2114]"
          >
            <CloseToySvg className="h-5 w-5" />
          </IconButton>
        )}
      </div>

      {hqUnlocked && (
        <div
          className="grid shrink-0 grid-cols-5 gap-1 border-b-[2.5px] border-[#3B2114] bg-[#5C3118] px-2 py-2"
          role="tablist"
          aria-label="Empire sections"
        >
          {(
            [
              {id: 'hq', label: 'HQ'},
              {id: 'crew', label: 'Crew'},
              {id: 'factories', label: 'Plants'},
              {id: 'finances', label: 'Cash'},
              {id: 'news', label: 'SNN'},
            ] as const
          ).map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => changeSection(tab.id)}
                className={`toy-btn relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 font-display text-[11px] font-bold whitespace-nowrap ${
                  active
                    ? 'bg-[#FFC83D] text-[#3B2114]'
                    : 'bg-[#FFF8EB] text-[#3B2114] hover:bg-[#F4E4C8]'
                }`}
              >
                {tab.id === 'hq' && (
                  <EmpireHQButtonSvg className="h-4 w-4 shrink-0" />
                )}
                {tab.id === 'crew' && (
                  <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                {tab.id === 'factories' && (
                  <Factory className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                {tab.id === 'finances' && (
                  <CashStackSvg className="h-4 w-4 shrink-0" />
                )}
                {tab.id === 'news' && (
                  <NewspaperSvg className="h-4 w-4 shrink-0" />
                )}
                <span>{tab.label}</span>
                {tab.id === 'crew' && crewCount > 0 && (
                  <span className="absolute -top-1 -right-1 rounded-md border border-[#3B2114] bg-[#D6F7E8] px-1 font-mono text-[9px] font-extrabold text-[#0A4A30]">
                    {crewCount}
                  </span>
                )}
                {tab.id === 'factories' && factoryAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 rounded-md border border-[#3B2114] bg-[#CC2E4B] px-1 font-mono text-[9px] font-bold text-white">
                    {factoryAlerts}
                  </span>
                )}
                {tab.id === 'news' && state.empire.unreadNewsCount > 0 && (
                  <span className="absolute -top-1 -right-1 rounded-md border border-[#3B2114] bg-[#CC2E4B] px-1 font-mono text-[9px] font-bold text-white">
                    {state.empire.unreadNewsCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex-1 overflow-y-auto bg-[#F4E4C8] p-3.5 space-y-3">
        {!hqUnlocked && (
          <div className="space-y-3">
            <div className="toy-card space-y-2 rounded-2xl bg-[#FFFDF7] p-3.5">
              <p className="font-display text-base font-bold text-[#3B2114]">
                {hqReady
                  ? 'Ready to Open Your Flagship Bakery!'
                  : 'Bake 100 Cookies to Open Headquarters'}
              </p>
              <p className="text-xs font-semibold leading-relaxed text-[#6E4731]">
                Founding HQ unlocks your custom bakery identity, Named Crew
                hiring, automatic cookie-to-Cash sales, satirical Customer
                Reviews, and the Skibidi News Network (SNN).
              </p>
              {!hqReady && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between font-mono tabular-nums text-xs font-bold text-[#3B2114]">
                    <span>Progress</span>
                    <span>
                      {formatCookies(state.lifetimeCookiesBaked)} /{' '}
                      {formatCookies(unlockTarget)} cookies
                    </span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#3B2114] bg-[#EADBC2]">
                    <div
                      className="h-full rounded-full bg-[#19B574] transition-all duration-300"
                      style={{width: `${unlockProgressPct}%`}}
                    />
                  </div>
                </div>
              )}
            </div>

            {hqReady && (
              <div className="toy-card space-y-4 rounded-2xl bg-[#FFFDF7] p-3.5">
                {renderBrandEditorFields()}
                <ActionButton
                  variant="buy"
                  className="w-full"
                  onClick={handleFoundHQ}
                >
                  Open Bakery HQ (+${GAME_CONFIG.empire.starterCashGrant}{' '}
                  Starter Cash)
                </ActionButton>
              </div>
            )}
          </div>
        )}

        {hqUnlocked && section === 'hq' && (
          <div className="space-y-3">
            <div className="toy-card space-y-3 rounded-2xl bg-[#FFFDF7] p-3.5">
              {!editingBrand ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-sm font-bold text-[#3B2114]">
                        Brand Identity &amp; Reputation
                      </p>
                      <p className="text-xs font-semibold text-[#6E4731]">
                        {reputation.title} · +
                        {Math.round((reputation.multiplier - 1) * 100)}% Cash
                        sales
                      </p>
                    </div>
                    <ActionButton
                      variant="secondary"
                      onClick={() => setEditingBrand(true)}
                      className="min-h-12 px-3 text-xs"
                    >
                      Customize
                    </ActionButton>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-2xl border-2 border-[#3B2114] bg-[#F4E4C8] p-2.5 text-center font-mono tabular-nums">
                    <div>
                      <p className="text-[11px] font-bold text-[#6E4731]">
                        Peak CPS
                      </p>
                      <p className="text-sm font-extrabold text-[#3B2114]">
                        {formatRate(state.empire.records.peakCps)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-[#6E4731]">
                        Peak $/s
                      </p>
                      <p className="text-sm font-extrabold text-[#0F8052]">
                        {formatCash(state.empire.records.peakCashPerSec)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-[#6E4731]">
                        HQ Cash
                      </p>
                      <p className="text-sm font-extrabold text-[#3B2114]">
                        {formatCash(hqProp?.lifetimeCashEarned ?? 0)}
                      </p>
                    </div>
                  </div>

                  <ActionButton
                    variant="golden"
                    className="w-full"
                    onClick={() => {
                      onClose();
                      onOpenMap();
                    }}
                  >
                    Open Sunny Candy Town Map
                  </ActionButton>
                </>
              ) : (
                <div className="space-y-3">
                  {renderBrandEditorFields()}
                  <div className="flex items-center gap-2">
                    <ActionButton
                      variant="secondary"
                      className="flex-1"
                      onClick={() => setEditingBrand(false)}
                    >
                      Cancel
                    </ActionButton>
                    <ActionButton
                      variant="buy"
                      className="flex-1"
                      onClick={handleSaveBrand}
                    >
                      Save Brand
                    </ActionButton>
                  </div>
                </div>
              )}
            </div>

            {/* Living Aura Meter (Entertainment & Cosmetic Identity) */}
            <div className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles
                    className="h-4 w-4 text-[#8A4F00]"
                    aria-hidden="true"
                  />
                  <p className="font-display text-sm font-bold text-[#3B2114]">
                    Living Aura Meter
                  </p>
                </div>
                <span
                  className={`font-mono tabular-nums text-sm font-extrabold ${aura.rank.accentClass}`}
                >
                  {aura.score >= 0 ? `+${aura.score}` : aura.score} ·{' '}
                  {aura.rank.label}
                </span>
              </div>

              <p className="text-xs font-semibold text-[#6E4731]">
                {aura.rank.flavor}
              </p>

              <div className="space-y-1">
                <div className="flex items-center justify-between font-mono tabular-nums text-[11px] font-bold text-[#6E4731]">
                  <span>Peak Aura: {aura.peak}</span>
                  <span>
                    {aura.nextRank
                      ? `Next: ${aura.nextRank.label} (${aura.nextRank.minAura})`
                      : 'Max Aura Rank Reached'}
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[#3B2114] bg-[#EADBC2]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      aura.score < 0 ? 'bg-[#CC2E4B]' : 'bg-[#FFC83D]'
                    }`}
                    style={{width: `${aura.progressPct}%`}}
                  />
                </div>
              </div>

              {state.culture.auraLog.length > 0 && (
                <div className="space-y-1 border-t border-[#E5D3B5] pt-2">
                  {state.culture.auraLog.slice(0, 3).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 text-[11px] font-semibold"
                    >
                      <span className="truncate text-[#6E4731]">
                        {entry.reason}
                      </span>
                      <span
                        className={`shrink-0 font-mono tabular-nums font-extrabold ${
                          entry.delta >= 0 ? 'text-[#0F8052]' : 'text-[#B82540]'
                        }`}
                      >
                        {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Opt-In Public Bakery Card */}
            <div className="toy-card space-y-2 rounded-2xl bg-[#FFFDF7] p-3.5">
              <div className="flex items-center gap-1.5">
                <Globe className="h-4 w-4 text-[#0F8052]" aria-hidden="true" />
                <p className="font-display text-sm font-bold text-[#3B2114]">
                  Public Bakery Card (Opt-In)
                </p>
              </div>
              <p className="text-xs font-semibold leading-snug text-[#6E4731]">
                {myPublicProfile
                  ? 'Your bakery card is live on the Community Rankings and Weekly SNN Awards. Zero email or personal info is ever shared.'
                  : 'Private by default. Publish your Bakery Name, Emblem, Title, and Aura to join Community Rankings & collect Bakery Stamps.'}
              </p>
              {publicMsg && (
                <p
                  role="status"
                  className="rounded-xl border border-[#3B2114] bg-[#FFF0B8] px-2.5 py-1.5 text-xs font-bold text-[#3B2114]"
                >
                  {publicMsg}
                </p>
              )}
              <div className="flex items-center gap-2">
                <ActionButton
                  variant="buy"
                  disabled={publicBusy}
                  className="flex-1"
                  onClick={() => void handlePublishCard()}
                >
                  {publicBusy
                    ? 'Syncing...'
                    : myPublicProfile
                      ? 'Sync Latest Stats'
                      : 'Publish Public Card'}
                </ActionButton>
                {myPublicProfile && (
                  <ActionButton
                    variant="secondary"
                    disabled={publicBusy}
                    onClick={() => void handleUnpublishCard()}
                  >
                    Unpublish
                  </ActionButton>
                )}
              </div>
            </div>

            {/* Satirical Customer Reviews Feed */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 px-1">
                <Star className="h-4 w-4 text-[#C47100]" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-[#3B2114]">
                  Local Customer Reviews
                </h3>
              </div>
              {customerReviews.map((review) => (
                <div
                  key={review.id}
                  className="toy-card space-y-1 rounded-2xl bg-[#FFFDF7] p-3"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="text-[#3B2114]">
                      {review.reviewer} ·{' '}
                      <span className="text-[#6E4731]">{review.tag}</span>
                    </span>
                    <span
                      className="font-mono text-[#C47100]"
                      aria-label={`${review.stars} out of 5 stars`}
                    >
                      {'★'.repeat(review.stars)}
                      {'☆'.repeat(5 - review.stars)}
                    </span>
                  </div>
                  <p className="text-xs font-semibold leading-snug text-[#6E4731]">
                    &ldquo;{review.quote}&rdquo;
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h3 className="font-display text-sm font-bold text-[#3B2114]">
                  Headquarters Cash Upgrades
                </h3>
                <span className="font-mono tabular-nums text-xs font-bold text-[#0F8052]">
                  Cash: {formatCash(state.empire.finance.cash)}
                </span>
              </div>

              {HQ_UPGRADE_DEFINITIONS.map((upgrade) => {
                const owned = state.empire.purchasedHQUpgradeIds.includes(
                  upgrade.id,
                );
                const affordable =
                  !owned && state.empire.finance.cash >= upgrade.cashCost;
                return (
                  <div
                    key={upgrade.id}
                    className={`toy-card flex items-center gap-2.5 rounded-2xl p-2.5 ${
                      owned ? 'bg-[#E9F8F0]' : 'bg-[#FFFDF7]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-bold text-[#3B2114]">
                        {upgrade.name}
                      </p>
                      <p className="text-xs font-semibold leading-snug text-[#6E4731]">
                        {upgrade.description}
                      </p>
                      <p className="mt-0.5 font-mono tabular-nums text-[11px] font-bold text-[#8A4F00]">
                        Upkeep: {formatCash(upgrade.upkeepPerSec)}/s
                      </p>
                    </div>

                    {owned ? (
                      <span className="shrink-0 rounded-xl border-2 border-[#3B2114] bg-[#FFC83D] px-2.5 py-1 font-display text-xs font-bold text-[#3B2114]">
                        Installed
                      </span>
                    ) : (
                      <ActionButton
                        variant="buy"
                        disabled={!affordable}
                        onClick={() => kernel.purchaseHQUpgrade(upgrade.id)}
                        className="min-w-22 shrink-0 flex-col gap-0 px-2.5 py-1.5"
                        aria-label={`Buy ${upgrade.name} for ${formatCash(upgrade.cashCost)}`}
                      >
                        <span className="text-[10px] font-bold uppercase leading-none opacity-90">
                          Buy
                        </span>
                        <span className="font-mono tabular-nums text-xs font-extrabold leading-tight">
                          {formatCash(upgrade.cashCost)}
                        </span>
                      </ActionButton>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {hqUnlocked && section === 'crew' && <CrewPanel />}

        {hqUnlocked && section === 'factories' && (
          <FactoryManagementPanel
            selectedFactoryId={selectedFactoryId}
            onSelectFactory={setSelectedFactoryId}
          />
        )}

        {hqUnlocked && section === 'finances' && (
          <div className="space-y-3">
            <div className="toy-card flex items-center justify-between gap-3 rounded-2xl bg-[#FFFDF7] p-3.5">
              <div>
                <p className="font-display text-xs font-bold text-[#6E4731]">
                  Business Register Cash
                </p>
                <p className="font-mono tabular-nums text-2xl font-extrabold text-[#0F8052]">
                  {formatCash(state.empire.finance.cash)}
                </p>
              </div>
              <div className="text-right">
                <span
                  className={`inline-block rounded-xl border-2 border-[#3B2114] px-2.5 py-1 font-display text-xs font-bold ${
                    finance.isThrottled
                      ? 'bg-[#FFC83D] text-[#3B2114]'
                      : 'bg-[#D6F7E8] text-[#0A4A30]'
                  }`}
                >
                  {finance.isThrottled ? '50% Eco Slowdown' : '100% Optimal'}
                </span>
                <p className="mt-1 font-mono tabular-nums text-[11px] font-bold text-[#6E4731]">
                  Walk-In Tap: +{formatCash(finance.cashPerTap)}/tap
                </p>
              </div>
            </div>

            {finance.isThrottled && (
              <div className="toy-card rounded-2xl bg-[#FFF5CF] p-3 text-xs font-semibold leading-relaxed text-[#3B2114]">
                Cash never goes negative! When the register hits $0 while
                expenses exceed sales, HQ shifts to 50% Eco Slowdown. Tap the
                giant cookie or grow your CPS to bounce right back to 100%.
              </div>
            )}

            <div className="toy-card space-y-2 rounded-2xl bg-[#FFFDF7] p-3.5 font-mono tabular-nums text-xs">
              <p className="font-display text-sm font-bold text-[#3B2114]">
                Revenue Breakdown
              </p>
              <div className="flex justify-between font-semibold text-[#6E4731]">
                <span>Auto-Sold Cookies</span>
                <span className="font-bold text-[#0F8052]">
                  +{formatCash(finance.baseSalesPerSec)}/s
                </span>
              </div>
              <div className="flex justify-between font-semibold text-[#6E4731]">
                <span>Reputation Bonus</span>
                <span className="font-bold text-[#0F8052]">
                  +{formatCash(finance.reputationBonusPerSec)}/s
                </span>
              </div>
              <div className="flex justify-between border-t-2 border-[#EADBC2] pt-1.5 font-extrabold text-[#3B2114]">
                <span>Gross Revenue</span>
                <span className="text-[#0F8052]">
                  +{formatCash(finance.grossRevenuePerSec)}/s
                </span>
              </div>
            </div>

            <div className="toy-card space-y-2 rounded-2xl bg-[#FFFDF7] p-3.5 font-mono tabular-nums text-xs">
              <p className="font-display text-sm font-bold text-[#3B2114]">
                Operating Expenses
              </p>
              <div className="flex justify-between font-semibold text-[#6E4731]">
                <span>HQ Property Rent</span>
                <span className="font-bold text-[#8A4F00]">
                  -{formatCash(finance.rentPerSec)}/s
                </span>
              </div>
              <div className="flex justify-between font-semibold text-[#6E4731]">
                <span>Utilities &amp; Ovens</span>
                <span className="font-bold text-[#8A4F00]">
                  -{formatCash(finance.utilitiesPerSec)}/s
                </span>
              </div>
              <div className="flex justify-between font-semibold text-[#6E4731]">
                <span>Equipment Upkeep</span>
                <span className="font-bold text-[#8A4F00]">
                  -{formatCash(finance.upkeepPerSec)}/s
                </span>
              </div>
              <div className="flex justify-between font-semibold text-[#6E4731]">
                <span>Manager &amp; Crew Wages</span>
                <span className="font-bold text-[#8A4F00]">
                  -{formatCash(finance.wagesPerSec)}/s
                </span>
              </div>
              <div className="flex justify-between border-t-2 border-[#EADBC2] pt-1.5 font-extrabold text-[#3B2114]">
                <span>Total Expenses</span>
                <span className="text-[#8A4F00]">
                  -{formatCash(finance.totalExpensesPerSec)}/s
                </span>
              </div>
            </div>

            <div className="toy-card flex items-center justify-between rounded-2xl bg-[#5C3118] px-4 py-3 font-mono tabular-nums text-[#FFF8EB]">
              <div>
                <p className="font-display text-xs font-bold text-[#FFE07D]">
                  Net Business Cash Flow
                </p>
                <p className="text-[11px] text-[#E5D3B5]">
                  Lifetime Earned:{' '}
                  {formatCash(state.empire.finance.lifetimeCashEarned)}
                </p>
              </div>
              <p
                className={`text-lg font-extrabold ${
                  finance.netCashPerSec >= 0
                    ? 'text-[#86EFAC]'
                    : 'text-[#FDE047]'
                }`}
              >
                {formatCashRate(finance.netCashPerSec)}
              </p>
            </div>
          </div>
        )}

        {hqUnlocked && section === 'news' && (
          <div className="space-y-2.5">
            <div className="toy-card space-y-1 rounded-2xl bg-[#5C3118] p-3 text-center text-[#FFF8EB]">
              <p className="font-display text-lg font-bold tracking-wide text-[#FFE07D]">
                Skibidi News Network (SNN)
              </p>
              <p className="text-xs font-semibold text-[#F4E4C8]">
                Anchor Chadwick Crumb &amp; Field Reporter Lil Dough ·{' '}
                {state.empire.newsLog.length} live dispatches
              </p>
            </div>

            {featuredQuote && (
              <div className="toy-card space-y-1 rounded-2xl bg-[#FFF5CF] p-3">
                <p className="font-display text-[11px] font-bold uppercase tracking-wide text-[#8A4F00]">
                  SNN Quote of the Day
                </p>
                <p className="text-xs font-bold leading-snug text-[#3B2114]">
                  &ldquo;{featuredQuote.text}&rdquo;
                </p>
                <p className="text-[11px] font-semibold text-[#6E4731]">
                  &mdash; {featuredQuote.publicAuthorName} ·{' '}
                  {featuredQuote.upvoteCount} upvotes
                </p>
              </div>
            )}

            <div
              role="tablist"
              aria-label="SNN broadcast desks"
              className="grid grid-cols-4 gap-1 rounded-2xl border-2 border-[#3B2114] bg-[#FFF8EB] p-1"
            >
              {(
                [
                  {id: 'all', label: 'All'},
                  {id: 'breaking', label: 'Breaking'},
                  {id: 'crew_rivals', label: 'Rivals/Crew'},
                  {id: 'community', label: 'Awards'},
                ] as const
              ).map((deskTab) => {
                const active = newsFilter === deskTab.id;
                return (
                  <button
                    key={deskTab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setNewsFilter(deskTab.id)}
                    className={`min-h-11 rounded-xl px-1 font-display text-[11px] font-bold whitespace-nowrap ${
                      active
                        ? 'bg-[#5C3118] text-[#FFF8EB]'
                        : 'text-[#3B2114] hover:bg-[#F4E4C8]'
                    }`}
                  >
                    {deskTab.label}
                  </button>
                );
              })}
            </div>

            {newsFilter === 'crew_rivals' && (
              <div className="toy-card space-y-1.5 rounded-2xl bg-[#FFFDF7] p-3">
                <p className="font-display text-xs font-bold uppercase tracking-wide text-[#5C3118]">
                  Rival Bakery Watch (Fictional)
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {RIVAL_BAKERIES.map((rival) => {
                    const stage = state.culture.rivalStagesById[rival.id] ?? 0;
                    return (
                      <div
                        key={rival.id}
                        className="rounded-xl border border-[#E5D3B5] bg-[#FFF8EB] px-2 py-1.5"
                      >
                        <p className="truncate font-display text-xs font-bold text-[#3B2114]">
                          {rival.name}
                        </p>
                        <p className="font-mono text-[10px] font-bold text-[#6E4731]">
                          Arc Stage {stage}/3
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {filteredNews.length === 0 ? (
              <div className="toy-card rounded-2xl bg-[#FFFDF7] p-5 text-center">
                <p className="font-display text-sm font-bold text-[#3B2114]">
                  No Dispatches on This Desk Yet
                </p>
                <p className="mt-1 text-xs font-semibold text-[#6E4731]">
                  Hire crew, expand factories, trigger live events, or unlock
                  Brainrot Awards to fill this SNN desk.
                </p>
              </div>
            ) : (
              filteredNews.map((article) => (
                <article
                  key={article.id}
                  className="toy-card space-y-1 rounded-2xl bg-[#FFFDF7] p-3"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#6E4731]">
                    <span>{NEWS_CATEGORY_LABELS[article.category]}</span>
                    {article.anchor && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{article.anchor}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatRelativeTime(article.timestamp)}
                    </span>
                    {article.pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#CC2E4B]">Front Page</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-sm font-bold leading-snug text-[#3B2114]">
                    {article.headline}
                  </h3>
                  <p className="text-xs font-semibold leading-relaxed text-[#6E4731]">
                    {article.body}
                  </p>
                </article>
              ))
            )}
          </div>
        )}
      </div>

      {isDocked && <AdSlotCard compact />}
    </div>
  );

  if (isDocked) {
    return panelContent;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#231209]/55 px-2"
      role="dialog"
      aria-modal="true"
      aria-label={hqUnlocked ? state.empire.brand.name : 'Bakery Headquarters'}
      onClick={onClose}
    >
      {panelContent}
    </div>
  );
}
