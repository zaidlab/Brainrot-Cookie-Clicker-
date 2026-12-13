import type {
  AnimationIntensity,
  AppearancePreviewState,
  BackgroundThemeId,
  BakeryLogoId,
  BakeryThemeId,
  CookieStyleId,
  FactoryBatchRecord,
  FactoryIncidentRecord,
  FactoryTier,
  FactoryUpgradeTrackId,
  GoldenCookieEffectType,
  GoldenCookieSpawn,
  NewsArticle,
  OfflineEarningsReport,
  TriggeredDialogueLine,
} from '../data';

export interface GameEventMap {
  'input:cookie_tapped': {
    screenX: number;
    screenY: number;
    localX?: number;
    localY?: number;
    worldPoint?: {x: number; y: number; z: number};
  };
  'economy:cookies_earned': {
    amount: number;
    source: 'tap' | 'idle' | 'golden' | 'offline';
    screenX?: number;
    screenY?: number;
  };
  'economy:building_purchased': {
    buildingId: string;
    quantity: number;
    newCount: number;
    costPaid: number;
  };
  'economy:upgrade_purchased': {
    upgradeId: string;
    costPaid: number;
  };
  'golden:spawned': {
    spawn: GoldenCookieSpawn;
  };
  'golden:claimed': {
    effectType: GoldenCookieEffectType;
    label: string;
    bonusCookies?: number;
    durationSeconds?: number;
  };
  'achievement:unlocked': {
    achievementId: string;
    name: string;
    description: string;
  };
  'prestige:ascended': {
    shardsGained: number;
    totalShards: number;
    ascensions: number;
  };
  'offline:earnings_calculated': {
    report: OfflineEarningsReport;
  };
  'bakery:hq_founded': {
    name: string;
    logoId: BakeryLogoId;
    themeId: BakeryThemeId;
  };
  'bakery:brand_updated': {
    name: string;
    logoId: BakeryLogoId;
    themeId: BakeryThemeId;
  };
  'finance:cash_earned': {
    amount: number;
    source: 'sales' | 'tap' | 'offline' | 'grant';
  };
  'finance:hq_upgrade_purchased': {
    upgradeId: string;
    name: string;
    cashPaid: number;
  };
  'finance:efficiency_changed': {
    isThrottled: boolean;
    efficiencyMultiplier: number;
  };
  'factory:purchased': {
    factoryId: string;
    factoryName: string;
    tier: FactoryTier;
    cashPaid: number;
  };
  'factory:batch_completed': {
    factoryId: string;
    factoryName: string;
    batch: FactoryBatchRecord;
  };
  'factory:incident_occurred': {
    factoryId: string;
    factoryName: string;
    incident: FactoryIncidentRecord;
  };
  'factory:repaired': {
    factoryId: string;
    factoryName: string;
    kind: 'machinery' | 'maintenance';
    costPaid: number;
    automatic: boolean;
  };
  'factory:upgraded': {
    factoryId: string;
    factoryName: string;
    trackId: FactoryUpgradeTrackId;
    trackName: string;
    newLevel: number;
    cashPaid: number;
  };
  'factory:manager_hired': {
    factoryId: string;
    factoryName: string;
    cashPaid: number;
  };
  'factory:quality_milestone': {
    factoryId: string;
    factoryName: string;
    qualityRating: number;
  };
  'news:published': {
    article: NewsArticle;
  };
  'appearance:changed': {
    cookieStyleId: CookieStyleId;
    backgroundThemeId: BackgroundThemeId;
  };
  'appearance:preview': {
    preview: AppearancePreviewState | null;
  };
  'appearance:unlocked': {
    kind: 'cookie' | 'background';
    id: string;
    currency: 'cookies' | 'cash';
    cost: number;
  };
  'dialogue:line_triggered': {
    line: TriggeredDialogueLine;
  };
  'culture:aura_changed': {
    delta: number;
    newAura: number;
    reason: string;
  };
  'culture:award_unlocked': {
    awardId: string;
    name: string;
    title: string;
    description: string;
  };
  'crew:hired': {
    employeeId: string;
    archetypeId: string;
    name: string;
    title: string;
    cashPaid: number;
  };
  'crew:incident_blamed': {
    employeeId: string;
    employeeName: string;
    employeeTitle: string;
    factoryName: string;
    quip: string;
  };
  'event:brainrot_triggered': {
    eventId: string;
    title: string;
  };
  'event:brainrot_resolved': {
    eventId: string;
    choiceId: string;
    auraDelta: number;
    headline: string;
    body: string;
  };
  'collection:charm_discovered': {
    charmId: string;
    name: string;
    rarity: string;
  };
  'collection:charms_equipped': {
    equippedCharmIds: string[];
  };
  'collection:secret_unlocked': {
    secretId: string;
    name: string;
    description: string;
  };
  'alchemy:mutation_started': {
    recipeId: string;
    name: string;
    visualStyle: string;
    isNewDiscovery: boolean;
    snnReaction: string;
  };
  'alchemy:mutation_ended': {
    recipeId: string;
  };
  'heist:started': {
    rivalId: string;
    rivalName: string;
    rivalCeo: string;
  };
  'heist:lock_cracked': {
    locksCracked: number;
    bonusCookies: number;
  };
  'heist:completed': {
    rivalName: string;
    rivalCeo: string;
    locksCracked: number;
    totalBonusCookies: number;
  };
  'multiverse:dimension_changed': {
    dimensionId: string;
    dimensionName: string;
  };
  'multiverse:dimension_completed': {
    dimensionId: string;
    dimensionName: string;
    relicName: string;
  };
  'settings:changed': {
    muted: boolean;
    hapticsEnabled: boolean;
    animationIntensity: AnimationIntensity;
    newsTickerEnabled: boolean;
  };
  'state:reset': Record<string, never>;
}

type EventHandler<T> = (payload: T) => void;

export class EventBus {
  private listeners = new Map<keyof GameEventMap, Set<EventHandler<never>>>();

  on<K extends keyof GameEventMap>(
    event: K,
    handler: EventHandler<GameEventMap[K]>,
  ): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as EventHandler<never>);
    return () => {
      set?.delete(handler as EventHandler<never>);
    };
  }

  emit<K extends keyof GameEventMap>(
    event: K,
    payload: GameEventMap[K],
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const handler of set) {
      (handler as EventHandler<GameEventMap[K]>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
