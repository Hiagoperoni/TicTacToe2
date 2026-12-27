import { describe, expect, it } from 'vitest';
import { VERSUS_CONFIG, isStrong, versusEngine } from '@ttt/shared/versus';

const SEEDS = Array.from({ length: 500 }, (_, i) => i * 7 + 1);
const ROUNDS = [0, 1, 2] as const;

describe('oferta (SPEC-032 §2.1)', () => {
  it('R3: quatro cartas diferentes, no máximo uma forte, e forte não volta', () => {
    for (const seed of SEEDS) {
      const offers = ROUNDS.map((r) => versusEngine.offerOf(seed, r));
      for (const cards of offers) {
        expect(new Set(cards).size).toBe(4);
        expect(cards.filter(isStrong).length).toBeLessThanOrEqual(1);
      }
      const strong = offers.flat().filter(isStrong);
      expect(new Set(strong).size).toBe(strong.length);
    }
  });

  it('R2: a mesma semente dá as mesmas cartas; sementes variam', () => {
    expect(versusEngine.offerOf(9, 1)).toEqual(versusEngine.offerOf(9, 1));
    expect(new Set(SEEDS.map((s) => versusEngine.offerOf(s, 0).join())).size).toBeGreaterThan(200);
  });

  it('todo poder sai em alguma oferta', () => {
    expect(new Set(SEEDS.flatMap((s) => ROUNDS.flatMap((r) => versusEngine.offerOf(s, r)))).size).toBe(VERSUS_CONFIG.pool.length);
  });
});

describe('ofertas da mesma partida (SPEC-036 §6)', () => {
  it('a segunda não repete carta comum da primeira', () => {
    for (const seed of SEEDS) {
      const [a, b] = [versusEngine.offerOf(seed, 0), versusEngine.offerOf(seed, 1)];
      const common = VERSUS_CONFIG.pool.filter((id) => !isStrong(id));
      const again = b.filter((id) => !isStrong(id) && a.includes(id)).length;
      const left = common.length - a.filter((id) => !isStrong(id)).length;
      expect(again).toBeLessThanOrEqual(Math.max(0, VERSUS_CONFIG.cards - left));
    }
  });
});
