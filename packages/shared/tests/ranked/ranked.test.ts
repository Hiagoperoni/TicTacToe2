import { describe, expect, it } from 'vitest';
import { RankedProfileSchema, type RankedProfile } from '@ttt/shared/contracts';
import { createRng } from '@ttt/shared/ai/rng';
import { NEW_PROFILE, RANKED_CONFIG, TOP_RANK, gamesOf, placementLeft, rankInfo, rankOf, rate, rested, settle, shownPoints, stakes } from '@ttt/shared/ranked';

const DAY = 20_000;
/** Perfil firme, já classificado, com estes pontos. */
const at = (points: number, over: Partial<RankedProfile> = {}): RankedProfile => ({ ...NEW_PROFILE, points, deviation: 60, wins: 20, losses: 20, rank: rankOf(points), best: rankOf(points), lastDay: DAY, ...over });
const EVEN = { deviation: 60 };

describe('Glicko-2', () => {
  it('refaz o exemplo publicado por Glickman', () => {
    const r = rate({ points: 1_500, deviation: 200, volatility: 0.06 }, [
      { points: 1_400, deviation: 30, score: 1 },
      { points: 1_550, deviation: 100, score: 0 },
      { points: 1_700, deviation: 300, score: 0 },
    ]);
    expect(r.points).toBeCloseTo(1_464.06, 1);
    expect(r.deviation).toBeCloseTo(151.52, 1);
    expect(r.volatility).toBeCloseTo(0.05999, 4);
  });

  it('primeira vitória vale perto de 160; firme, de 10 a 17', () => {
    expect(settle(NEW_PROFILE, NEW_PROFILE, 'win', DAY).delta).toBeGreaterThan(150);
    let p = at(1_500);
    for (let i = 0; i < 60; i++) p = settle(p, { points: p.points, ...EVEN }, i % 2 === 0 ? 'win' : 'loss', DAY).after;
    const { win, loss } = stakes(p, DAY);
    expect(win).toBeGreaterThanOrEqual(10);
    expect(win).toBeLessThanOrEqual(17);
    expect(loss).toBe(-win);
  });

  it('vencer alguém mais forte vale mais, e perder para ele custa menos', () => {
    const p = at(1_500);
    const [weak, strong] = [1_300, 1_700].map((points) => ({ points, ...EVEN }));
    expect(settle(p, strong!, 'win', DAY).delta).toBeGreaterThan(settle(p, weak!, 'win', DAY).delta);
    expect(settle(p, strong!, 'loss', DAY).delta).toBeGreaterThan(settle(p, weak!, 'loss', DAY).delta);
  });
});

describe('elos', () => {
  it.each([[100, 'paper', 3], [1_099, 'paper', 3], [1_100, 'paper', 2], [1_199, 'paper', 1], [1_200, 'bronze', 3], [1_349, 'bronze', 1], [1_350, 'silver', 3], [1_500, 'gold', 3], [1_550, 'gold', 2], [1_649, 'gold', 1], [1_650, 'platinum', 3], [1_800, 'diamond', 3], [1_949, 'diamond', 1], [1_950, 'last', null], [3_000, 'last', null]] as const)('%i pontos = %s %s', (points, tier, division) => {
    expect(rankInfo(rankOf(points))).toMatchObject({ tier, division });
  });

  it('os degraus encostam um no outro', () => {
    for (let r = 0; r < TOP_RANK; r++) expect(rankInfo(r).next).toBe(rankInfo(r + 1).floor);
  });
});

describe('classificação', () => {
  it('o elo só aparece na quinta partida', () => {
    let p = NEW_PROFILE;
    const moves = Array.from({ length: 5 }, () => {
      const c = settle(p, { points: 1_500, deviation: 100 }, 'win', DAY);
      p = c.after;
      return c.move;
    });
    expect(moves).toEqual(['placing', 'placing', 'placing', 'placing', 'placed']);
    expect(p.rank).toBe(rankOf(shownPoints(p)));
    expect(placementLeft(p)).toBe(0);
  });
});

describe('subir e cair', () => {
  it('cruzar a linha do elo promove na hora e dá três partidas de proteção', () => {
    const c = settle(at(1_645), { points: 1_645, ...EVEN }, 'win', DAY);
    expect(c).toMatchObject({ move: 'tier-up', after: { shield: 3 } });
    expect(rankInfo(c.after.rank!)).toMatchObject({ tier: 'platinum', division: 3 });
  });

  it('cruzar a linha da divisão sobe sem proteção nova', () => {
    expect(settle(at(1_545), { points: 1_545, ...EVEN }, 'win', DAY)).toMatchObject({ move: 'division-up', after: { shield: 0 } });
  });

  it('logo abaixo da linha não cai; 25 pontos abaixo, cai', () => {
    const gold = rankOf(1_500);
    expect(settle(at(1_495, { rank: gold }), { points: 1_495, ...EVEN }, 'loss', DAY).move).toBe('stay');
    const down = settle(at(1_480, { rank: gold }), { points: 1_480, ...EVEN }, 'loss', DAY);
    expect(down.move).toBe('tier-down');
    expect(rankInfo(down.after.rank!)).toMatchObject({ tier: 'silver', division: 1 });
  });

  it('protegido, segura o elo três partidas; na quarta, cai', () => {
    let p = at(1_470, { rank: rankOf(1_500), shield: 3 });
    const moves = Array.from({ length: 4 }, () => {
      const c = settle(p, { points: p.points, ...EVEN }, 'loss', DAY);
      p = c.after;
      return c.move;
    });
    expect(moves).toEqual(['shielded', 'shielded', 'shielded', 'tier-down']);
  });

  it('dentro do elo, a proteção não segura a divisão', () => {
    expect(settle(at(1_530, { rank: rankOf(1_550), shield: 2 }), { points: 1_530, ...EVEN }, 'loss', DAY).move).toBe('division-down');
  });

  it('no Papel III não há para onde cair, e os pontos param em 100', () => {
    const c = settle(at(101, { rank: 0 }), { points: 100, ...EVEN }, 'loss', DAY);
    expect(c).toMatchObject({ move: 'stay', after: { points: 100, rank: 0 } });
  });

  it('parado, não perde ponto nem elo; só fica menos certo', () => {
    const later = rested(at(1_700), DAY + 90);
    expect(later).toMatchObject({ points: 1_700, rank: rankOf(1_700) });
    expect(later.deviation).toBeGreaterThan(150);
    expect(rested(at(1_700), DAY + 9_999).deviation).toBe(RANKED_CONFIG.maxDeviation);
    expect(rested(at(1_700), DAY - 5).deviation).toBe(60); // relógio do aparelho atrasado
  });
});

it('em 20.000 partidas ao acaso: vencer nunca derruba, perder nunca promove, e o perfil é sempre válido', () => {
  const rng = createRng(7);
  let p = NEW_PROFILE;
  for (let i = 0; i < 20_000; i++) {
    if (i % 400 === 0) p = NEW_PROFILE;
    const roll = rng.next();
    const bias = 0.3 + 0.4 * ((Math.floor(i / 100) % 3) / 2);
    const outcome = roll < bias ? 'win' : roll < 0.95 ? 'loss' : 'draw';
    const c = settle(p, { points: p.points + (rng.next() - 0.5) * 400, deviation: 60 + rng.next() * 290 }, outcome, DAY + Math.floor(i / 10));
    RankedProfileSchema.parse(c.after);
    if (outcome === 'win') expect(['tier-down', 'division-down', 'shielded']).not.toContain(c.move);
    if (outcome === 'win') expect(c.delta).toBeGreaterThanOrEqual(0);
    if (outcome === 'loss') expect(['tier-up', 'division-up']).not.toContain(c.move);
    if (c.after.rank !== null) expect(shownPoints(c.after)).toBeGreaterThanOrEqual(rankInfo(c.after.rank).floor - (c.after.shield > 0 || c.move === 'shielded' || c.move === 'stay' ? 4_000 : 25));
    expect(gamesOf(c.after)).toBe(gamesOf(p) + 1);
    p = c.after;
  }
});

describe('contra o bot (SPEC-034 §2.3)', () => {
  const bot = (p: RankedProfile) => ({ points: p.points, ...EVEN, bot: true });

  it('vencer sem parar chega ao fim do Ouro e para ali, com aviso', () => {
    let p = NEW_PROFILE;
    let change = settle(p, bot(p), 'win', DAY);
    for (let i = 0; i < 60; i++) p = (change = settle(p, bot(p), 'win', DAY)).after;
    expect([shownPoints(p), rankInfo(p.rank!).tier, rankInfo(p.rank!).division, change.capped, change.delta]).toEqual([1_649, 'gold', 1, true, 0]);
    // Contra uma pessoa, a próxima vitória já é Platina.
    const human = settle(p, { points: p.points, ...EVEN }, 'win', DAY);
    expect([human.capped, rankInfo(human.after.rank!).tier]).toEqual([false, 'platinum']);
  });

  it('quem já passou não perde por vencer, mas perde por perder', () => {
    const p = at(1_820);
    expect(settle(p, bot(p), 'win', DAY)).toMatchObject({ delta: 0, capped: true, move: 'stay' });
    expect(settle(p, bot(p), 'loss', DAY).delta).toBeLessThan(0);
  });

  it('abaixo do teto, vale igual a qualquer partida', () => {
    const p = at(1_300);
    expect(settle(p, bot(p), 'win', DAY)).toEqual(settle(p, { points: p.points, ...EVEN }, 'win', DAY));
  });
});
