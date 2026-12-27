import { describe, expect, it } from 'vitest';
import type { TechniqueId, VersusState } from '@ttt/shared/contracts';
import type { Difficulty } from '@ttt/shared/ai/difficulty';
import { VERSUS_SKILLS, createVersusAi, planTurn } from '@ttt/shared/versus/ai';
import { legalUses, versusEngine as engine } from '@ttt/shared/versus';
import { position } from './helpers';

const FIXED = { iterations: 60, timeBudgetMs: 0 };
const X = 'xxx......';
/** Dois quadrantes do X em linha; falta o 2, que o poder fecha ou traz. */
const WINS: Readonly<Partial<Record<TechniqueId, VersusState>>> = {
  swap: position({ 0: X, 1: X, 5: X }, ['swap']),
  carousel: position({ 0: X, 1: X, 3: X }, ['carousel']),
  rotate: position({ 0: X, 1: X, 2: 'xx.x...o.' }, ['rotate']),
  gravity: position({ 0: X, 1: X, 2: '..x...xx.' }, ['gravity']),
};

describe('IA com poderes (SPEC-032 §3)', () => {
  it.each(Object.entries(WINS))('I1: usa %s quando ele vence na hora', (_, state) => {
    expect(legalUses(state).some((u) => engine.preview(state, u)!.winner === 1)).toBe(true);
    for (const level of ['competitivo', 'mestre'] as const) {
      const actions = createVersusAi().turn(state, level, 5, FIXED);
      expect(actions).toHaveLength(1);
      expect(engine.apply(state, actions[0]!).game.winner).toBe(1);
    }
    const casual = planTurn(state, { ...VERSUS_SKILLS.casual, looks: 1 }, 5, () => null);
    expect(engine.apply(state, casual[0]!).game.winner).toBe(1);
  });

  it('I4: mesma semente e mesmo orçamento dão o mesmo turno', () => {
    const state = position({ 0: 'xx.o.....', 4: 'oo.x.....', 8: X }, ['rotate', 'tear', 'swap'], 1, 4);
    expect(createVersusAi().turn(state, 'mestre', 8, FIXED)).toEqual(createVersusAi().turn(state, 'mestre', 8, FIXED));
  });

  it.each(['iniciante', 'casual', 'competitivo', 'mestre'] as readonly Difficulty[])('%s joga partidas inteiras sem ação ilegal, e usa poderes', (level) => {
    const games = 200;
    const quick = { screen: 4, confirm: 8, finalists: 1, margin: 0.18 };
    let used = 0;
    for (let seed = 1; seed <= games; seed++) {
      const ai = createVersusAi(quick);
      let s = engine.start(seed);
      while (s.game.status === 'in_progress') for (const a of ai.turn(s, level, seed, { iterations: 6, timeBudgetMs: 0 })) {
        if (a.kind === 'use') used++;
        s = engine.apply(s, a);
      }
    }
    expect(used).toBeGreaterThan(games);
  }, 90_000);
});
