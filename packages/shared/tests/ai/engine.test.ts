import { describe, expect, it } from 'vitest';
import { applyMove, createInitialState } from '../../src/domain';
import { createAiEngine } from '../../src/ai/engine';
import { DIFFICULTY_PRESETS } from '../../src/ai/difficulty';

const FIXED = { timeBudgetMs: 0, iterations: 400 } as const;

/** IA joga, adversário responde com o lance mais visitado na árvore da IA, IA joga de novo. */
function twoTurns(difficulty: 'casual' | 'mestre', reset = false): number {
  const engine = createAiEngine();
  const start = createInitialState();
  const first = engine.think(start, difficulty, 1, FIXED);
  const afterAi = applyMove(start, first.move!);
  const reply = engine.think(afterAi, difficulty, 2, FIXED).move!; // o "adversário" usa o mesmo motor
  if (reset) engine.reset();
  return engine.think(applyMove(afterAi, reply), difficulty, 3, FIXED).reusedVisits;
}

describe('motor com memória entre turnos (SPEC-011 I5)', () => {
  it('só Competitivo e Mestre reaproveitam', () => {
    expect(Object.entries(DIFFICULTY_PRESETS).filter(([, p]) => p.reuseTree).map(([d]) => d)).toEqual(['competitivo', 'mestre']);
    expect(twoTurns('mestre')).toBeGreaterThan(0);
    expect(twoTurns('casual')).toBe(0);
  });

  it('reset esquece; trocar de nível também', () => {
    expect(twoTurns('mestre', true)).toBe(0);
    const engine = createAiEngine();
    const s = createInitialState();
    engine.think(s, 'mestre', 1, FIXED);
    expect(engine.think(s, 'competitivo', 1, FIXED).reusedVisits).toBe(0);
    expect(engine.think(s, 'competitivo', 1, FIXED).reusedVisits).toBeGreaterThan(0);
  });
});
