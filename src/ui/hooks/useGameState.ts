import {useSyncExternalStore} from 'react';
import {getGameKernel, type GameState} from '../../core';

export function useGameState(): GameState {
  const kernel = getGameKernel();
  return useSyncExternalStore(
    kernel.store.subscribe,
    kernel.store.getState,
    kernel.store.getState,
  );
}
