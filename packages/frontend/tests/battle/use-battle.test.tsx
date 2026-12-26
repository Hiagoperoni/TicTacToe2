// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { FOE_MS, useBattle } from '../../src/battle/use-battle';
import { SEQUENCE_MS } from '../../src/battle/sequence';
import { LOADOUT, PAIR, TOP, engineAt, manualAi } from './kit';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
/** Do pensar até a peça ficar à mostra. */
const SCENE = FOE_MS.think + FOE_MS.go + FOE_MS.show;
const tick = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));

function setup(engine = engineAt({ 4: PAIR }, {}, 4)) {
  const ai = manualAi();
  const hook = renderHook(() => useBattle({ loadout: LOADOUT, seed: 1, ai: ai.ai, engine }));
  return { ai, s: () => hook.result.current, unmount: hook.unmount };
}

describe('SPEC-014 I14: sessão da luta', () => {
  it('golpe do jogador segura a resposta do chefe; depois a IA joga e a vez volta', async () => {
    const { ai, s } = setup();
    act(() => s().play({ board: 4, cell: 2 }));
    expect(s().stats).toEqual({ moves: 1, damage: 30, best: 30 });
    expect(s().myTurn).toBe(false);
    await tick(SEQUENCE_MS.step);
    expect(ai.request).not.toHaveBeenCalled();
    await tick(SEQUENCE_MS.land);
    expect(ai.request.mock.calls[0]![0]).toMatchObject({ difficulty: 'casual', state: { player: 2, activeBoard: 2 } });
    ai.reply({ board: 2, cell: 0 });
    await tick(SCENE);
    expect([s().myTurn, s().lastMove]).toEqual([true, { board: 2, cell: 0 }]);
  });

  it('na vez do chefe, jogada e técnica são ignoradas', () => {
    const { s } = setup();
    act(() => s().play({ board: 4, cell: 2 }));
    const { battle } = s();
    act(() => s().play({ board: 2, cell: 1 }));
    act(() => s().technique({ id: 'swap', a: 0, b: 4 }));
    expect(s().battle).toBe(battle);
  });

  it('falha da IA avisa e "tentar de novo" pede outra vez', async () => {
    const { ai, s } = setup(engineAt({}, {}, 4));
    act(() => s().play({ board: 4, cell: 2 }));
    await tick();
    ai.fail();
    await tick();
    expect(s().aiError).toBe(true);
    act(() => s().retryAi());
    await tick();
    expect(ai.request).toHaveBeenCalledTimes(2);
    ai.reply({ board: 2, cell: 0 });
    await tick(SCENE);
    expect([s().aiError, s().myTurn]).toEqual([false, true]);
  });

  it('sair antes da resposta não quebra nem pede de novo', async () => {
    const { ai, s, unmount } = setup(engineAt({}, {}, 4));
    act(() => s().play({ board: 4, cell: 2 }));
    await tick();
    unmount();
    ai.reply({ board: 2, cell: 0 });
    await tick(5_000);
    expect(ai.request).toHaveBeenCalledTimes(1);
  });

  it('Execução pausa no próximo tabuleiro até continuar', () => {
    const { s } = setup(engineAt({ 0: TOP, 1: TOP, 2: PAIR }, {}, 2));
    act(() => s().play({ board: 2, cell: 2 }));
    expect([s().interlude, s().myTurn, s().battle.boardNumber]).toEqual([true, false, 2]);
    act(() => s().skip());
    act(() => s().resume());
    expect(s().myTurn).toBe(true);
  });
});

describe('SPEC-022 §2.11: a cena do lance do inimigo', () => {
  const MOVE = { board: 2, cell: 0 };
  async function answered() {
    const all = setup(engineAt({}, {}, 4));
    act(() => all.s().play({ board: 4, cell: 2 }));
    await tick();
    all.ai.reply(MOVE);
    await tick();
    return all;
  }

  it('pensa, mira a casa, mostra a peça e só então devolve a vez', async () => {
    const { s } = await answered();
    expect([s().foe, s().myTurn]).toEqual([null, false]);
    await tick(FOE_MS.think);
    expect(s().foe).toMatchObject({ move: MOVE, landed: false });
    await tick(FOE_MS.go);
    expect(s().foe).toMatchObject({ move: MOVE, landed: true });
    expect([s().foe!.game.o[2], s().myTurn, s().step]).toEqual([1, false, 1]);
    await tick(FOE_MS.show);
    expect([s().foe, s().myTurn, s().lastMove, s().step]).toEqual([null, true, MOVE, 2]);
  });

  it('tocar pula a cena inteira', async () => {
    const { s } = await answered();
    await tick(FOE_MS.think + 50);
    act(() => s().skip());
    await tick();
    expect([s().foe, s().myTurn, s().lastMove]).toEqual([null, true, MOVE]);
  });

  it('sair no meio da cena não aplica o lance', async () => {
    const { s, unmount } = await answered();
    await tick(FOE_MS.think);
    const { step } = s();
    unmount();
    await tick(5_000);
    expect(s().step).toBe(step);
  });
});
