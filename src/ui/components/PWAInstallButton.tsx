import {Download} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {ActionButton} from './ActionButton';

export function PWAInstallButton() {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <ActionButton
        variant="primary"
        className="w-full"
        onClick={() => void install()}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Install App
      </ActionButton>
    );
  }

  if (isIOS) {
    return (
      <div className="space-y-2">
        <ActionButton
          variant="secondary"
          className="w-full"
          onClick={() => setShowIOSGuide((prev) => !prev)}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Install on Home Screen
        </ActionButton>
        {showIOSGuide && (
          <p className="rounded-2xl border-2 border-[#3B2114] bg-[#F4E4C8] p-3 text-xs font-semibold leading-relaxed text-[#3B2114]">
            Tap the browser Share button, then choose Add to Home Screen for
            full-screen portrait play.
          </p>
        )}
      </div>
    );
  }

  return null;
}
