import {BookOpen} from 'lucide-react';
import {useEffect} from 'react';
import {ActionButton} from '../components/ActionButton';
import {CloseToySvg} from '../components/GameArtIcons';
import {IconButton} from '../components/IconButton';

interface AiDemoStoryModalProps {
  open: boolean;
  onClose: () => void;
}

const STORY_CHAPTERS = [
  {
    number: '01.',
    title: 'You Are Playing an AI-Built Demo',
    body: [
      'This 3D browser game is a live demo created by guiding AI with everyday language, feedback, and playtesting rather than hand-writing a traditional codebase from scratch.',
      'Everything running in your tab—from the animated cookie and bakery progression to the responsive layout—was shaped through back-and-forth creative direction, showing how quickly a playful concept can become something real people can click, test, and share.',
    ],
  },
  {
    number: '02.',
    title: 'From Rough Sketch to Working Prototype',
    body: [
      'For decades, having a great idea for an app, game, or interactive tool meant hitting a steep technical wall. Teachers, artists, students, small-business owners, and curious hobbyists often had to stop at slide decks, paper sketches, or long wish lists because translating vision into software took years of coding practice.',
      'AI lowers that barrier dramatically. Instead of describing how an idea might feel, someone with zero programming background can build a clickable prototype in an afternoon and put it directly into someone else’s hands.',
    ],
  },
  {
    number: '03.',
    title: 'Plain Language Becomes the Workshop',
    body: [
      'When you can describe mechanics, pacing, art mood, and fixes in plain English, the creative loop changes. You try the demo, notice what feels clunky or unbalanced, explain what you want adjusted, and test the new version minutes later.',
      'That rapid feedback lets everyday creators focus on clarity, fun, and usefulness first—proving whether an idea truly connects with people long before investing in a full engineering team.',
    ],
  },
  {
    number: '04.',
    title: 'The Human Still Steers the Craft',
    body: [
      'AI can assemble code and wire up interactions, yet it does not decide what makes an experience memorable. The humor, theme, pacing, fairness, visual taste, and care for players still come from the person asking the next question and refusing to settle for the first draft.',
      'In that sense, AI works less like an autopilot and more like an open studio—inviting more people into the room to demonstrate what they imagined.',
    ],
  },
] as const;

export function AiDemoStoryModal({open, onClose}: AiDemoStoryModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B2114]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-demo-story-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="toy-panel animate-drawer-in flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-[#FFFDF7]">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b-[3px] border-[#3B2114] bg-[#5C3118] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#FFC83D] text-[#3B2114]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="ai-demo-story-title"
                className="truncate font-display text-lg font-bold text-[#FFF8EB]"
              >
                Built with AI
              </h2>
              <p className="truncate text-xs font-semibold text-[#F4E4C8]">
                Playable Web Demo · Ideas Without Coding · 2 min read
              </p>
            </div>
          </div>

          <IconButton
            label="Close AI demo story"
            onClick={onClose}
            className="min-h-12 min-w-12 shrink-0 bg-[#FFF8EB] text-[#3B2114]"
          >
            <CloseToySvg className="h-5 w-5" />
          </IconButton>
        </header>

        <article className="flex-1 overflow-y-auto bg-[#FFFDF7] px-6 py-6 sm:px-8 sm:py-7">
          <div className="mx-auto max-w-[65ch]">
            <p className="text-xs font-bold text-[#6E4731]">
              Behind the Demo · Everyday Prototyping
            </p>
            <h3 className="mt-2 font-display text-2xl leading-snug font-bold text-[#3B2114] text-balance sm:text-[28px]">
              How AI Helps Everyday People Demonstrate Ideas Without Coding
              Skills
            </h3>
            <p className="mt-3 text-base leading-relaxed font-semibold text-[#5C3118]">
              Your bakery keeps running safely right where you left it. Here is
              a quick look at why this playable demo exists and what AI changes
              for non-technical creators.
            </p>

            <div className="mt-6 space-y-6">
              {STORY_CHAPTERS.map((chapter) => (
                <section
                  key={chapter.number}
                  className="border-t border-[#3B2114]/15 pt-5"
                >
                  <h4 className="font-display text-lg font-bold text-[#3B2114]">
                    <span className="mr-1.5 text-[#995A00]">
                      {chapter.number}
                    </span>
                    {chapter.title}
                  </h4>
                  <div className="mt-2 space-y-3 text-[15px] leading-relaxed font-semibold text-[#4A2B1D]">
                    {chapter.body.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </article>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t-2 border-[#3B2114]/20 bg-[#FFF8EB] px-5 py-3.5">
          <p className="text-xs font-semibold text-[#6E4731]">
            You can reopen this note anytime from Settings.
          </p>
          <ActionButton
            variant="buy"
            onClick={onClose}
            className="whitespace-nowrap shrink-0 px-5"
          >
            Back to Game
          </ActionButton>
        </footer>
      </div>
    </div>
  );
}
