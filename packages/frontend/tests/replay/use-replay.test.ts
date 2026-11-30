// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { cursorReducer, useReplayCursor, type CursorState, type TimerPort } from '../../src/replay/use-replay';

const LAST = 5;
const at = (index: number, playing = false): CursorState => ({ index, playing });
const step = (s: CursorState, type: Parameters<typeof cursorReducer>[1]['type']) => cursorReducer(s, { type } as never, LAST);

describe('cursor do replay (SPEC-009 I7)', () => {
  it('fica sempre em [0, último]', () => {
    expect(step(at(0), 'prev')).toEqual(at(0));
    expect(step(at(LAST), 'next')).toEqual(at(LAST));
    expect(cursorReducer(at(2), { type: 'jump', index: 99 }, LAST)).toEqual(at(LAST));
    expect(cursorReducer(at(2), { type: 'jump', index: -3 }, LAST)).toEqual(at(0));
    expect(cursorReducer(at(2), { type: 'jump', index: 2.7 }, LAST)).toEqual(at(2));
    expect(step(at(3), 'first')).toEqual(at(0));
    expect(step(at(3), 'last')).toEqual(at(LAST));
  });

  it('navegar pausa; play no fim recomeça do início; tick para no último', () => {
    expect(step(at(2, true), 'next')).toEqual(at(3));
    expect(step(at(LAST), 'toggle')).toEqual(at(0, true));
    expect(step(at(2), 'toggle')).toEqual(at(2, true));
    expect(step(at(2, true), 'toggle')).toEqual(at(2));
    expect(step(at(LAST - 1, true), 'tick')).toEqual(at(LAST, false));
    expect(step(at(1), 'tick')).toEqual(at(1));
    expect(cursorReducer(at(0), { type: 'toggle' }, 0)).toEqual(at(0, false)); // nada a reproduzir
  });

  it('hook: começa no fim e o autoplay avança um quadro por passo até parar', () => {
    const queue: Array<() => void> = [];
    const timers: TimerPort = { setTimeout: (fn) => queue.push(fn), clearTimeout: () => undefined };
    const { result } = renderHook(() => useReplayCursor(4, timers, 10));
    expect(result.current.index).toBe(3);
    act(() => result.current.dispatch({ type: 'toggle' }));
    expect(result.current).toMatchObject({ index: 0, playing: true });
    for (let i = 0; i < 3; i++) act(() => queue.shift()?.());
    expect(result.current).toMatchObject({ index: 3, playing: false });
  });
});
