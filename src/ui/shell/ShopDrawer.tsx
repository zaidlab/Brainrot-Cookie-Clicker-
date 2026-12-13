import {useEffect, useState} from 'react';
import {
  formatCookies,
  formatRate,
  getAchievementMilkMultiplier,
  getAvailableUpgrades,
  getBuildingUnitCps,
  getBulkBuildingCost,
  getCookiesForNextAuraShard,
  getGameKernel,
  getMaxAffordableBuildingQuantity,
  getPendingAuraShards,
  getPrestigeMultiplier,
} from '../../core';
import {
  ACHIEVEMENT_DEFINITIONS,
  BUILDING_DEFINITIONS,
  UPGRADE_DEFINITIONS,
  type UpgradeCategory,
} from '../../data';
import type {BuyQuantityMode} from '../../systems';
import {ActionButton} from '../components/ActionButton';
import {
  AuraShardSvg,
  AwardMedalSvg,
  BuildingArtThumbnail,
  CloseToySvg,
  UpgradeArtSvg,
} from '../components/GameArtIcons';
import {IconButton} from '../components/IconButton';
import {useGameState} from '../hooks/useGameState';
import type {ShopTabId} from './BottomTabBar';
import {CommunityQuotesPanel} from './CommunityQuotesPanel';

export type AwardsSubSection = 'awards' | 'community';

interface ShopDrawerProps {
  activeTab: ShopTabId | null;
  awardsSection?: AwardsSubSection;
  onSelectAwardsSection?: (section: AwardsSubSection) => void;
  onClose: () => void;
}

const TAB_TITLES: Record<ShopTabId, string> = {
  buildings: 'Bakery Shop',
  upgrades: 'Power Upgrades',
  awards: 'Awards & Community',
  ascend: 'Aura Ascension',
};

const UPGRADE_CATEGORY_LABELS: Record<UpgradeCategory, string> = {
  click: 'Tap Boost',
  building: 'Building Boost',
  global: 'Bakery Boost',
};

export function ShopDrawer({
  activeTab,
  awardsSection = 'awards',
  onSelectAwardsSection,
  onClose,
}: ShopDrawerProps) {
  const state = useGameState();
  const kernel = getGameKernel();
  const [buyMode, setBuyMode] = useState<BuyQuantityMode>(1);
  const [confirmAscend, setConfirmAscend] = useState(false);
  const [localAwardsSection, setLocalAwardsSection] =
    useState<AwardsSubSection>(awardsSection);

  useEffect(() => {
    setLocalAwardsSection(awardsSection);
  }, [awardsSection]);

  const currentAwardsSection = onSelectAwardsSection
    ? awardsSection
    : localAwardsSection;
  const setAwardsSection = (next: AwardsSubSection) => {
    setLocalAwardsSection(next);
    onSelectAwardsSection?.(next);
  };

  useEffect(() => {
    setConfirmAscend(false);
  }, [activeTab]);

  useEffect(() => {
    if (!activeTab) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, onClose]);

  if (!activeTab) return null;

  const availableUpgrades = getAvailableUpgrades(state);
  const unlockedSet = new Set(state.unlockedAchievementIds);
  const milkBonusPct = Math.round((getAchievementMilkMultiplier(state) - 1) * 100);
  const achievementPct = Math.round(
    (state.unlockedAchievementIds.length /
      Math.max(1, ACHIEVEMENT_DEFINITIONS.length)) *
      100,
  );
  const prestigeBonusPct = Math.round((getPrestigeMultiplier(state) - 1) * 100);
  const pendingShards = getPendingAuraShards(state);
  const nextShardCookies = getCookiesForNextAuraShard(state);
  const progressToNextShard = Math.min(
    100,
    Math.floor((state.lifetimeCookiesBaked / Math.max(1, nextShardCookies)) * 100),
  );

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+max(10px,env(safe-area-inset-bottom)))] z-30 flex justify-center px-2.5 sm:px-4">
      <section
        aria-label={TAB_TITLES[activeTab]}
        className="animate-drawer-in pointer-events-auto flex max-h-[60dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border-t-[3px] border-x-[3px] border-[#3B2114] bg-[#FFF8EB] shadow-[0_-8px_24px_rgba(59,33,20,0.28)]"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b-[3px] border-[#3B2114] bg-[#5C3118] px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <h2 className="truncate font-display text-lg font-bold tracking-wide text-[#FFF8EB]">
              {TAB_TITLES[activeTab]}
            </h2>
            {activeTab === 'buildings' && (
              <div
                className="flex shrink-0 items-center gap-1 rounded-xl border-2 border-[#3B2114] bg-[#3B2114] p-0.5"
                role="group"
                aria-label="Buy quantity"
              >
                {([1, 10, 'max'] as const).map((mode) => (
                  <button
                    key={String(mode)}
                    type="button"
                    onClick={() => setBuyMode(mode)}
                    className={`min-h-8 min-w-9 rounded-lg px-2 font-display text-xs font-bold whitespace-nowrap transition-colors ${
                      buyMode === mode
                        ? 'bg-[#FFC83D] text-[#3B2114]'
                        : 'text-[#FFF8EB] hover:bg-[#5C3118]'
                    }`}
                  >
                    {mode === 'max' ? 'Max' : `${mode}x`}
                  </button>
                ))}
              </div>
            )}
          </div>

          <IconButton
            label="Close drawer"
            onClick={onClose}
            className="min-h-12 min-w-12 shrink-0 bg-[#FFF8EB] text-[#3B2114]"
          >
            <CloseToySvg className="h-5 w-5" />
          </IconButton>
        </div>

        <div className="flex-1 overflow-y-auto bg-[#F4E4C8] p-3">
          {activeTab === 'buildings' && (
            <div className="space-y-2.5">
              {BUILDING_DEFINITIONS.map((building) => {
                const owned = state.buildings[building.id] ?? 0;
                const unitCps = getBuildingUnitCps(state, building.id);
                const maxQty = getMaxAffordableBuildingQuantity(
                  state.cookies,
                  building.id,
                  owned,
                );
                const qtyToBuy =
                  buyMode === 'max' ? Math.max(1, maxQty) : buyMode;
                const cost = getBulkBuildingCost(building.id, owned, qtyToBuy);
                const affordable =
                  buyMode === 'max' ? maxQty > 0 : state.cookies >= cost;

                return (
                  <div
                    key={building.id}
                    className={`toy-card flex items-center gap-2.5 rounded-2xl p-2.5 transition-opacity ${
                      affordable ? 'bg-[#FFFDF7]' : 'bg-[#F8EFE0]'
                    }`}
                  >
                    <BuildingArtThumbnail building={building} />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate font-display text-sm font-bold text-[#3B2114]">
                          {building.name}
                        </p>
                        <span className="shrink-0 rounded-lg border-2 border-[#3B2114] bg-[#FFF0B8] px-1.5 py-0.25 font-mono tabular-nums text-[11px] font-extrabold text-[#3B2114]">
                          x{owned}
                        </span>
                      </div>
                      <p className="truncate text-xs font-semibold text-[#6E4731]">
                        {building.tagline}
                      </p>
                      <p className="mt-0.5 font-mono tabular-nums text-[11px] font-bold text-[#0F8052]">
                        +{formatRate(unitCps)}/s each
                        {owned > 0 && ` · ${formatRate(unitCps * owned)}/s`}
                      </p>
                    </div>

                    <ActionButton
                      variant="buy"
                      disabled={!affordable}
                      onClick={() =>
                        kernel.purchaseBuilding(building.id, buyMode)
                      }
                      className="min-w-22 shrink-0 flex-col gap-0 px-2.5 py-1.5"
                      aria-label={`Buy ${qtyToBuy} ${building.name} for ${formatCookies(cost)} cookies`}
                    >
                      <span className="text-[10px] font-bold uppercase leading-none opacity-90">
                        {buyMode === 'max' && maxQty > 1
                          ? `Buy ${maxQty}`
                          : buyMode === 10
                            ? 'Buy 10'
                            : 'Buy'}
                      </span>
                      <span className="font-mono tabular-nums text-xs font-extrabold leading-tight">
                        {formatCookies(cost)}
                      </span>
                    </ActionButton>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'upgrades' && (
            <div className="space-y-2.5">
              <div className="toy-card flex items-center justify-between rounded-2xl bg-[#FFF8EB] px-3.5 py-2 font-mono tabular-nums text-xs font-bold text-[#3B2114]">
                <span>Ready: {availableUpgrades.length}</span>
                <span className="text-[#0F8052]">
                  Owned: {state.purchasedUpgradeIds.length} /{' '}
                  {UPGRADE_DEFINITIONS.length}
                </span>
              </div>

              {availableUpgrades.length === 0 ? (
                <div className="toy-card rounded-2xl bg-[#FFFDF7] p-5 text-center">
                  <p className="font-display text-base font-bold text-[#3B2114]">
                    All caught up!
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#6E4731]">
                    Bake more cookies or grab buildings to unlock fresh tap and
                    bakery multipliers.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {availableUpgrades.map((upgrade) => {
                    const affordable = state.cookies >= upgrade.cost;
                    return (
                      <div
                        key={upgrade.id}
                        className={`toy-card flex items-center gap-2.5 rounded-2xl p-2.5 ${
                          affordable ? 'bg-[#FFFDF7]' : 'bg-[#F8EFE0]'
                        }`}
                      >
                        <UpgradeArtSvg category={upgrade.category} />

                        <div className="min-w-0 flex-1">
                          <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#6E4731]">
                            {UPGRADE_CATEGORY_LABELS[upgrade.category]}
                          </span>
                          <p className="truncate font-display text-sm font-bold text-[#3B2114]">
                            {upgrade.name}
                          </p>
                          <p className="text-xs font-semibold leading-snug text-[#6E4731]">
                            {upgrade.description}
                          </p>
                        </div>

                        <ActionButton
                          variant="buy"
                          disabled={!affordable}
                          onClick={() => kernel.purchaseUpgrade(upgrade.id)}
                          className="min-w-22 shrink-0 flex-col gap-0 px-2.5 py-1.5"
                          aria-label={`Buy ${upgrade.name} for ${formatCookies(upgrade.cost)} cookies`}
                        >
                          <span className="text-[10px] font-bold uppercase leading-none opacity-90">
                            Unlock
                          </span>
                          <span className="font-mono tabular-nums text-xs font-extrabold leading-tight">
                            {formatCookies(upgrade.cost)}
                          </span>
                        </ActionButton>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'awards' && (
            <div className="space-y-2.5">
              <div
                role="tablist"
                aria-label="Awards and Community sections"
                className="grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-[#3B2114] bg-[#FFF8EB] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={currentAwardsSection === 'awards'}
                  onClick={() => setAwardsSection('awards')}
                  className={`min-h-12 rounded-xl font-display text-xs font-bold transition-colors ${
                    currentAwardsSection === 'awards'
                      ? 'bg-[#5C3118] text-[#FFF8EB]'
                      : 'text-[#3B2114] hover:bg-[#F4E4C8]'
                  }`}
                >
                  Awards ({state.unlockedAchievementIds.length}/
                  {ACHIEVEMENT_DEFINITIONS.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={currentAwardsSection === 'community'}
                  onClick={() => setAwardsSection('community')}
                  className={`min-h-12 rounded-xl font-display text-xs font-bold transition-colors ${
                    currentAwardsSection === 'community'
                      ? 'bg-[#5C3118] text-[#FFF8EB]'
                      : 'text-[#3B2114] hover:bg-[#F4E4C8]'
                  }`}
                >
                  Community Quotes
                </button>
              </div>

              {currentAwardsSection === 'community' ? (
                <CommunityQuotesPanel />
              ) : (
                <>
                  <div className="toy-card space-y-2 rounded-2xl bg-[#FFF8EB] p-3">
                    <div className="flex items-center justify-between font-mono tabular-nums text-xs font-bold">
                      <span className="text-[#3B2114]">
                        Awards {state.unlockedAchievementIds.length} /{' '}
                        {ACHIEVEMENT_DEFINITIONS.length}
                      </span>
                      <span className="rounded-lg border-2 border-[#3B2114] bg-[#D6F7E8] px-2 py-0.5 text-[#0F8052]">
                        +{milkBonusPct}% Milk CPS
                      </span>
                    </div>
                    <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#3B2114] bg-[#EADBC2]">
                      <div
                        className="h-full rounded-full bg-[#19B574] transition-all duration-300"
                        style={{width: `${achievementPct}%`}}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    {ACHIEVEMENT_DEFINITIONS.map((award) => {
                      const unlocked = unlockedSet.has(award.id);
                      return (
                        <div
                          key={award.id}
                          className={`toy-card flex items-center gap-3 rounded-2xl p-2.5 ${
                            unlocked ? 'bg-[#FFFDF7]' : 'bg-[#F3E5CE]'
                          }`}
                        >
                          <AwardMedalSvg unlocked={unlocked} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-display text-sm font-bold text-[#3B2114]">
                              {award.name}
                            </p>
                            <p className="text-xs font-semibold text-[#6E4731]">
                              {award.description}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-xl border-2 border-[#3B2114] px-2 py-0.5 font-display text-[11px] font-bold whitespace-nowrap ${
                              unlocked
                                ? 'bg-[#FFC83D] text-[#3B2114]'
                                : 'bg-[#E5D3B5] text-[#5A3925]'
                            }`}
                          >
                            {unlocked ? 'Earned' : 'Locked'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'ascend' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="toy-card rounded-2xl bg-[#FFFDF7] p-3">
                  <div className="flex items-center gap-1.5">
                    <AuraShardSvg className="h-6 w-6 shrink-0" />
                    <p className="font-display text-xs font-bold text-[#6E4731]">
                      Aura Shards
                    </p>
                  </div>
                  <p className="mt-1 font-mono tabular-nums text-2xl font-extrabold text-[#3B2114]">
                    {formatCookies(state.prestige.auraShards)}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-[#0F8052]">
                    +{prestigeBonusPct}% permanent
                  </p>
                </div>

                <div className="toy-card rounded-2xl bg-[#FFF5CF] p-3">
                  <p className="font-display text-xs font-bold text-[#6E4731]">
                    Pending Shards
                  </p>
                  <p className="mt-1 font-mono tabular-nums text-2xl font-extrabold text-[#B86300]">
                    +{formatCookies(pendingShards)}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-[#6E4731]">
                    Ascensions: {state.prestige.ascensions}
                  </p>
                </div>
              </div>

              <div className="toy-card space-y-2 rounded-2xl bg-[#FFFDF7] p-3">
                <div className="flex items-center justify-between font-mono tabular-nums text-xs font-bold text-[#3B2114]">
                  <span>Next Aura Shard</span>
                  <span>
                    {formatCookies(state.lifetimeCookiesBaked)} /{' '}
                    {formatCookies(nextShardCookies)}
                  </span>
                </div>
                <div className="h-4 w-full overflow-hidden rounded-full border-2 border-[#3B2114] bg-[#EADBC2]">
                  <div
                    className="h-full rounded-full bg-[#FFC83D] transition-all duration-300"
                    style={{width: `${progressToNextShard}%`}}
                  />
                </div>
                <p className="text-xs font-semibold leading-relaxed text-[#6E4731]">
                  Ascend to trade current cookies, buildings, and upgrades for
                  permanent Aura Shards (+5% global CPS &amp; tap power each).
                  Awards and lifetime totals stay safe.
                </p>
              </div>

              {!confirmAscend ? (
                <ActionButton
                  variant="golden"
                  className="w-full"
                  disabled={pendingShards <= 0}
                  onClick={() => setConfirmAscend(true)}
                >
                  <AuraShardSvg className="h-5 w-5" />
                  {pendingShards > 0
                    ? `Ascend for +${formatCookies(pendingShards)} Shards`
                    : 'Bake 1.00M Lifetime Cookies to Ascend'}
                </ActionButton>
              ) : (
                <div className="flex items-center gap-2">
                  <ActionButton
                    variant="secondary"
                    className="flex-1"
                    onClick={() => setConfirmAscend(false)}
                  >
                    Cancel
                  </ActionButton>
                  <ActionButton
                    variant="golden"
                    className="flex-1"
                    onClick={() => {
                      kernel.ascend();
                      setConfirmAscend(false);
                      onClose();
                    }}
                  >
                    Confirm Ascend
                  </ActionButton>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
