import {Flame, Lock, Sparkles, Star} from 'lucide-react';
import {useEffect, useState} from 'react';
import {
  formatCookies,
  getActiveAlchemyMutation,
  getCollectionMasteryMultiplier,
  getGameKernel,
} from '../../core';
import {
  ALCHEMY_RECIPES,
  CRUMB_CHARMS,
  CRUMB_CHARM_BY_ID,
  MAX_EQUIPPED_CHARMS,
  SECRET_FEATS,
  type CrumbCharmRarity,
} from '../../data';
import {ActionButton} from '../components/ActionButton';
import {useGameState} from '../hooks/useGameState';

type CrumbDexTab = 'charms' | 'alchemy' | 'secrets' | 'vintage';

const RARITY_STYLES: Record<CrumbCharmRarity, string> = {
  common: 'bg-[#F4E4C8] text-[#5C3118]',
  rare: 'bg-[#DBEAFE] text-[#1D4ED8]',
  mythic: 'bg-[#F3E8FF] text-[#6B21A8]',
  seasonal: 'bg-[#FEF3C7] text-[#9A3D00]',
};

export function CrumbDexPanel() {
  const state = useGameState();
  const kernel = getGameKernel();
  const [subTab, setSubTab] = useState<CrumbDexTab>('charms');
  const [slotA, setSlotA] = useState<string>('');
  const [slotB, setSlotB] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const activeMutation = getActiveAlchemyMutation(state, now);
  const hasCooldown = state.collection.mutationCooldownEndsAt > now;

  useEffect(() => {
    if (!activeMutation && !hasCooldown) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [activeMutation, hasCooldown]);

  const discoveredSet = new Set(state.collection.discoveredCharmIds);
  const equippedSet = new Set(state.collection.equippedCharmIds);
  const secretSet = new Set(state.collection.unlockedSecretIds);
  const recipeSet = new Set(state.collection.discoveredRecipeIds);

  const masteryBonusPct = Math.round(
    (getCollectionMasteryMultiplier(state) - 1) * 100,
  );
  const seasonalCharms = CRUMB_CHARMS.filter((c) => c.rarity === 'seasonal');
  const discoveredCharms = CRUMB_CHARMS.filter((c) => discoveredSet.has(c.id));

  const handleSelectIngredient = (charmId: string) => {
    setStatusMessage(null);
    if (slotA === charmId) {
      setSlotA('');
      return;
    }
    if (slotB === charmId) {
      setSlotB('');
      return;
    }
    if (!slotA) {
      setSlotA(charmId);
    } else if (!slotB) {
      setSlotB(charmId);
    } else {
      setSlotA(slotB);
      setSlotB(charmId);
    }
  };

  const handleBrew = () => {
    const res = kernel.brewAlchemyMutation(slotA, slotB);
    if (!res.ok) {
      setStatusMessage(res.error ?? 'Could not brew mutation.');
      return;
    }
    setStatusMessage(
      res.isNewDiscovery
        ? `New recipe unlocked: ${res.mutation?.name}!`
        : `${res.mutation?.name} is now active on your giant cookie!`,
    );
    setSlotA('');
    setSlotB('');
    setNow(Date.now());
  };

  const handleClaimVintage = (charmId: string) => {
    const res = kernel.claimVintageVaultCharm(charmId);
    setStatusMessage(
      res.ok
        ? 'Vintage Vault keepsake added to your Crumb Dex!'
        : res.error ?? 'Requirement not yet met.',
    );
  };

  const mutationRemaining = activeMutation
    ? Math.max(0, Math.ceil((activeMutation.expiresAt - now) / 1000))
    : 0;
  const cooldownRemaining = hasCooldown
    ? Math.max(
        0,
        Math.ceil((state.collection.mutationCooldownEndsAt - now) / 1000),
      )
    : 0;

  return (
    <div className="space-y-2.5">
      <div className="toy-card flex items-center justify-between gap-2 rounded-2xl bg-[#FFFDF7] px-3 py-2.5">
        <div>
          <p className="font-display text-sm font-bold text-[#3B2114]">
            Crumb Dex &amp; 3D Orbit Charms
          </p>
          <p className="font-mono tabular-nums text-xs font-bold text-[#6E4731]">
            {state.collection.discoveredCharmIds.length}/{CRUMB_CHARMS.length}{' '}
            Charms · {state.collection.equippedCharmIds.length}/
            {MAX_EQUIPPED_CHARMS} Orbiting
          </p>
        </div>
        <span className="rounded-xl border-2 border-[#3B2114] bg-[#D6F7E8] px-2.5 py-1 font-mono tabular-nums text-xs font-extrabold text-[#0F8052]">
          +{masteryBonusPct}% CPS
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Crumb Dex views"
        className="grid grid-cols-4 gap-1 rounded-2xl border-2 border-[#3B2114] bg-[#FFF8EB] p-1"
      >
        {(
          [
            {id: 'charms', label: 'Charms'},
            {id: 'alchemy', label: 'Alchemy'},
            {id: 'secrets', label: 'Secrets'},
            {id: 'vintage', label: 'Vintage'},
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={subTab === tab.id}
            onClick={() => {
              setSubTab(tab.id);
              setStatusMessage(null);
            }}
            className={`min-h-12 rounded-xl px-1 font-display text-[11px] font-bold transition-colors ${
              subTab === tab.id
                ? 'bg-[#5C3118] text-[#FFF8EB]'
                : 'text-[#3B2114] hover:bg-[#F4E4C8]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border-2 border-[#3B2114] bg-[#FFF5CF] px-3 py-2 text-xs font-bold text-[#3B2114]"
        >
          {statusMessage}
        </div>
      )}

      {subTab === 'charms' && (
        <div className="space-y-2">
          <p className="px-1 text-xs font-semibold text-[#6E4731]">
            Equip up to {MAX_EQUIPPED_CHARMS} discovered charms to orbit your
            giant 3D cookie. Every charm adds +2% permanent global CPS.
          </p>
          {CRUMB_CHARMS.map((charm) => {
            const discovered = discoveredSet.has(charm.id);
            const equipped = equippedSet.has(charm.id);
            return (
              <div
                key={charm.id}
                className={`toy-card flex items-center gap-2.5 rounded-2xl p-2.5 ${
                  discovered ? 'bg-[#FFFDF7]' : 'bg-[#F3E5CE]'
                }`}
              >
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114]"
                  style={{
                    backgroundColor: discovered ? charm.primaryColor : '#D6C4A8',
                  }}
                  aria-hidden="true"
                >
                  {discovered ? (
                    <Sparkles className="h-5 w-5 text-white drop-shadow" />
                  ) : (
                    <Lock className="h-4 w-4 text-[#5C3118]" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate font-display text-sm font-bold text-[#3B2114]">
                      {discovered ? charm.name : 'Undiscovered Charm'}
                    </p>
                    <span
                      className={`shrink-0 rounded-md border border-[#3B2114] px-1.5 py-0.25 font-display text-[10px] font-bold uppercase ${RARITY_STYLES[charm.rarity]}`}
                    >
                      {charm.rarity}
                    </span>
                  </div>
                  <p className="text-xs font-semibold leading-snug text-[#6E4731]">
                    {discovered ? charm.tagline : charm.sourceHint}
                  </p>
                </div>

                {discovered && (
                  <button
                    type="button"
                    onClick={() => kernel.toggleCharmEquip(charm.id)}
                    aria-label={
                      equipped
                        ? `Unequip ${charm.name} from 3D cookie orbit`
                        : `Equip ${charm.name} to 3D cookie orbit`
                    }
                    className={`min-h-12 shrink-0 rounded-xl border-2 border-[#3B2114] px-3 font-display text-xs font-bold whitespace-nowrap transition-colors ${
                      equipped
                        ? 'bg-[#FFC83D] text-[#3B2114]'
                        : 'bg-[#FFF8EB] text-[#3B2114] hover:bg-[#F4E4C8]'
                    }`}
                  >
                    {equipped ? 'Orbiting' : 'Equip 3D'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'alchemy' && (
        <div className="space-y-2.5">
          <div className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-[#CC2E4B]" aria-hidden="true" />
                <p className="font-display text-sm font-bold text-[#3B2114]">
                  Cursed Cookie Alchemy
                </p>
              </div>
              <span className="font-mono tabular-nums text-xs font-bold text-[#6E4731]">
                {state.collection.discoveredRecipeIds.length}/
                {ALCHEMY_RECIPES.length} Recipes
              </span>
            </div>

            <p className="text-xs font-semibold text-[#6E4731]">
              Combine any 2 discovered charms for free to temporarily mutate
              your giant 3D cookie with wild visual &amp; production twists.
            </p>

            {activeMutation ? (
              <div className="rounded-xl border-2 border-[#3B2114] bg-[#FFF5CF] p-2.5">
                <div className="flex items-center justify-between">
                  <p className="font-display text-sm font-bold text-[#3B2114]">
                    Active: {activeMutation.name}
                  </p>
                  <span className="font-mono tabular-nums text-xs font-extrabold text-[#9A3D00]">
                    {mutationRemaining}s left
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-semibold text-[#5C3118]">
                  CPS x{activeMutation.cpsMultiplier.toFixed(2)} · Tap x
                  {activeMutation.clickMultiplier.toFixed(2)} · Golden x
                  {activeMutation.goldenRateMultiplier.toFixed(2)}
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    {label: 'Slot 1', id: slotA},
                    {label: 'Slot 2', id: slotB},
                  ].map((slot) => {
                    const charm = slot.id ? CRUMB_CHARM_BY_ID[slot.id] : null;
                    return (
                      <div
                        key={slot.label}
                        className="rounded-xl border-2 border-dashed border-[#5C3118] bg-[#FFF8EB] px-2.5 py-2 text-center"
                      >
                        <p className="font-display text-[10px] font-bold uppercase text-[#6E4731]">
                          {slot.label}
                        </p>
                        <p className="truncate font-display text-xs font-bold text-[#3B2114]">
                          {charm ? charm.name : 'Tap charm below'}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {discoveredCharms.length < 2 ? (
                  <p className="text-xs font-bold text-[#9A3D00]">
                    Discover at least 2 Crumb Dex charms to start brewing
                    mutations.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {discoveredCharms.map((charm) => {
                      const selected = slotA === charm.id || slotB === charm.id;
                      return (
                        <button
                          key={charm.id}
                          type="button"
                          onClick={() => handleSelectIngredient(charm.id)}
                          className={`min-h-11 rounded-xl border-2 border-[#3B2114] px-2.5 font-display text-xs font-bold transition-colors ${
                            selected
                              ? 'bg-[#FFC83D] text-[#3B2114]'
                              : 'bg-[#FFF8EB] text-[#3B2114] hover:bg-[#F4E4C8]'
                          }`}
                        >
                          {charm.name}
                        </button>
                      );
                    })}
                  </div>
                )}

                <ActionButton
                  variant="golden"
                  className="w-full"
                  disabled={!slotA || !slotB || cooldownRemaining > 0}
                  onClick={handleBrew}
                >
                  {cooldownRemaining > 0
                    ? `Mixer Cooling Down (${cooldownRemaining}s)`
                    : 'Brew Cursed Mutation'}
                </ActionButton>
              </>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="px-1 font-display text-xs font-bold uppercase tracking-wide text-[#5C3118]">
              Mutation Recipe Book
            </p>
            {ALCHEMY_RECIPES.map((recipe) => {
              const found = recipeSet.has(recipe.id);
              const ingA = CRUMB_CHARM_BY_ID[recipe.ingredients[0]]?.name;
              const ingB = CRUMB_CHARM_BY_ID[recipe.ingredients[1]]?.name;
              return (
                <div
                  key={recipe.id}
                  className={`toy-card rounded-2xl p-2.5 ${
                    found ? 'bg-[#FFFDF7]' : 'bg-[#F3E5CE]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-xs font-bold text-[#3B2114]">
                      {found ? recipe.name : 'Unknown Mutation Recipe'}
                    </p>
                    <span className="font-mono text-[11px] font-bold text-[#6E4731]">
                      {found ? `${ingA} + ${ingB}` : '??? + ???'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-[#6E4731]">
                    {found
                      ? recipe.description
                      : 'Experiment with discovered charm pairs to uncover this recipe.'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'secrets' && (
        <div className="space-y-2">
          <p className="px-1 text-xs font-semibold text-[#6E4731]">
            Unlocked {state.collection.unlockedSecretIds.length}/
            {SECRET_FEATS.length} hidden Bakery Feats.
          </p>
          {SECRET_FEATS.map((feat) => {
            const unlocked = secretSet.has(feat.id);
            return (
              <div
                key={feat.id}
                className={`toy-card flex items-center gap-2.5 rounded-2xl p-2.5 ${
                  unlocked ? 'bg-[#FFFDF7]' : 'bg-[#F3E5CE]'
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] ${
                    unlocked ? 'bg-[#FFC83D]' : 'bg-[#D6C4A8]'
                  }`}
                  aria-hidden="true"
                >
                  <Star className="h-5 w-5 text-[#3B2114]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm font-bold text-[#3B2114]">
                    {unlocked ? feat.name : 'Secret Feat'}
                  </p>
                  <p className="text-xs font-semibold text-[#6E4731]">
                    {unlocked ? feat.description : feat.hint}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs font-extrabold text-[#5C3118]">
                  +{feat.auraReward} Aura
                </span>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'vintage' && (
        <div className="space-y-2">
          <div className="toy-card rounded-2xl bg-[#FFFDF7] p-3">
            <p className="font-display text-sm font-bold text-[#3B2114]">
              Vintage Vault — Zero Missable Charms
            </p>
            <p className="mt-1 text-xs font-semibold text-[#6E4731]">
              Missed a seasonal Bakeoff or prefer playing solo offline? Every
              seasonal 3D charm can always be unlocked right here through
              regular baking milestones.
            </p>
          </div>
          {seasonalCharms.map((charm) => {
            const owned = discoveredSet.has(charm.id);
            const meetsCookies =
              charm.vintageMinLifetimeCookies !== undefined &&
              state.lifetimeCookiesBaked >= charm.vintageMinLifetimeCookies;
            const meetsGoldens =
              charm.vintageMinGoldenClicks !== undefined &&
              state.stats.goldenCookiesClicked >= charm.vintageMinGoldenClicks;
            const eligible = !owned && (meetsCookies || meetsGoldens);

            return (
              <div
                key={charm.id}
                className="toy-card space-y-2 rounded-2xl bg-[#FFFDF7] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold text-[#3B2114]">
                      {charm.name}
                    </p>
                    <p className="text-xs font-semibold text-[#6E4731]">
                      {charm.vintageRequirementLabel}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-bold text-[#5C3118]">
                    {formatCookies(state.lifetimeCookiesBaked)} baked
                  </span>
                </div>
                {owned ? (
                  <p className="text-xs font-bold text-[#0F8052]">
                    Owned in your Crumb Dex
                  </p>
                ) : (
                  <ActionButton
                    variant="golden"
                    className="w-full"
                    disabled={!eligible}
                    onClick={() => handleClaimVintage(charm.id)}
                  >
                    {eligible
                      ? 'Claim Vintage Keepsake'
                      : 'Keep Baking to Unlock'}
                  </ActionButton>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
