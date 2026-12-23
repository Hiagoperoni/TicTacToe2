import { describe, expect, it } from 'vitest';
import { ENEMY_IDS } from '@ttt/shared/contracts';
import { enemyAt, runEngine as engine } from '@ttt/shared/run';
import { ended } from './helpers';

const page = (n: number, seed = 1) => ({ ...engine.start(seed), fight: 5 + n });
const champion = () => {
  const run = { ...engine.start(1), fight: 5, gold: 10 };
  return engine.settle(run, ended(run));
};

describe('SPEC-018 I5: páginas em branco', () => {
  it('a 5ª vitória paga e para na escolha: encerrar ou ir à loja e seguir', () => {
    const run = champion();
    expect(run).toMatchObject({ stage: 'turn', offers: [], lastIncome: { interest: 2, prize: 8, flawless: 2 }, gold: 22 });
    expect(engine.finish(run).stage).toBe('won');
    const shop = engine.turnPage(run);
    expect([shop.stage, shop.offers.length, engine.leaveShop(shop).fight]).toEqual(['shop', 5, 6]);
    for (const act of [engine.finish, engine.turnPage]) expect(() => act(shop)).toThrow(RangeError);
  });

  it('vida cresce 35% por página; a tinta soma', () => {
    expect([1, 2, 3].map((n) => engine.battleConfig(page(n)).bossLife)).toEqual([810, 1094, 1476]);
    expect(engine.battleConfig({ ...page(1), ink: 2 }).bossLife).toBe(1013);
  });

  it('mesma semente, mesma sequência; nunca o Aprendiz nem o mesmo duas vezes seguidas', () => {
    const all = new Set<string>();
    for (let seed = 1; seed <= 50; seed++) {
      const seq = Array.from({ length: 12 }, (_, i) => enemyAt(engine.start(seed), 5 + i));
      expect(seq).toEqual(Array.from({ length: 12 }, (_, i) => enemyAt(engine.start(seed), 5 + i)));
      seq.forEach((id, i) => expect(id).not.toBe(seq[i - 1]));
      seq.forEach((id) => all.add(id));
    }
    expect(all).toEqual(new Set(['moinho', 'agiota', 'apressado', 'espelho']));
    const open = Array.from({ length: 50 }, (_, seed) => enemyAt(engine.start(seed, { enemyPool: ENEMY_IDS }), 7));
    expect(new Set(open)).toEqual(new Set(ENEMY_IDS.slice(1)));
  });

  it('a cada 3 páginas o golpe chega 1 turno antes, nunca em menos de 2', () => {
    const every = (n: number, seed: number) => engine.battleConfig(page(n, seed)).phases[0]!.strikeEvery;
    const seeds = Array.from({ length: 200 }, (_, s) => s);
    const find = (n: number) => seeds.find((s) => enemyAt(engine.start(s), 5 + n) === 'moinho')!;
    expect([2, 3, 5, 6, 30].map((n) => every(n, find(n)))).toEqual([4, 3, 3, 2, 2]);
  });
});
