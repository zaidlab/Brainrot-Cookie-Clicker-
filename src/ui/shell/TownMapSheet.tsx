import {CheckCircle2, Lock} from 'lucide-react';
import {useEffect, useState} from 'react';
import {
  formatCash,
  formatCookies,
  getFactorySnapshot,
  getFactoryUnlockStatus,
  getGameKernel,
} from '../../core';
import {
  BAKERY_THEMES,
  BAKERY_THEME_BY_ID,
  FACTORY_BLUEPRINT_BY_PLOT_ID,
  TOWN_PLOT_DEFINITIONS,
} from '../../data';
import {ActionButton} from '../components/ActionButton';
import {BakeryLogoSvg, TownMapButtonSvg} from '../components/EmpireArtIcons';
import {CloseToySvg} from '../components/GameArtIcons';
import {IconButton} from '../components/IconButton';
import {useGameState} from '../hooks/useGameState';

interface TownMapSheetProps {
  open: boolean;
  onClose: () => void;
  onManageHQ: () => void;
  onManageFactory: (factoryId: string) => void;
}

export function TownMapSheet({
  open,
  onClose,
  onManageHQ,
  onManageFactory,
}: TownMapSheetProps) {
  const state = useGameState();
  const kernel = getGameKernel();
  const [selectedPlotId, setSelectedPlotId] = useState('plot_hq_plaza');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const hqUnlocked = state.empire.hqUnlocked;
  const hqProp = state.empire.propertiesById.hq;
  const brandTheme =
    BAKERY_THEME_BY_ID[state.empire.brand.themeId] ?? BAKERY_THEMES[0];
  const selectedPlot =
    TOWN_PLOT_DEFINITIONS.find((p) => p.id === selectedPlotId) ??
    TOWN_PLOT_DEFINITIONS[0];
  const selectedFactoryBlueprint = FACTORY_BLUEPRINT_BY_PLOT_ID[selectedPlot.id];
  const selectedOwnedFactory = selectedFactoryBlueprint
    ? state.empire.factoriesById[selectedFactoryBlueprint.id]
    : undefined;
  const selectedFactorySnap = selectedOwnedFactory
    ? getFactorySnapshot(state, selectedOwnedFactory)
    : null;
  const selectedFactoryUnlock =
    selectedFactoryBlueprint && !selectedOwnedFactory
      ? getFactoryUnlockStatus(state, selectedFactoryBlueprint)
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#231209]/55 px-2"
      role="dialog"
      aria-modal="true"
      aria-label="Sunny Candy Town Map"
      onClick={onClose}
    >
      <div
        className="animate-drawer-in flex max-h-[84dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border-t-[3px] border-x-[3px] border-[#3B2114] bg-[#FFF8EB] pb-safe shadow-[0_-8px_28px_rgba(59,33,20,0.35)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b-[3px] border-[#3B2114] bg-[#5C3118] px-4 py-3 text-[#FFF8EB]">
          <div className="flex items-center gap-2.5">
            <TownMapButtonSvg className="h-8 w-8 shrink-0" />
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">
                Sunny Candy Town
              </h2>
              <p className="text-xs font-semibold text-[#FFE07D]">
                Empire Property Map · Stage 2 3D Map Hook
              </p>
            </div>
          </div>

          <IconButton
            label="Close town map"
            onClick={onClose}
            className="min-h-12 min-w-12 shrink-0 bg-[#FFF8EB] text-[#3B2114]"
          >
            <CloseToySvg className="h-5 w-5" />
          </IconButton>
        </div>

        <div className="flex-1 overflow-y-auto bg-[#F4E4C8] p-3.5 space-y-3">
          <div className="toy-card relative aspect-[16/11] w-full overflow-hidden rounded-2xl bg-[#9AE8C3]">
            <svg
              viewBox="0 0 320 220"
              className="h-full w-full"
              fill="none"
              aria-hidden="true"
            >
              {/* Stylized hills, sugar river, and wafer roads */}
              <ellipse cx="62" cy="40" rx="85" ry="48" fill="#FFB3C6" />
              <ellipse cx="268" cy="44" rx="80" ry="44" fill="#FFD1DC" />
              <path
                d="M0 154C68 134 118 190 190 166C245 148 286 168 320 156V220H0V154Z"
                fill="#7CD4FF"
              />
              <path
                d="M52 72L160 100L254 74M160 100L92 158M160 100L238 154"
                stroke="#F7D9A8"
                strokeWidth="14"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M52 72L160 100L254 74M160 100L92 158M160 100L238 154"
                stroke="#C98A4B"
                strokeWidth="2"
                strokeDasharray="6 6"
                strokeLinecap="round"
              />
            </svg>

            {TOWN_PLOT_DEFINITIONS.map((plot) => {
              const isHQ = plot.type === 'hq';
              const plotBp = FACTORY_BLUEPRINT_BY_PLOT_ID[plot.id];
              const ownedFactory = plotBp
                ? state.empire.factoriesById[plotBp.id]
                : undefined;
              const factorySnap = ownedFactory
                ? getFactorySnapshot(state, ownedFactory)
                : null;
              const hasAlert =
                factorySnap?.status === 'warning' ||
                factorySnap?.status === 'shutdown';
              const isSelected = selectedPlot.id === plot.id;
              return (
                <button
                  key={plot.id}
                  type="button"
                  onClick={() => setSelectedPlotId(plot.id)}
                  aria-label={`Inspect ${isHQ && hqUnlocked ? state.empire.brand.name : ownedFactory ? ownedFactory.name : plot.name}`}
                  className={`toy-btn absolute -translate-x-1/2 -translate-y-1/2 flex min-h-12 min-w-12 flex-col items-center justify-center rounded-2xl px-2 py-1 ${
                    isSelected
                      ? 'z-20 scale-105 bg-[#FFC83D] text-[#3B2114]'
                      : hasAlert
                        ? 'z-10 bg-[#CC2E4B] text-white'
                        : ownedFactory
                          ? 'z-10 bg-[#0F8052] text-white'
                          : isHQ && hqUnlocked
                            ? 'z-10 text-[#FFF8EB]'
                            : 'z-10 bg-[#FFFDF7] text-[#3B2114]'
                  }`}
                  style={{
                    left: `${plot.mapX}%`,
                    top: `${plot.mapY}%`,
                    backgroundColor:
                      !isSelected && isHQ && hqUnlocked
                        ? brandTheme.headerBg
                        : undefined,
                  }}
                >
                  {isHQ && hqUnlocked ? (
                    <BakeryLogoSvg
                      logoId={state.empire.brand.logoId}
                      className="h-6 w-6"
                    />
                  ) : (
                    <span className="font-display text-xs font-bold leading-none">
                      {isHQ
                        ? 'HQ'
                        : ownedFactory
                          ? hasAlert
                            ? 'Alert!'
                            : `T${ownedFactory.tier} Plant`
                          : plot.type === 'factory'
                            ? 'Factory'
                            : plot.type === 'warehouse'
                              ? 'Depot'
                              : 'Shop'}
                    </span>
                  )}
                  <span className="mt-0.5 max-w-20 truncate font-display text-[10px] font-bold leading-none">
                    {isHQ && hqUnlocked ? state.empire.brand.name : plot.district}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold text-[#6E4731]">
                  {selectedPlot.district} · {selectedPlot.plannedStage}
                </p>
                <h3 className="font-display text-base font-bold text-[#3B2114]">
                  {selectedPlot.type === 'hq' && hqUnlocked
                    ? state.empire.brand.name
                    : selectedPlot.name}
                </h3>
              </div>
              <span className="shrink-0 rounded-xl border-2 border-[#3B2114] bg-[#FFF0B8] px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#3B2114]">
                {selectedPlot.type === 'hq'
                  ? hqUnlocked
                    ? 'Owned'
                    : 'Starter HQ'
                  : selectedOwnedFactory
                    ? 'Owned'
                    : formatCash(
                        selectedFactoryBlueprint?.purchaseCashCost ??
                          selectedPlot.estimatedCashCost,
                      )}
              </span>
            </div>

            <p className="text-xs font-semibold leading-relaxed text-[#6E4731]">
              {selectedPlot.description}
            </p>

            {selectedPlot.type === 'hq' ? (
              <div className="space-y-2.5">
                {hqUnlocked && hqProp && (
                  <div className="grid grid-cols-3 gap-2 rounded-2xl border-2 border-[#3B2114] bg-[#F4E4C8] p-2.5 text-center font-mono tabular-nums text-xs">
                    <div>
                      <p className="text-[10px] font-bold text-[#6E4731]">
                        Condition
                      </p>
                      <p className="font-extrabold text-[#0F8052]">
                        {hqProp.condition}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-[#6E4731]">
                        Cookies Sold
                      </p>
                      <p className="font-extrabold text-[#3B2114]">
                        {formatCookies(hqProp.lifetimeCookiesProduced)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-[#6E4731]">
                        HQ Revenue
                      </p>
                      <p className="font-extrabold text-[#0F8052]">
                        {formatCash(hqProp.lifetimeCashEarned)}
                      </p>
                    </div>
                  </div>
                )}

                <ActionButton
                  variant="buy"
                  className="w-full"
                  onClick={() => {
                    onClose();
                    onManageHQ();
                  }}
                >
                  {hqUnlocked ? 'Manage Headquarters' : 'Open HQ Setup'}
                </ActionButton>
              </div>
            ) : selectedFactoryBlueprint ? (
              selectedOwnedFactory && selectedFactorySnap ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 gap-2 rounded-2xl border-2 border-[#3B2114] bg-[#F4E4C8] p-2.5 text-center font-mono tabular-nums text-xs">
                    <div>
                      <p className="text-[10px] font-bold text-[#6E4731]">
                        Quality
                      </p>
                      <p className="font-extrabold text-[#3B2114]">
                        {selectedFactorySnap.qualityRating}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-[#6E4731]">
                        Efficiency
                      </p>
                      <p className="font-extrabold text-[#3B2114]">
                        {selectedFactorySnap.productionEfficiency}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-[#6E4731]">
                        Status
                      </p>
                      <p className="font-extrabold text-[#0F8052]">
                        {selectedFactorySnap.statusLabel}
                      </p>
                    </div>
                  </div>
                  <ActionButton
                    variant={
                      selectedFactorySnap.status === 'warning' ||
                      selectedFactorySnap.status === 'shutdown'
                        ? 'golden'
                        : 'buy'
                    }
                    className="w-full"
                    onClick={() => {
                      onClose();
                      onManageFactory(selectedOwnedFactory.id);
                    }}
                  >
                    Manage {selectedOwnedFactory.name}
                  </ActionButton>
                </div>
              ) : hqUnlocked ? (
                <div className="space-y-2.5">
                  {selectedFactoryUnlock && (
                    <div className="space-y-1.5 rounded-xl border-2 border-[#3B2114] bg-[#F4E4C8] p-2.5">
                      <p className="font-display text-[11px] font-bold uppercase tracking-wide text-[#5C3118]">
                        Unlock Requirements
                      </p>
                      {selectedFactoryUnlock.requirements.map((req) => (
                        <div
                          key={req.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span
                            className={`flex min-w-0 items-center gap-1.5 font-semibold ${
                              req.met ? 'text-[#0A5A39]' : 'text-[#3B2114]'
                            }`}
                          >
                            {req.met ? (
                              <CheckCircle2
                                className="h-3.5 w-3.5 shrink-0 text-[#0F8052]"
                                aria-hidden="true"
                              />
                            ) : (
                              <Lock
                                className="h-3.5 w-3.5 shrink-0 text-[#8A4F00]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate">{req.label}</span>
                          </span>
                          <span
                            className={`shrink-0 font-mono tabular-nums font-extrabold ${
                              req.met ? 'text-[#0F8052]' : 'text-[#8A4F00]'
                            }`}
                          >
                            {req.progressText}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <ActionButton
                    variant="buy"
                    disabled={
                      !selectedFactoryUnlock?.unlocked ||
                      state.empire.finance.cash <
                        selectedFactoryBlueprint.purchaseCashCost
                    }
                    className="w-full"
                    onClick={() => {
                      if (kernel.purchaseFactory(selectedFactoryBlueprint.id)) {
                        onClose();
                        onManageFactory(selectedFactoryBlueprint.id);
                      }
                    }}
                  >
                    {selectedFactoryUnlock?.unlocked
                      ? `Buy ${selectedFactoryBlueprint.name} (${formatCash(selectedFactoryBlueprint.purchaseCashCost)})`
                      : 'Complete Milestones to Unlock'}
                  </ActionButton>
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-[#3B2114] bg-[#F4E4C8] px-3 py-2.5 text-xs font-semibold text-[#3B2114]">
                  Found your Bakery Headquarters first (at 100 cookies) to
                  purchase standalone factories.
                </div>
              )
            ) : (
              <div className="rounded-2xl border-2 border-[#3B2114] bg-[#F4E4C8] px-3 py-2.5 text-xs font-semibold text-[#3B2114]">
                This property plot opens in{' '}
                <span className="font-bold">{selectedPlot.plannedStage}</span>.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
