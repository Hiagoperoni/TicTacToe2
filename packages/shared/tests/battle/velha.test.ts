import { describe, expect, it } from 'vitest';
import type { BattleState } from '@ttt/shared/contracts';
import { battleEngine as engine } from '@ttt/shared/battle';
import { TIED, TOP, fightAt, mask } from './helpers';

const gains = (b: BattleState) => b.events.flatMap((e) => (e.type === 'velha' ? [[e.gained, e.cause]] : []));
const damage = (b: BattleState) => b.events.flatMap((e) => (e.type === 'bossHit' ? [e.hit.damage] : []));

describe('SPEC-017 I1: Deu Velha', () => {
  it('bloquear dá uma, mesmo fechando duas linhas; lance comum não dá', () => {
    const one = fightAt({ o: { 4: mask(0, 1) }, active: 4 });
    expect([engine.playMove(one, { board: 4, cell: 2 }).velha, engine.playMove(one, { board: 4, cell: 8 }).velha]).toEqual([1, 0]);
    const two = engine.playMove(fightAt({ o: { 4: mask(0, 1, 5, 8) }, active: 4 }), { board: 4, cell: 2 });
    expect([two.velha, gains(two), two.chain]).toEqual([1, [[1, 'block']], 0]);
  });

  it('guarda no máximo 3, e no limite não avisa', () => {
    const full = engine.playMove(fightAt({ o: { 4: mask(0, 1) }, active: 4 }, { velha: 3 }), { board: 4, cell: 2 });
    expect([full.velha, gains(full)]).toEqual([3, []]);
  });

  it.each([1, 2] as const)('quadrante empatado por lance do jogador %i enche', (player) => {
    const x = player === 1 ? TIED.x & ~mask(0) : TIED.x;
    const o = player === 2 ? TIED.o & ~mask(1) : TIED.o;
    const start = fightAt({ x: { 4: x }, o: { 4: o }, active: 4, player }, { velha: 1 });
    const b = player === 1 ? engine.playMove(start, { board: 4, cell: 0 }) : engine.bossMove(start, { board: 4, cell: 1 });
    expect([b.velha, gains(b)]).toEqual([3, [[2, 'tie']]]);
  });

  it('exemplo da SPEC: duas guardadas em trinca reta dão 90 e são gastas', () => {
    const b = engine.playMove(fightAt({ x: { 4: mask(0, 1) }, active: 4 }, { velha: 2 }), { board: 4, cell: 2 });
    expect([damage(b), b.velha]).toEqual([[90], 0]);
  });

  it('bloquear e fechar no mesmo lance já usa a que ganhou', () => {
    const b = engine.playMove(fightAt({ x: { 4: mask(0, 1) }, o: { 4: mask(5, 8) }, active: 4 }), { board: 4, cell: 2 });
    expect([damage(b), b.velha, b.events.map((e) => e.type)]).toEqual([[60], 0, ['velha', 'bossHit']]);
  });

  it('o primeiro golpe gasta todas; a Execução seguinte sai sem', () => {
    const b = engine.playMove(fightAt({ x: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 2 }, { velha: 1 }), { board: 2, cell: 2 });
    expect([damage(b), b.boardNumber, b.velha]).toEqual([[60, 300], 2, 0]);
  });

  it('passa para o próximo tabuleiro; técnica não dá nenhuma', () => {
    const lost = engine.bossMove(fightAt({ o: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 2, player: 2 }, { velha: 2, playerLife: 5 }), { board: 2, cell: 2 });
    expect([lost.boardNumber, lost.velha]).toEqual([2, 2]);
    expect(engine.useTechnique(fightAt({ x: { 4: 1 }, o: { 4: mask(3, 4) }, active: 4 }), { id: 'invert', board: 4 }).velha).toBe(0);
  });
});
