import { describe, expect, it } from 'vitest';
import { ENEMY_IDS } from '@ttt/shared/contracts';
import { CAMPAIGN, FIRST_ENEMIES, runEngine as engine } from '@ttt/shared/run';

const path = (seed: number, setup: Parameters<typeof engine.start>[1] = {}) => engine.start(seed, setup).path;
const seeds = Array.from({ length: 400 }, (_, i) => i);

describe('SPEC-019 I5: caminho sorteado', () => {
  it('sem nenhum par aberto, é o caminho original', () => {
    for (const seed of seeds) expect(path(seed)).toEqual(FIRST_ENEMIES);
  });

  it('com todos abertos: igual para a mesma semente, 16 caminhos e chance parecida', () => {
    const paths = seeds.map((s) => path(s, { enemyPool: ENEMY_IDS }));
    expect(seeds.map((s) => path(s, { enemyPool: ENEMY_IDS }))).toEqual(paths);
    expect(new Set(paths.map((p) => p.join())).size).toBe(16);
    paths.forEach((p) => p.forEach((id, i) => expect(CAMPAIGN[i]).toContain(id)));
    for (const [first] of CAMPAIGN.slice(1)) {
      const share = paths.filter((p) => p.includes(first)).length / paths.length;
      expect(share).toBeGreaterThan(0.4);
      expect(share).toBeLessThan(0.6);
    }
  });

  it('só entra quem está aberto, e abrir um não muda as outras lutas', () => {
    for (const seed of seeds) {
      const some = path(seed, { enemyPool: [...FIRST_ENEMIES, 'traca'] });
      expect(some.slice(2)).toEqual(FIRST_ENEMIES.slice(2));
      expect(some[1]).toBe(path(seed, { enemyPool: ENEMY_IDS })[1]);
    }
  });

  it('o recém-aberto vem com certeza', () => {
    for (const seed of seeds) expect(path(seed, { enemyPool: ENEMY_IDS, fresh: ['autor'] })[4]).toBe('autor');
  });

  it('a run enfrenta quem o caminho diz', () => {
    const run = engine.start(3, { enemyPool: ENEMY_IDS, fresh: ENEMY_IDS });
    expect([1, 2, 3, 4, 5].map((fight) => engine.enemy({ ...run, fight }))).toEqual(['aprendiz', 'traca', 'carteiro', 'professora', 'autor']);
  });

  it('tinta Roxa adianta os golpes; na Professora, repetir corta mais', () => {
    const at = (ink: 1 | 4, fight: number) => engine.battleConfig({ ...engine.start(3, { ink, enemyPool: ENEMY_IDS, fresh: ENEMY_IDS }), fight });
    expect([at(1, 2), at(4, 2), at(1, 5), at(4, 5)].map((c) => c.phases.map((p) => p.strikeEvery))).toEqual([[4, 4, 4], [3, 3, 3], [5, 4, 4], [4, 3, 3]]);
    expect([at(1, 3), at(1, 4), at(4, 4)].map((c) => c.repeatDivisor)).toEqual([1, 2, 3]);
  });
});
