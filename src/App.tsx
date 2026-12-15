import {Palette, ShoppingBag} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import type {BackgroundThemeId} from './data';
import {trackAnalyticsEvent} from './services/analyticsService';
import {TownMapButtonSvg} from './ui/components/EmpireArtIcons';
import {useGameState} from './ui/hooks/useGameState';
import {useIsDesktop} from './ui/hooks/useIsDesktop';
import {useLiveDocumentTitle} from './ui/hooks/useLiveDocumentTitle';
import {usePrivacyState} from './ui/hooks/usePrivacyState';
import {AgeGateScreen} from './ui/shell/AgeGateScreen';
import {AiDemoStoryModal} from './ui/shell/AiDemoStoryModal';
import {AppearanceSheet} from './ui/shell/AppearanceSheet';
import {BottomTabBar, type ShopTabId} from './ui/shell/BottomTabBar';
import {DesktopDemoBanner} from './ui/shell/DesktopDemoBanner';
import {EmpireDrawer, type EmpireSectionId} from './ui/shell/EmpireDrawer';
import {GameHUD} from './ui/shell/GameHUD';
import {GameViewport} from './ui/shell/GameViewport';
import {GoldenCookieOverlay} from './ui/shell/GoldenCookieOverlay';
import {ModerationSheet} from './ui/shell/ModerationSheet';
import {MorningCrumbShowSheet} from './ui/shell/MorningCrumbShowSheet';
import {OfflineEarningsBanner} from './ui/shell/OfflineEarningsBanner';
import {RewardedAdModal} from './ui/shell/RewardedAdModal';
import {SettingsSheet} from './ui/shell/SettingsSheet';
import {ShopDrawer, type AwardsSubSection} from './ui/shell/ShopDrawer';
import {StorefrontSheet} from './ui/shell/StorefrontSheet';
import {TapPopups} from './ui/shell/TapPopups';
import {TitleScreenOverlay} from './ui/shell/TitleScreenOverlay';
import {TownMapSheet} from './ui/shell/TownMapSheet';
import {VaultHeistOverlay} from './ui/shell/VaultHeistOverlay';
import {WebPrivacyBanner} from './ui/shell/WebPrivacyBanner';

const DEMO_BANNER_DISMISSED_KEY = 'brainrot_desktop_demo_banner_dismissed';

function readDemoBannerDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DEMO_BANNER_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

const THEME_BG_CLASS: Record<BackgroundThemeId, string> = {
  cozy_bakery: 'bg-[#EAD5B8]',
  candyland: 'bg-[#93D6FF]',
  pastel_kitchen: 'bg-[#D8F3E6]',
  chocolate_factory: 'bg-[#4A2B1D]',
  countryside: 'bg-[#B6DDF5]',
  night_bakery: 'bg-[#1F2647]',
  retro_arcade: 'bg-[#2B204A]',
  brainrot_world: 'bg-[#CDBBF7]',
};

type AppScreenMode = 'title' | 'playing';

export default function App() {
  const privacy = usePrivacyState();
  const state = useGameState();
  const isDesktop = useIsDesktop();
  useLiveDocumentTitle();

  const [screenMode, setScreenMode] = useState<AppScreenMode>('title');
  const [activeTab, setActiveTab] = useState<ShopTabId | null>(null);
  const [awardsSection, setAwardsSection] = useState<AwardsSubSection>('awards');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [moderationOpen, setModerationOpen] = useState(false);
  const [empireOpen, setEmpireOpen] = useState(false);
  const [empireSection, setEmpireSection] = useState<EmpireSectionId>('hq');
  const [selectedFactoryId, setSelectedFactoryId] = useState<string | null>(
    null,
  );
  const [mapOpen, setMapOpen] = useState(false);
  const [morningShowOpen, setMorningShowOpen] = useState(false);
  const [demoStoryOpen, setDemoStoryOpen] = useState(false);
  const [demoBannerDismissed, setDemoBannerDismissed] = useState<boolean>(
    readDemoBannerDismissed,
  );

  const handleDismissDemoBanner = useCallback(() => {
    setDemoBannerDismissed(true);
    try {
      window.sessionStorage.setItem(DEMO_BANNER_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage failures in restricted browsing contexts.
    }
  }, []);

  const handleOpenDemoStory = useCallback(() => {
    setSettingsOpen(false);
    setDemoStoryOpen(true);
  }, []);

  const handleStartPlaying = useCallback(() => {
    setScreenMode('playing');
    trackAnalyticsEvent('gameplay_session_started', {
      hasProgress: state.lifetimeCookiesBaked > 0,
    });
  }, [state.lifetimeCookiesBaked]);

  const handleReturnToTitle = useCallback(() => {
    setActiveTab(null);
    setEmpireOpen(false);
    setMapOpen(false);
    setAppearanceOpen(false);
    setModerationOpen(false);
    setMorningShowOpen(false);
    setStoreOpen(false);
    setScreenMode('title');
  }, []);

  const handleSelectTab = useCallback(
    (tab: ShopTabId) => {
      if (isDesktop) {
        setActiveTab(tab);
        return;
      }
      setEmpireOpen(false);
      setMapOpen(false);
      setAppearanceOpen(false);
      setModerationOpen(false);
      setStoreOpen(false);
      setActiveTab((current) => (current === tab ? null : tab));
    },
    [isDesktop],
  );

  const handleOpenCommunity = useCallback(() => {
    setScreenMode('playing');
    setMapOpen(false);
    setAppearanceOpen(false);
    setModerationOpen(false);
    setMorningShowOpen(false);
    setStoreOpen(false);
    if (!isDesktop) setEmpireOpen(false);
    setAwardsSection('community');
    setActiveTab('awards');
  }, [isDesktop]);

  const handleOpenCrumbDex = useCallback(() => {
    setScreenMode('playing');
    setMapOpen(false);
    setAppearanceOpen(false);
    setModerationOpen(false);
    setMorningShowOpen(false);
    setStoreOpen(false);
    if (!isDesktop) setEmpireOpen(false);
    setAwardsSection('crumbdex');
    setActiveTab('awards');
  }, [isDesktop]);

  const handleOpenEmpire = useCallback(
    (section: EmpireSectionId = 'hq', factoryId: string | null = null) => {
      setMapOpen(false);
      setAppearanceOpen(false);
      setModerationOpen(false);
      setStoreOpen(false);
      setEmpireSection(section);
      setSelectedFactoryId(factoryId);
      if (!isDesktop) {
        setActiveTab(null);
        setEmpireOpen(true);
      }
    },
    [isDesktop],
  );

  const handleOpenMap = useCallback(() => {
    setAppearanceOpen(false);
    setModerationOpen(false);
    setStoreOpen(false);
    if (!isDesktop) {
      setActiveTab(null);
      setEmpireOpen(false);
    }
    setMapOpen(true);
  }, [isDesktop]);

  const handleOpenAppearance = useCallback(() => {
    setMapOpen(false);
    setSettingsOpen(false);
    setModerationOpen(false);
    setStoreOpen(false);
    if (!isDesktop) {
      setActiveTab(null);
      setEmpireOpen(false);
    }
    setAppearanceOpen(true);
  }, [isDesktop]);

  const handleOpenStore = useCallback(() => {
    setMapOpen(false);
    setSettingsOpen(false);
    setAppearanceOpen(false);
    setModerationOpen(false);
    if (!isDesktop) {
      setActiveTab(null);
      setEmpireOpen(false);
    }
    setStoreOpen(true);
  }, [isDesktop]);

  const handleOpenModeration = useCallback(() => {
    setMapOpen(false);
    setSettingsOpen(false);
    setAppearanceOpen(false);
    setStoreOpen(false);
    if (!isDesktop) {
      setActiveTab(null);
      setEmpireOpen(false);
    }
    setModerationOpen(true);
  }, [isDesktop]);

  // Desktop keyboard shortcuts (active during gameplay only)
  useEffect(() => {
    if (
      privacy.ageBand !== 'eligible_13_plus' ||
      screenMode !== 'playing' ||
      demoStoryOpen
    ) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === '1') {
        handleSelectTab('buildings');
      } else if (key === '2') {
        handleSelectTab('upgrades');
      } else if (key === '3') {
        handleSelectTab('awards');
      } else if (key === '4') {
        handleSelectTab('ascend');
      } else if (key === 'm') {
        setMapOpen((prev) => !prev);
      } else if (key === 'f') {
        handleOpenEmpire('factories');
      } else if (key === 's') {
        setSettingsOpen((prev) => !prev);
      } else if (key === 'c') {
        setAppearanceOpen((prev) => !prev);
      } else if (key === 'b') {
        setStoreOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    privacy.ageBand,
    screenMode,
    demoStoryOpen,
    handleSelectTab,
    handleOpenEmpire,
  ]);

  // Enforce neutral age gate before any account, social, ad, or store features render.
  if (privacy.ageBand !== 'eligible_13_plus') {
    return <AgeGateScreen ageBand={privacy.ageBand} />;
  }

  const stageBgClass =
    THEME_BG_CLASS[state.customization.equippedBackgroundThemeId] ??
    'bg-[#EAD5B8]';
  const isPlaying = screenMode === 'playing';

  return (
    <div
      className={`flex h-full w-full flex-col overflow-hidden ${stageBgClass}`}
    >
      {isDesktop && !demoBannerDismissed && (
        <DesktopDemoBanner
          onReadMore={handleOpenDemoStory}
          onDismiss={handleDismissDemoBanner}
        />
      )}

      <main
        className={`relative min-h-0 flex-1 w-full overflow-hidden ${stageBgClass} ${
          isPlaying && isDesktop
            ? 'grid grid-cols-[minmax(360px,1.15fr)_minmax(340px,1fr)_minmax(340px,1fr)]'
            : ''
        }`}
      >
      <section
        aria-label={
          isPlaying ? 'Cookie Bakery Stage' : 'Brainrot Cookie Clicker Title Stage'
        }
        className="relative h-full w-full overflow-hidden"
      >
        <GameViewport showcaseMode={!isPlaying} />

        {!isPlaying ? (
          <TitleScreenOverlay
            onPlay={handleStartPlaying}
            onOpenStore={handleOpenStore}
            onOpenCollections={handleOpenCrumbDex}
            onOpenLeaderboards={handleOpenCommunity}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenNewsBroadcast={() => setMorningShowOpen(true)}
          />
        ) : (
          <>
            <GoldenCookieOverlay />
            <VaultHeistOverlay />
            <GameHUD
              isDesktop={isDesktop}
              onOpenEmpire={() => handleOpenEmpire('hq')}
              onOpenAppearance={handleOpenAppearance}
              onOpenNews={() => handleOpenEmpire('news')}
              onOpenCommunity={handleOpenCommunity}
              onOpenMorningShow={() => setMorningShowOpen(true)}
              onOpenSettings={() => setSettingsOpen(true)}
            />

            {isDesktop ? (
              <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex flex-col items-center gap-2 px-4">
                <div className="pointer-events-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenMap}
                    title="Open Town Map (M)"
                    aria-label="Open Sunny Candy Town Map"
                    className="toy-btn flex min-h-12 items-center gap-1.5 rounded-2xl bg-[#FFF8EB] px-3.5 py-2 font-display text-xs font-bold text-[#3B2114] hover:bg-[#F4E4C8]"
                  >
                    <TownMapButtonSvg className="h-5 w-5 shrink-0" />
                    <span>Town Map</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenAppearance}
                    title="Customize Cookie & Theme (C)"
                    aria-label="Open Appearance Customization"
                    className="toy-btn flex min-h-12 items-center gap-1.5 rounded-2xl bg-[#FFF8EB] px-3.5 py-2 font-display text-xs font-bold text-[#3B2114] hover:bg-[#F4E4C8]"
                  >
                    <Palette className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Customize</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenStore}
                    title="Open Bakery Store (B)"
                    aria-label="Open Bakery Store"
                    className="toy-btn flex min-h-12 items-center gap-1.5 rounded-2xl bg-[#FFF0B8] px-3.5 py-2 font-display text-xs font-bold text-[#3B2114] hover:bg-[#FFE38A]"
                  >
                    <ShoppingBag
                      className="h-4 w-4 shrink-0 text-[#995A00]"
                      aria-hidden="true"
                    />
                    <span>Store</span>
                  </button>
                </div>
                <p className="rounded-xl bg-[#3B2114]/75 px-3 py-1 font-mono text-[11px] font-semibold text-[#FFF8EB] backdrop-blur-xs">
                  Space Click · 1–4 Shop · M Map · F Plants · C Style · B Store · S Settings
                </p>
              </div>
            ) : (
              !activeTab &&
              !appearanceOpen &&
              !moderationOpen &&
              !storeOpen && (
                <div className="pointer-events-none fixed inset-x-0 bottom-[calc(86px+max(10px,env(safe-area-inset-bottom)))] z-30 flex justify-center px-3">
                  <div className="flex w-full max-w-md justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleOpenStore}
                      aria-label="Open Bakery Store"
                      className="toy-btn pointer-events-auto flex min-h-12 items-center gap-1.5 rounded-2xl bg-[#FFF0B8] px-3.5 py-2 font-display text-xs font-bold text-[#3B2114] hover:bg-[#FFE38A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
                    >
                      <ShoppingBag
                        className="h-4 w-4 shrink-0 text-[#995A00]"
                        aria-hidden="true"
                      />
                      <span>Store</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenMap}
                      aria-label="Open Sunny Candy Town Map"
                      className="toy-btn pointer-events-auto flex min-h-12 items-center gap-1.5 rounded-2xl bg-[#FFF8EB] px-3.5 py-2 font-display text-xs font-bold text-[#3B2114] hover:bg-[#F4E4C8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
                    >
                      <TownMapButtonSvg className="h-5 w-5 shrink-0" />
                      <span>Map</span>
                    </button>
                  </div>
                </div>
              )
            )}
          </>
        )}
      </section>

      {isPlaying && isDesktop && (
        <>
          <aside
            aria-label="Bakery Empire & Factories"
            className="h-full min-w-0 overflow-hidden"
          >
            <EmpireDrawer
              open
              mode="docked"
              initialSection={empireSection}
              initialFactoryId={selectedFactoryId}
              onSelectSection={setEmpireSection}
              onClose={() => {}}
              onOpenMap={handleOpenMap}
            />
          </aside>

          <aside
            aria-label="Bakery Shop & Upgrades"
            className="h-full min-w-0 overflow-hidden"
          >
            <ShopDrawer
              activeTab={activeTab ?? 'buildings'}
              mode="docked"
              awardsSection={awardsSection}
              onSelectAwardsSection={setAwardsSection}
              onSelectTab={setActiveTab}
              onClose={() => {}}
            />
          </aside>
        </>
      )}

      {isPlaying && <TapPopups />}

      {isPlaying && !isDesktop && (
        <>
          <ShopDrawer
            activeTab={activeTab}
            awardsSection={awardsSection}
            onSelectAwardsSection={setAwardsSection}
            onClose={() => setActiveTab(null)}
          />
          <BottomTabBar activeTab={activeTab} onSelectTab={handleSelectTab} />
          <EmpireDrawer
            open={empireOpen}
            initialSection={empireSection}
            initialFactoryId={selectedFactoryId}
            onClose={() => setEmpireOpen(false)}
            onOpenMap={handleOpenMap}
          />
        </>
      )}

      <TownMapSheet
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        onManageHQ={() => handleOpenEmpire('hq')}
        onManageFactory={(factoryId) =>
          handleOpenEmpire('factories', factoryId)
        }
      />
      {isPlaying && <OfflineEarningsBanner />}
      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenAppearance={handleOpenAppearance}
        onOpenModeration={handleOpenModeration}
        onOpenDemoStory={handleOpenDemoStory}
        onReturnToTitle={isPlaying ? handleReturnToTitle : undefined}
      />
      <StorefrontSheet open={storeOpen} onClose={() => setStoreOpen(false)} />
      <AppearanceSheet
        open={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
      />
      <ModerationSheet
        open={moderationOpen}
        onClose={() => setModerationOpen(false)}
      />
      <MorningCrumbShowSheet
        open={morningShowOpen}
        onClose={() => setMorningShowOpen(false)}
        onOpenCommunity={handleOpenCommunity}
        onOpenCrumbDex={handleOpenCrumbDex}
      />
      <AiDemoStoryModal
        open={demoStoryOpen}
        onClose={() => setDemoStoryOpen(false)}
      />
      <RewardedAdModal />
      <WebPrivacyBanner
        onOpenPrivacySettings={() => setSettingsOpen(true)}
      />
      </main>
    </div>
  );
}
