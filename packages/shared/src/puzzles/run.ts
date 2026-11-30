/**
 * Partida do puzzle (SPEC-010 §4 · ADR-012 §4): o jogo julga pela PROVA, não pela
 * linha gravada — qualquer lance que mantém a vitória forçada vale; o oponente
 * responde com a defesa que mais resiste (determinística).
 */

import type { MatchRecord, Puzzle, PuzzleRunState } from '../contracts';
import { applyMove, isLegalMove, type GameState, type Move } from '../domain';
import { endingOf, parseDan, parseFen } from '../notation';
import { BudgetExceeded, minimalWin, moveWins, newBudget, orderedMoves, winningMoves, type SolverBudget } from './solver';

export const PUZZLE_RUN_CONFIG = {
  /** Teto por jogada na thread principal; o pior puzzle medido usa ~24 mil nós. */
  maxNodes: 200_000,
} as const;

const sameMove = (a: Move | undefined, b: Move): boolean => a !== undefined && a.board === b.board && a.cell === b.cell;

/** Defesa que mais resiste: maior vitória mínima restante do atacante; empate ⇒ 1ª da ordem canônica. */
export function bestDefense(state: GameState, kLeft: number, budget: SolverBudget): Move {
  let best: Move | null = null;
  let bestK = -1;
  for (const move of orderedMoves(state)) {
    const next = applyMove(state, move);
    const k = next.status !== 'in_progress' ? 0 : (minimalWin(next, kLeft, budget) ?? Number.POSITIVE_INFINITY);
    if (k > bestK) {
      best = move;
      bestK = k;
    }
  }
  if (best === null) throw new RangeError('defesa sem lances legais');
  return best;
}

/** Linha principal: lance vencedor canônico, defesa que mais resiste, … até vencer. */
export function mainLine(start: GameState, k: number, budget: SolverBudget): Move[] {
  const line: Move[] = [];
  let state = start;
  for (let left = k; left > 0; left--) {
    const win = winningMoves(state, left, budget)[0];
    if (win === undefined) throw new RangeError('posição sem vitória forçada');
    line.push(win);
    state = applyMove(state, win);
    if (state.status !== 'in_progress') return line;
    const defense = bestDefense(state, left - 1, budget);
    line.push(defense);
    state = applyMove(state, defense);
    if (state.status !== 'in_progress') return line;
  }
  return line;
}

export function lineOf(puzzle: Puzzle): Move[] {
  return puzzle.line.split(' ').map((dan) => {
    const move = parseDan(dan);
    if (move === null) throw new RangeError(`linha inválida no puzzle ${puzzle.id}: ${dan}`);
    return move;
  });
}

export function startRun(puzzle: Puzzle): PuzzleRunState {
  const parsed = parseFen(puzzle.fen);
  if (!parsed.ok) throw new RangeError(`FEN inválida no puzzle ${puzzle.id}: ${parsed.error.detail}`);
  const state = parsed.value;
  return { puzzle, state, attacker: state.player, movesLeft: puzzle.winIn, status: 'playing', played: [], lastMove: null };
}

/** Prova com orçamento; se estourar, só o lance da linha gravada vale (ADR-012 §4). */
function keepsWin(run: PuzzleRunState, move: Move, maxNodes: number): boolean {
  try {
    return moveWins(run.state, move, run.movesLeft, newBudget(maxNodes));
  } catch (cause) {
    if (!(cause instanceof BudgetExceeded)) throw cause;
    return sameMove(lineOf(run.puzzle)[run.played.length], move);
  }
}

function defenseFor(run: PuzzleRunState, state: GameState, kLeft: number, played: number, maxNodes: number): Move {
  try {
    return bestDefense(state, kLeft, newBudget(maxNodes));
  } catch (cause) {
    if (!(cause instanceof BudgetExceeded)) throw cause;
    const scripted = lineOf(run.puzzle)[played];
    return scripted !== undefined && isLegalMove(state, scripted) ? scripted : (orderedMoves(state)[0] as Move);
  }
}

/**
 * Lance do jogador + resposta do oponente. Lance ilegal ou fora de jogo: nada muda.
 * `maxNodes` é injetável para testar o caminho de orçamento esgotado.
 */
export function playRun(run: PuzzleRunState, move: Move, maxNodes: number = PUZZLE_RUN_CONFIG.maxNodes): PuzzleRunState {
  if (run.status !== 'playing' || !isLegalMove(run.state, move)) return run;
  const ok = keepsWin(run, move, maxNodes);
  const afterMine = applyMove(run.state, move);
  const played = [...run.played, move];
  if (!ok) return { ...run, state: afterMine, played, lastMove: move, status: 'failed' };
  if (afterMine.winner === run.attacker) return { ...run, state: afterMine, played, lastMove: move, movesLeft: run.movesLeft - 1, status: 'solved' };
  const defense = defenseFor(run, afterMine, run.movesLeft - 1, played.length, maxNodes);
  const afterDefense = applyMove(afterMine, defense);
  const status = afterDefense.winner === run.attacker ? 'solved' : 'playing';
  return { ...run, state: afterDefense, played: [...played, defense], lastMove: defense, movesLeft: run.movesLeft - 1, status };
}

/** Solução como registro de replay a partir da FEN (SPEC-009). */
export function solutionRecord(puzzle: Puzzle, labels: { readonly x: string; readonly o: string }): MatchRecord {
  const start = startRun(puzzle).state;
  const moves = lineOf(puzzle);
  const final = moves.reduce((s, m) => applyMove(s, m), start);
  return { startFen: puzzle.fen, moves, ending: endingOf(final), meta: { kind: 'puzzle', date: null, timeControl: null, ...labels } };
}
