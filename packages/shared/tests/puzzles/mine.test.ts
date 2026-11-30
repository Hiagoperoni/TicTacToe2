import { describe, expect, it } from 'vitest';
import { MINE_CONFIG, candidateOf, minePuzzles, selfPlay } from '../../src/puzzles/mine';

const SMALL = { ...MINE_CONFIG, games: 2, perLevel: 5 };

describe('mineração determinística (SPEC-010 I4)', () => {
  it('mesmas sementes ⇒ mesmos puzzles, com ids por nível', () => {
    const a = minePuzzles(SMALL);
    const b = minePuzzles(SMALL);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(0);
    for (const p of a) expect(p.id).toMatch(new RegExp(`^p${p.winIn}\\d{3}$`));
  });

  it('posição sem vitória forçada ou terminal não vira puzzle', () => {
    const states = selfPlay(MINE_CONFIG.seedBase, MINE_CONFIG.iterations);
    expect(candidateOf(states[0]!, 4, 100_000)).toBeNull(); // abertura: ninguém força nada
    expect(candidateOf(states.at(-1)!, 4, 100_000)).toBeNull(); // terminal
  });

  it('orçamento estourado descarta a posição em vez de arriscar', () => {
    const states = selfPlay(MINE_CONFIG.seedBase, MINE_CONFIG.iterations);
    const late = states.at(-4)!;
    expect(candidateOf(late, 4, 1)).toBeNull();
  });
});
