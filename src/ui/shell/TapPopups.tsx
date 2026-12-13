import {useEffect, useState} from 'react';
import {formatCookies, getGameKernel} from '../../core';

interface TapPopup {
  id: number;
  x: number;
  y: number;
  text: string;
}

let nextPopupId = 1;

export function TapPopups() {
  const [popups, setPopups] = useState<TapPopup[]>([]);

  useEffect(() => {
    const kernel = getGameKernel();
    const timers = new Set<number>();

    const unsub = kernel.events.on('economy:cookies_earned', (payload) => {
      if (payload.source !== 'tap') return;
      const id = nextPopupId++;
      const jitterX = (Math.random() - 0.5) * 44;
      const x = (payload.screenX ?? window.innerWidth * 0.5) + jitterX;
      const y = (payload.screenY ?? window.innerHeight * 0.44) - 18;

      setPopups((prev) => [
        ...prev.slice(-15),
        {id, x, y, text: `+${formatCookies(payload.amount)}`},
      ]);

      const timer = window.setTimeout(() => {
        timers.delete(timer);
        setPopups((prev) => prev.filter((item) => item.id !== id));
      }, 720);
      timers.add(timer);
    });

    return () => {
      unsub();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
      aria-hidden="true"
    >
      {popups.map((popup) => (
        <span
          key={popup.id}
          className="animate-tap-float cookie-outline-text absolute font-display tabular-nums text-2xl font-bold tracking-tight text-[#FFE36E]"
          style={{left: `${popup.x}px`, top: `${popup.y}px`}}
        >
          {popup.text}
        </span>
      ))}
    </div>
  );
}
