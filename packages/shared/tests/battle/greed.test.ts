import { describe, expect, it } from 'vitest';
import { BATTLE_CONFIG, battleEngine as engine } from '@ttt/shared/battle';
import { TOP, fightAt, mask } from './helpers';

const config = { ...BATTLE_CONFIG, greed: { steal: 3, brokeDamage: 1 } };
const close = (purse: number, playerLife = 4) =>
  engine.bossMove(fightAt({ o: { 4: mask(0, 1) }, active: 4, player: 2 }, { config, purse, playerLife }), { board: 4, cell: 2 });

describe('SPEC-017 I6: o Agiota', () => {
  it.each([[10, 7, 3, 3], [3, 0, 3, 3], [2, 0, 2, 2], [0, 0, 0, 2]])('com %i de ouro fica %i, leva %i, e a vida vai a %i', (purse, left, stolen, life) => {
    const b = close(purse);
    expect([b.purse, b.playerLife]).toEqual([left, life]);
    expect(b.events.flatMap((e) => (e.type === 'goldStolen' ? [e.amount] : []))).toEqual(stolen === 0 ? [] : [stolen]);
  });

  it('só cobra ao fechar; os outros inimigos não cobram', () => {
    const b = engine.bossMove(fightAt({ active: 4, player: 2 }, { config, purse: 5 }), { board: 4, cell: 2 });
    expect([b.purse, b.playerLife]).toEqual([5, 4]);
    expect(engine.bossMove(fightAt({ o: { 4: mask(0, 1) }, active: 4, player: 2 }, { purse: 5 }), { board: 4, cell: 2 }).purse).toBe(5);
  });

  it('sem ouro e com 2 de vida, encerra a luta', () => {
    expect(close(0, 2)).toMatchObject({ status: 'lost', playerLife: 0, purse: 0 });
    expect(engine.bossMove(fightAt({ o: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 2, player: 2 }, { config, purse: 9, playerLife: 5 }), { board: 2, cell: 2 }).playerLife).toBe(1);
  });
});
