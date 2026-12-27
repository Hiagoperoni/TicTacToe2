import { describe, expect, it } from 'vitest';
import { battleEngine as engine } from '@ttt/shared/battle';
import { TIED, TOP, fightAt, mask } from './helpers';

/** Quadrante 0 a uma casa do empate: falta a 8, de X, ou a 6, de O. */
const beforeX = { x: { 0: TIED.x & ~mask(8) }, o: { 0: TIED.o }, active: 0 };
const beforeO = { x: { 0: TIED.x }, o: { 0: TIED.o & ~mask(6) }, active: 0, player: 2 as const };

describe('SPEC-018 I9: Borracha', () => {
  it('empatar causa dano fixo e as Velhas continuam guardadas', () => {
    const b = engine.playMove(fightAt(beforeX, { bossLife: 100 }, ['borracha']), { board: 0, cell: 8 });
    expect([b.bossLife, b.velha, b.events.map((e) => e.type)]).toEqual([50, 3, ['velha', 'bossHit']]);
    expect(b.events[1]).toMatchObject({ hit: { kind: 'tie', board: 0, damage: 50 } });
  });
  it('vale também no lance do inimigo, e pode vencer a luta', () => {
    const b = engine.bossMove(fightAt(beforeO, { bossLife: 20 }, ['borracha']), { board: 0, cell: 6 });
    expect([b.bossLife, b.status]).toEqual([0, 'won']);
  });
  it('sem ela, empate não fere', () => {
    expect(engine.playMove(fightAt(beforeX, { bossLife: 100 }), { board: 0, cell: 8 }).bossLife).toBe(100);
  });
});

describe('SPEC-018 I9: Clipe conta só vizinhos de lado', () => {
  it('fechou o 4 com o 1 e o 0 já fechados: um vizinho', () => {
    const at = fightAt({ x: { 0: TOP, 1: TOP, 4: mask(0, 1) }, active: 4 }, { bossLife: 900 }, ['clipe']);
    // 1 de base, 3 do Clipe e 2 de fechar em linha com outro quadrante seu.
    expect(engine.playMove(at, { board: 4, cell: 2 }).bossLife).toBe(900 - 30 * 6);
  });
});
