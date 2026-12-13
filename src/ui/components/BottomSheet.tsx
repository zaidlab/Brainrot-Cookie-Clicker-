import {useEffect, type ReactNode} from 'react';
import {CloseToySvg} from './GameArtIcons';
import {IconButton} from './IconButton';

interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function BottomSheet({
  open,
  title,
  onClose,
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#231209]/55 px-2"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="animate-drawer-in w-full max-w-md max-h-[82dvh] flex flex-col overflow-hidden rounded-t-3xl border-t-[3px] border-x-[3px] border-[#3B2114] bg-[#FFF8EB] pb-safe shadow-[0_-6px_28px_rgba(59,33,20,0.32)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b-[3px] border-[#3B2114] bg-[#5C3118] px-4 py-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#FFF8EB]">
            {title}
          </h2>
          <IconButton
            label="Close panel"
            onClick={onClose}
            className="min-h-12 min-w-12 bg-[#FFF8EB] text-[#3B2114]"
          >
            <CloseToySvg className="h-5 w-5" />
          </IconButton>
        </div>
        <div className="p-4 space-y-4 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
