/**
 * Custo do solver no pacote (SPEC-011 I3): nós por jogada de `playRun` ao longo da
 * linha e da validação completa (k mínimo + lances vencedores), por puzzle.
 * Compara sem tabela de transposição e com o tamanho padrão (ADR-013 §3).
 * Uso: npx tsx packages/shared/scripts/solver-cost.ts [bits...]
 */
import { applyMove } from '../src/domain';
import { PUZZLE_PACK, lineOf, minimalWin, moveWins, newBudget, startRun, winningMoves } from '../src/puzzles';
import { bestDefense } from '../src/puzzles/run';
import { SOLVER_CONFIG } from '../src/puzzles/solver';

function measure(bits: number): string {
  let worstMove = 0;
  let worstProof = 0;
  let total = 0;
  const t0 = performance.now();
  for (const p of PUZZLE_PACK) {
    const start = startRun(p).state;
    const proof = newBudget(1e9, bits);
    minimalWin(start, 4, proof);
    winningMoves(start, p.winIn, proof);
    worstProof = Math.max(worstProof, proof.nodes);
    total += proof.nodes;
    let state = start;
    let left = p.winIn;
    const line = lineOf(p);
    for (let i = 0; i < line.length; i += 2) {
      const b = newBudget(1e9, bits);
      moveWins(state, line[i]!, left, b);
      state = applyMove(state, line[i]!);
      if (state.status === 'in_progress') bestDefense(state, left - 1, b);
      worstMove = Math.max(worstMove, b.nodes);
      total += b.nodes;
      if (line[i + 1]) state = applyMove(state, line[i + 1]!);
      left--;
    }
  }
  return `tabela=${bits === 0 ? 'sem' : `2^${bits}`} · pior jogada=${worstMove} nós · pior prova=${worstProof} nós · total=${total} · ${(performance.now() - t0).toFixed(0)} ms`;
}

const sizes = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [0, SOLVER_CONFIG.tableBits];
for (const bits of sizes) console.log(measure(bits));
