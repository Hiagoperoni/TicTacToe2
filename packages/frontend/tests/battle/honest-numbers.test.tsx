// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BATTLE_CONFIG, battleEngine, simpleLoadout } from '@ttt/shared/battle';
import { stateFromBoards } from '@ttt/shared/domain';
import { forecastOf } from '../../src/battle/Forecast';
import { HitCallout } from '../../src/battle/HitCallout';
import { hitFrames } from '../../src/battle/sequence';
import { Board } from '../../src/ui/board';

afterEach(cleanup);
const nine = (at: Readonly<Record<number, number>>) => Array.from({ length: 9 }, (_, i) => at[i] ?? 0);
const boss = (secondPage: boolean) => ({
  ...battleEngine.start(simpleLoadout([]), 1, { ...BATTLE_CONFIG, bossLife: 28, secondPage }),
  game: stateFromBoards({ x: nine({ 0: 0b000000011 }), o: nine({}), activeBoard: 0, player: 1 }),
});
const HIT = { board: 0, cell: 2 };

describe('SPEC-031 §2.1: a tela diz o que acontece', () => {
  it('o chefe que se segura perde só o que perdeu: barra, aviso e prévia', () => {
    const after = battleEngine.playMove(boss(true), HIT);
    const landed = hitFrames(after.events).at(-1)!;
    expect([after.bossLife, landed.left, landed.held]).toEqual([7, 7, 21]);
    render(<HitCallout frame={landed} big={false} />);
    expect(screen.getByTestId('held').textContent).toBe('Ele aguentou: só 21 de dano entrou');
    expect(forecastOf(battleEngine, boss(true), HIT).lethal).toBe(false);
  });
  it('golpe que mata não diz que ele se segurou, e a prévia avisa', () => {
    const landed = hitFrames(battleEngine.playMove(boss(false), HIT).events).at(-1)!;
    expect([landed.left, landed.held, forecastOf(battleEngine, boss(false), HIT).lethal]).toEqual([0, null, true]);
  });
  it('fechar o próprio quadrante de destino avisa que o outro joga livre', () => {
    const state = stateFromBoards({ x: nine({ 2: 0b000000011 }), o: nine({}), activeBoard: 2, player: 1 });
    render(<Board state={state} onPlay={() => {}} hintMode="play" />);
    fireEvent.mouseEnter(document.querySelector('[data-board="2"][data-cell="2"]')!);
    expect(screen.getByTestId('board-hint').dataset.free).toBe('true');
  });
});
