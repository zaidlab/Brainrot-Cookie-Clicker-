import {useEffect, useRef, useState} from 'react';
import {getGameKernel} from '../../core';
import {BrainrotSceneController} from '../../scene/BrainrotSceneController';

interface GameViewportProps {
  showcaseMode?: boolean;
}

export function GameViewport({showcaseMode = false}: GameViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<BrainrotSceneController | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const kernel = getGameKernel();
    let controller: BrainrotSceneController | null = null;

    try {
      controller = new BrainrotSceneController(container, kernel, (lost) => {
        setWebglError(
          lost ? '3D bakery stage paused. Waiting to restore.' : null,
        );
      });
      controller.setShowcaseMode(showcaseMode);
      controllerRef.current = controller;
    } catch {
      setWebglError('3D WebGL is unavailable on this device.');
    }

    return () => {
      controllerRef.current = null;
      controller?.dispose();
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setShowcaseMode(showcaseMode);
  }, [showcaseMode]);

  return (
    <div className="absolute inset-0">
      <div
        ref={mountRef}
        data-cookie-stage="true"
        className="h-full w-full cursor-pointer"
        aria-label={
          showcaseMode
            ? 'Live 3D cookie mascot — tap to preview bounce'
            : 'Giant 3D cookie — tap to bake cookies'
        }
        role="application"
      />
      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#68C3FF] p-6 text-center">
          <div className="toy-panel max-w-xs space-y-2 rounded-3xl p-5">
            <p className="font-display text-base font-bold text-[#3B2114]">
              3D Stage Unavailable
            </p>
            <p className="text-sm font-semibold text-[#6E4731]">{webglError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
