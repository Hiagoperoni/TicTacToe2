/**
 * Replay puro (SPEC-009 §4.1): `MatchRecord` ⇒ quadros imutáveis, um por lance,
 * validando cada jogada pelas regras e reconciliando o fim declarado.
 */

import { WIN_TABLE, applyMove, createInitialState, isLegalMove, type GameState, type Move, type Player } from '../domain';
import type { MatchEnding, MatchRecord } from '../contracts/match-record';
import type { Timed } from '../contracts/battle';
import type { VersusAction } from '../contracts/versus';
import { NOTATION_LIMITS, RULE_TERMINATIONS } from './config';
import { toDan } from './dan';
import { parseFen } from './fen';
import { fail, ok, type Parsed } from './result';

export interface ReplayFrame {
  /** 0 = posição de partida. */
  readonly ply: number;
  readonly state: GameState;
  /** Lance que levou a este quadro (`null` no quadro 0). */
  readonly move: Move | null;
  readonly dan: string | null;
  readonly player: Player | null;
  /** Quadrante conquistado por este lance. */
  readonly capturedBoard: number | null;
  /** Partida com poderes (SPEC-032 P1): o que levou a este quadro. */
  readonly action?: VersusAction;
  /** Quadrantes trancados neste quadro, com os lances que faltam. */
  readonly seals?: readonly Timed[];
}

export interface Replay {
  /** `frames.length = moves.length + 1`. */
  readonly frames: readonly ReplayFrame[];
  readonly ending: MatchEnding | null;
}

/** Fim deduzido só pelas regras; `null` com a partida em curso. */
export function endingOf(state: GameState): MatchEnding | null {
  if (state.status === 'in_progress') return null;
  if (state.status === 'draw') return { winner: null, termination: 'draw' };
  const winner: Player = state.status === 'wonX' ? 1 : 2;
  const macro = winner === 1 ? state.macroX : state.macroO;
  return { winner, termination: WIN_TABLE[macro] === 1 ? 'line' : 'deadlock' };
}

/**
 * Fim final do registro. Posição terminal: o vencedor declarado tem de bater e o
 * término vem das regras (o servidor diz `WIN` também no desempate). Posição em
 * curso: só términos externos (tempo, desistência, W.O.) são aceitos.
 */
export function reconcileEnding(final: GameState, declared: MatchEnding | null): Parsed<MatchEnding | null> {
  const rules = endingOf(final);
  if (rules !== null) {
    if (declared !== null && (declared.winner !== rules.winner || !RULE_TERMINATIONS.includes(declared.termination))) {
      return fail('RESULT_MISMATCH', 'resultado declarado contradiz a posição final');
    }
    return ok(rules);
  }
  if (declared !== null && (RULE_TERMINATIONS.includes(declared.termination) || declared.winner === null)) {
    return fail('RESULT_MISMATCH', 'partida em curso não termina por linha, desempate ou empate');
  }
  return ok(declared);
}

export function startOf(record: Pick<MatchRecord, 'startFen'>): Parsed<GameState> {
  return record.startFen === null ? ok(createInitialState()) : parseFen(record.startFen);
}

function capturedBoard(prev: GameState, next: GameState, board: number): number | null {
  const bit = 1 << board;
  return ((prev.macroX | prev.macroO) & bit) === 0 && ((next.macroX | next.macroO) & bit) !== 0 ? board : null;
}

export function buildReplay(record: MatchRecord): Parsed<Replay> {
  if (record.moves.length > NOTATION_LIMITS.maxMoves) return fail('TOO_LONG', 'mais de 81 lances');
  const start = startOf(record);
  if (!start.ok) return start;
  const frames: ReplayFrame[] = [{ ply: 0, state: start.value, move: null, dan: null, player: null, capturedBoard: null }];
  let state = start.value;
  for (const [i, move] of record.moves.entries()) {
    if (state.status !== 'in_progress') return fail('ILLEGAL_MOVE', `lance ${i + 1} depois do fim da partida`);
    if (!isLegalMove(state, move)) return fail('ILLEGAL_MOVE', `lance ${i + 1} (${toDan(move)}) é ilegal`);
    const next = applyMove(state, move);
    frames.push({ ply: i + 1, state: next, move, dan: toDan(move), player: state.player, capturedBoard: capturedBoard(state, next, move.board) });
    state = next;
  }
  const ending = reconcileEnding(state, record.ending);
  if (!ending.ok) return ending;
  return ok({ frames, ending: ending.value });
}
