import { describe, expect, it } from 'vitest';
import { applyMove, legalMoves, type GameState, type Player } from '@ttt/shared/domain';
import { BudgetExceeded, attackerWins, minimalWin, newBudget, winningMoves } from '@ttt/shared/puzzles';
import { randomGame } from '../notation/support';

/** Minimax de força bruta, sem ordem nem poda: o oráculo do teste. */
function bruteAttack(s: GameState, k: number): boolean {
  if (k <= 0 || s.status !== 'in_progress') return false;
  const me = s.player;
  return legalMoves(s).some((m) => {
    const n = applyMove(s, m);
    if (n.winner === me) return true;
    return n.status === 'in_progress' && k > 1 && bruteDefend(n, me, k - 1);
  });
}

function bruteDefend(s: GameState, attacker: Player, k: number): boolean {
  return legalMoves(s).every((m) => {
    const n = applyMove(s, m);
    if (n.status !== 'in_progress') return n.winner === attacker;
    return bruteAttack(n, k);
  });
}

/** Posições do fim de partidas aleatórias (curtas o bastante para a força bruta). */
function endgamePositions(): GameState[] {
  const out: GameState[] = [];
  for (let seed = 1; seed <= 60; seed++) {
    const { states } = randomGame(seed);
    out.push(...states.slice(-7, -1).filter((s) => s.status === 'in_progress'));
  }
  return out;
}

describe('solver exato de vitória forçada (SPEC-010 I1)', () => {
  const positions = endgamePositions();

  it('concorda com o minimax de força bruta em k = 1 e 2', () => {
    let wins = 0;
    for (const s of positions) {
      for (const k of [1, 2]) {
        const expected = bruteAttack(s, k);
        expect(attackerWins(s, k, newBudget(1_000_000))).toBe(expected);
        if (expected) wins += 1;
      }
    }
    expect(wins).toBeGreaterThan(20); // a amostra tem vitórias e não-vitórias
    expect(wins).toBeLessThan(positions.length * 2);
  });

  it('vence em k ⇒ vence em k + 1; minimalWin é o menor k', () => {
    for (const s of positions.slice(0, 120)) {
      const k = minimalWin(s, 3, newBudget(2_000_000));
      if (k === null) continue;
      expect(attackerWins(s, k + 1, newBudget(2_000_000))).toBe(true);
      if (k > 1) expect(attackerWins(s, k - 1, newBudget(2_000_000))).toBe(false);
    }
  });

  it('winningMoves lista exatamente os lances que vencem', () => {
    for (const s of positions.slice(0, 80)) {
      const wins = winningMoves(s, 1, newBudget(1_000_000));
      const brute = legalMoves(s).filter((m) => applyMove(s, m).winner === s.player);
      expect(new Set(wins.map((m) => `${m.board}${m.cell}`))).toEqual(new Set(brute.map((m) => `${m.board}${m.cell}`)));
    }
  });
});

describe('orçamento do solver (SPEC-010 I2)', () => {
  it('estourou ⇒ BudgetExceeded, nunca um palpite', () => {
    const s = randomGame(3).states[30] as GameState;
    expect(() => attackerWins(s, 4, newBudget(5))).toThrow(BudgetExceeded);
  });

  it('determinístico: mesma entrada, mesma contagem de nós', () => {
    const s = randomGame(8).states.at(-6) as GameState;
    const a = newBudget(1_000_000);
    const b = newBudget(1_000_000);
    expect(attackerWins(s, 3, a)).toBe(attackerWins(s, 3, b));
    expect(a.nodes).toBe(b.nodes);
  });
});

describe('tabela de transposição no solver (SPEC-011 I3)', () => {
  it('mesmas respostas com e sem tabela; com tabela gasta menos nós', () => {
    let off = 0;
    let full = 0;
    for (const s of endgamePositions().slice(0, 100)) {
      const a = newBudget(5_000_000, 0);
      const b = newBudget(5_000_000);
      expect(minimalWin(s, 3, b)).toBe(minimalWin(s, 3, a));
      expect(winningMoves(s, 2, b)).toEqual(winningMoves(s, 2, a));
      off += a.nodes;
      full += b.nodes;
    }
    expect(full).toBeLessThan(off);
  });
});
