import type {EventBus} from '../core/eventBus';
import type {GameStore} from '../core/gameStore';
import type {GameSystem} from '../core/system';
import {
  CREW_ARCHETYPE_BY_ID,
  type EmployeeInstance,
} from '../data';

export class CrewSystem implements GameSystem {
  readonly id = 'crew';
  private unsubs: Array<() => void> = [];

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
  ) {}

  init(): void {
    this.unsubs = [
      this.events.on('factory:incident_occurred', (payload) => {
        this.attributeIncidentToCrew(payload.factoryId, payload.factoryName);
      }),
    ];
  }

  hireCrewMember(archetypeId: string, now = Date.now()): boolean {
    const state = this.store.getState();
    if (!state.empire.hqUnlocked) return false;

    const archetype = CREW_ARCHETYPE_BY_ID[archetypeId];
    if (!archetype) return false;

    const employeeId = `crew_${archetype.id}`;
    if (state.empire.employeesById[employeeId]) return false;
    if (state.empire.finance.cash < archetype.hireCost) return false;

    const employee: EmployeeInstance = {
      id: employeeId,
      archetypeId: archetype.id,
      name: archetype.name,
      title: archetype.title,
      bio: archetype.bio,
      perkSummary: archetype.perkSummary,
      role: archetype.role,
      level: 1,
      skill: 1,
      productivity: 1,
      wagePerSec: archetype.wagePerSec,
      experience: 0,
      satisfaction: 100,
      assignedPropertyId: 'hq',
      hiredAt: now,
      incidentCount: 0,
      recentLogs: [`Joined ${state.empire.brand.name} HQ.`],
    };

    this.store.hireEmployee(employee, archetype.hireCost);
    this.events.emit('crew:hired', {
      employeeId: employee.id,
      archetypeId: archetype.id,
      name: archetype.name,
      title: archetype.title,
      cashPaid: archetype.hireCost,
    });
    return true;
  }

  assignCrewMember(employeeId: string, propertyId: string | null): boolean {
    const state = this.store.getState();
    const employee = state.empire.employeesById[employeeId];
    if (!employee) return false;
    if (
      propertyId !== null &&
      propertyId !== 'hq' &&
      !state.empire.factoriesById[propertyId]
    ) {
      return false;
    }
    this.store.assignEmployee(employeeId, propertyId);
    return true;
  }

  private attributeIncidentToCrew(
    factoryId: string,
    factoryName: string,
  ): void {
    const state = this.store.getState();
    const employees = Object.values(state.empire.employeesById);
    if (employees.length === 0) return;

    const assignedHere = employees.filter(
      (e) => e.assignedPropertyId === factoryId,
    );
    const pool = assignedHere.length > 0 ? assignedHere : employees;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    const archetype = chosen.archetypeId
      ? CREW_ARCHETYPE_BY_ID[chosen.archetypeId]
      : undefined;
    const quips = archetype?.incidentQuips ?? [
      'was standing suspiciously close to the oven dial.',
    ];
    const quip = quips[Math.floor(Math.random() * quips.length)];
    const logEntry = `${factoryName}: ${chosen.name} ${quip}`;

    this.store.recordEmployeeIncident(chosen.id, logEntry);
    this.events.emit('crew:incident_blamed', {
      employeeId: chosen.id,
      employeeName: chosen.name,
      employeeTitle: chosen.title ?? 'Crew Member',
      factoryName,
      quip,
    });
  }

  dispose(): void {
    for (const unsub of this.unsubs) {
      unsub();
    }
    this.unsubs = [];
  }
}
