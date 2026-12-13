import {Users} from 'lucide-react';
import {
  formatCash,
  getCrewPerkSummary,
  getGameKernel,
} from '../../core';
import {CREW_ARCHETYPES} from '../../data';
import {ActionButton} from '../components/ActionButton';
import {useGameState} from '../hooks/useGameState';

export function CrewPanel() {
  const state = useGameState();
  const kernel = getGameKernel();
  const employees = Object.values(state.empire.employeesById);
  const hiredArchetypeIds = new Set(
    employees.map((e) => e.archetypeId).filter(Boolean),
  );
  const factories = Object.values(state.empire.factoriesById);
  const perks = getCrewPerkSummary(state);

  const assignmentOptions = [
    {id: 'hq', label: `${state.empire.brand.name} HQ`},
    ...factories.map((f) => ({id: f.id, label: f.name})),
  ];

  return (
    <div className="space-y-3">
      <div className="toy-card space-y-1.5 rounded-2xl bg-[#FFFDF7] p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#5C3118]" aria-hidden="true" />
            <p className="font-display text-sm font-bold text-[#3B2114]">
              Named Bakery Crew ({employees.length}/{CREW_ARCHETYPES.length})
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs font-bold text-[#0F8052]">
            Cash: {formatCash(state.empire.finance.cash)}
          </span>
        </div>
        <p className="text-xs font-semibold text-[#6E4731]">
          Hire quirky staff with real perks. When factory mishaps happen, SNN
          blames whoever is on shift.
        </p>
        {employees.length > 0 && (
          <p className="font-mono tabular-nums text-[11px] font-bold text-[#5C3118]">
            Active Perks:
            {perks.tapCashBonus > 0
              ? ` +${formatCash(perks.tapCashBonus)}/tap`
              : ''}
            {perks.qualityBonus > 0 ? ` · +${perks.qualityBonus}% QC` : ''}
            {perks.utilityDiscount > 0
              ? ` · -${Math.round(perks.utilityDiscount * 100)}% utils`
              : ''}
            {perks.upkeepDiscount > 0
              ? ` · -${Math.round(perks.upkeepDiscount * 100)}% upkeep`
              : ''}
            {perks.reputationBonus > 0
              ? ` · +${Math.round(perks.reputationBonus * 100)}% rep`
              : ''}
            {perks.tapCashBonus === 0 &&
            perks.qualityBonus === 0 &&
            perks.utilityDiscount === 0 &&
            perks.upkeepDiscount === 0 &&
            perks.reputationBonus === 0
              ? ' 100% pure Dave vibes'
              : ''}
          </p>
        )}
      </div>

      {employees.length > 0 && (
        <div className="space-y-2">
          <h3 className="px-1 font-display text-xs font-bold uppercase tracking-wide text-[#5C3118]">
            On Payroll ({employees.length})
          </h3>
          {employees.map((emp) => (
            <div
              key={emp.id}
              className="toy-card space-y-2 rounded-2xl bg-[#FFFDF7] p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-[#3B2114]">
                    {emp.name}{' '}
                    <span className="font-sans text-xs font-semibold text-[#6E4731]">
                      · {emp.title ?? emp.role}
                    </span>
                  </p>
                  {emp.perkSummary && (
                    <p className="text-xs font-bold text-[#0F8052]">
                      {emp.perkSummary}
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-mono tabular-nums text-[11px] font-bold text-[#8A4F00]">
                  -{formatCash(emp.wagePerSec)}/s
                </span>
              </div>

              {emp.bio && (
                <p className="text-xs font-semibold leading-snug text-[#6E4731]">
                  {emp.bio}
                </p>
              )}

              <div className="flex items-center justify-between gap-2 border-t border-[#E5D3B5] pt-2">
                <label
                  htmlFor={`assign-${emp.id}`}
                  className="font-display text-[11px] font-bold text-[#3B2114]"
                >
                  Assigned Post
                </label>
                <select
                  id={`assign-${emp.id}`}
                  value={emp.assignedPropertyId ?? 'hq'}
                  onChange={(e) =>
                    kernel.assignCrewMember(emp.id, e.target.value)
                  }
                  className="min-h-11 rounded-xl border-2 border-[#3B2114] bg-[#FFF8EB] px-2.5 text-xs font-bold text-[#3B2114]"
                >
                  {assignmentOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {emp.recentLogs && emp.recentLogs.length > 0 && (
                <div className="rounded-xl border border-[#E5D3B5] bg-[#FFF8EB] px-2.5 py-2">
                  <p className="font-display text-[11px] font-bold text-[#5C3118]">
                    HR File · {emp.incidentCount ?? 0} factory incident
                    {(emp.incidentCount ?? 0) === 1 ? '' : 's'}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold leading-snug text-[#6E4731]">
                    {emp.recentLogs[0]}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <h3 className="px-1 font-display text-xs font-bold uppercase tracking-wide text-[#5C3118]">
          Available Applicants
        </h3>
        {CREW_ARCHETYPES.filter((a) => !hiredArchetypeIds.has(a.id)).length ===
        0 ? (
          <div className="toy-card rounded-2xl bg-[#E9F8F0] p-4 text-center">
            <p className="font-display text-sm font-bold text-[#0A4A30]">
              Full Roster Hired!
            </p>
            <p className="mt-1 text-xs font-semibold text-[#0F6B47]">
              Every legendary bakery misfit is officially on payroll.
            </p>
          </div>
        ) : (
          CREW_ARCHETYPES.filter((a) => !hiredArchetypeIds.has(a.id)).map(
            (archetype) => {
              const affordable = state.empire.finance.cash >= archetype.hireCost;
              return (
                <div
                  key={archetype.id}
                  className={`toy-card flex items-center gap-2.5 rounded-2xl p-3 ${
                    affordable ? 'bg-[#FFFDF7]' : 'bg-[#F8EFE0]'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="font-display text-sm font-bold text-[#3B2114]">
                      {archetype.name}{' '}
                      <span className="font-sans text-xs font-semibold text-[#6E4731]">
                        · {archetype.title}
                      </span>
                    </p>
                    <p className="text-xs font-bold text-[#0F8052]">
                      {archetype.perkSummary}
                    </p>
                    <p className="text-xs font-semibold leading-snug text-[#6E4731]">
                      {archetype.bio}
                    </p>
                    <p className="font-mono tabular-nums text-[11px] font-bold text-[#8A4F00]">
                      Wage: {formatCash(archetype.wagePerSec)}/s
                    </p>
                  </div>

                  <ActionButton
                    variant="buy"
                    disabled={!affordable}
                    onClick={() => kernel.hireCrewMember(archetype.id)}
                    className="min-w-22 shrink-0 flex-col gap-0 px-2.5 py-1.5"
                    aria-label={`Hire ${archetype.name} for ${formatCash(archetype.hireCost)}`}
                  >
                    <span className="text-[10px] font-bold uppercase leading-none opacity-90">
                      Hire
                    </span>
                    <span className="font-mono tabular-nums text-xs font-extrabold leading-tight">
                      {formatCash(archetype.hireCost)}
                    </span>
                  </ActionButton>
                </div>
              );
            },
          )
        )}
      </div>
    </div>
  );
}
