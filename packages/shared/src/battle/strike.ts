/**
 * Plano do golpe do chefe (SPEC-014 §2.7 · SPEC-017 §2.3 · SPEC-019 §2.2): o que ele faria agora. O motor
 * executa exatamente este plano, e a tela mostra o mesmo antes de acontecer.
 */

import type { BattleState, StrikeKind, StrikePlan, TechniqueUse } from '../contracts/battle';
import { BOARD_COUNT, CELL_BITS, WIN_LINES, bitCount, isBoardResolved, stateFromBoards, type GameState } from '../domain';
import { applyTechnique, boardOrigins } from './techniques';

/** Quadrante aberto com mais peças do jogador (empate: menor índice), ou `null`. */
export function mirrorTarget(game: GameState): number | null {
  let target: number | null = null;
  let most = 0;
  for (let board = 0; board < BOARD_COUNT; board++) {
    if (isBoardResolved(game, board)) continue;
    const pieces = bitCount(game.x[board]!);
    if (pieces > most) {
      most = pieces;
      target = board;
    }
  }
  return target;
}

/** Linhas do tabuleiro maior com dois quadrantes do dono e o terceiro ainda aberto. */
function threats(game: GameState, own: number): number {
  return WIN_LINES.filter((line) => {
    const missing = line.filter((board) => ((own >> board) & 1) === 0);
    return missing.length === 1 && !isBoardResolved(game, missing[0]!);
  }).length;
}

/**
 * Troca que mais atrapalha: menos ameaças do jogador; depois, mais do chefe; depois, a de
 * menor posição. Nunca uma que complete linha: a Permuta copiada desfaz, mas não vence.
 */
function worstSwap(game: GameState): TechniqueUse | null {
  let best: { use: TechniqueUse; mine: number; theirs: number } | null = null;
  for (let a = 0; a < BOARD_COUNT; a++) {
    for (let b = a + 1; b < BOARD_COUNT; b++) {
      const use = { id: 'swap', a, b } as const;
      const after = applyTechnique(game, use);
      if (after === null || after.status !== 'in_progress') continue;
      const mine = threats(after, after.macroX);
      const theirs = threats(after, after.macroO);
      if (best === null || mine < best.mine || (mine === best.mine && theirs > best.theirs)) best = { use, mine, theirs };
    }
  }
  return best?.use ?? null;
}

const openBoards = (game: GameState): number[] => Array.from({ length: BOARD_COUNT }, (_, board) => board).filter((board) => !isBoardResolved(game, board));

/** O maior valor; no empate, o primeiro. */
const top = (items: readonly number[], value: (item: number) => number): number | null =>
  items.reduce<number | null>((best, item) => (best === null || value(item) > value(best) ? item : best), null);

/** Peças do jogador em cada trinca do quadrante que o chefe ainda não estragou. */
function hopes(game: GameState, board: number): { readonly cells: readonly number[]; readonly pieces: number }[] {
  const has = (mask: number, cell: number): boolean => ((mask >> cell) & 1) === 1;
  return WIN_LINES.filter((cells) => !cells.some((c) => has(game.o[board]!, c)))
    .map((cells) => ({ cells, pieces: cells.filter((c) => has(game.x[board]!, c)).length }))
    .filter((line) => line.pieces > 0);
}

/** Cada peça a mais numa trinca vale dez vezes: uma quase pronta pesa mais que várias começadas. */
const weight = (lines: readonly { readonly pieces: number }[]): number => lines.reduce((sum, { pieces }) => sum + 10 ** pieces, 0);

/** A Traça: no quadrante aberto mais perto de fechar, a peça que mais falta faria. */
function nibble(game: GameState): StrikePlan | null {
  const board = top(openBoards(game).filter((b) => game.x[b] !== 0), (b) => weight(hopes(game, b)));
  if (board === null) return null;
  const mine = Array.from({ length: CELL_BITS }, (_, cell) => cell).filter((cell) => ((game.x[board]! >> cell) & 1) === 1);
  const cell = top(mine, (c) => weight(hopes(game, board).filter((line) => line.cells.includes(c))))!;
  return { id: 'nibble', board, cell };
}

/** O Carteiro: o quadrante aberto com menos peças do jogador. */
export const emptiest = (game: GameState): number | null => top(openBoards(game), (board) => -bitCount(game.x[board]!));

type Spin = 'rotate' | 'shuffle' | 'gravity';

/** Quadrante em que mexer nas peças mais estraga as trincas do jogador. Nunca completa trinca para ninguém. */
function worstSpin(game: GameState, id: Spin): TechniqueUse | null {
  const uses = openBoards(game)
    .filter((board) => game.x[board] !== 0)
    .flatMap((board) => {
      const after = applyTechnique(game, { id, board });
      if (after === null || after.macroX !== game.macroX || after.macroO !== game.macroO) return [];
      return [{ board, loss: weight(hopes(game, board)) - weight(hopes(after, board)) }];
    });
  const at = top(uses.map((_, i) => i), (i) => uses[i]!.loss);
  return at === null ? null : { id, board: uses[at]!.board };
}

/** Girar o tabuleiro só compensa quando desfaz linha de dois do jogador, sem completar nenhuma. */
function wheel(game: GameState): TechniqueUse | null {
  const after = applyTechnique(game, { id: 'carousel' });
  if (after === null || after.status !== 'in_progress') return null;
  return threats(after, after.macroX) < threats(game, game.macroX) ? { id: 'carousel' } : null;
}

export type StrikeContext = Pick<BattleState, 'game' | 'lastTechnique' | 'closed' | 'envelope'>;

export function planStrike({ game, lastTechnique, closed, envelope }: StrikeContext, kind: StrikeKind): StrikePlan | null {
  if (kind === 'none' || kind === 'rush') return null;
  if (kind === 'nibble') return nibble(game);
  if (kind === 'redirect') {
    const board = envelope !== null && !isBoardResolved(game, envelope) ? envelope : emptiest(game);
    return board === null ? null : { id: 'redirect', board };
  }
  if (kind === 'erase') {
    const board = closed[closed.length - 1];
    return board === undefined ? null : { id: 'erase', board };
  }
  if (kind === 'rotate') return wheel(game) ?? worstSpin(game, 'rotate');
  const id = kind === 'echo' ? (lastTechnique ?? 'invert') : kind;
  if (id === 'swap') return worstSwap(game);
  if (id === 'rotate' || id === 'shuffle' || id === 'gravity') return worstSpin(game, id);
  if (id === 'carousel') {
    const after = applyTechnique(game, { id });
    return after === null || after.status !== 'in_progress' ? null : { id };
  }
  // No espelho, o Rasgo rasga o seu último quadrante, e o Atalho manda você para o mais vazio.
  if (id === 'tear') return planStrike({ game, lastTechnique, closed, envelope }, 'erase');
  if (id === 'detour') return planStrike({ game, lastTechnique, closed, envelope }, 'redirect');
  const board = mirrorTarget(game);
  return board === null || applyTechnique(game, { id, board }) === null ? null : { id, board };
}

/** O tabuleiro depois do golpe. */
export function applyStrike(game: GameState, plan: StrikePlan): GameState {
  if (plan.id !== 'nibble' && plan.id !== 'redirect' && plan.id !== 'erase') return applyTechnique(game, plan as TechniqueUse)!;
  const x = Array.from(game.x);
  const o = Array.from(game.o);
  if (plan.id === 'nibble') x[plan.board]! &= ~(1 << plan.cell);
  if (plan.id === 'erase') x[plan.board] = o[plan.board] = 0;
  return stateFromBoards({ x, o, activeBoard: plan.id === 'redirect' ? plan.board : game.activeBoard, player: game.player, moveCount: game.moveCount });
}

/** Ordem dos quadrantes fechados pelo jogador, depois de qualquer mudança no tabuleiro. */
export function trackClosed(closed: readonly number[], game: GameState, plan: StrikePlan | null = null): readonly number[] {
  const from = plan === null ? null : boardOrigins(plan);
  const moved = from === null ? closed : closed.map((b) => from.indexOf(b));
  const mine = (b: number): boolean => ((game.macroX >> b) & 1) === 1;
  return [...moved.filter(mine), ...Array.from({ length: BOARD_COUNT }, (_, b) => b).filter((b) => mine(b) && !moved.includes(b))];
}
