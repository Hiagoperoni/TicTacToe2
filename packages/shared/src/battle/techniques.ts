/**
 * Técnicas (SPEC-014 §2.4 · SPEC-027 §2.1): transformações puras do tabuleiro. Devolvem `null`
 * quando o alvo é ilegal ou nada mudaria. Não gastam o turno: `player` e `moveCount` ficam.
 */

import type { TechniqueUse } from '../contracts/battle';
import { createRng } from '../ai/rng';
import { BOARD_COUNT, CELL_BITS, hasLine, isBoardResolved, isFull, isSealed, isShut, stateFromBoards, type GameState } from '../domain';

/** A volta por fora, no sentido do relógio; o centro (4) não anda. */
const RING = [0, 1, 2, 5, 8, 7, 6, 3] as const;
const STILL: readonly number[] = Array.from({ length: CELL_BITS }, (_, i) => i);
/** `TURNED[destino]` = de onde vem: cada posição recebe a anterior na volta. */
const TURNED: readonly number[] = STILL.map((at) => (at === 4 ? 4 : RING[(RING.indexOf(at as 0) + 7) % 8]!));

const isBoard = (n: number): boolean => Number.isInteger(n) && n >= 0 && n < BOARD_COUNT;
const has = (mask: number, cell: number): boolean => ((mask >> cell) & 1) === 1;
const move = (mask: number, origins: readonly number[]): number => origins.reduce((out, from, to) => out | (((mask >> from) & 1) << to), 0);

/** Cada coluna desce até o fundo, sem trocar a ordem das peças. */
function fallen(taken: number): readonly number[] {
  const origins = [...STILL];
  for (let col = 0; col < 3; col++) {
    const cells = [col + 6, col + 3, col];
    const from = [...cells.filter((c) => has(taken, c)), ...cells.filter((c) => !has(taken, c))];
    cells.forEach((to, i) => (origins[to] = from[i]!));
  }
  return origins;
}

/** Casas embaralhadas. O mesmo quadrante dá sempre o mesmo resultado, em qualquer lance: a prévia e a mira não mentem. */
function shuffled(game: GameState, board: number): readonly number[] {
  const [x, o] = [game.x[board]!, game.o[board]!];
  const rng = createRng(((x << 9) | o) * 31 + board * 7_919 + 1);
  for (let tries = 0; tries < 12; tries++) {
    const origins = [...STILL];
    for (let i = CELL_BITS - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      [origins[i], origins[j]] = [origins[j]!, origins[i]!];
    }
    const [nx, no] = [move(x, origins), move(o, origins)];
    if ((nx !== x || no !== o) && !(hasLine(nx) && hasLine(no))) return origins;
  }
  return STILL;
}

/** De onde vem cada casa do quadrante; `null` para o que não anda de casa em casa. */
export function cellOrigins(game: GameState, use: TechniqueUse): readonly number[] | null {
  if (use.id === 'rotate') return TURNED;
  if (use.id === 'gravity') return fallen(game.x[use.board]! | game.o[use.board]!);
  return use.id === 'shuffle' ? shuffled(game, use.board) : null;
}

/** De onde vem cada quadrante; `null` para o que não muda quadrante de lugar. */
export function boardOrigins(use: { readonly id: string; readonly a?: number; readonly b?: number }): readonly number[] | null {
  if (use.id === 'carousel') return TURNED;
  return use.id === 'swap' ? STILL.map((i) => (i === use.a ? use.b! : i === use.b ? use.a! : i)) : null;
}

export function applyTechnique(game: GameState, use: TechniqueUse): GameState | null {
  let x = Array.from(game.x);
  let o = Array.from(game.o);
  let target = game.activeBoard;
  let sealed = game.sealed ?? 0;

  if (use.id === 'swap' || use.id === 'carousel') {
    if (use.id === 'swap' && (!isBoard(use.a) || !isBoard(use.b) || isSealed(game, use.a) || isSealed(game, use.b))) return null;
    const from = boardOrigins(use)!;
    [x, o] = [from.map((b) => game.x[b]!), from.map((b) => game.o[b]!)];
  } else {
    const { board } = use;
    // O Rasgo é o único que mexe em quadrante fechado, e só nele.
    if (!isBoard(board) || isSealed(game, board) || isBoardResolved(game, board) !== (use.id === 'tear')) return null;
    if (use.id === 'tear' || use.id === 'bomb') x[board] = o[board] = 0;
    else if (use.id === 'lock') {
      // Trancar o último aberto travaria a partida.
      if (STILL.filter((b) => !isShut(game, b)).length < 2) return null;
      sealed |= 1 << board;
    }
    else if (use.id === 'invert') [x[board], o[board]] = [o[board]!, x[board]!];
    else if (use.id === 'detour') {
      if (target === null || target === board) return null;
      target = board;
    } else {
      const from = cellOrigins(game, use)!;
      [x[board], o[board]] = [move(x[board]!, from), move(o[board]!, from)];
      if (hasLine(x[board]!) && hasLine(o[board]!)) return null;
    }
  }
  if (target === game.activeBoard && sealed === (game.sealed ?? 0) && x.every((m, i) => m === game.x[i]) && o.every((m, i) => m === game.o[i])) return null;

  // O destino é a posição: se o conteúdo novo dela já está resolvido, a jogada fica livre.
  const closed = target !== null && (hasLine(x[target]!) || hasLine(o[target]!) || isFull(x[target]! | o[target]!));
  const next = stateFromBoards({ x, o, activeBoard: closed ? null : target, player: game.player, moveCount: game.moveCount, sealed });
  return next.status === 'in_progress' ? next : { ...next, activeBoard: null };
}

/** Quadrantes que passaram a ser de um lado agora, descontados os que só mudaram de lugar. */
export function newlyClosed(before: GameState, after: GameState, side: 'macroX' | 'macroO', use: TechniqueUse): readonly number[] {
  const from = boardOrigins(use) ?? STILL;
  return STILL.filter((b) => has(after[side], b) && !has(before[side], from[b]!));
}
