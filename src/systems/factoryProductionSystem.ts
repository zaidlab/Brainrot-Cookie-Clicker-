import {GAME_CONFIG} from '../config/gameConfig';
import type {EventBus} from '../core/eventBus';
import {
  createFactoryInstance,
  getFactoryIncidentProbabilities,
  getFactoryQualityOdds,
  getFactoryRepairCost,
  getFactorySnapshot,
  getFactoryStorageCapacity,
  getFactoryTargetSubMetrics,
  getFactoryUnlockStatus,
  getFactoryUpgradeCost,
  getFactoryWearRatesPerMinute,
  rollBatchQuality,
} from '../core/factorySelectors';
import {formatCookies, type GameStore} from '../core/gameStore';
import type {GameSystem} from '../core/system';
import {
  BATCH_QUALITY_META,
  FACTORY_BLUEPRINT_BY_ID,
  FACTORY_INCIDENT_META,
  FACTORY_UPGRADE_TRACK_BY_ID,
  type ActiveFactoryIncident,
  type FactoryBatchRecord,
  type FactoryIncidentRecord,
  type FactoryIncidentType,
  type FactoryInstance,
  type FactoryUpgradeTrackId,
} from '../data';

let seqCounter = 1;

function nextId(prefix: string, now: number): string {
  return `${prefix}_${now}_${seqCounter++}`;
}

export class FactoryProductionSystem implements GameSystem {
  readonly id = 'factory_production';
  private accumulator = 0;

  constructor(
    private readonly store: GameStore,
    private readonly events: EventBus,
    private readonly rng: () => number = Math.random,
  ) {}

  init(): void {
    this.accumulator = 0;
  }

  update(dt: number, now = Date.now()): void {
    const state = this.store.getState();
    if (!state.empire.hqUnlocked) return;
    const factoryIds = Object.keys(state.empire.factoriesById);
    if (factoryIds.length === 0) return;

    this.accumulator += dt;
    const step = GAME_CONFIG.loop.idleTickIntervalSeconds;
    if (this.accumulator < step) return;

    const elapsed = this.accumulator;
    this.accumulator = 0;

    for (const factoryId of factoryIds) {
      this.tickFactory(factoryId, elapsed, now);
    }
  }

  private tickFactory(factoryId: string, elapsed: number, now: number): void {
    const state = this.store.getState();
    const factory = state.empire.factoriesById[factoryId];
    if (!factory) return;
    const blueprint = FACTORY_BLUEPRINT_BY_ID[factory.blueprintId];
    if (!blueprint) return;

    const activeIncidents = factory.activeIncidents.filter(
      (inc) => inc.expiresAt > now,
    );
    const isShutdown = activeIncidents.some(
      (inc) => inc.type === 'temporary_shutdown',
    );

    const wearRates = getFactoryWearRatesPerMinute(factory, blueprint);
    const elapsedMin = elapsed / 60;

    let machineryCondition = factory.machineryCondition;
    let maintenanceCondition = factory.maintenanceCondition;
    if (!isShutdown) {
      machineryCondition = Math.max(
        0,
        machineryCondition - wearRates.machineryPerMin * elapsedMin,
      );
      maintenanceCondition = Math.max(
        0,
        maintenanceCondition - wearRates.maintenancePerMin * elapsedMin,
      );
    }

    // Smooth recovery of secondary metrics toward upgrade targets when no fault holds them down.
    const targets = getFactoryTargetSubMetrics(factory);
    const hasShortage = activeIncidents.some(
      (i) => i.type === 'ingredient_shortage',
    );
    const hasMistake = activeIncidents.some(
      (i) => i.type === 'employee_mistake',
    );
    const hasPoorStorage = activeIncidents.some(
      (i) => i.type === 'poor_storage',
    );

    const recover = (current: number, target: number, depressed: boolean) => {
      const effectiveTarget = depressed ? Math.max(35, target - 22) : target;
      const diff = effectiveTarget - current;
      if (Math.abs(diff) < 0.05) return effectiveTarget;
      return current + Math.sign(diff) * Math.min(Math.abs(diff), elapsed * 1.4);
    };

    const ingredientQuality = recover(
      factory.ingredientQuality,
      targets.ingredientQuality,
      hasShortage,
    );
    const employeeEfficiency = recover(
      factory.employeeEfficiency,
      targets.employeeEfficiency,
      hasMistake,
    );
    const storageQuality = recover(
      factory.storageQuality,
      targets.storageQuality,
      hasPoorStorage,
    );

    let nextFactory: FactoryInstance = {
      ...factory,
      machineryCondition,
      maintenanceCondition,
      ingredientQuality,
      employeeEfficiency,
      storageQuality,
      activeIncidents,
      batchProgressSeconds: isShutdown
        ? factory.batchProgressSeconds
        : factory.batchProgressSeconds + elapsed,
    };

    // Manager predictive/routine auto-maintenance check
    if (nextFactory.managerAssigned && nextFactory.autoMaintainEnabled) {
      const threshold = blueprint.managerThreshold;
      const needsMach =
        nextFactory.machineryCondition <= threshold ||
        activeIncidents.some((i) => {
          const ch = FACTORY_INCIDENT_META[i.type].repairChannel;
          return ch === 'machinery' || ch === 'both';
        });
      const needsMaint =
        nextFactory.maintenanceCondition <= threshold ||
        activeIncidents.some((i) => {
          const ch = FACTORY_INCIDENT_META[i.type].repairChannel;
          return ch === 'maintenance' || ch === 'both';
        });

      const currentCash = this.store.getState().empire.finance.cash;
      if (needsMach) {
        const cost = getFactoryRepairCost(
          nextFactory,
          blueprint,
          'machinery',
          now,
          blueprint.managerCostDiscount,
        );
        if (cost > 0 && currentCash >= cost) {
          this.store.spendCash(cost);
          nextFactory = {
            ...nextFactory,
            machineryCondition: 100,
            activeIncidents: nextFactory.activeIncidents.filter((i) => {
              const ch = FACTORY_INCIDENT_META[i.type].repairChannel;
              return ch !== 'machinery' && ch !== 'both';
            }),
            lifetimeMaintenanceSpent:
              nextFactory.lifetimeMaintenanceSpent + cost,
          };
          this.events.emit('factory:repaired', {
            factoryId: nextFactory.id,
            factoryName: nextFactory.name,
            kind: 'machinery',
            costPaid: cost,
            automatic: true,
          });
        }
      }

      const cashAfterMach = this.store.getState().empire.finance.cash;
      if (needsMaint) {
        const cost = getFactoryRepairCost(
          nextFactory,
          blueprint,
          'maintenance',
          now,
          blueprint.managerCostDiscount,
        );
        if (cost > 0 && cashAfterMach >= cost) {
          this.store.spendCash(cost);
          nextFactory = {
            ...nextFactory,
            maintenanceCondition: 100,
            activeIncidents: nextFactory.activeIncidents.filter((i) => {
              const ch = FACTORY_INCIDENT_META[i.type].repairChannel;
              return ch !== 'maintenance' && ch !== 'both';
            }),
            lifetimeMaintenanceSpent:
              nextFactory.lifetimeMaintenanceSpent + cost,
          };
          this.events.emit('factory:repaired', {
            factoryId: nextFactory.id,
            factoryName: nextFactory.name,
            kind: 'maintenance',
            costPaid: cost,
            automatic: true,
          });
        }
      }
    }

    // Batch execution on 4-second cadence
    const batchInterval = GAME_CONFIG.factory.batchIntervalSeconds;
    const currentSnapshot = getFactorySnapshot(
      this.store.getState(),
      nextFactory,
      now,
    );

    if (!currentSnapshot.isShutdown && nextFactory.batchProgressSeconds >= batchInterval) {
      nextFactory.batchProgressSeconds -= batchInterval;
      const totalCookies = Math.max(1, currentSnapshot.expectedCookiesPerBatch);
      const odds = getFactoryQualityOdds(nextFactory, now);
      const quality = rollBatchQuality(odds, this.rng);
      const qualityMeta = BATCH_QUALITY_META[quality];
      const usableCookies = Math.floor(totalCookies * qualityMeta.usableRatio);
      const wastedCookies = Math.max(0, totalCookies - usableCookies);

      // Customer refunds only occur on defective batches and never push cash negative.
      const batchEstimatedCash =
        currentSnapshot.estimatedCashPerSec * batchInterval;
      const qcRefundMitigation = Math.pow(0.82, nextFactory.upgrades.qc);
      const rawRefund =
        qualityMeta.refundRate > 0
          ? batchEstimatedCash * qualityMeta.refundRate * qcRefundMitigation
          : 0;
      const availableCash = this.store.getState().empire.finance.cash;
      const refundPaid =
        rawRefund >= 0.05 ? Math.min(availableCash, rawRefund) : 0;
      if (refundPaid > 0) {
        this.store.spendCash(refundPaid);
      }

      const storageCap = getFactoryStorageCapacity(nextFactory, blueprint);
      const storedAfterBatch = Math.min(
        storageCap,
        nextFactory.storedCookies + usableCookies,
      );

      const batchRecord: FactoryBatchRecord = {
        id: nextId('batch', now),
        timestamp: now,
        quality,
        totalCookies,
        usableCookies,
        wastedCookies,
        refundPaid,
      };

      const nextStreak = quality === 'perfect' ? nextFactory.perfectStreak + 1 : 0;
      nextFactory = {
        ...nextFactory,
        storedCookies: storedAfterBatch,
        recentBatches: [
          batchRecord,
          ...nextFactory.recentBatches,
        ].slice(0, GAME_CONFIG.factory.maxRecentBatches),
        lifetimeBakedCookies: nextFactory.lifetimeBakedCookies + totalCookies,
        lifetimeUsableCookies: nextFactory.lifetimeUsableCookies + usableCookies,
        lifetimeWastedCookies: nextFactory.lifetimeWastedCookies + wastedCookies,
        lifetimeRefundsPaid: nextFactory.lifetimeRefundsPaid + refundPaid,
        perfectStreak: nextStreak,
      };

      this.events.emit('factory:batch_completed', {
        factoryId: nextFactory.id,
        factoryName: nextFactory.name,
        batch: batchRecord,
      });

      // Record batch-level defect incidents when significant waste occurs.
      if (quality === 'burnt' || quality === 'undercooked' || quality === 'cursed') {
        const incType: FactoryIncidentType =
          quality === 'undercooked' ? 'undercooked_batch' : 'burnt_batch';
        const incRecord: FactoryIncidentRecord = {
          id: nextId('inc', now),
          type: incType,
          severity: quality === 'cursed' ? 'critical' : 'minor',
          timestamp: now,
          headline:
            quality === 'cursed'
              ? `${nextFactory.name} produced a CURSED batch (${formatCookies(wastedCookies)} cookies lost)!`
              : quality === 'burnt'
                ? `${nextFactory.name} burnt ${formatCookies(wastedCookies)} cookies in the oven.`
                : `${nextFactory.name} served ${formatCookies(wastedCookies)} undercooked cookies.`,
          cookiesLost: wastedCookies,
          cashImpact: refundPaid,
        };
        nextFactory = {
          ...nextFactory,
          recentIncidents: [incRecord, ...nextFactory.recentIncidents].slice(
            0,
            GAME_CONFIG.factory.maxRecentIncidents,
          ),
        };
        if (quality === 'cursed' || wastedCookies >= totalCookies * 0.35) {
          this.events.emit('factory:incident_occurred', {
            factoryId: nextFactory.id,
            factoryName: nextFactory.name,
            incident: incRecord,
          });
        }
      }

      // Evaluate state-driven operational incidents (at most 1 per batch).
      nextFactory = this.evaluateStateDrivenIncident(nextFactory, blueprint, now);

      // Check 99%+ consistency milestone
      const refreshedSnap = getFactorySnapshot(
        this.store.getState(),
        nextFactory,
        now,
      );
      if (
        !nextFactory.highQualityReported &&
        refreshedSnap.qualityRating >= 98 &&
        nextFactory.perfectStreak >= 3
      ) {
        nextFactory = {
          ...nextFactory,
          highQualityReported: true,
        };
        this.events.emit('factory:quality_milestone', {
          factoryId: nextFactory.id,
          factoryName: nextFactory.name,
          qualityRating: refreshedSnap.qualityRating,
        });
      }
    }

    // Auto-ship usable cookies smoothly from Factory Batch Storage -> spendable Cookies & Cash!
    if (nextFactory.storedCookies > 0.5) {
      const shipBoost = 1 + nextFactory.upgrades.storage * 0.15;
      const shipFraction = Math.min(
        1,
        GAME_CONFIG.factory.autoShipFractionPerSecond * shipBoost * elapsed,
      );
      const shippedCookies =
        nextFactory.storedCookies < 2
          ? nextFactory.storedCookies
          : nextFactory.storedCookies * shipFraction;

      if (shippedCookies > 0) {
        nextFactory = {
          ...nextFactory,
          storedCookies: Math.max(0, nextFactory.storedCookies - shippedCookies),
        };
        const snapForShip = getFactorySnapshot(
          this.store.getState(),
          nextFactory,
          now,
        );
        const ratioOfSec =
          snapForShip.effectiveUsableCookiesPerSec > 0
            ? shippedCookies /
              Math.max(0.1, snapForShip.effectiveUsableCookiesPerSec)
            : elapsed;
        const cashFromShip =
          snapForShip.estimatedCashPerSec * Math.min(elapsed * 4, ratioOfSec);

        nextFactory = {
          ...nextFactory,
          lifetimeCashEarned: nextFactory.lifetimeCashEarned + cashFromShip,
        };

        this.store.addCookies(shippedCookies, false);
        if (cashFromShip > 0) {
          this.store.addFactoryCash(cashFromShip);
          this.events.emit('finance:cash_earned', {
            amount: cashFromShip,
            source: 'sales',
          });
        }
        this.events.emit('economy:cookies_earned', {
          amount: shippedCookies,
          source: 'idle',
        });
      }
    }

    this.store.updateFactory(nextFactory);
  }

  private evaluateStateDrivenIncident(
    factory: FactoryInstance,
    blueprint: typeof FACTORY_BLUEPRINT_BY_ID[string],
    now: number,
  ): FactoryInstance {
    const probs = getFactoryIncidentProbabilities(factory, blueprint, now);
    const candidates: readonly FactoryIncidentType[] = [
      'temporary_shutdown',
      'broken_machinery',
      'oven_malfunction',
      'spoiled_inventory',
      'power_outage',
      'poor_storage',
      'ingredient_shortage',
      'employee_mistake',
    ];

    for (const type of candidates) {
      const chance = probs[type] ?? 0;
      if (chance <= 0) continue;
      if (this.rng() >= chance) continue;

      const meta = FACTORY_INCIDENT_META[type];
      let cookiesLost = 0;
      let storedCookies = factory.storedCookies;
      let lifetimeSpoiledCookies = factory.lifetimeSpoiledCookies;
      const activeIncidents = [...factory.activeIncidents];

      if (type === 'spoiled_inventory') {
        const spoilFraction = 0.14 + this.rng() * 0.12;
        cookiesLost = Math.floor(storedCookies * spoilFraction);
        if (cookiesLost <= 0) return factory;
        storedCookies = Math.max(0, storedCookies - cookiesLost);
        lifetimeSpoiledCookies += cookiesLost;
      } else if (meta.durationSeconds > 0) {
        const active: ActiveFactoryIncident = {
          id: nextId('fault', now),
          type,
          startedAt: now,
          expiresAt: now + meta.durationSeconds * 1000,
          efficiencyPenalty: meta.efficiencyPenalty,
        };
        activeIncidents.push(active);
      }

      const headline =
        type === 'spoiled_inventory'
          ? `${formatCookies(cookiesLost)} stored cookies spoiled in ${factory.name}'s crate.`
          : type === 'temporary_shutdown'
            ? `${factory.name} entered Temporary Shutdown due to critical wear.`
            : `${meta.label} at ${factory.name}: ${meta.summary}`;

      const record: FactoryIncidentRecord = {
        id: nextId('inc', now),
        type,
        severity: meta.severity,
        timestamp: now,
        headline,
        cookiesLost,
        cashImpact: 0,
      };

      this.events.emit('factory:incident_occurred', {
        factoryId: factory.id,
        factoryName: factory.name,
        incident: record,
      });

      return {
        ...factory,
        storedCookies,
        lifetimeSpoiledCookies,
        activeIncidents,
        recentIncidents: [record, ...factory.recentIncidents].slice(
          0,
          GAME_CONFIG.factory.maxRecentIncidents,
        ),
      };
    }

    return factory;
  }

  purchaseFactory(blueprintId: string, now = Date.now()): boolean {
    const state = this.store.getState();
    if (!state.empire.hqUnlocked) return false;
    if (state.empire.factoriesById[blueprintId]) return false;

    const blueprint = FACTORY_BLUEPRINT_BY_ID[blueprintId];
    if (!blueprint) return false;
    if (!getFactoryUnlockStatus(state, blueprint).unlocked) return false;
    if (state.empire.finance.cash < blueprint.purchaseCashCost) return false;

    const instance = createFactoryInstance(blueprint, now);
    this.store.applyFactoryPurchase(instance, blueprint.purchaseCashCost);
    this.events.emit('factory:purchased', {
      factoryId: instance.id,
      factoryName: instance.name,
      tier: instance.tier,
      cashPaid: blueprint.purchaseCashCost,
    });
    return true;
  }

  repairFactory(
    factoryId: string,
    kind: 'machinery' | 'maintenance',
    now = Date.now(),
  ): boolean {
    const state = this.store.getState();
    const factory = state.empire.factoriesById[factoryId];
    if (!factory) return false;
    const blueprint = FACTORY_BLUEPRINT_BY_ID[factory.blueprintId];
    if (!blueprint) return false;

    const discount = factory.managerAssigned ? blueprint.managerCostDiscount : 0;
    const cost = getFactoryRepairCost(factory, blueprint, kind, now, discount);
    if (cost <= 0 || state.empire.finance.cash < cost) return false;

    this.store.spendCash(cost);
    const nextFactory: FactoryInstance = {
      ...factory,
      machineryCondition: kind === 'machinery' ? 100 : factory.machineryCondition,
      maintenanceCondition:
        kind === 'maintenance' ? 100 : factory.maintenanceCondition,
      activeIncidents: factory.activeIncidents.filter((inc) => {
        const ch = FACTORY_INCIDENT_META[inc.type].repairChannel;
        return ch !== kind && ch !== 'both';
      }),
      lifetimeMaintenanceSpent: factory.lifetimeMaintenanceSpent + cost,
    };
    this.store.updateFactory(nextFactory);
    this.events.emit('factory:repaired', {
      factoryId: nextFactory.id,
      factoryName: nextFactory.name,
      kind,
      costPaid: cost,
      automatic: false,
    });
    return true;
  }

  upgradeFactoryTrack(
    factoryId: string,
    trackId: FactoryUpgradeTrackId,
  ): boolean {
    const state = this.store.getState();
    const factory = state.empire.factoriesById[factoryId];
    if (!factory) return false;
    const blueprint = FACTORY_BLUEPRINT_BY_ID[factory.blueprintId];
    if (!blueprint) return false;

    const currentLevel = factory.upgrades[trackId];
    if (currentLevel >= blueprint.maxUpgradeLevel) return false;

    const cost = getFactoryUpgradeCost(blueprint, trackId, currentLevel);
    if (state.empire.finance.cash < cost) return false;

    this.store.spendCash(cost);
    const nextUpgrades = {
      ...factory.upgrades,
      [trackId]: currentLevel + 1,
    };
    const nextDraft: FactoryInstance = {
      ...factory,
      upgrades: nextUpgrades,
    };
    const targets = getFactoryTargetSubMetrics(nextDraft);
    const nextFactory: FactoryInstance = {
      ...nextDraft,
      ingredientQuality: Math.max(
        factory.ingredientQuality,
        targets.ingredientQuality,
      ),
      employeeEfficiency: Math.max(
        factory.employeeEfficiency,
        targets.employeeEfficiency,
      ),
      storageQuality: Math.max(factory.storageQuality, targets.storageQuality),
    };

    this.store.updateFactory(nextFactory);
    this.events.emit('factory:upgraded', {
      factoryId: nextFactory.id,
      factoryName: nextFactory.name,
      trackId,
      trackName: FACTORY_UPGRADE_TRACK_BY_ID[trackId].name,
      newLevel: currentLevel + 1,
      cashPaid: cost,
    });
    return true;
  }

  hireFactoryManager(factoryId: string): boolean {
    const state = this.store.getState();
    const factory = state.empire.factoriesById[factoryId];
    if (!factory || factory.managerAssigned) return false;
    const blueprint = FACTORY_BLUEPRINT_BY_ID[factory.blueprintId];
    if (!blueprint) return false;
    if (state.empire.finance.cash < blueprint.managerHireCost) return false;

    this.store.spendCash(blueprint.managerHireCost);
    this.store.updateFactory({
      ...factory,
      managerAssigned: true,
      autoMaintainEnabled: true,
    });
    this.events.emit('factory:manager_hired', {
      factoryId: factory.id,
      factoryName: factory.name,
      cashPaid: blueprint.managerHireCost,
    });
    return true;
  }

  toggleFactoryAutoMaintain(factoryId: string): boolean {
    const factory = this.store.getState().empire.factoriesById[factoryId];
    if (!factory || !factory.managerAssigned) return false;
    this.store.updateFactory({
      ...factory,
      autoMaintainEnabled: !factory.autoMaintainEnabled,
    });
    return true;
  }

  emergencyFreeTuneUp(preferredFactoryId?: string): string | null {
    const factories = Object.values(this.store.getState().empire.factoriesById);
    if (factories.length === 0) return null;

    let target = preferredFactoryId
      ? factories.find((f) => f.id === preferredFactoryId)
      : undefined;

    if (!target) {
      target = [...factories].sort((a, b) => {
        const scoreA =
          Math.min(a.machineryCondition, a.maintenanceCondition) -
          a.activeIncidents.length * 25;
        const scoreB =
          Math.min(b.machineryCondition, b.maintenanceCondition) -
          b.activeIncidents.length * 25;
        return scoreA - scoreB;
      })[0];
    }

    if (!target) return null;

    this.store.updateFactory({
      ...target,
      machineryCondition: 100,
      maintenanceCondition: 100,
      activeIncidents: [],
    });
    this.events.emit('factory:repaired', {
      factoryId: target.id,
      factoryName: target.name,
      kind: 'machinery',
      costPaid: 0,
      automatic: false,
    });
    return target.name;
  }

  dispose(): void {
    this.accumulator = 0;
  }
}
