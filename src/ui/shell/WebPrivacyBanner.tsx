import {ShieldCheck, SlidersHorizontal} from 'lucide-react';
import {
  shouldShowWebPrivacyBanner,
  updateConsentPreferences,
} from '../../services/privacyService';
import {ActionButton} from '../components/ActionButton';
import {usePrivacyState} from '../hooks/usePrivacyState';

interface WebPrivacyBannerProps {
  onOpenPrivacySettings: () => void;
}

export function WebPrivacyBanner({
  onOpenPrivacySettings,
}: WebPrivacyBannerProps) {
  const privacy = usePrivacyState();

  if (!shouldShowWebPrivacyBanner(privacy)) {
    return null;
  }

  return (
    <aside
      aria-label="Web storage and privacy choices"
      className="pointer-events-auto fixed inset-x-0 bottom-3 z-50 flex justify-center px-3"
    >
      <div className="toy-panel flex w-full max-w-2xl flex-col gap-2.5 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B2114] bg-[#D6F7E8] text-[#0A6B43]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="text-xs leading-snug font-semibold text-[#5C3118]">
            <p className="font-display text-sm font-bold text-[#3B2114]">
              Web Storage &amp; Privacy Choices
            </p>
            <p className="mt-0.5">
              We use essential local storage for your bakery save. Optional
              non-PII gameplay metrics and rewarded sponsor breaks are off until
              you allow them.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <ActionButton
            variant="secondary"
            onClick={() => {
              updateConsentPreferences({
                analyticsConsent: false,
                rewardedAdsConsent: false,
                webPrivacyReviewed: true,
                source: 'web_banner',
              });
            }}
            className="px-3 text-xs"
          >
            Essential Only
          </ActionButton>
          <ActionButton
            variant="secondary"
            onClick={() => {
              updateConsentPreferences({
                webPrivacyReviewed: true,
                source: 'web_banner',
              });
              onOpenPrivacySettings();
            }}
            className="px-3 text-xs"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Manage
          </ActionButton>
          <ActionButton
            variant="buy"
            onClick={() => {
              updateConsentPreferences({
                analyticsConsent: true,
                rewardedAdsConsent: true,
                webPrivacyReviewed: true,
                source: 'web_banner',
              });
            }}
            className="px-3 text-xs"
          >
            Allow Optional
          </ActionButton>
        </div>
      </div>
    </aside>
  );
}
