import {formatCash, formatCookies, getGameKernel} from '../../core';
import {ActionButton} from '../components/ActionButton';
import {BottomSheet} from '../components/BottomSheet';
import {CookieEmblemSvg} from '../components/GameArtIcons';
import {useGameState} from '../hooks/useGameState';

function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function OfflineEarningsBanner() {
  const state = useGameState();
  const kernel = getGameKernel();
  const report = state.offlineReport;

  return (
    <BottomSheet
      open={Boolean(report)}
      title="Welcome Back, Baker!"
      onClose={() => kernel.dismissOfflineReport()}
    >
      {report && (
        <div className="space-y-4">
          <p className="text-sm font-semibold text-[#6E4731]">
            While you were away for{' '}
            <span className="font-mono font-bold text-[#3B2114]">
              {formatDuration(report.secondsAway)}
            </span>
            , your bakery kept cranking out warm batches.
          </p>

          <div className="toy-card flex flex-col items-center rounded-2xl bg-[#FFF5CF] p-4 text-center">
            <CookieEmblemSvg className="h-12 w-12" />
            <p className="mt-1 font-display text-xs font-bold uppercase tracking-wider text-[#6E4731]">
              Offline Cookies Baked
            </p>
            <p className="mt-0.5 font-display tabular-nums text-3xl font-bold text-[#3B2114]">
              +{formatCookies(report.cookiesEarned)}
            </p>

            {report.cashEarned !== undefined && report.cashEarned > 0 && (
              <div className="mt-3 w-full border-t-2 border-[#E5D3B5] pt-2.5">
                <p className="font-display text-xs font-bold uppercase tracking-wider text-[#6E4731]">
                  Net Business Cash
                </p>
                <p className="font-mono tabular-nums text-xl font-extrabold text-[#0F8052]">
                  +{formatCash(report.cashEarned)}
                </p>
                {report.expensesPaid !== undefined && report.expensesPaid > 0 && (
                  <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#6E4731]">
                    After {formatCash(report.expensesPaid)} in HQ rent &amp; utilities
                  </p>
                )}
              </div>
            )}

            {report.wasThrottled && (
              <p className="mt-2 text-xs font-bold text-[#8A4F00]">
                Cash stayed safely at $0 (Eco 50% slowdown prevented debt).
              </p>
            )}

            {report.factoryUsableCookies !== undefined &&
              report.factoryUsableCookies > 0 && (
                <div className="mt-2.5 w-full border-t-2 border-[#E5D3B5] pt-2 text-xs font-semibold text-[#6E4731]">
                  <p className="font-mono tabular-nums font-bold text-[#3B2114]">
                    Factories shipped +{formatCookies(report.factoryUsableCookies)} usable cookies
                    {report.factoryWastedCookies && report.factoryWastedCookies > 0
                      ? ` (${formatCookies(report.factoryWastedCookies)} wasted)`
                      : ''}
                  </p>
                  {report.factoriesNeedingCare !== undefined &&
                    report.factoriesNeedingCare > 0 && (
                      <p className="mt-0.5 font-bold text-[#9A5300]">
                        {report.factoriesNeedingCare} factory line
                        {report.factoriesNeedingCare === 1 ? ' needs' : 's need'} a quick tune-up.
                      </p>
                    )}
                </div>
              )}
          </div>

          <ActionButton
            variant="buy"
            className="w-full"
            onClick={() => kernel.dismissOfflineReport()}
          >
            Collect Earnings
          </ActionButton>
        </div>
      )}
    </BottomSheet>
  );
}
