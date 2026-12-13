import {useState} from 'react';
import type {BackgroundThemeId} from './data';
import {TownMapButtonSvg} from './ui/components/EmpireArtIcons';
import {useGameState} from './ui/hooks/useGameState';
import {AppearanceSheet} from './ui/shell/AppearanceSheet';
import {BottomTabBar, type ShopTabId} from './ui/shell/BottomTabBar';
import {EmpireDrawer, type EmpireSectionId} from './ui/shell/EmpireDrawer';
import {GameHUD} from './ui/shell/GameHUD';
import {GameViewport} from './ui/shell/GameViewport';
import {GoldenCookieOverlay} from './ui/shell/GoldenCookieOverlay';
import {ModerationSheet} from './ui/shell/ModerationSheet';
import {OfflineEarningsBanner} from './ui/shell/OfflineEarningsBanner';
import {SettingsSheet} from './ui/shell/SettingsSheet';
import {ShopDrawer, type AwardsSubSection} from './ui/shell/ShopDrawer';
import {TapPopups} from './ui/shell/TapPopups';
import {TownMapSheet} from './ui/shell/TownMapSheet';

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

export default function App() {
  const state = useGameState();
  const [activeTab, setActiveTab] = useState<ShopTabId | null>(null);
  const [awardsSection, setAwardsSection] = useState<AwardsSubSection>('awards');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [moderationOpen, setModerationOpen] = useState(false);
  const [empireOpen, setEmpireOpen] = useState(false);
  const [empireSection, setEmpireSection] = useState<EmpireSectionId>('hq');
  const [selectedFactoryId, setSelectedFactoryId] = useState<string | null>(
    null,
  );
  const [mapOpen, setMapOpen] = useState(false);

  const handleSelectTab = (tab: ShopTabId) => {
    setEmpireOpen(false);
    setMapOpen(false);
    setAppearanceOpen(false);
    setModerationOpen(false);
    setActiveTab((current) => (current === tab ? null : tab));
  };

  const handleOpenCommunity = () => {
    setEmpireOpen(false);
    setMapOpen(false);
    setAppearanceOpen(false);
    setModerationOpen(false);
    setAwardsSection('community');
    setActiveTab('awards');
  };

  const handleOpenEmpire = (
    section: EmpireSectionId = 'hq',
    factoryId: string | null = null,
  ) => {
    setActiveTab(null);
    setMapOpen(false);
    setAppearanceOpen(false);
    setModerationOpen(false);
    setEmpireSection(section);
    setSelectedFactoryId(factoryId);
    setEmpireOpen(true);
  };

  const handleOpenMap = () => {
    setActiveTab(null);
    setEmpireOpen(false);
    setAppearanceOpen(false);
    setModerationOpen(false);
    setMapOpen(true);
  };

  const handleOpenAppearance = () => {
    setActiveTab(null);
    setEmpireOpen(false);
    setMapOpen(false);
    setSettingsOpen(false);
    setModerationOpen(false);
    setAppearanceOpen(true);
  };

  const handleOpenModeration = () => {
    setActiveTab(null);
    setEmpireOpen(false);
    setMapOpen(false);
    setSettingsOpen(false);
    setAppearanceOpen(false);
    setModerationOpen(true);
  };

  const stageBgClass =
    THEME_BG_CLASS[state.customization.equippedBackgroundThemeId] ??
    'bg-[#EAD5B8]';

  return (
    <main className={`relative h-full w-full overflow-hidden ${stageBgClass}`}>
      <GameViewport />
      <TapPopups />
      <GoldenCookieOverlay />
      <GameHUD
        onOpenEmpire={() => handleOpenEmpire('hq')}
        onOpenNews={() => handleOpenEmpire('news')}
        onOpenCommunity={handleOpenCommunity}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {!activeTab && !appearanceOpen && !moderationOpen && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(86px+max(10px,env(safe-area-inset-bottom)))] z-30 flex justify-center px-3">
          <div className="flex w-full max-w-md justify-end">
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
      )}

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
      <TownMapSheet
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        onManageHQ={() => handleOpenEmpire('hq')}
        onManageFactory={(factoryId) =>
          handleOpenEmpire('factories', factoryId)
        }
      />
      <OfflineEarningsBanner />
      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenAppearance={handleOpenAppearance}
        onOpenModeration={handleOpenModeration}
      />
      <AppearanceSheet
        open={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
      />
      <ModerationSheet
        open={moderationOpen}
        onClose={() => setModerationOpen(false)}
      />
    </main>
  );
}
