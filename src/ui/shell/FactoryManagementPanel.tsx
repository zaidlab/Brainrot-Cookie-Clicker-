import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Factory,
  Lock,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import {useState} from 'react';
import {
  formatCash,
  formatCookies,
  formatRate,
  formatRelativeTime,
  getFactorySnapshot,
  getFactoryUnlockStatus,
  getFactoryUpgradeCost,
  getGameKernel,
} from '../../core';
import {
  BATCH_QUALITY_META,
  FACTORY_BLUEPRINT_BY_ID,
  FACTORY_BLUEPRINTS,
  FACTORY_UPGRADE_TRACKS,
  type BatchQualityTier,
  type FactoryOperatingStatus,
} from '../../data';
import {ActionButton} from '../components/ActionButton';
import {useGameState} from '../hooks/useGameState';

interface FactoryManagementPanelProps {
  selectedFactoryId: string | null;
  onSelectFactory: (factoryId: string | null) => void;
}

const STATUS_STYLE: Record<
  FactoryOperatingStatus,
  {bar: string; text: string; bg: string}
> = {
  optimal: {
    bar: 'bg-[#19B574]',
    text: 'text-[#0A5A39]',
    bg: 'bg-[#D6F7E8]',
  },
  caution: {
    bar: 'bg-[#E59B1A]',
    text: 'text-[#8A4F00]',
    bg: 'bg-[#FFF0B8]',
  },
  warning: {
    bar: 'bg-[#D95B26]',
    text: 'text-[#8A2E0B]',
    bg: 'bg-[#FFE5D6]',
  },
  shutdown: {
    bar: 'bg-[#CC2E4B]',
    text: 'text-[#8A162D]',
    bg: 'bg-[#FFE0E6]',
  },
};

const QUALITY_TEXT_COLOR: Record<BatchQualityTier, string> = {
  perfect: 'text-[#0A6B44]',
  good: 'text-[#2D6A4F]',
  undercooked: 'text-[#8A4F00]',
  burnt: 'text-[#A63A14]',
  defective: 'text-[#9E1F38]',
  cursed: 'text-[#6D1B7B]',
};

function MetricMeter({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint?: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const fillClass =
    pct >= 75 ? 'bg-[#19B574]' : pct >= 45 ? 'bg-[#E59B1A]' : 'bg-[#CC2E4B]';
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-display font-bold text-[#3B2114]">{label}</span>
        <span className="font-mono tabular-nums font-extrabold text-[#3B2114]">
          {pct}%{hint ? ` · ${hint}` : ''}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full border-2 border-[#3B2114] bg-[#EADBC2]">
        <div
          className={`h-full rounded-full transition-transform duration-200 ${fillClass}`}
          style={{width: `${pct}%`}}
        />
      </div>
    </div>
  );
}

export function FactoryManagementPanel({
  selectedFactoryId,
  onSelectFactory,
}: FactoryManagementPanelProps) {
  const state = useGameState();
  const kernel = getGameKernel();
  const [logTab, setLogTab] = useState<'batches' | 'incidents'>('batches');

  const now = Date.now();
  const cash = state.empire.finance.cash;
  const ownedFactories = state.empire.factoriesById;
  const activeFactory = selectedFactoryId
    ? ownedFactories[selectedFactoryId] ?? null
    : null;

  if (activeFactory) {
    const blueprint = FACTORY_BLUEPRINT_BY_ID[activeFactory.blueprintId];
    if (!blueprint) return null;
    const snap = getFactorySnapshot(state, activeFactory, now);
    const statusStyle = STATUS_STYLE[snap.status];

    const canRepairMachinery =
      snap.repairMachineryCost > 0 && cash >= snap.repairMachineryCost;
    const canServiceMaint =
      snap.routineServiceCost > 0 && cash >= snap.routineServiceCost;

    return (
      <div className="space-y-3">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectFactory(null)}
            className="toy-btn flex min-h-12 items-center gap-1.5 rounded-2xl bg-[#FFFDF7] px-3 font-display text-xs font-bold text-[#3B2114] hover:bg-[#F4E4C8]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>All Plants</span>
          </button>
          <span className="font-mono tabular-nums text-xs font-extrabold text-[#0F8052]">
            Cash: {formatCash(cash)}
          </span>
        </div>

        {/* Identity & Operating Status */}
        <div className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#6E4731]">
                Tier {activeFactory.tier} &middot; {blueprint.district}
              </p>
              <h3 className="truncate font-display text-base font-bold text-[#3B2114]">
                {activeFactory.name}
              </h3>
            </div>
            <div
              className={`flex shrink-0 items-center gap-1 rounded-xl border-2 border-[#3B2114] px-2.5 py-1 font-display text-xs font-bold whitespace-nowrap ${statusStyle.bg} ${statusStyle.text}`}
            >
              {snap.status === 'optimal' ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{snap.statusLabel}</span>
            </div>
          </div>

          {snap.efficiencyReasons.length > 0 && (
            <div
              role="status"
              className={`space-y-1 rounded-xl border-2 border-[#3B2114] p-2.5 text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}
            >
              <p className="font-display font-bold">
                {snap.isShutdown
                  ? 'Production Halted — Repair to Resume:'
                  : 'Why output is reduced:'}
              </p>
              {snap.efficiencyReasons.map((reason) => (
                <p key={reason}>&bull; {reason}</p>
              ))}
            </div>
          )}

          {/* 4-metric tabular KPI strip */}
          <div className="grid grid-cols-4 gap-1.5 rounded-2xl border-2 border-[#3B2114] bg-[#F4E4C8] p-2 text-center font-mono tabular-nums">
            <div>
              <p className="text-[10px] font-bold text-[#6E4731]">Quality</p>
              <p className="text-sm font-extrabold text-[#3B2114]">
                {snap.qualityRating}%
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#6E4731]">Efficiency</p>
              <p className="text-sm font-extrabold text-[#3B2114]">
                {snap.productionEfficiency}%
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#6E4731]">Defects</p>
              <p className="text-sm font-extrabold text-[#9E1F38]">
                {snap.defectiveRatePct}%
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#6E4731]">Usable/s</p>
              <p className="text-sm font-extrabold text-[#0F8052]">
                {formatRate(snap.effectiveUsableCookiesPerSec)}
              </p>
            </div>
          </div>

          {/* Separate Factory Batch Storage Crate */}
          <div className="space-y-1 border-t border-[#E5D3B5] pt-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="font-display text-[#3B2114]">
                Batch Storage Crate (Auto-Ships)
              </span>
              <span className="font-mono tabular-nums text-[#3B2114]">
                {formatCookies(activeFactory.storedCookies)} /{' '}
                {formatCookies(snap.storageCapacity)}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full border-2 border-[#3B2114] bg-[#EADBC2]">
              <div
                className="h-full rounded-full bg-[#3A86FF]"
                style={{width: `${snap.storageFillPct}%`}}
              />
            </div>
            <p className="font-mono tabular-nums text-[11px] font-semibold text-[#6E4731]">
              Usable: {formatCookies(activeFactory.lifetimeUsableCookies)} &middot;
              Wasted: {formatCookies(activeFactory.lifetimeWastedCookies)}
              {activeFactory.lifetimeSpoiledCookies > 0
                ? ` · Spoiled: ${formatCookies(activeFactory.lifetimeSpoiledCookies)}`
                : ''}
            </p>
          </div>
        </div>

        {/* Independent Factory Condition Meters & Repairs */}
        <div className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3.5">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-sm font-bold text-[#3B2114]">
              Condition &amp; Maintenance
            </h4>
            <span className="font-mono tabular-nums text-[11px] font-bold text-[#6E4731]">
              Upkeep {formatCash(snap.upkeepPerSec)}/s
            </span>
          </div>

          <MetricMeter
            label="Machinery Condition"
            value={activeFactory.machineryCondition}
          />
          <MetricMeter
            label="Maintenance Condition"
            value={activeFactory.maintenanceCondition}
          />
          <MetricMeter
            label="Ingredient Quality"
            value={activeFactory.ingredientQuality}
          />
          <MetricMeter
            label="Employee Efficiency"
            value={activeFactory.employeeEfficiency}
          />
          <MetricMeter
            label="Storage Quality"
            value={activeFactory.storageQuality}
          />

          <div className="grid grid-cols-2 gap-2 pt-1">
            <ActionButton
              variant={snap.isShutdown ? 'golden' : 'buy'}
              disabled={!canRepairMachinery}
              onClick={() => kernel.repairFactory(activeFactory.id, 'machinery')}
              className="flex-col gap-0 px-2 py-1.5"
            >
              <span className="flex items-center gap-1 text-[11px] font-bold leading-none">
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                Repair Ovens
              </span>
              <span className="font-mono tabular-nums text-xs font-extrabold leading-tight">
                {snap.repairMachineryCost > 0
                  ? formatCash(snap.repairMachineryCost)
                  : 'At 100%'}
              </span>
            </ActionButton>

            <ActionButton
              variant="secondary"
              disabled={!canServiceMaint}
              onClick={() =>
                kernel.repairFactory(activeFactory.id, 'maintenance')
              }
              className="flex-col gap-0 px-2 py-1.5"
            >
              <span className="text-[11px] font-bold leading-none">
                Routine Service
              </span>
              <span className="font-mono tabular-nums text-xs font-extrabold leading-tight">
                {snap.routineServiceCost > 0
                  ? formatCash(snap.routineServiceCost)
                  : 'At 100%'}
              </span>
            </ActionButton>
          </div>
        </div>

        {/* Maintenance Manager Automation */}
        <div className="toy-card space-y-2 rounded-2xl bg-[#FFFDF7] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 font-display text-sm font-bold text-[#3B2114]">
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-[#0F8052]"
                  aria-hidden="true"
                />
                Maintenance Manager
              </p>
              <p className="text-xs font-semibold text-[#6E4731]">
                {blueprint.managerModeLabel} &middot; Wage{' '}
                {formatCash(blueprint.managerWagePerSec)}/s
              </p>
            </div>
            {activeFactory.managerAssigned ? (
              <ActionButton
                variant={activeFactory.autoMaintainEnabled ? 'buy' : 'secondary'}
                onClick={() => kernel.toggleFactoryAutoMaintain(activeFactory.id)}
                className="shrink-0 px-3"
              >
                {activeFactory.autoMaintainEnabled ? 'Auto On' : 'Auto Off'}
              </ActionButton>
            ) : (
              <ActionButton
                variant="golden"
                disabled={cash < blueprint.managerHireCost}
                onClick={() => kernel.hireFactoryManager(activeFactory.id)}
                className="shrink-0 flex-col gap-0 px-3 py-1.5"
              >
                <span className="text-[10px] font-bold uppercase leading-none">
                  Hire
                </span>
                <span className="font-mono tabular-nums text-xs font-extrabold">
                  {formatCash(blueprint.managerHireCost)}
                </span>
              </ActionButton>
            )}
          </div>
        </div>

        {/* Quality Control & Factory Upgrades */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h4 className="font-display text-sm font-bold text-[#3B2114]">
              Quality Control &amp; Upgrades
            </h4>
            <span className="text-[11px] font-bold text-[#6E4731]">
              Tier {activeFactory.tier} Cap: Lv {blueprint.maxUpgradeLevel}
            </span>
          </div>

          {FACTORY_UPGRADE_TRACKS.map((track) => {
            const level = activeFactory.upgrades[track.id];
            const maxed = level >= blueprint.maxUpgradeLevel;
            const cost = maxed
              ? 0
              : getFactoryUpgradeCost(blueprint, track.id, level);
            const affordable = !maxed && cash >= cost;

            return (
              <div
                key={track.id}
                className="toy-card flex items-center gap-2.5 rounded-2xl bg-[#FFFDF7] p-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate font-display text-sm font-bold text-[#3B2114]">
                      {track.name}
                    </p>
                    <span className="shrink-0 font-mono tabular-nums text-[11px] font-extrabold text-[#0F8052]">
                      Lv {level}/{blueprint.maxUpgradeLevel}
                    </span>
                  </div>
                  <p className="text-xs font-semibold leading-snug text-[#6E4731]">
                    {track.description}
                  </p>
                </div>

                {maxed ? (
                  <span className="shrink-0 font-display text-xs font-bold text-[#0F8052] px-2">
                    Maxed
                  </span>
                ) : (
                  <ActionButton
                    variant="buy"
                    disabled={!affordable}
                    onClick={() =>
                      kernel.upgradeFactoryTrack(activeFactory.id, track.id)
                    }
                    className="min-w-22 shrink-0 flex-col gap-0 px-2.5 py-1.5"
                  >
                    <span className="text-[10px] font-bold uppercase leading-none opacity-90">
                      Upgrade
                    </span>
                    <span className="font-mono tabular-nums text-xs font-extrabold leading-tight">
                      {formatCash(cost)}
                    </span>
                  </ActionButton>
                )}
              </div>
            );
          })}
        </div>

        {/* Recent Batches & Incidents */}
        <div className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3">
          <div
            role="tablist"
            aria-label="Factory activity logs"
            className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[#3B2114] bg-[#F4E4C8] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={logTab === 'batches'}
              onClick={() => setLogTab('batches')}
              className={`min-h-12 rounded-lg font-display text-xs font-bold whitespace-nowrap ${
                logTab === 'batches'
                  ? 'bg-[#5C3118] text-[#FFF8EB]'
                  : 'text-[#3B2114]'
              }`}
            >
              Batches ({activeFactory.recentBatches.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={logTab === 'incidents'}
              onClick={() => setLogTab('incidents')}
              className={`min-h-12 rounded-lg font-display text-xs font-bold whitespace-nowrap ${
                logTab === 'incidents'
                  ? 'bg-[#5C3118] text-[#FFF8EB]'
                  : 'text-[#3B2114]'
              }`}
            >
              Incidents ({activeFactory.recentIncidents.length})
            </button>
          </div>

          {logTab === 'batches' ? (
            activeFactory.recentBatches.length === 0 ? (
              <p className="py-2 text-center text-xs font-semibold text-[#6E4731]">
                First batch is baking right now (every 4s)...
              </p>
            ) : (
              <div className="divide-y divide-[#EADBC2]">
                {activeFactory.recentBatches.map((batch) => (
                  <div
                    key={batch.id}
                    className="flex items-center justify-between gap-2 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p
                        className={`font-display font-bold ${QUALITY_TEXT_COLOR[batch.quality]}`}
                      >
                        {BATCH_QUALITY_META[batch.quality].label} Batch
                      </p>
                      <p className="font-mono tabular-nums text-[11px] font-semibold text-[#6E4731]">
                        {formatCookies(batch.usableCookies)} usable /{' '}
                        {formatCookies(batch.totalCookies)} baked
                        {batch.wastedCookies > 0
                          ? ` · ${formatCookies(batch.wastedCookies)} wasted`
                          : ''}
                      </p>
                    </div>
                    <div className="shrink-0 text-right font-mono tabular-nums text-[11px]">
                      {batch.refundPaid > 0.05 && (
                        <p className="font-bold text-[#9E1F38]">
                          -{formatCash(batch.refundPaid)} refund
                        </p>
                      )}
                      <p className="text-[#6E4731]">
                        {formatRelativeTime(batch.timestamp, now)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : activeFactory.recentIncidents.length === 0 ? (
            <p className="py-2 text-center text-xs font-semibold text-[#6E4731]">
              Zero incidents recorded — ovens are running smoothly!
            </p>
          ) : (
            <div className="divide-y divide-[#EADBC2]">
              {activeFactory.recentIncidents.map((inc) => (
                <div key={inc.id} className="space-y-0.5 py-2 text-xs">
                  <p className="font-bold text-[#3B2114]">{inc.headline}</p>
                  <p className="font-mono tabular-nums text-[11px] font-semibold text-[#6E4731]">
                    {inc.severity.toUpperCase()} &middot;{' '}
                    {formatRelativeTime(inc.timestamp, now)}
                    {inc.cookiesLost > 0
                      ? ` · -${formatCookies(inc.cookiesLost)} cookies`
                      : ''}
                    {inc.cashImpact > 0.05
                      ? ` · -${formatCash(inc.cashImpact)}`
                      : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Fleet Overview: owned factories + purchasable factories
  const ownedCount = Object.keys(ownedFactories).length;

  return (
    <div className="space-y-3">
      <div className="toy-card flex items-center justify-between rounded-2xl bg-[#FFFDF7] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Factory className="h-5 w-5 text-[#5C3118]" aria-hidden="true" />
          <div>
            <p className="font-display text-sm font-bold text-[#3B2114]">
              Industrial Factories ({ownedCount} / {FACTORY_BLUEPRINTS.length})
            </p>
            <p className="text-xs font-semibold text-[#6E4731]">
              Each plant tracks condition, batch quality &amp; auto-shipping storage.
            </p>
          </div>
        </div>
        <span className="shrink-0 font-mono tabular-nums text-xs font-extrabold text-[#0F8052]">
          {formatCash(cash)}
        </span>
      </div>

      {FACTORY_BLUEPRINTS.map((bp) => {
        const owned = ownedFactories[bp.id];
        if (owned) {
          const snap = getFactorySnapshot(state, owned, now);
          const style = STATUS_STYLE[snap.status];
          return (
            <div
              key={bp.id}
              className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#6E4731]">
                    Tier {bp.tier} &middot; {bp.district}
                  </p>
                  <h3 className="truncate font-display text-base font-bold text-[#3B2114]">
                    {owned.name}
                  </h3>
                </div>
                <span
                  className={`shrink-0 rounded-xl border-2 border-[#3B2114] px-2.5 py-0.5 font-display text-xs font-bold whitespace-nowrap ${style.bg} ${style.text}`}
                >
                  {snap.statusLabel}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 rounded-xl border-2 border-[#3B2114] bg-[#F4E4C8] p-2 text-center font-mono tabular-nums text-xs">
                <div>
                  <p className="text-[10px] font-bold text-[#6E4731]">Mach.</p>
                  <p className="font-extrabold text-[#3B2114]">
                    {Math.round(owned.machineryCondition)}%
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[#6E4731]">Quality</p>
                  <p className="font-extrabold text-[#3B2114]">
                    {snap.qualityRating}%
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[#6E4731]">Eff.</p>
                  <p className="font-extrabold text-[#3B2114]">
                    {snap.productionEfficiency}%
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[#6E4731]">Usable/s</p>
                  <p className="font-extrabold text-[#0F8052]">
                    {formatRate(snap.effectiveUsableCookiesPerSec)}
                  </p>
                </div>
              </div>

              {snap.efficiencyReasons.length > 0 && (
                <p className={`text-xs font-bold ${style.text}`}>
                  {snap.efficiencyReasons[0]}
                </p>
              )}

              <ActionButton
                variant={
                  snap.status === 'shutdown' || snap.status === 'warning'
                    ? 'golden'
                    : 'buy'
                }
                className="w-full"
                onClick={() => onSelectFactory(owned.id)}
              >
                {snap.status === 'shutdown' || snap.status === 'warning'
                  ? 'Inspect & Repair Factory'
                  : 'Manage Factory'}
              </ActionButton>
            </div>
          );
        }

        const unlockStatus = getFactoryUnlockStatus(state, bp);
        const affordable = cash >= bp.purchaseCashCost;
        const canPurchase = unlockStatus.unlocked && affordable;
        return (
          <div
            key={bp.id}
            className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#6E4731]">
                  Tier {bp.tier} &middot; {bp.district}
                </p>
                <h3 className="truncate font-display text-base font-bold text-[#3B2114]">
                  {bp.name}
                </h3>
              </div>
              <span className="shrink-0 font-mono tabular-nums text-xs font-extrabold text-[#0F8052]">
                {formatCash(bp.purchaseCashCost)}
              </span>
            </div>

            <p className="text-xs font-semibold leading-relaxed text-[#6E4731]">
              {bp.tagline}
            </p>

            <p className="font-mono tabular-nums text-[11px] font-bold text-[#3B2114]">
              Base Batch: {formatCookies(bp.baseCookiesPerBatch)} cookies/4s
              &middot; Max Upgrade Lv {bp.maxUpgradeLevel} &middot;{' '}
              {bp.managerModeLabel}
            </p>

            <div className="space-y-1.5 rounded-xl border-2 border-[#3B2114] bg-[#F4E4C8] p-2.5">
              <p className="font-display text-[11px] font-bold uppercase tracking-wide text-[#5C3118]">
                Unlock Requirements
              </p>
              {unlockStatus.requirements.map((req) => (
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

            <ActionButton
              variant="buy"
              disabled={!canPurchase}
              className="w-full"
              onClick={() => {
                if (kernel.purchaseFactory(bp.id)) {
                  onSelectFactory(bp.id);
                }
              }}
            >
              {unlockStatus.unlocked
                ? `Buy ${bp.name} (${formatCash(bp.purchaseCashCost)})`
                : 'Complete Milestones to Unlock'}
            </ActionButton>
          </div>
        );
      })}
    </div>
  );
}
