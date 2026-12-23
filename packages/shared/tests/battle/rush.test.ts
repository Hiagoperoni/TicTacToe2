import { describe, expect, it } from 'vitest';
import { BATTLE_CONFIG, battleEngine as engine } from '@ttt/shared/battle';
import { createAiEngine } from '@ttt/shared/ai/engine';
import { legalMoves } from '@ttt/shared/domain';
import { TOP, fightAt, mask } from './helpers';

const phase = (strikeEvery: number) => ({ strike: 'rush' as const, strikeEvery, difficulty: 'competitivo' as const });
const config = { ...BATTLE_CONFIG, phases: [phase(4), phase(3)] };

describe('SPEC-017 I5: o Apressado', () => {
  const start = fightAt({ x: { 3: 1 }, active: 7, player: 2 }, { config, strikeIn: 1 });

  it('joga exatamente dois lances, o segundo onde o primeiro mandou, e a contagem recomeça', () => {
    const first = engine.bossMove(start, { board: 7, cell: 5 });
    expect(first.events).toEqual([{ type: 'strike', kind: 'rush', use: null }]);
    expect([first.rushing, first.game.player, first.game.activeBoard, first.strikeIn]).toEqual([true, 2, 5, 1]);
    expect(() => engine.playMove(first, { board: 5, cell: 0 })).toThrow(RangeError);
    expect(() => engine.bossMove(first, { board: 4, cell: 0 })).toThrow(RangeError);
    const second = engine.bossMove(first, { board: 5, cell: 8 });
    expect([second.rushing, second.game.player, second.game.activeBoard, second.strikeIn, second.events]).toEqual([false, 1, 8, 4, []]);
  });

  it('fora da hora, um lance só; e não há alvo a anunciar', () => {
    const b = engine.bossMove({ ...start, strikeIn: 3 }, { board: 7, cell: 5 });
    expect([b.game.player, b.strikeIn, engine.strikePlan(b)]).toEqual([1, 2, null]);
  });

  it('sem segundo lance se o primeiro encerra o tabuleiro ou a luta', () => {
    const closing = { o: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 2, player: 2 } as const;
    const board = engine.bossMove(fightAt(closing, { config, strikeIn: 1, playerLife: 5 }), { board: 2, cell: 2 });
    expect([board.boardNumber, board.rushing, board.game.player, board.strikeIn]).toEqual([2, false, 1, 3]);
    expect(engine.bossMove(fightAt(closing, { config, strikeIn: 1, playerLife: 1 }), { board: 2, cell: 2 })).toMatchObject({ status: 'lost', rushing: false });
  });

  it('o segundo lance também pode encerrar o tabuleiro', () => {
    const b = fightAt({ o: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 7, player: 2 }, { config, strikeIn: 1, playerLife: 5 });
    const end = engine.bossMove(engine.bossMove(b, { board: 7, cell: 2 }), { board: 2, cell: 2 });
    expect([end.boardNumber, end.rushing]).toEqual([2, false]);
  });

  it('no segundo lance a IA não herda a árvore em que a vez seria do jogador', () => {
    const budget = { iterations: 400, timeBudgetMs: 0 };
    const kept = createAiEngine();
    const { move } = kept.think(start.game, 'competitivo', 1, budget);
    const { game } = engine.bossMove(start, move!);
    const second = kept.think(game, 'competitivo', 2, budget);
    const fresh = createAiEngine().think(game, 'competitivo', 2, budget);
    expect(legalMoves(game)).toContainEqual(second.move);
    expect([second.move, second.iterations]).toEqual([fresh.move, fresh.iterations]);
  });
});
