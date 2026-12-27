// @vitest-environment jsdom
/** SPEC-036 Q3, Q10, Q11 e Q15: o que a partida clássica faz ver, ouvir e contar. */
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameSnapshot } from '@ttt/shared/contracts';
import { createInitialState, type GameState } from '@ttt/shared/domain';
import { App } from '../../src/App';
import { FakeAi } from '../../src/mocks/fake-ai';
import { RESULT_DELAY_MS, useMatchMoments } from '../../src/session/use-match-moments';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const START = createInitialState();
const at = (state: Partial<GameState>): GameSnapshot =>
  ({ state: { ...START, ...state }, mode: 'vs-ai', humanPlayer: 1, lastCapturedBoard: null }) as unknown as GameSnapshot;

function setup() {
  const synth = { play: vi.fn() };
  const record = vi.fn();
  const view = renderHook(({ snapshot }) => useMatchMoments({ snapshot, active: true, synth: synth as never, haptics: { trigger: vi.fn() } as never, record }), { initialProps: { snapshot: at({}) } });
  const go = (state: Partial<GameState>) => view.rerender({ snapshot: at(state) });
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
  return { synth, record, view, go, wait };
}
const WON = { status: 'wonX', winner: 1, moveCount: 17, player: 2 } as const;

describe('momentos da partida clássica', () => {
  it('a janela espera a linha ser vista; desfazer a tira, e ela volta sem contar de novo', () => {
    const { record, view, go, wait } = setup();
    go(WON);
    wait(RESULT_DELAY_MS - 1);
    expect(view.result.current.showResult).toBe(false);
    wait(1);
    expect(view.result.current.showResult).toBe(true);
    go({ moveCount: 16 });
    expect(view.result.current.showResult).toBe(false);
    go(WON);
    wait(RESULT_DELAY_MS);
    expect([view.result.current.showResult, record.mock.calls]).toEqual([true, [['win']]]);
    act(() => view.result.current.begin());
    go({});
    go({ ...WON, winner: 2 });
    expect(record.mock.calls).toEqual([['win'], ['loss']]);
  });

  it('cada peça soa uma vez; fechar quadrante troca o som, e desfazer não soa', () => {
    const { synth, go, view } = setup();
    go({ moveCount: 1, player: 2 });
    go({ moveCount: 2, player: 1 });
    expect(synth.play.mock.calls).toEqual([['impact'], ['impact']]);
    view.rerender({ snapshot: { ...at({ moveCount: 3, player: 2 }), lastCapturedBoard: 4 } });
    expect(synth.play.mock.calls.slice(2)).toEqual([['quadrantWin']]);
    view.rerender({ snapshot: { ...at({ moveCount: 1, player: 2 }), lastCapturedBoard: 4 } });
    expect(synth.play).toHaveBeenCalledTimes(3);
  });
});

describe('sair no meio da partida', () => {
  const click = (id: string) => fireEvent.click(screen.getByTestId(id));
  const open = () => {
    render(<App ai={new FakeAi()} />);
    click('open-classic');
    click('start-game');
  };
  const esc = () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });

  it('sem jogada, sai direto; com jogada, pergunta, e Esc responde que fica', () => {
    open();
    esc();
    expect(screen.queryByTestId('game-screen')).toBeNull();
    click('start-game');
    fireEvent.click(document.querySelector('.ttt-cell[data-playable="true"]')!);
    esc();
    expect(screen.getByTestId('leave-dialog')).toBeTruthy();
    esc();
    expect([screen.queryByTestId('leave-dialog'), screen.queryByTestId('game-screen') !== null]).toEqual([null, true]);
    esc();
    click('leave-yes');
    expect(screen.queryByTestId('game-screen')).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
  });
});
