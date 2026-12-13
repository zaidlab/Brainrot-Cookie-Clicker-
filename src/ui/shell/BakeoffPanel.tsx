import {Flame, Globe, LogIn, RefreshCw, Trophy} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {formatCookies, getGameKernel} from '../../core';
import {
  ACTIVE_BAKEOFF_SEASON,
  BAKEOFF_BRACKETS,
  getAscensionBracket,
  type BakeoffBracketId,
} from '../../data';
import {
  fetchBakeoffBracketLeaderboard,
  fetchBakeoffSeasonSnapshot,
  fetchMyBakeoffEntry,
  syncBakeoffContribution,
  type BakeoffEntryRecord,
  type BakeoffSeasonSnapshot,
} from '../../services/bakeoffService';
import {CommunityActionError} from '../../services/communityQuoteService';
import {ActionButton} from '../components/ActionButton';
import {BakeryLogoSvg} from '../components/EmpireArtIcons';
import {useCommunity} from '../context/CommunityContext';
import {useGameState} from '../hooks/useGameState';

export function BakeoffPanel() {
  const state = useGameState();
  const kernel = getGameKernel();
  const {user, signIn} = useCommunity();

  const myBracket = getAscensionBracket(state.prestige.ascensions);
  const [selectedBracket, setSelectedBracket] =
    useState<BakeoffBracketId>(myBracket);
  const [season, setSeason] = useState<BakeoffSeasonSnapshot>({
    seasonId: ACTIVE_BAKEOFF_SEASON.id,
    title: ACTIVE_BAKEOFF_SEASON.title,
    globalTargetCookies: ACTIVE_BAKEOFF_SEASON.globalTargetCookies,
    globalCookiesTotal: 0,
    participantsCount: 0,
    updatedAtMs: Date.now(),
  });
  const [entries, setEntries] = useState<BakeoffEntryRecord[]>([]);
  const [myEntry, setMyEntry] = useState<BakeoffEntryRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadBoard = useCallback(
    async (bracketToLoad: BakeoffBracketId) => {
      setLoading(true);
      try {
        const [snap, list, mine] = await Promise.all([
          fetchBakeoffSeasonSnapshot(ACTIVE_BAKEOFF_SEASON.id),
          fetchBakeoffBracketLeaderboard(
            bracketToLoad,
            ACTIVE_BAKEOFF_SEASON.id,
          ),
          user
            ? fetchMyBakeoffEntry(user.uid, ACTIVE_BAKEOFF_SEASON.id)
            : Promise.resolve(null),
        ]);
        setSeason(snap);
        setEntries(list);
        setMyEntry(mine);
      } catch {
        setStatusMsg('Could not refresh Bakeoff standings right now.');
      } finally {
        setLoading(false);
      }
    },
    [user],
  );

  useEffect(() => {
    void loadBoard(selectedBracket);
  }, [loadBoard, selectedBracket]);

  const optedIn = state.bakeoff.optedInSeasonId === ACTIVE_BAKEOFF_SEASON.id;
  const localUnsynced = Math.floor(state.bakeoff.seasonCookiesDelta);
  const myTotalScore = Math.max(
    myEntry?.score ?? 0,
    state.bakeoff.syncedSeasonScore + localUnsynced,
  );
  const globalPct = Math.min(
    100,
    Math.round(
      (season.globalCookiesTotal / Math.max(1, season.globalTargetCookies)) *
        100,
    ),
  );
  const globalCompleted =
    season.globalCookiesTotal >= season.globalTargetCookies;
  const globalRewardClaimed =
    state.bakeoff.claimedGlobalRewardSeasonIds.includes(
      ACTIVE_BAKEOFF_SEASON.id,
    );

  const handleSync = async () => {
    setStatusMsg(null);
    setSyncing(true);
    try {
      if (!user) {
        const ok = await signIn();
        if (!ok) return;
      }
      const res = await syncBakeoffContribution(
        state,
        ACTIVE_BAKEOFF_SEASON.id,
      );
      kernel.commitBakeoffSync(res.cookiesSynced, res.goldensSynced);
      setStatusMsg(
        `Synced +${formatCookies(res.cookiesSynced)} cookies to ${BAKEOFF_BRACKETS[myBracket].label}!`,
      );
      await loadBoard(selectedBracket);
    } catch (error) {
      setStatusMsg(
        error instanceof CommunityActionError
          ? error.message
          : 'Could not sync Bakeoff progress right now.',
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="toy-card space-y-2 rounded-2xl bg-[#5C3118] p-3.5 text-[#FFF8EB]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display text-[11px] font-bold uppercase tracking-wider text-[#FFC83D]">
              Season 1 · Live Global Bakeoff
            </p>
            <h3 className="font-display text-base font-bold text-white">
              {ACTIVE_BAKEOFF_SEASON.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => void loadBoard(selectedBracket)}
            disabled={loading}
            aria-label="Refresh Great Brainrot Bakeoff standings"
            className="flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFF8EB] text-[#3B2114] hover:bg-[#F4E4C8] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <p className="text-xs font-semibold leading-snug text-[#F4E4C8]">
          {ACTIVE_BAKEOFF_SEASON.themeLine}
        </p>

        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between font-mono tabular-nums text-xs font-bold">
            <span className="text-[#FFE07D]">Global Butter Reserve</span>
            <span>
              {formatCookies(season.globalCookiesTotal)} /{' '}
              {formatCookies(season.globalTargetCookies)} ({globalPct}%)
            </span>
          </div>
          <div className="h-4 w-full overflow-hidden rounded-full border-2 border-[#3B2114] bg-[#3B2114]">
            <div
              className="h-full rounded-full bg-[#FFC83D] transition-all duration-300"
              style={{width: `${globalPct}%`}}
            />
          </div>
          <p className="font-mono text-[11px] font-semibold text-[#F4E4C8]">
            {season.participantsCount} real opted-in bakeries contributing
          </p>
        </div>

        {globalCompleted && !globalRewardClaimed && (
          <ActionButton
            variant="golden"
            className="w-full"
            onClick={() => {
              if (kernel.claimBakeoffGlobalReward(ACTIVE_BAKEOFF_SEASON.id)) {
                setStatusMsg(
                  'Claimed Great Butter Crisis Cup 3D Charm + 90 Aura!',
                );
              }
            }}
          >
            <Trophy className="h-4 w-4" aria-hidden="true" />
            Claim Global Goal Reward (3D Charm)
          </ActionButton>
        )}
      </div>

      {statusMsg && (
        <div
          role="status"
          className="rounded-2xl border-2 border-[#3B2114] bg-[#FFF0B8] px-3 py-2 text-xs font-bold text-[#3B2114]"
        >
          {statusMsg}
        </div>
      )}

      <div className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-display text-sm font-bold text-[#3B2114]">
              Your Bracket: {BAKEOFF_BRACKETS[myBracket].label}
            </p>
            <p className="text-xs font-semibold text-[#6E4731]">
              {BAKEOFF_BRACKETS[myBracket].requirement} · Seasonal Score:{' '}
              <span className="font-mono tabular-nums font-extrabold text-[#3B2114]">
                {formatCookies(myTotalScore)}
              </span>
            </p>
          </div>
          {optedIn && localUnsynced > 0 && (
            <span className="rounded-lg border-2 border-[#3B2114] bg-[#D6F7E8] px-2 py-0.5 font-mono tabular-nums text-[11px] font-extrabold text-[#0F8052]">
              +{formatCookies(localUnsynced)} ready
            </span>
          )}
        </div>

        {!optedIn ? (
          <ActionButton
            variant="golden"
            className="w-full"
            onClick={() => {
              kernel.optInBakeoffSeason(ACTIVE_BAKEOFF_SEASON.id);
              setStatusMsg(
                'Opted into Season 1! Every cookie you bake now builds your Bakeoff score.',
              );
            }}
          >
            <Flame className="h-4 w-4" aria-hidden="true" />
            Opt In to Season 1 (Optional)
          </ActionButton>
        ) : user ? (
          <ActionButton
            variant="buy"
            className="w-full"
            disabled={syncing || localUnsynced <= 0}
            onClick={() => void handleSync()}
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            {syncing
              ? 'Syncing...'
              : localUnsynced > 0
                ? `Sync +${formatCookies(localUnsynced)} Cookies`
                : 'Bake Cookies to Build Sync Batch'}
          </ActionButton>
        ) : (
          <ActionButton
            variant="golden"
            className="w-full"
            onClick={() => void signIn()}
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Sign in with Google to Sync Global Progress
          </ActionButton>
        )}

        <p className="text-[11px] font-semibold text-[#6E4731]">
          No FOMO: the seasonal 3D trophy charm is always earnable offline in
          Crumb Dex &rarr; Vintage Vault too.
        </p>
      </div>

      <div className="toy-card space-y-2 rounded-2xl bg-[#FFFDF7] p-3">
        <p className="font-display text-xs font-bold uppercase tracking-wide text-[#5C3118]">
          Personal Bakeoff Milestones
        </p>
        {ACTIVE_BAKEOFF_SEASON.personalMilestones.map((m) => {
          const claimed = state.bakeoff.claimedMilestoneIds.includes(m.id);
          const ready = !claimed && myTotalScore >= m.targetScore;
          return (
            <div
              key={m.id}
              className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#3B2114] bg-[#FFF8EB] px-2.5 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="font-display text-xs font-bold text-[#3B2114]">
                  {m.label}{' '}
                  <span className="font-mono text-[11px] text-[#6E4731]">
                    ({formatCookies(m.targetScore)})
                  </span>
                </p>
                <p className="text-[11px] font-semibold text-[#6E4731]">
                  {m.rewardText}
                </p>
              </div>
              {claimed ? (
                <span className="shrink-0 font-mono text-xs font-extrabold text-[#0F8052]">
                  Claimed
                </span>
              ) : (
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => {
                    if (kernel.claimBakeoffMilestone(m.id)) {
                      setStatusMsg(`Claimed ${m.label} reward!`);
                    }
                  }}
                  className="min-h-11 shrink-0 rounded-xl border-2 border-[#3B2114] bg-[#FFC83D] px-3 font-display text-xs font-bold text-[#3B2114] disabled:bg-[#E5D3B5] disabled:text-[#6E4731]"
                >
                  {ready ? 'Claim' : 'Locked'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        <div
          role="tablist"
          aria-label="Bakeoff Ascension brackets"
          className="grid grid-cols-3 gap-1.5"
        >
          {(['fresh', 'rising', 'titan'] as const).map((bId) => (
            <button
              key={bId}
              type="button"
              role="tab"
              aria-selected={selectedBracket === bId}
              onClick={() => setSelectedBracket(bId)}
              className={`min-h-11 rounded-xl border-2 border-[#3B2114] px-1 font-display text-[11px] font-bold ${
                selectedBracket === bId
                  ? 'bg-[#FFC83D] text-[#3B2114]'
                  : 'bg-[#FFFDF7] text-[#3B2114] hover:bg-[#F4E4C8]'
              }`}
            >
              {BAKEOFF_BRACKETS[bId].label}
            </button>
          ))}
        </div>

        {entries.length === 0 ? (
          <div className="toy-card rounded-2xl bg-[#FFFDF7] p-4 text-center">
            <p className="font-display text-sm font-bold text-[#3B2114]">
              {loading
                ? 'Loading bracket standings...'
                : `No bakeries synced in ${BAKEOFF_BRACKETS[selectedBracket].label} yet`}
            </p>
            <p className="mt-1 text-xs font-semibold text-[#6E4731]">
              Opt in above and sync a batch to claim #1 in this bracket!
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((entry, idx) => (
              <div
                key={entry.id}
                className="toy-card flex items-center gap-2.5 rounded-2xl bg-[#FFFDF7] p-2.5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#3B2114] bg-[#FFC83D] font-mono text-xs font-extrabold text-[#3B2114]">
                  #{idx + 1}
                </span>
                <BakeryLogoSvg
                  logoId={entry.logoId}
                  className="h-9 w-9 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-bold text-[#3B2114]">
                    {entry.bakeryName}
                    {user?.uid === entry.uid && (
                      <span className="ml-1 font-sans text-xs font-bold text-[#0F8052]">
                        (You)
                      </span>
                    )}
                  </p>
                  <p className="font-mono tabular-nums text-xs font-bold text-[#6E4731]">
                    {formatCookies(entry.score)} cookies · {entry.goldenCount}{' '}
                    goldens
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
