import { describe, expect, it } from 'vitest';
import { battleEngine as engine } from '@ttt/shared/battle';
import { legalMoves } from '@ttt/shared/domain';
import { TOP, bossWith, fightAt, mask } from './helpers';

const config = bossWith('redirect', 3);
/** Uma peça em cada quadrante, menos no 5. */
const spread = Object.fromEntries([0, 1, 2, 3, 4, 6, 7, 8].map((b) => [b, mask(0)]));

describe('SPEC-019 I2: o Carteiro', () => {
  it('o golpe manda para o envelope, não para onde o lance dele indicou', () => {
    const start = fightAt({ x: spread, active: 7 }, { config, strikeIn: 1, envelope: 5 });
    const b = engine.bossMove(engine.playMove(start, { board: 7, cell: 8 }), { board: 8, cell: 3 });
    expect(b.events).toEqual([{ type: 'strike', kind: 'redirect', use: { id: 'redirect', board: 5 } }]);
    expect([b.game.activeBoard, b.envelope, b.strikeIn]).toEqual([5, null, 3]);
    expect(new Set(legalMoves(b.game).map((m) => m.board))).toEqual(new Set([5]));
  });

  it('o envelope é lacrado um turno antes e não muda com a sua jogada', () => {
    const start = fightAt({ x: { ...spread, 5: 0 }, active: 7 }, { config, strikeIn: 2 });
    const sealed = engine.bossMove(engine.playMove(start, { board: 7, cell: 8 }), { board: 8, cell: 5 });
    expect([sealed.strikeIn, sealed.envelope]).toEqual([1, 5]);
    const played = engine.playMove(sealed, { board: 5, cell: 0 });
    // Agora o 5 já não é o mais vazio, mas o endereço está escrito.
    expect(engine.strikePlan(engine.playMove(sealed, { board: 5, cell: 0 }))).toEqual({ id: 'redirect', board: 5 });
    expect(engine.bossMove(played, { board: 0, cell: 2 }).game.activeBoard).toBe(5);
  });

  it('se o quadrante do envelope fechar, escolhe outro aberto na hora', () => {
    const start = fightAt({ x: { ...spread, 5: mask(0, 1) }, active: 5 }, { config, strikeIn: 1, envelope: 5 });
    const mine = engine.playMove(start, { board: 5, cell: 2 });
    expect(engine.strikePlan(mine)).toEqual({ id: 'redirect', board: 0 });
    expect(engine.bossMove(mine, { board: 2, cell: 4 }).game.activeBoard).toBe(0);
  });

  it('vale até quando o lance dele daria jogada livre; nunca aponta para quadrante fechado', () => {
    const start = fightAt({ x: { ...spread, 0: TOP, 8: mask(1) }, active: 7 }, { config, strikeIn: 1 });
    const b = engine.bossMove(engine.playMove(start, { board: 7, cell: 8 }), { board: 8, cell: 0 });
    expect(b.game.activeBoard).toBe(5);
  });
});
