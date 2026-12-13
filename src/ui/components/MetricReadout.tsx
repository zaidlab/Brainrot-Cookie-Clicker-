import {CookieEmblemSvg} from './GameArtIcons';

interface MetricReadoutProps {
  value: string;
  label: string;
  cpsText: string;
  cpcText: string;
  cashText?: string;
  cashRateText?: string;
  isThrottled?: boolean;
}

export function MetricReadout({
  value,
  label,
  cpsText,
  cpcText,
  cashText,
  cashRateText,
  isThrottled = false,
}: MetricReadoutProps) {
  return (
    <div className="toy-panel flex flex-col items-center rounded-3xl px-3.5 py-2 text-center">
      <div className="flex items-center gap-2">
        <CookieEmblemSvg className="h-8 w-8 sm:h-9 sm:w-9 shrink-0" />
        <div className="flex items-baseline gap-1.5">
          <span className="font-display tabular-nums text-2xl sm:text-3xl font-bold leading-none tracking-tight text-[#3B2114]">
            {value}
          </span>
          <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#6E4731]">
            {label}
          </span>
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-xl border-2 border-[#3B2114] bg-[#5C3118] px-2.5 py-0.5 font-mono tabular-nums text-[11px] font-bold text-[#FFF8EB]">
        <span className="text-[#FFE07D]">{cpsText}</span>
        <span className="text-[#B8896A]" aria-hidden="true">
          ·
        </span>
        <span>{cpcText}</span>
        {cashText && (
          <>
            <span className="text-[#B8896A]" aria-hidden="true">
              |
            </span>
            <span className="text-[#86EFAC]">
              {cashText}
              {cashRateText ? ` (${cashRateText})` : ''}
            </span>
          </>
        )}
        {isThrottled && (
          <span className="text-[#FDE047]">Eco 50%</span>
        )}
      </div>
    </div>
  );
}
