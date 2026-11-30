import { describe, expect, it } from 'vitest';
import { PUZZLE_LEVELS } from '@ttt/shared/contracts';
import { applyMove } from '@ttt/shared/domain';
import { parseFen, toDan } from '@ttt/shared/notation';
import { PUZZLE_PACK, lineOf, minimalWin, newBudget, puzzlesOfLevel, winningMoves } from '@ttt/shared/puzzles';

const PROOF_NODES = 2_000_000;

describe('pacote de puzzles provado no CI (SPEC-010 I3)', () => {
  it('cada puzzle: FEN válida, k mínimo = winIn, lance inicial único = 1º da linha, linha vencedora', () => {
    for (const p of PUZZLE_PACK) {
      const fen = parseFen(p.fen);
      expect(fen.ok, p.id).toBe(true);
      if (!fen.ok) continue;
      const start = fen.value;
      const budget = newBudget(PROOF_NODES);
      expect(minimalWin(start, 4, budget), p.id).toBe(p.winIn);
      const wins = winningMoves(start, p.winIn, budget);
      const line = lineOf(p);
      expect(wins.map(toDan), p.id).toEqual([toDan(line[0] ?? { board: -1, cell: -1 })]);
      // 2k−1 jogadas; ou 2k−2 quando toda defesa do último turno trava o tabuleiro a favor do atacante.
      expect([2 * p.winIn - 1, 2 * p.winIn - 2], p.id).toContain(line.length);
      const final = line.reduce((s, m) => applyMove(s, m), start); // lança se algum lance for ilegal
      expect(final.winner, p.id).toBe(start.player);
    }
  });

  it('ids e posições únicos', () => {
    expect(new Set(PUZZLE_PACK.map((p) => p.id)).size).toBe(PUZZLE_PACK.length);
    expect(new Set(PUZZLE_PACK.map((p) => p.fen)).size).toBe(PUZZLE_PACK.length);
  });
});

describe('volume do pacote (SPEC-010 I4)', () => {
  it.each(PUZZLE_LEVELS)('nível %i tem ao menos 40 puzzles', (level) => {
    expect(puzzlesOfLevel(PUZZLE_PACK, level).length).toBeGreaterThanOrEqual(40);
  });
});
