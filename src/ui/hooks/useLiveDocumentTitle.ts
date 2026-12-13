import {useEffect} from 'react';
import {GAME_CONFIG} from '../../config/gameConfig';
import {formatCookies, getGameKernel} from '../../core';

export function useLiveDocumentTitle(): void {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const kernel = getGameKernel();
    const baseTitle = GAME_CONFIG.app.title;

    const syncTitle = () => {
      const cookies = kernel.store.getState().cookies;
      document.title =
        cookies >= 1
          ? `${formatCookies(cookies)} Cookies — ${baseTitle}`
          : baseTitle;
    };

    syncTitle();
    const id = window.setInterval(syncTitle, 1500);
    return () => {
      window.clearInterval(id);
      document.title = baseTitle;
    };
  }, []);
}
