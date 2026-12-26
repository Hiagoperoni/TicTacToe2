import { describe, expect, it } from 'vitest';
import { applyMove, createInitialState, isLegalMove, legalMoves, type GameState } from '@ttt/shared/domain';
import { createMctsBrain, effectiveIterations } from '../src/bot/brain';
import { GHOST_BOT_CONFIG, GHOST_BOT_ITERATION_CAP } from '../src/bot/config';
import { complexity, moveSeed, thinkMs } from '../src/bot/think';

/** Posição com jogada restrita (1 quadrante ativo). */
function restricted(): GameState {
  return applyMove(createInitialState(), { board: 4, cell: 0 });
}

describe('Ghost Bot — configuração (SPEC-008 invariante 6)', () => {
  it('cabe no plano Free: iterações ≤ teto e rollout leve', () => {
    expect(GHOST_BOT_CONFIG.iterations).toBeLessThanOrEqual(GHOST_BOT_ITERATION_CAP);
    expect(GHOST_BOT_CONFIG.rollout).toBe('light');
    expect(GHOST_BOT_CONFIG.minThinkMs).toBeLessThanOrEqual(GHOST_BOT_CONFIG.maxThinkMs);
  });
});

describe('Ghost Bot — tempo de reflexão (SPEC-008 invariantes 4 e 7)', () => {
  it('10⁴ amostras ficam em [min, teto] e nunca passam da fração do relógio', () => {
    const state = createInitialState();
    for (let i = 0; i < 10_000; i += 1) {
      const remaining = 1_000 + ((i * 7_919) % 300_000);
      const t = thinkMs(state, remaining, moveSeed(i + 1, i));
      const cap = Math.min(GHOST_BOT_CONFIG.maxThinkMs, Math.floor(remaining * GHOST_BOT_CONFIG.maxClockFraction));
      expect(t).toBeLessThanOrEqual(cap);
      expect(t).toBeGreaterThanOrEqual(Math.min(GHOST_BOT_CONFIG.minThinkMs, cap));
    }
  });

  it('relógio quase zerado ⇒ joga quase na hora (nunca perde por reflexão)', () => {
    expect(thinkMs(createInitialState(), 900, 5)).toBeLessThanOrEqual(90);
    expect(thinkMs(createInitialState(), 0, 5)).toBe(0);
  });

  it('posição livre pensa mais que restrita, em média', () => {
    expect(complexity(createInitialState())).toBe(1);
    expect(complexity(restricted())).toBeLessThan(0.5);
    const avg = (s: GameState) => {
      let sum = 0;
      for (let i = 1; i <= 500; i += 1) sum += thinkMs(s, 300_000, moveSeed(i, 0));
      return sum / 500;
    };
    expect(avg(createInitialState())).toBeGreaterThan(avg(restricted()) + 1_000);
  });

  it('mesma semente ⇒ mesmo tempo; sequência diferente ⇒ semente diferente', () => {
    expect(thinkMs(restricted(), 60_000, 42)).toBe(thinkMs(restricted(), 60_000, 42));
    expect(moveSeed(42, 1)).not.toBe(moveSeed(42, 2));
    expect(moveSeed(0, 0)).toBeGreaterThan(0);
  });
});

describe('Ghost Bot — cérebro', () => {
  it('jogada legal e determinística pela semente', () => {
    const brain = createMctsBrain();
    const state = restricted();
    const move = brain(state, 99);
    expect(isLegalMove(state, move)).toBe(true);
    expect(brain(state, 99)).toEqual(move);
  });

  it('teto de iterações vale mesmo com config acima dele', () => {
    expect(effectiveIterations({ iterations: 10_000 })).toBe(GHOST_BOT_ITERATION_CAP);
    expect(effectiveIterations({ iterations: 0 })).toBe(1);
    expect(effectiveIterations(GHOST_BOT_CONFIG)).toBe(GHOST_BOT_CONFIG.iterations);
    const state = createInitialState();
    expect(legalMoves(state)).toContainEqual(createMctsBrain()(state, 3));
  });
});
