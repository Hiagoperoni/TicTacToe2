import { describe, expect, it } from 'vitest';
import { battleEngine as engine } from '@ttt/shared/battle';
import { TOP, bossWith, fightAt, mask } from './helpers';

const config = bossWith('erase', 5);

describe('SPEC-019 I4: o Autor', () => {
  it('apaga o último que você fechou; o dano fica e o tabuleiro grande é refeito', () => {
    const start = fightAt({ x: { 0: TOP, 4: mask(0, 1) }, o: { 4: mask(5) }, active: 4 }, { config, strikeIn: 1, closed: [0] });
    const mine = engine.playMove(start, { board: 4, cell: 2 });
    expect([mine.closed, engine.strikePlan(mine)]).toEqual([[0, 4], { id: 'erase', board: 4 }]);
    const b = engine.bossMove(mine, { board: 2, cell: 7 });
    expect(b.events).toEqual([{ type: 'strike', kind: 'erase', use: { id: 'erase', board: 4 } }]);
    expect([b.game.x[4], b.game.o[4], b.game.macroX, b.bossLife, b.closed, b.strikeIn]).toEqual([0, 0, mask(0), mine.bossLife, [0], 5]);
  });

  it('depois, o alvo volta a ser o anterior; sem nenhum, falha', () => {
    const at = (closed: number[]) => engine.strikePlan(fightAt({ x: { 0: TOP } }, { config, closed }));
    expect([at([0]), at([])]).toEqual([{ id: 'erase', board: 0 }, null]);
    const b = engine.bossMove(engine.playMove(fightAt({ active: 4 }, { config, strikeIn: 1 }), { board: 4, cell: 2 }), { board: 2, cell: 7 });
    expect([b.events, b.strikeIn]).toEqual([[{ type: 'strike', kind: 'erase', use: null }], 5]);
  });

  it('quadrante apagado pode ser fechado de novo, e a Borracha não age', () => {
    const start = fightAt({ x: { 4: TOP }, active: 7 }, { config, strikeIn: 1, closed: [4] }, ['borracha']);
    const erased = engine.bossMove(engine.playMove(start, { board: 7, cell: 0 }), { board: 0, cell: 4 });
    expect(erased.events.map((e) => e.type)).toEqual(['strike']);
    expect(erased.game.status).toBe('in_progress');
  });

  it('a Permuta leva a marca junto; fechar por técnica também conta', () => {
    const swapped = engine.useTechnique(fightAt({ x: { 0: TOP, 1: TOP } }, { config, closed: [1, 0] }), { id: 'swap', a: 0, b: 5 });
    expect(swapped.closed).toEqual([1, 5]);
  });

  it('o tabuleiro novo começa sem nada para apagar', () => {
    const start = fightAt({ x: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 2 }, { config, bossLife: 5_000, closed: [0, 1] });
    const b = engine.playMove(start, { board: 2, cell: 2 });
    expect([b.boardNumber, b.closed]).toEqual([2, []]);
  });
});
