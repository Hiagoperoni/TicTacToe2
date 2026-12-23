import { describe, expect, it } from 'vitest';
import { battleEngine as engine } from '@ttt/shared/battle';
import { TOP, bossWith, fightAt, mask } from './helpers';

const config = bossWith('nibble');
const plan = (x: Record<number, number>, o: Record<number, number> = {}) => engine.strikePlan(fightAt({ x, o }, { config }));

describe('SPEC-019 I1: a Traça', () => {
  it('mira o quadrante mais perto de fechar, não o que tem mais peças', () => {
    // No 2 há três peças, mas nenhuma trinca viva com duas; no 6 falta uma casa.
    expect(plan({ 2: mask(0, 5, 7), 6: mask(3, 4) }, { 2: mask(4) })).toMatchObject({ id: 'nibble', board: 6 });
  });

  it('come a peça que mais falta faria', () => {
    // 0 serve à linha 0-1-2 e à diagonal 0-4-8; 1 e 4 servem a menos trincas quase prontas.
    expect(plan({ 3: mask(0, 1, 4) }, { 3: mask(7) })).toEqual({ id: 'nibble', board: 3, cell: 0 });
    // Com a diagonal bloqueada, a do centro perde importância.
    expect(plan({ 3: mask(4, 1, 2) }, { 3: mask(7, 6) })).toEqual({ id: 'nibble', board: 3, cell: 2 });
  });

  it('come exatamente a anunciada; a casa volta a ficar livre; corrente e Velha não mudam', () => {
    const start = fightAt({ x: { 3: mask(0, 1) }, active: 7 }, { config, strikeIn: 1, chain: 2, velha: 1 });
    const mine = engine.playMove(start, { board: 7, cell: 8 });
    expect(engine.strikePlan(mine)).toEqual({ id: 'nibble', board: 3, cell: 0 });
    const b = engine.bossMove(mine, { board: 8, cell: 3 });
    expect(b.events).toEqual([{ type: 'strike', kind: 'nibble', use: { id: 'nibble', board: 3, cell: 0 } }]);
    expect([b.game.x[3], b.game.o[3], b.game.activeBoard, b.strikeIn, b.velha, b.chain]).toEqual([mask(1), 0, 3, 4, mine.velha, mine.chain]);
    expect(engine.playMove(b, { board: 3, cell: 0 }).game.x[3]).toBe(mask(0, 1));
  });

  it('sem peça sua em quadrante aberto, falha', () => {
    expect(plan({ 0: TOP })).toBeNull();
  });
});
