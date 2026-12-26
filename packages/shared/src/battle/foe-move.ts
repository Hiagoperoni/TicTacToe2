/**
 * O que o inimigo faz com o lance da IA. Ela joga pelo tabuleiro grande e não sabe que fechar um
 * quadrante tira vida da Dona Ana: sozinha, deixava passar trinca pronta até na última ilha.
 */

import type { BattleState } from '../contracts/battle';
import type { Difficulty } from '../ai/difficulty';
import { createRng } from '../ai/rng';
import { applyMove, hasImmediateWin, hasLine, legalMoves, occupiedMask, type GameState, type Move } from '../domain';

const GRIP_STRIDE = 15_485_863;

/** Como ele pensa agora: na segunda página, já joga como no tabuleiro seguinte. */
export function thinkingOf({ config: { phases }, boardNumber, turned }: BattleState): Difficulty {
  return phases[Math.min(phases.length, boardNumber + (turned ? 1 : 0)) - 1]!.difficulty;
}

/** O pior primeiro lugar para mandar o jogador: solto, ou onde ele fecha na hora. */
function gives({ x, activeBoard, status, ...rest }: GameState): number {
  if (status !== 'in_progress') return 0;
  if (activeBoard === null) return 2;
  return hasImmediateWin(x[activeBoard]!, occupiedMask({ x, activeBoard, status, ...rest }, activeBoard)) ? 1 : 0;
}

/** Fecha o que está pronto, com a chance de `config.grip`; entre dois fechamentos, o que menos entrega. */
export function foeMove(b: BattleState, thought: Move, seed: number): Move {
  const closes = legalMoves(b.game).map((move) => ({ move, after: applyMove(b.game, move) })).filter(({ after }) => after.macroO !== b.game.macroO);
  if (closes.length === 0 || closes.some(({ move }) => move.board === thought.board && move.cell === thought.cell)) return thought;
  if (createRng(seed + b.game.moveCount * GRIP_STRIDE).next() >= b.config.grip) return thought;
  const rank = ({ after }: { readonly after: GameState }): number => (hasLine(after.macroO) ? -1 : gives(after));
  return closes.reduce((best, now) => (rank(now) < rank(best) ? now : best)).move;
}
