/** Falhas achadas pelos testadores na segunda rodada (SPEC-030 §2.9). */
import { describe, expect, it } from 'vitest';
import { runEngine as engine } from '@ttt/shared/run';
import { placed, shopAt } from './helpers';

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

describe('SPEC-030: o mapa conta a mania do lacaio', () => {
  it('a mania mostrada antes é a que aparece na luta', () => {
    const quirks = new Set<string>();
    for (const seed of SEEDS) {
      for (const stage of [0, 1, 2]) {
        const run = placed(engine.start(seed), { stage, step: 0, branch: null });
        engine.view(run).choices.forEach((choice, i) => {
          if (choice.kind !== 'fight') return;
          expect(choice.quirk).toBe(engine.battleConfig(engine.choose(run, i as 0 | 1)).quirk);
          if (choice.quirk !== null) quirks.add(choice.quirk);
        });
      }
    }
    expect(quirks.size).toBeGreaterThan(3);
  });
});

describe('SPEC-030: trocar as cartas', () => {
  it('com espaço para relíquia, Novidades continua na loja, e a outra banca muda', () => {
    for (const seed of SEEDS) {
      let now = shopAt({}, undefined, seed);
      for (let i = 0; i < 4; i++) {
        const next = engine.reroll(now);
        expect(next.stalls).toContain('novelty');
        expect(next.stalls.some((s) => !now.stalls.includes(s))).toBe(true);
        now = next;
      }
    }
  });
});
