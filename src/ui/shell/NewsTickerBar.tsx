import {Pause, Play, Radio} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {getGameKernel} from '../../core';
import {COMPETITOR_SATIRE_HEADLINES} from '../../data';
import {useCommunity} from '../context/CommunityContext';
import {useGameState} from '../hooks/useGameState';

export interface TickerItem {
  id: string;
  source: string;
  text: string;
  target: 'community' | 'news';
}

interface NewsTickerBarProps {
  onOpenCommunity: () => void;
  onOpenNews: () => void;
  onOpenMorningShow?: () => void;
}

const ROTATE_INTERVAL_MS = 9500;

export function NewsTickerBar({
  onOpenCommunity,
  onOpenNews,
  onOpenMorningShow,
}: NewsTickerBarProps) {
  const state = useGameState();
  const {approvedQuotes, featuredQuote} = useCommunity();
  const kernel = getGameKernel();

  const [paused, setPaused] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [fading, setFading] = useState(false);
  const [liveDialogue, setLiveDialogue] = useState<TickerItem | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const reducedMotion = state.settings.animationIntensity === 'reduced';
  const enabled = state.settings.newsTickerEnabled;

  useEffect(() => {
    if (!enabled) return;
    return kernel.events.on('dialogue:line_triggered', ({line}) => {
      setLiveDialogue({
        id: `dlg_${line.id}`,
        source: `SNN · ${line.label || 'Live Desk'}`,
        text: line.text,
        target: 'news',
      });
    });
  }, [enabled, kernel]);

  const rotationPool = useMemo<TickerItem[]>(() => {
    const items: TickerItem[] = [];

    if (featuredQuote) {
      items.push({
        id: `qotd_${featuredQuote.id}`,
        source: 'SNN Quote of the Day',
        text: `"${featuredQuote.text}" — ${featuredQuote.publicAuthorName}`,
        target: 'community',
      });
    }

    const recentNews = state.empire.newsLog.slice(0, 6);
    for (const article of recentNews) {
      const deskLabel =
        article.desk === 'rivals'
          ? 'SNN Rivals'
          : article.desk === 'crew'
            ? 'SNN Crew'
            : article.desk === 'market'
              ? 'SNN Market'
              : article.desk === 'community'
                ? 'SNN Awards'
                : 'SNN Breaking';
      items.push({
        id: `news_${article.id}`,
        source: deskLabel,
        text: article.headline,
        target: 'news',
      });
    }

    const communitySlice = approvedQuotes
      .filter((q) => q.id !== featuredQuote?.id)
      .slice(0, 10);
    for (const quote of communitySlice) {
      items.push({
        id: `quote_${quote.id}`,
        source: 'Community',
        text: `"${quote.text}" — ${quote.publicAuthorName}`,
        target: 'community',
      });
    }

    for (const satire of COMPETITOR_SATIRE_HEADLINES) {
      items.push({
        id: `satire_${satire.id}`,
        source: `SNN · ${satire.label}`,
        text: satire.text,
        target: 'news',
      });
    }

    if (communitySlice.length > 0 && recentNews.length > 0) {
      const interleaved: TickerItem[] = [];
      const nonCommunity = items.filter((item) => item.target !== 'community');
      const community = items.filter((item) => item.target === 'community');
      const maxLen = Math.max(nonCommunity.length, community.length);
      for (let i = 0; i < maxLen; i++) {
        if (i < nonCommunity.length) interleaved.push(nonCommunity[i]);
        if (i < community.length) interleaved.push(community[i]);
      }
      return interleaved;
    }

    return items;
  }, [state.empire.newsLog, approvedQuotes, featuredQuote]);

  useEffect(() => {
    if (!enabled || paused || rotationPool.length <= 1) return;

    const intervalId = window.setInterval(() => {
      setLiveDialogue(null);
      if (reducedMotion) {
        setCursor((prev) => (prev + 1) % rotationPool.length);
        return;
      }
      setFading(true);
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
      fadeTimerRef.current = window.setTimeout(() => {
        setCursor((prev) => (prev + 1) % rotationPool.length);
        setFading(false);
        fadeTimerRef.current = null;
      }, 220);
    }, ROTATE_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
    };
  }, [enabled, paused, reducedMotion, rotationPool.length]);

  if (!enabled || rotationPool.length === 0) return null;

  const activeItem =
    liveDialogue ?? rotationPool[cursor % rotationPool.length];

  const handleOpenSource = () => {
    kernel.recordTickerInteraction();
    if (activeItem.target === 'community') {
      onOpenCommunity();
    } else {
      onOpenNews();
    }
  };

  return (
    <div
      className="pointer-events-auto mx-auto mt-2 flex w-full max-w-md items-center gap-1 rounded-2xl border-2 border-[#3B2114] bg-[#FFF8EB] pl-3 pr-1 shadow-[0_3px_0_#3B2114]"
      role="region"
      aria-label="Bakery News Ticker"
    >
      <button
        type="button"
        onClick={handleOpenSource}
        aria-label={`${activeItem.source}: ${activeItem.text}. Tap to view more.`}
        className={`min-h-12 flex-1 py-1.5 text-left transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114] ${
          reducedMotion ? 'duration-0' : 'duration-200'
        } ${fading ? 'opacity-0' : 'opacity-100'}`}
      >
        <p className="line-clamp-2 text-xs font-semibold leading-snug text-[#3B2114]">
          <span className="font-display font-bold uppercase tracking-wide text-[#9A3D00]">
            {activeItem.source}
          </span>
          <span className="mx-1.5 text-[#8A6146]" aria-hidden="true">
            &middot;
          </span>
          <span>{activeItem.text}</span>
        </p>
      </button>

      {onOpenMorningShow && (
        <button
          type="button"
          onClick={() => {
            kernel.recordTickerInteraction();
            onOpenMorningShow();
          }}
          aria-label="Open The Morning Crumb Show daily broadcast digest"
          className="flex min-h-12 shrink-0 items-center gap-1 rounded-xl px-2 font-display text-[11px] font-bold text-[#5C3118] transition-colors hover:bg-[#F4E4C8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
        >
          <Radio className="h-4 w-4" aria-hidden="true" />
          <span>Show</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => setPaused((prev) => !prev)}
        aria-pressed={paused}
        aria-label={paused ? 'Resume news ticker' : 'Pause news ticker'}
        className="flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl text-[#5C3118] transition-colors hover:bg-[#F4E4C8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114]"
      >
        {paused ? (
          <Play className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Pause className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
