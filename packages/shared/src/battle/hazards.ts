/**
 * O que os poderes deixam no tabuleiro por algumas rodadas (SPEC-030 §2.3–2.5): trancas e
 * quadrantes escondidos. Uma rodada acaba quando a vez volta ao jogador.
 */

import type { BattleState, StrikePlan, Timed } from '../contracts/battle';
import { bitCount, isBoardResolved, isSealed, legalMoveCount, occupiedMask, type GameState } from '../domain';
import { TURNS } from './config';

type Hazards = Pick<BattleState, 'game' | 'seals' | 'blank' | 'shine'>;

/** O mesmo tabuleiro com outras trancas. */
export function reseal(game: GameState, sealed: number): GameState {
  if (sealed === (game.sealed ?? 0)) return game;
  const { sealed: _old, ...rest } = game;
  const { activeBoard } = game;
  return { ...rest, activeBoard: activeBoard !== null && ((sealed >> activeBoard) & 1) === 1 ? null : activeBoard, ...(sealed === 0 ? {} : { sealed }) };
}

const lockedIn = (seals: readonly Timed[]): number => seals.reduce((mask, { board }) => mask | (1 << board), 0);

/** Acerta as trancas com o tabuleiro: quadrante encerrado se destranca, e ninguém fica sem lance. */
export function settleHazards<T extends Hazards>(b: T): T {
  let seals = b.seals.filter(({ board }) => isSealed(b.game, board));
  let game = reseal(b.game, lockedIn(seals));
  if (game.status === 'in_progress' && legalMoveCount(game) === 0) [seals, game] = [[], reseal(game, 0)];
  const blank = b.blank !== null && isBoardResolved(game, b.blank.board) ? null : b.blank;
  return { ...b, game, seals, blank };
}

export const addSeal = <T extends Hazards>(b: T, board: number, turns: number): T => settleHazards({ ...b, seals: [...b.seals.filter((s) => s.board !== board), { board, turns }], game: reseal(b.game, (b.game.sealed ?? 0) | (1 << board)) });

const older = (t: Timed): Timed => ({ ...t, turns: t.turns - 1 });

/** Fim de rodada: os prazos andam. */
export function tick<T extends Hazards>(b: T): T {
  const seals = b.seals.map(older).filter((s) => s.turns > 0);
  const blank = b.blank === null || b.blank.turns <= 1 ? null : older(b.blank);
  return settleHazards({ ...b, seals, blank, game: reseal(b.game, lockedIn(seals)) });
}

/** O que um golpe do chefe deixa por algumas rodadas. O prazo leva +1: a rodada do golpe ainda vai acabar. */
export function leave<T extends Hazards>(b: T, plan: StrikePlan): T {
  if (plan.id === 'lock') return addSeal(b, plan.board, TURNS.bossLock + 1);
  if (plan.id === 'blank') return { ...b, blank: { board: plan.board, turns: TURNS.blank + 1 } };
  return plan.id === 'shine' ? { ...b, shine: true } : b;
}

/** Começo de tabuleiro: nada sobra do anterior. */
export const clearHazards = <T extends Hazards>(b: T): T => ({ ...b, seals: [], blank: null });

/** Peças de um quadrante, dos dois lados. */
export const piecesIn = (game: GameState, board: number): number => bitCount(occupiedMask(game, board));
