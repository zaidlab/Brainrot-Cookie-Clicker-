import {BookOpen, X} from 'lucide-react';

interface DesktopDemoBannerProps {
  onReadMore: () => void;
  onDismiss: () => void;
}

export function DesktopDemoBanner({
  onReadMore,
  onDismiss,
}: DesktopDemoBannerProps) {
  return (
    <aside
      aria-label="AI demo notice"
      className="hidden shrink-0 items-center justify-between gap-4 border-b-2 border-[#24120A] bg-[#3B2114] px-4 py-1 text-[#FFF8EB] lg:flex"
    >
      <div className="flex min-w-0 items-center gap-2 text-xs font-semibold tracking-wide">
        <span className="font-display font-bold text-[#FFC83D] whitespace-nowrap shrink-0">
          AI Demo
        </span>
        <span aria-hidden="true" className="text-[#F4E4C8]/60">
          ·
        </span>
        <p className="truncate text-[#FFF8EB]">
          You&apos;re playing a demo version built with AI — see how AI helps
          everyday people turn ideas into working prototypes without coding
          skills.
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onReadMore}
          className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border-2 border-[#24120A] bg-[#FFC83D] px-3.5 py-2 font-display text-xs font-bold text-[#3B2114] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F5B922] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF8EB]"
        >
          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Read more</span>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss AI demo banner"
          title="Dismiss banner for this session"
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-[#FFF8EB] transition-colors hover:bg-[#5C3118] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF8EB]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
