import {useEffect, useState} from 'react';
import {
  formatCookies,
  formatRate,
  getAchievementMilkMultiplier,
  getActiveDimensionDefinition,
  getAuraSummary,
  getAvailableUpgrades,
  getBuildingUnitCps,
  getBulkBuildingCost,
  getCookiesForNextAuraShard,
  getCookiesPerSecond,
  getGameKernel,
  getMaxAffordableBuildingQuantity,
  getMultiverseRelicCpsMultiplier,
  getPendingAuraShards,
  getPrestigeMultiplier,
} from '../../core';
import {
  ACHIEVEMENT_DEFINITIONS,
  BRAINROT_AWARDS,
  BUILDING_DEFINITIONS,
  CRUMB_CHARMS,
  MULTIVERSE_DIMENSIONS,
  UPGRADE_DEFINITIONS,
  type MultiverseDimensionId,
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
import {CrumbDexPanel} from './CrumbDexPanel';

export type AwardsSubSection = 'awards' | 'crumbdex' | 'community';

interface ShopDrawerProps {
  activeTab: ShopTabId | null;
  awardsSection?: AwardsSubSection;
  onSelectAwardsSection?: (section: AwardsSubSection) => void;
  onSelectTab?: (tab: ShopTabId) => void;
  mode?: 'drawer' | 'docked';
  onClose: () => void;
}

const TAB_TITLES: Record<ShopTabId, string> = {
  buildings: 'Bakery Shop',
  upgrades: 'Power Upgrades',
  awards: 'Awards, Dex & Community',
  ascend: 'Prestige Multiverse',
};

const UPGRADE_CATEGORY_LABELS: Record<UpgradeCategory, string> = {
  click: 'Tap Boost',
  building: 'Building Boost',
  global: 'Bakery Boost',
};

function formatPaybackDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  if (seconds < 60) return `${Math.ceil(seconds)}s`;
  if (seconds < 3600) {
    const mins = Math.floor(seconds / 60);
    const rem = Math.ceil(seconds % 60);
    return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
  }
  const hrs = seconds / 3600;
  return `${hrs.toFixed(1)}h`;
}

export function ShopDrawer({
  activeTab,
  awardsSection = 'awards',
  onSelectAwardsSection,
  onSelectTab,
  mode = 'drawer',
  onClose,
}: ShopDrawerProps) {
  const state = useGameState();
  const kernel = getGameKernel();
  const [buyMode, setBuyMode] = useState<BuyQuantityMode>(1);
  const [modifierMode, setModifierMode] = useState<BuyQuantityMode | null>(null);
  const [confirmAscend, setConfirmAscend] = useState(false);
  const [selectedDimensionId, setSelectedDimensionId] =
    useState<MultiverseDimensionId>(state.multiverse.activeDimensionId);
  const [localAwardsSection, setLocalAwardsSection] =
    useState<AwardsSubSection>(awardsSection);

  const isDocked = mode === 'docked';
  const resolvedTab: ShopTabId | null = isDocked
    ? activeTab ?? 'buildings'
    : activeTab;
  const effectiveBuyMode = modifierMode ?? buyMode;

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
  }, [resolvedTab]);

  useEffect(() => {
    if (isDocked || !resolvedTab) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDocked, resolvedTab, onClose]);

  useEffect(() => {
    if (!isDocked) return;
    const syncModifier = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey) {
        setModifierMode('max');
      } else if (event.shiftKey) {
        setModifierMode(10);
      } else {
        setModifierMode(null);
      }
    };
    const clearModifier = () => setModifierMode(null);
    window.addEventListener('keydown', syncModifier);
    window.addEventListener('keyup', syncModifier);
    window.addEventListener('blur', clearModifier);
    return () => {
      window.removeEventListener('keydown', syncModifier);
      window.removeEventListener('keyup', syncModifier);
      window.removeEventListener('blur', clearModifier);
    };
  }, [isDocked]);

  if (!resolvedTab) return null;

  const availableUpgrades = getAvailableUpgrades(state);
  const affordableUpgrades = availableUpgrades.filter(
    (u) => state.cookies >= u.cost,
  ).length;
  const totalCps = getCookiesPerSecond(state);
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

  const panelBody = (
    <section
      aria-label={TAB_TITLES[resolvedTab]}
      className={
        isDocked
          ? 'flex h-full w-full flex-col overflow-hidden border-l-[3px] border-[#3B2114] bg-[#FFF8EB]'
          : 'animate-drawer-in pointer-events-auto flex max-h-[60dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border-t-[3px] border-x-[3px] border-[#3B2114] bg-[#FFF8EB] shadow-[0_-8px_24px_rgba(59,33,20,0.28)]'
      }
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b-[3px] border-[#3B2114] bg-[#5C3118] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <h2 className="truncate font-display text-lg font-bold tracking-wide text-[#FFF8EB]">
            {TAB_TITLES[resolvedTab]}
          </h2>
          {resolvedTab === 'buildings' && (
            <div
              className="flex shrink-0 items-center gap-1 rounded-xl border-2 border-[#3B2114] bg-[#3B2114] p-0.5"
              role="group"
              aria-label="Buy quantity"
              title="Tip: Hold Shift for 10x or Ctrl for Max"
            >
              {([1, 10, 'max'] as const).map((m) => (
                <button
                  key={String(m)}
                  type="button"
                  onClick={() => setBuyMode(m)}
                  className={`min-h-8 min-w-9 rounded-lg px-2 font-display text-xs font-bold whitespace-nowrap transition-colors ${
                    effectiveBuyMode === m
                      ? 'bg-[#FFC83D] text-[#3B2114]'
                      : 'text-[#FFF8EB] hover:bg-[#5C3118]'
                  }`}
                >
                  {m === 'max' ? 'Max' : `${m}x`}
                </button>
              ))}
            </div>
          )}
        </div>

        {!isDocked && (
          <IconButton
            label="Close drawer"
            onClick={onClose}
            className="min-h-12 min-w-12 shrink-0 bg-[#FFF8EB] text-[#3B2114]"
          >
            <CloseToySvg className="h-5 w-5" />
          </IconButton>
        )}
      </div>

      {isDocked && (
        <div
          className="grid shrink-0 grid-cols-4 gap-1.5 border-b-[2.5px] border-[#3B2114] bg-[#5C3118] px-2.5 py-2"
          role="tablist"
          aria-label="Shop sections"
        >
          {(
            [
              {id: 'buildings', label: 'Buildings', keyHint: '1'},
              {
                id: 'upgrades',
                label: 'Upgrades',
                keyHint: '2',
                badge:
                  affordableUpgrades > 0 ? String(affordableUpgrades) : undefined,
              },
              {id: 'awards', label: 'Awards', keyHint: '3'},
              {
                id: 'ascend',
                label: 'Ascend',
                keyHint: '4',
                badge: pendingShards > 0 ? `+${pendingShards}` : undefined,
              },
            ] as const
          ).map((tab) => {
            const selected = resolvedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                title={`${tab.label} (Shortcut: ${tab.keyHint})`}
                onClick={() => onSelectTab?.(tab.id)}
                className={`toy-btn relative flex min-h-12 items-center justify-center gap-1 rounded-2xl px-1.5 font-display text-xs font-bold whitespace-nowrap ${
                  selected
                    ? 'bg-[#CC2E4B] text-white'
                    : 'bg-[#FFF8EB] text-[#3B2114] hover:bg-[#F4E4C8]'
                }`}
              >
                <span>{tab.label}</span>
                {'badge' in tab && tab.badge && (
                  <span className="rounded-md border border-[#3B2114] bg-[#FFC83D] px-1 font-mono tabular-nums text-[10px] font-extrabold text-[#3B2114]">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex-1 overflow-y-auto bg-[#F4E4C8] p-3">
        {resolvedTab === 'buildings' && (
          <div className="space-y-2.5">
            {isDocked && (
              <div className="flex items-center justify-between px-1 text-[11px] font-bold text-[#6E4731]">
                <span>Hold Shift (10x) or Ctrl (Max) to bulk buy</span>
                <span className="font-mono tabular-nums">
                  {formatRate(totalCps)}/s total
                </span>
              </div>
            )}
              {BUILDING_DEFINITIONS.map((building) => {
                const owned = state.buildings[building.id] ?? 0;
                const unitCps = getBuildingUnitCps(state, building.id);
                const maxQty = getMaxAffordableBuildingQuantity(
                  state.cookies,
                  building.id,
                  owned,
                );
                const qtyToBuy =
                  effectiveBuyMode === 'max' ? Math.max(1, maxQty) : effectiveBuyMode;
                const cost = getBulkBuildingCost(building.id, owned, qtyToBuy);
                const affordable =
                  effectiveBuyMode === 'max' ? maxQty > 0 : state.cookies >= cost;
                const ownedCps = unitCps * owned;
                const cpsSharePct =
                  totalCps > 0 && ownedCps > 0
                    ? Math.round((ownedCps / totalCps) * 100)
                    : 0;
                const paybackSec =
                  unitCps > 0 ? cost / (unitCps * qtyToBuy) : Number.POSITIVE_INFINITY;
                const tooltipText = `${building.name}: +${formatRate(unitCps)}/s each · Payback ~${formatPaybackDuration(paybackSec)}${
                  cpsSharePct > 0 ? ` · ${cpsSharePct}% of total CPS` : ''
                }`;

                return (
                  <div
                    key={building.id}
                    title={tooltipText}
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
                        {owned > 0 && ` · ${formatRate(ownedCps)}/s`}
                        {isDocked && cpsSharePct > 0 && ` (${cpsSharePct}%)`}
                      </p>
                      {isDocked && Number.isFinite(paybackSec) && (
                        <p className="font-mono tabular-nums text-[10px] font-semibold text-[#6E4731]">
                          Payback ~{formatPaybackDuration(paybackSec)}
                        </p>
                      )}
                    </div>

                    <ActionButton
                      variant="buy"
                      disabled={!affordable}
                      onClick={() =>
                        kernel.purchaseBuilding(building.id, effectiveBuyMode)
                      }
                      className="min-w-22 shrink-0 flex-col gap-0 px-2.5 py-1.5"
                      aria-label={`Buy ${qtyToBuy} ${building.name} for ${formatCookies(cost)} cookies`}
                    >
                      <span className="text-[10px] font-bold uppercase leading-none opacity-90">
                        {effectiveBuyMode === 'max' && maxQty > 1
                          ? `Buy ${maxQty}`
                          : effectiveBuyMode === 10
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

          {resolvedTab === 'upgrades' && (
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

          {resolvedTab === 'awards' && (
            <div className="space-y-2.5">
              <div
                role="tablist"
                aria-label="Awards, Crumb Dex, and Community sections"
                className="grid grid-cols-3 gap-1 rounded-2xl border-2 border-[#3B2114] bg-[#FFF8EB] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={currentAwardsSection === 'awards'}
                  onClick={() => setAwardsSection('awards')}
                  className={`min-h-12 rounded-xl px-1 font-display text-xs font-bold transition-colors ${
                    currentAwardsSection === 'awards'
                      ? 'bg-[#5C3118] text-[#FFF8EB]'
                      : 'text-[#3B2114] hover:bg-[#F4E4C8]'
                  }`}
                >
                  Awards
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={currentAwardsSection === 'crumbdex'}
                  onClick={() => setAwardsSection('crumbdex')}
                  className={`min-h-12 rounded-xl px-1 font-display text-xs font-bold transition-colors ${
                    currentAwardsSection === 'crumbdex'
                      ? 'bg-[#5C3118] text-[#FFF8EB]'
                      : 'text-[#3B2114] hover:bg-[#F4E4C8]'
                  }`}
                >
                  Crumb Dex ({state.collection.discoveredCharmIds.length}/
                  {CRUMB_CHARMS.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={currentAwardsSection === 'community'}
                  onClick={() => setAwardsSection('community')}
                  className={`min-h-12 rounded-xl px-1 font-display text-xs font-bold transition-colors ${
                    currentAwardsSection === 'community'
                      ? 'bg-[#5C3118] text-[#FFF8EB]'
                      : 'text-[#3B2114] hover:bg-[#F4E4C8]'
                  }`}
                >
                  Community
                </button>
              </div>

              {currentAwardsSection === 'community' ? (
                <CommunityQuotesPanel />
              ) : currentAwardsSection === 'crumbdex' ? (
                <CrumbDexPanel />
              ) : (
                <>
                  {(() => {
                    const aura = getAuraSummary(state);
                    const unlockedBrainrot = new Set(
                      state.culture.unlockedAwardIds,
                    );
                    return (
                      <div className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-display text-sm font-bold text-[#3B2114]">
                              Living Aura &amp; Brainrot Awards
                            </p>
                            <p className="text-xs font-semibold text-[#6E4731]">
                              <span className={`font-bold ${aura.rank.accentClass}`}>
                                {aura.rank.label}
                              </span>
                              {' · '}
                              <span className="font-mono tabular-nums font-extrabold text-[#3B2114]">
                                {aura.score} Aura
                              </span>
                              {aura.equippedTitle && (
                                <>
                                  {' · Title: '}
                                  <span className="font-bold text-[#5A318C]">
                                    {aura.equippedTitle}
                                  </span>
                                </>
                              )}
                            </p>
                          </div>
                          <span className="font-mono tabular-nums text-xs font-extrabold text-[#5C3118]">
                            {state.culture.unlockedAwardIds.length}/
                            {BRAINROT_AWARDS.length}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          {BRAINROT_AWARDS.map((item) => {
                            const earned = unlockedBrainrot.has(item.id);
                            const equipped =
                              state.culture.equippedTitleId === item.id;
                            return (
                              <div
                                key={item.id}
                                className={`flex items-center justify-between gap-2 rounded-xl border-2 border-[#3B2114] px-2.5 py-2 ${
                                  earned ? 'bg-[#FFF8EB]' : 'bg-[#F3E5CE]'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-display text-xs font-bold text-[#3B2114]">
                                    {item.name}{' '}
                                    <span className="font-sans text-[11px] font-semibold text-[#6E4731]">
                                      · &ldquo;{item.title}&rdquo;
                                    </span>
                                  </p>
                                  <p className="text-[11px] font-semibold leading-snug text-[#6E4731]">
                                    {item.description}
                                  </p>
                                </div>
                                {earned ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      kernel.equipBrainrotTitle(
                                        equipped ? null : item.id,
                                      )
                                    }
                                    className={`min-h-11 shrink-0 rounded-xl border-2 border-[#3B2114] px-2.5 font-display text-[11px] font-bold whitespace-nowrap ${
                                      equipped
                                        ? 'bg-[#FFC83D] text-[#3B2114]'
                                        : 'bg-[#FFFDF7] text-[#3B2114] hover:bg-[#F4E4C8]'
                                    }`}
                                  >
                                    {equipped ? 'Equipped' : 'Equip Title'}
                                  </button>
                                ) : (
                                  <span className="shrink-0 font-mono text-[11px] font-bold text-[#6E4731]">
                                    Locked
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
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

          {resolvedTab === 'ascend' && (() => {
            const activeDim = getActiveDimensionDefinition(state);
            const relicBonusPct = Math.round(
              (getMultiverseRelicCpsMultiplier(state) - 1) * 100,
            );
            const activeDimProgress =
              activeDim.goalRunCookies > 0
                ? Math.min(
                    100,
                    Math.round(
                      (state.cookiesBakedThisRun / activeDim.goalRunCookies) * 100,
                    ),
                  )
                : 100;
            const targetDim =
              MULTIVERSE_DIMENSIONS.find((d) => d.id === selectedDimensionId) ??
              MULTIVERSE_DIMENSIONS[0];

            return (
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
                      +{prestigeBonusPct}% Shards · +{relicBonusPct}% Relics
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
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-xs font-bold text-[#5A318C]">
                      Active Timeline: {activeDim.name}
                    </p>
                    <span className="font-mono tabular-nums text-xs font-bold text-[#3B2114]">
                      {state.multiverse.completedDimensionIds.length}/3 Relics
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#6E4731]">
                    {activeDim.twistSummary}
                  </p>
                  {activeDim.goalRunCookies > 0 && (
                    <div className="space-y-1">
                      <div className="flex justify-between font-mono tabular-nums text-[11px] font-bold text-[#3B2114]">
                        <span>{activeDim.goalLabel}</span>
                        <span>
                          {formatCookies(state.cookiesBakedThisRun)} /{' '}
                          {formatCookies(activeDim.goalRunCookies)}
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[#3B2114] bg-[#EADBC2]">
                        <div
                          className="h-full rounded-full bg-[#7C3AED] transition-all duration-300"
                          style={{width: `${activeDimProgress}%`}}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="toy-card space-y-2 rounded-2xl bg-[#FFFDF7] p-3">
                  <div className="flex items-center justify-between font-mono tabular-nums text-xs font-bold text-[#3B2114]">
                    <span>Next Aura Shard</span>
                    <span>
                      {formatCookies(state.lifetimeCookiesBaked)} /{' '}
                      {formatCookies(nextShardCookies)}
                    </span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#3B2114] bg-[#EADBC2]">
                    <div
                      className="h-full rounded-full bg-[#FFC83D] transition-all duration-300"
                      style={{width: `${progressToNextShard}%`}}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="px-1 font-display text-xs font-bold uppercase tracking-wide text-[#5C3118]">
                    Choose Next Dimension for Ascension
                  </p>
                  {MULTIVERSE_DIMENSIONS.map((dim) => {
                    const selected = selectedDimensionId === dim.id;
                    const completed =
                      state.multiverse.completedDimensionIds.includes(dim.id);
                    const isCurrent =
                      state.multiverse.activeDimensionId === dim.id;
                    return (
                      <button
                        key={dim.id}
                        type="button"
                        onClick={() => setSelectedDimensionId(dim.id)}
                        className={`toy-card block w-full rounded-2xl p-3 text-left transition-colors ${
                          selected
                            ? 'border-[3px] border-[#5A318C] bg-[#FAF5FF]'
                            : 'bg-[#FFFDF7] hover:bg-[#FFF8EB]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-display text-sm font-bold text-[#3B2114]">
                              {dim.name}{' '}
                              <span className="font-sans text-xs font-semibold text-[#6E4731]">
                                · {dim.subtitle}
                              </span>
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] font-extrabold text-[#5A318C]">
                            {completed
                              ? 'Relic Owned'
                              : isCurrent
                                ? 'Current'
                                : selected
                                  ? 'Selected'
                                  : 'Select'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#5C3118]">
                          {dim.twistSummary}
                        </p>
                        {dim.goalRunCookies > 0 && (
                          <p className="mt-1 text-[11px] font-bold text-[#0F8052]">
                            Relic: {dim.relicName} — {dim.relicBonusSummary}
                          </p>
                        )}
                      </button>
                    );
                  })}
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
                      ? `Ascend into ${targetDim.name} (+${formatCookies(pendingShards)} Shards)`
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
                        kernel.ascend(selectedDimensionId);
                        setConfirmAscend(false);
                        if (!isDocked) onClose();
                      }}
                    >
                      Confirm &amp; Enter
                    </ActionButton>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </section>
  );

  if (isDocked) {
    return panelBody;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+max(10px,env(safe-area-inset-bottom)))] z-30 flex justify-center px-2.5 sm:px-4">
      {panelBody}
    </div>
  );
}
