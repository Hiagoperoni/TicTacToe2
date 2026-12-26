/** Falhas achadas pelos testadores na terceira rodada (SPEC-030 §2.9). */
import { describe, expect, it } from 'vitest';
import { taleSeed } from '../../src/story/lines';

const at = (seed: number, stage = 0) => ({ seed, place: { stage, island: 0 as const, trail: [0 as const], branch: null } });

describe('SPEC-030: falas dos borrões', () => {
  it('antes e depois não andam sempre em par', () => {
    const pairs = new Set(Array.from({ length: 200 }, (_, seed) => `${taleSeed(at(seed)) % 5}-${taleSeed(at(seed), 'after') % 5}`));
    expect(pairs.size).toBe(25);
  });

  it('a página em branco não repete a fala da primeira luta', () => {
    expect(taleSeed(at(3)) % 5).not.toBe(taleSeed(at(3, 3)) % 5);
  });
});
