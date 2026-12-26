/**
 * Ganchos React do modo online (SPEC-008 A3): estado do fluxo, snapshot da sessão
 * e um "agora" que avança para os relógios. Tudo por `useSyncExternalStore`.
 */

import { useEffect, useState, useSyncExternalStore } from 'react';
import type { OnlineSession, OnlineSnapshot } from '@ttt/shared/contracts';
import { CLOCK_DISPLAY } from '../ui/clock-display';
import type { OnlineFlow, OnlineFlowState } from './online-flow';

export function useOnlineFlow(flow: OnlineFlow): OnlineFlowState {
  return useSyncExternalStore(flow.subscribe, flow.getState, flow.getState);
}

const noop = () => () => undefined;
const nothing = () => null;

export function useOnlineSnapshot(session: OnlineSession | null): OnlineSnapshot | null {
  return useSyncExternalStore(session?.subscribe ?? noop, session?.getSnapshot ?? nothing, session?.getSnapshot ?? nothing);
}

/** Relógio local que avança enquanto `running` (redesenho dos relógios da partida). */
export function useNow(running: boolean, now: () => number = Date.now, tickMs: number = CLOCK_DISPLAY.tickMs): number {
  const [value, setValue] = useState(now);
  useEffect(() => {
    setValue(now());
    if (!running) return undefined;
    const id = setInterval(() => setValue(now()), tickMs);
    return () => clearInterval(id);
  }, [running, now, tickMs]);
  return value;
}
