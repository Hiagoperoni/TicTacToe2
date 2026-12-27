/**
 * Cursor do replay (SPEC-009 I7): índice sempre em `[0, último]`, autoplay que
 * para no fim e recomeça do início ao dar play no último quadro. Timers injetáveis.
 */

import { useCallback, useEffect, useReducer } from 'react';

export const REPLAY_CONFIG = {
  /** Intervalo do autoplay: tempo de ler o lance e ver o redirecionamento. */
  stepMs: 900,
} as const;

export interface CursorState {
  readonly index: number;
  readonly playing: boolean;
}

export type CursorAction =
  | { readonly type: 'first' | 'prev' | 'next' | 'last' | 'toggle' | 'tick' | 'pause' }
  | { readonly type: 'jump'; readonly index: number };

const clamp = (i: number, last: number) => Math.min(Math.max(Math.trunc(i), 0), last);

/** Reducer puro do cursor; `last` = índice do último quadro. */
export function cursorReducer(s: CursorState, a: CursorAction, last: number): CursorState {
  switch (a.type) {
    case 'first':
      return { index: 0, playing: false };
    case 'last':
      return { index: last, playing: false };
    case 'prev':
      return { index: clamp(s.index - 1, last), playing: false };
    case 'next':
      return { index: clamp(s.index + 1, last), playing: false };
    case 'jump':
      return { index: clamp(a.index, last), playing: false };
    case 'pause':
      return { ...s, playing: false };
    case 'toggle':
      if (s.playing) return { ...s, playing: false };
      return { index: s.index >= last ? 0 : s.index, playing: last > 0 };
    case 'tick': {
      if (!s.playing) return s;
      const index = clamp(s.index + 1, last);
      return { index, playing: index < last };
    }
  }
}

export interface TimerPort {
  readonly setTimeout: (fn: () => void, ms: number) => unknown;
  readonly clearTimeout: (id: unknown) => void;
}

const browserTimers: TimerPort = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (id) => globalThis.clearTimeout(id as ReturnType<typeof globalThis.setTimeout>),
};

export interface ReplayCursor extends CursorState {
  readonly dispatch: (action: CursorAction) => void;
}

/** `frameCount` = quantidade de quadros (lances + 1). Começa no último (fim da partida). */
export function useReplayCursor(frameCount: number, timers: TimerPort = browserTimers, stepMs: number = REPLAY_CONFIG.stepMs, fromStart = false): ReplayCursor {
  const last = Math.max(frameCount - 1, 0);
  const reducer = useCallback((s: CursorState, a: CursorAction) => cursorReducer(s, a, last), [last]);
  const [state, dispatch] = useReducer(reducer, { index: fromStart ? 0 : last, playing: false });

  useEffect(() => {
    if (!state.playing) return undefined;
    const id = timers.setTimeout(() => dispatch({ type: 'tick' }), stepMs);
    return () => timers.clearTimeout(id);
  }, [state.playing, state.index, timers, stepMs]);

  return { ...state, dispatch };
}
