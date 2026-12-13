import {Radio, Sparkles, ThumbsUp, Trophy, Users} from 'lucide-react';
import {useEffect} from 'react';
import {
  formatCookies,
  formatRate,
  getActiveAlchemyMutation,
  getActiveDimensionDefinition,
  getAuraSummary,
  getCookiesPerSecond,
  getGameKernel,
} from '../../core';
import {ACTIVE_BAKEOFF_SEASON, RIVAL_BAKERIES} from '../../data';
import {CloseToySvg} from '../components/GameArtIcons';
import {IconButton} from '../components/IconButton';
import {useCommunity} from '../context/CommunityContext';
import {useGameState} from '../hooks/useGameState';

interface MorningCrumbShowSheetProps {
  open: boolean;
  onClose: () => void;
  onOpenCommunity: () => void;
  onOpenCrumbDex: () => void;
}

export function MorningCrumbShowSheet({
  open,
  onClose,
  onOpenCommunity,
  onOpenCrumbDex,
}: MorningCrumbShowSheetProps) {
  const state = useGameState();
  const kernel = getGameKernel();
  const {
    featuredQuote,
    weeklyAwards,
    publicBakeries,
    votedQuoteIds,
    upvoteQuote,
    user,
  } = useCommunity();

  useEffect(() => {
    if (!open) return;
    kernel.markBroadcastSeen();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, kernel, onClose]);

  if (!open) return null;

  const cps = getCookiesPerSecond(state);
  const aura = getAuraSummary(state);
  const activeDim = getActiveDimensionDefinition(state);
  const activeMut = getActiveAlchemyMutation(state);
  const employees = Object.values(state.empire.employeesById);
  const leadCrew = employees[0];
  const featuredRival =
    RIVAL_BAKERIES[
      (state.heistStats.lifetimeCompleted + state.prestige.ascensions) %
        RIVAL_BAKERIES.length
    ];
  const latestArticle = state.empire.newsLog[0];
  const topBakery = [...publicBakeries].sort(
    (a, b) => b.lifetimeCookies - a.lifetimeCookies,
  )[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B2114]/65 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Brainrot Network Morning Crumb Show"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="toy-panel flex max-h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-[#FFF8EB]">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b-[3px] border-[#3B2114] bg-[#5C3118] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFC83D] text-[#3B2114]">
              <Radio className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-bold text-[#FFF8EB]">
                The Morning Crumb Show
              </h2>
              <p className="truncate text-xs font-semibold text-[#F4E4C8]">
                Skibidi News Network · Anchors Chad Crumbly &amp; Brioche Betty
              </p>
            </div>
          </div>

          <IconButton
            label="Close Morning Crumb Show"
            onClick={onClose}
            className="min-h-12 min-w-12 shrink-0 bg-[#FFF8EB] text-[#3B2114]"
          >
            <CloseToySvg className="h-5 w-5" />
          </IconButton>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto bg-[#F4E4C8] p-3.5">
          {/* Card 1: Your Bakery Desk */}
          <article className="toy-card space-y-1.5 rounded-2xl bg-[#FFFDF7] p-3.5">
            <p className="font-display text-xs font-bold uppercase tracking-wider text-[#9A3D00]">
              1 · Your Bakery Desk
            </p>
            <p className="font-display text-base font-bold text-[#3B2114]">
              {state.empire.hqUnlocked
                ? state.empire.brand.name
                : 'Your Neighborhood Bakery'}{' '}
              is pulling {formatRate(cps)}/s
            </p>
            <p className="text-xs font-semibold leading-relaxed text-[#5C3118]">
              {latestArticle
                ? latestArticle.body
                : `Total lifetime output sits at ${formatCookies(state.lifetimeCookiesBaked)} cookies with ${aura.score} Aura (${aura.rank.label}).`}
            </p>
            {activeMut && (
              <p className="rounded-xl border border-[#3B2114] bg-[#FFF5CF] px-2.5 py-1 text-xs font-bold text-[#3B2114]">
                Kitchen Alert: {activeMut.name} mutation is currently sizzling
                on the giant cookie.
              </p>
            )}
          </article>

          {/* Card 2: Crew Watercooler */}
          <article className="toy-card space-y-1.5 rounded-2xl bg-[#FFFDF7] p-3.5">
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#0F8052]" aria-hidden="true" />
              <p className="font-display text-xs font-bold uppercase tracking-wider text-[#0F8052]">
                2 · Crew Watercooler Gossip
              </p>
            </div>
            {leadCrew ? (
              <>
                <p className="font-display text-sm font-bold text-[#3B2114]">
                  Spotlight on {leadCrew.name} ({leadCrew.title ?? leadCrew.role})
                </p>
                <p className="text-xs font-semibold leading-relaxed text-[#5C3118]">
                  &ldquo;
                  {leadCrew.recentLogs?.[0] ??
                    leadCrew.bio ??
                    'Keeping the ovens humming.'}
                  &rdquo; — Team size: {employees.length} crew hired across your
                  bakery empire.
                </p>
              </>
            ) : (
              <p className="text-xs font-semibold leading-relaxed text-[#5C3118]">
                No bakery crew hired yet—once you unlock HQ and hire legends
                like Does-Nothing Dave or Overqualified Grandma, their office
                gossip airs right here.
              </p>
            )}
          </article>

          {/* Card 3: Rival & Multiverse Weather */}
          <article className="toy-card space-y-1.5 rounded-2xl bg-[#FFFDF7] p-3.5">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#6B21A8]" aria-hidden="true" />
              <p className="font-display text-xs font-bold uppercase tracking-wider text-[#6B21A8]">
                3 · Rival &amp; Multiverse Weather
              </p>
            </div>
            <p className="font-display text-sm font-bold text-[#3B2114]">
              Current Timeline: {activeDim.name} · Vault Heists Cracked:{' '}
              {state.heistStats.lifetimeCompleted}
            </p>
            <p className="text-xs font-semibold leading-relaxed text-[#5C3118]">
              {activeDim.twistSummary} Meanwhile, rival {featuredRival.name}{' '}
              ({featuredRival.tagline}) insists their cookie vaults are
              &ldquo;100% tamper-proof.&rdquo;
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCrumbDex();
                }}
                className="min-h-12 rounded-xl border-2 border-[#3B2114] bg-[#FFF8EB] px-3 font-display text-xs font-bold text-[#3B2114] hover:bg-[#F4E4C8]"
              >
                Inspect Crumb Dex &amp; Alchemy Lab
              </button>
            </div>
          </article>

          {/* Card 4: Live Community Pulse */}
          <article className="toy-card space-y-2 rounded-2xl bg-[#FFFDF7] p-3.5">
            <div className="flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-[#B86300]" aria-hidden="true" />
              <p className="font-display text-xs font-bold uppercase tracking-wider text-[#B86300]">
                4 · Live Community Pulse
              </p>
            </div>

            {featuredQuote ? (
              <div className="rounded-xl border-2 border-[#3B2114] bg-[#FFF8EB] p-2.5">
                <p className="text-xs font-bold text-[#3B2114]">
                  &ldquo;{featuredQuote.text}&rdquo;
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#6E4731]">
                    Quote of the Day — {featuredQuote.publicAuthorName}
                  </span>
                  {user && (
                    <button
                      type="button"
                      disabled={votedQuoteIds.has(featuredQuote.id)}
                      onClick={() => void upvoteQuote(featuredQuote.id)}
                      aria-label="Upvote Quote of the Day"
                      className={`flex min-h-10 items-center gap-1 rounded-lg border-2 border-[#3B2114] px-2.5 font-mono text-xs font-bold ${
                        votedQuoteIds.has(featuredQuote.id)
                          ? 'bg-[#D6F7E8] text-[#0A4A30]'
                          : 'bg-[#FFFDF7] text-[#3B2114]'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                      {featuredQuote.upvoteCount}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs font-semibold text-[#5C3118]">
                No moderated Community Quote of the Day yet—submit yours inside
                the Community Hub.
              </p>
            )}

            <p className="text-xs font-semibold text-[#5C3118]">
              {weeklyAwards.biggestAuraWinner
                ? `Weekly Aura Leader: ${weeklyAwards.biggestAuraWinner.bakeryName} (${weeklyAwards.biggestAuraWinner.weeklyAura} Aura).`
                : topBakery
                  ? `Top Public Bakery: ${topBakery.bakeryName} (${formatCookies(topBakery.lifetimeCookies)} cookies).`
                  : `Season 1 Live Event: ${ACTIVE_BAKEOFF_SEASON.title} is open in the Community Hub.`}
            </p>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCommunity();
              }}
              className="min-h-12 w-full rounded-xl border-2 border-[#3B2114] bg-[#FFC83D] font-display text-xs font-bold text-[#3B2114] hover:bg-[#F5B922]"
            >
              Open Community Hub &amp; Great Bakeoff
            </button>
          </article>
        </div>
      </div>
    </div>
  );
}
