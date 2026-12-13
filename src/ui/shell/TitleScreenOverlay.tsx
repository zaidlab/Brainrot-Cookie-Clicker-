import {
  BookOpen,
  Crown,
  LogIn,
  Newspaper,
  Play,
  Settings,
  ShoppingBag,
  Sparkles,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {useState} from 'react';
import {formatCookies, getGameKernel} from '../../core';
import {
  ACTIVE_BAKEOFF_SEASON,
  COOKIE_STYLE_BY_ID,
  getAuraRank,
} from '../../data';
import {trackAnalyticsEvent} from '../../services/analyticsService';
import {useCommunity} from '../context/CommunityContext';
import {useGameState} from '../hooks/useGameState';

interface TitleScreenOverlayProps {
  onPlay: () => void;
  onOpenStore: () => void;
  onOpenCollections: () => void;
  onOpenLeaderboards: () => void;
  onOpenSettings: () => void;
  onOpenNewsBroadcast: () => void;
}

export function TitleScreenOverlay({
  onPlay,
  onOpenStore,
  onOpenCollections,
  onOpenLeaderboards,
  onOpenSettings,
  onOpenNewsBroadcast,
}: TitleScreenOverlayProps) {
  const state = useGameState();
  const kernel = getGameKernel();
  const {user, signIn, featuredQuote} = useCommunity();
  const [signingIn, setSigningIn] = useState(false);

  const hasProgress =
    state.lifetimeCookiesBaked > 0 || state.stats.totalTaps > 0;
  const auraRank = getAuraRank(state.culture.auraScore);
  const activeStyle =
    COOKIE_STYLE_BY_ID[state.customization.equippedCookieStyleId];
  const discoveredCount = state.collection.discoveredCharmIds.length;
  const latestHeadline =
    featuredQuote?.text ??
    state.empire.newsLog[0]?.headline ??
    `${ACTIVE_BAKEOFF_SEASON.title}: Global oven surge underway!`;

  const handleAction = (
    actionName: string,
    callback: () => void,
  ): void => {
    trackAnalyticsEvent('title_screen_action', {action: actionName});
    callback();
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between overflow-y-auto pt-safe pb-safe px-4 py-4 lg:px-10 lg:py-8">
      {/* Top utility bar: sound & optional account sign-in */}
      <header className="flex w-full items-center justify-between gap-3">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-2xl border-2 border-[#3B2114] bg-[#FFF8EB]/95 px-3 py-1.5 text-xs font-bold text-[#3B2114] shadow-[0_3px_0_#3B2114]">
          <Sparkles className="h-4 w-4 text-[#D98200]" aria-hidden="true" />
          <span className="truncate max-w-[180px] sm:max-w-[260px]">
            {state.empire.brand.name}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            disabled={signingIn}
            onClick={async () => {
              if (user) {
                handleAction('account_settings', onOpenSettings);
                return;
              }
              setSigningIn(true);
              try {
                await signIn();
              } finally {
                setSigningIn(false);
              }
            }}
            aria-label={
              user
                ? `Signed in as ${user.displayName ?? 'Baker'}, open account settings`
                : 'Sign in with Google'
            }
            className="toy-btn flex min-h-12 items-center gap-1.5 rounded-2xl bg-[#FFF8EB] px-3 py-2 font-display text-xs font-bold text-[#3B2114] hover:bg-[#F4E4C8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
          >
            {user ? (
              <>
                <UserCheck
                  className="h-4 w-4 shrink-0 text-[#0A6B43]"
                  aria-hidden="true"
                />
                <span className="hidden max-w-[120px] truncate sm:inline">
                  {user.displayName ?? 'Baker'}
                </span>
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">Sign In</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => kernel.toggleMute()}
            aria-label={state.settings.muted ? 'Unmute sound' : 'Mute sound'}
            className="toy-btn flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF8EB] text-[#3B2114] hover:bg-[#F4E4C8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
          >
            {state.settings.muted ? (
              <VolumeX className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Responsive launch content: left launch column on desktop, bottom launch dock on portrait */}
      <div className="my-auto flex flex-1 flex-col justify-between gap-4 py-3 lg:grid lg:grid-cols-[minmax(360px,460px)_1fr] lg:items-center lg:gap-10">
        {/* Title lockup (top on portrait, top of left column on desktop) */}
        <div className="flex flex-col justify-between gap-5 lg:h-full lg:max-h-[640px] lg:justify-center">
          <div className="text-center lg:text-left">
            <h1 className="cookie-outline-text font-display text-4xl leading-none font-bold tracking-tight text-[#FFF8EB] sm:text-5xl lg:text-[54px]">
              Brainrot Cookie Clicker
            </h1>
            <p className="mt-2 inline-block rounded-xl bg-[#3B2114]/80 px-3 py-1 text-xs font-bold text-[#FFF8EB]">
              {hasProgress
                ? `${formatCookies(state.cookies)} cookies · ${auraRank.label} · ${discoveredCount} Crumb Dex`
                : 'Tap, bake, and build an absurdly goated 3D cookie empire'}
            </p>
          </div>

          {/* Open spacer on portrait so the live 3D Cookie Mascot stays unobstructed in the center */}
          <div
            className="min-h-[190px] flex-1 sm:min-h-[240px] lg:hidden"
            aria-hidden="true"
          />

          {/* Primary Play CTA + Navigation + Compact Event/News Card */}
          <div className="pointer-events-auto mx-auto w-full max-w-md space-y-3 lg:mx-0">
            <button
              type="button"
              onClick={() => handleAction('play', onPlay)}
              className="toy-btn flex min-h-[62px] w-full items-center justify-center gap-3 rounded-3xl bg-[#129A63] px-6 py-3.5 font-display text-xl font-bold text-white hover:bg-[#0F8052] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
            >
              <Play
                className="h-6 w-6 fill-current shrink-0"
                aria-hidden="true"
              />
              <span>{hasProgress ? 'Continue Baking' : 'Play'}</span>
            </button>

            <nav
              aria-label="Main game menu"
              className="grid grid-cols-2 gap-2.5"
            >
              <button
                type="button"
                onClick={() => handleAction('store', onOpenStore)}
                className="toy-btn flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#FFF0B8] px-3 py-2.5 font-display text-sm font-bold text-[#3B2114] hover:bg-[#FFE38A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
              >
                <ShoppingBag
                  className="h-5 w-5 shrink-0 text-[#995A00]"
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap">Shop</span>
              </button>

              <button
                type="button"
                onClick={() => handleAction('collections', onOpenCollections)}
                className="toy-btn flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#FFF8EB] px-3 py-2.5 font-display text-sm font-bold text-[#3B2114] hover:bg-[#F4E4C8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
              >
                <BookOpen
                  className="h-5 w-5 shrink-0 text-[#5C3118]"
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap">Collections</span>
              </button>

              <button
                type="button"
                onClick={() => handleAction('leaderboards', onOpenLeaderboards)}
                className="toy-btn flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#FFF8EB] px-3 py-2.5 font-display text-sm font-bold text-[#3B2114] hover:bg-[#F4E4C8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
              >
                <Crown
                  className="h-5 w-5 shrink-0 text-[#D93855]"
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap">Leaderboards</span>
              </button>

              <button
                type="button"
                onClick={() => handleAction('settings', onOpenSettings)}
                className="toy-btn flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#FFF8EB] px-3 py-2.5 font-display text-sm font-bold text-[#3B2114] hover:bg-[#F4E4C8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
              >
                <Settings
                  className="h-5 w-5 shrink-0 text-[#3B2114]"
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap">Settings</span>
              </button>
            </nav>

            {/* Compact News & Seasonal Event Card */}
            <button
              type="button"
              onClick={() => handleAction('news_card', onOpenNewsBroadcast)}
              aria-label="Open Morning Crumb Show and seasonal event details"
              className="toy-card flex w-full items-center gap-3 rounded-2xl bg-[#FFF8EB]/95 p-3 text-left transition-colors hover:bg-[#FFFDF7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFE8CC] text-[#995A00]">
                <Newspaper className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold text-[#9E1F38]">
                  Seasonal Event · {ACTIVE_BAKEOFF_SEASON.title}
                </p>
                <p className="truncate font-display text-xs font-bold text-[#3B2114]">
                  {latestHeadline}
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Desktop right-side caption under live 3D Cookie Mascot */}
        <div className="hidden lg:flex lg:h-full lg:flex-col lg:items-end lg:justify-end">
          <div className="pointer-events-auto rounded-2xl border-2 border-[#3B2114] bg-[#FFF8EB]/92 px-3.5 py-2 text-right shadow-[0_3px_0_#3B2114]">
            <p className="text-[11px] font-bold text-[#6E4731]">
              Equipped Showcase
            </p>
            <p className="font-display text-sm font-bold text-[#3B2114]">
              {activeStyle.name} · Tap Cookie to Bounce
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
