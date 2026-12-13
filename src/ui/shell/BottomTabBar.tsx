import type {ComponentType} from 'react';
import {getAvailableUpgrades, getPendingAuraShards} from '../../core';
import {
  NavAscendSvg,
  NavAwardsSvg,
  NavBuildingsSvg,
  NavUpgradesSvg,
} from '../components/GameArtIcons';
import {useGameState} from '../hooks/useGameState';

export type ShopTabId = 'buildings' | 'upgrades' | 'awards' | 'ascend';

interface BottomTabBarProps {
  activeTab: ShopTabId | null;
  onSelectTab: (tab: ShopTabId) => void;
}

export function BottomTabBar({activeTab, onSelectTab}: BottomTabBarProps) {
  const state = useGameState();
  const affordableUpgrades = getAvailableUpgrades(state).filter(
    (u) => state.cookies >= u.cost,
  ).length;
  const pendingShards = getPendingAuraShards(state);

  const tabs: ReadonlyArray<{
    id: ShopTabId;
    label: string;
    hint?: string;
    icon: ComponentType<{className?: string}>;
  }> = [
    {id: 'buildings', label: 'Buildings', icon: NavBuildingsSvg},
    {
      id: 'upgrades',
      label: 'Upgrades',
      hint: affordableUpgrades > 0 ? String(affordableUpgrades) : undefined,
      icon: NavUpgradesSvg,
    },
    {id: 'awards', label: 'Awards', icon: NavAwardsSvg},
    {
      id: 'ascend',
      label: 'Ascend',
      hint: pendingShards > 0 ? `+${pendingShards}` : undefined,
      icon: NavAscendSvg,
    },
  ];

  return (
    <nav
      aria-label="Bakery panels"
      className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-[#3B2114] bg-[#5C3118] px-2.5 pt-2 pb-safe shadow-[0_-6px_18px_rgba(59,33,20,0.3)]"
    >
      <div className="mx-auto grid w-full max-w-md grid-cols-4 gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-expanded={isActive}
              className={`toy-btn relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF8EB] ${
                isActive
                  ? '-translate-y-1.5 bg-[#CC2E4B] text-white'
                  : 'bg-[#FFF8EB] text-[#3B2114] hover:bg-[#F4E4C8]'
              }`}
            >
              <Icon className="h-6 w-6 shrink-0" />
              <span className="font-display text-[11px] font-bold leading-none tracking-wide whitespace-nowrap">
                {tab.label}
              </span>
              {tab.hint && (
                <span
                  className="absolute -top-2 -right-1 rounded-lg border-2 border-[#3B2114] bg-[#FFC83D] px-1.5 py-0.25 font-mono tabular-nums text-[10px] font-extrabold leading-tight text-[#3B2114]"
                  aria-label={`${tab.hint} ready`}
                >
                  {tab.hint}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
