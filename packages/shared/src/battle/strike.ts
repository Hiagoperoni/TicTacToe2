/**
 * Plano do golpe do chefe (SPEC-014 §2.7 · SPEC-017 §2.3 · SPEC-019 §2.2 · SPEC-030 §2.4 · SPEC-039): o que ele faria agora. O motor
 * executa exatamente este plano, e a tela mostra o mesmo antes de acontecer.
 */

import type { BattleState, StrikeKind, StrikePlan, TechniqueUse } from '../contracts/battle';
import { BOARD_COUNT, CELL_BITS, WIN_LINES, bitCount, hasLine, isShut, stateFromBoards, type GameState } from '../domain';
import { applyTechnique, boardOrigins } from './techniques';

/** Quadrante aberto com mais peças do jogador (empate: menor índice), ou `null`. */
export function mirrorTarget(game: GameState): number | null {
  let target: number | null = null;
  let most = 0;
  for (let board = 0; board < BOARD_COUNT; board++) {
    if (isShut(game, board)) continue;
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
    return missing.length === 1 && !isShut(game, missing[0]!);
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

const openBoards = (game: GameState): number[] => Array.from({ length: BOARD_COUNT }, (_, board) => board).filter((board) => !isShut(game, board));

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
function nibble(game: GameState, only: number | null): StrikePlan | null {
  const board = top(openBoards(game).filter((b) => game.x[b] !== 0 && (only === null || b === only)), (b) => weight(hopes(game, b)));
  if (board === null) return null;
  const mine = Array.from({ length: CELL_BITS }, (_, cell) => cell).filter((cell) => ((game.x[board]! >> cell) & 1) === 1);
  const cell = top(mine, (c) => weight(hopes(game, board).filter((line) => line.cells.includes(c))))!;
  return { id: 'nibble', board, cell };
}

/** O Carteiro: o quadrante aberto com menos peças do jogador. */
export const emptiest = (game: GameState): number | null => top(openBoards(game), (board) => -bitCount(game.x[board]!));

type Spin = 'rotate' | 'shuffle' | 'gravity';

/** Quadrante em que mexer nas peças mais estraga as trincas do jogador. Nunca completa trinca para ninguém. */
function worstSpin(game: GameState, id: Spin, only: number | null = null): TechniqueUse | null {
  const uses = openBoards(game)
    .filter((board) => game.x[board] !== 0)
    .flatMap((board) => {
      const after = applyTechnique(game, { id, board });
      if (after === null || after.macroX !== game.macroX || after.macroO !== game.macroO) return [];
      return [{ board, loss: weight(hopes(game, board)) - weight(hopes(after, board)) }];
    });
  // Alvo travado não se troca: se mexer nele completaria trinca, o golpe erra.
  const locked = uses.findIndex(({ board }) => board === only);
  const at = only !== null ? (locked < 0 ? null : locked) : top(uses.map((_, i) => i), (i) => uses[i]!.loss);
  return at === null ? null : { id, board: uses[at]!.board };
}

/** Girar o tabuleiro só compensa quando desfaz linha de dois do jogador, sem completar nenhuma. */
function wheel(game: GameState): TechniqueUse | null {
  const after = applyTechnique(game, { id: 'carousel' });
  if (after === null || after.status !== 'in_progress') return null;
  return threats(after, after.macroX) < threats(game, game.macroX) ? { id: 'carousel' } : null;
}

/** Quadrante aberto em que o jogador está mais perto de fechar. */
const dearest = (game: GameState, boards: readonly number[]): number | null => top(boards.filter((b) => game.x[b] !== 0), (b) => weight(hopes(game, b)));

/** O Gato: a peça que mais faz falta escorrega para a mesma casa do quadrante ao lado. Nunca fecha nada. */
function paw(game: GameState, only: number | null): StrikePlan | null {
  const open = openBoards(game);
  let best: { readonly plan: StrikePlan; readonly loss: number } | null = null;
  for (const board of open.filter((b) => only === null || b === only)) {
    for (const to of open.filter((b) => Math.abs((b % 3) - (board % 3)) + Math.abs(Math.floor(b / 3) - Math.floor(board / 3)) === 1)) {
      for (let cell = 0; cell < CELL_BITS; cell++) {
        const bit = 1 << cell;
        if ((game.x[board]! & bit) === 0 || ((game.x[to]! | game.o[to]!) & bit) !== 0 || hasLine(game.x[to]! | bit)) continue;
        const plan: StrikePlan = { id: 'paw', board, cell, to };
        const after = applyStrike(game, plan);
        if (isShut(after, to)) continue; // encheria o vizinho: seria empate
        const loss = [board, to].reduce((sum, b) => sum + weight(hopes(game, b)) - weight(hopes(after, b)), 0);
        if (best === null || loss > best.loss) best = { plan, loss };
      }
    }
  }
  return best?.plan ?? null;
}

/** O Chiclete: a casa vazia que mais faz falta às suas trincas. Nunca fecha trinca nem enche o quadrante. */
function stick(game: GameState, only: number | null): StrikePlan | null {
  const board = only ?? dearest(game, openBoards(game).filter((b) => gaps(game, b).length > 1));
  const cell = board === null ? null : top(gaps(game, board).filter((c) => !hasLine(game.o[board]! | (1 << c))), (c) => weight(hopes(game, board).filter((line) => line.cells.includes(c))));
  return board === null || cell === null || gaps(game, board).length < 2 ? null : { id: 'stick', board, cell };
}
const gaps = (game: GameState, board: number): number[] => Array.from({ length: CELL_BITS }, (_, cell) => cell).filter((cell) => (((game.x[board]! | game.o[board]!) >> cell) & 1) === 0);

/** A Sombra: a peça sua que mais faz falta vira dela, sem fechar trinca. */
function haunt(game: GameState, only: number | null): StrikePlan | null {
  const taken = (board: number): number[] => Array.from({ length: CELL_BITS }, (_, cell) => cell).filter((c) => ((game.x[board]! >> c) & 1) === 1 && !hasLine(game.o[board]! | (1 << c)));
  const board = only ?? dearest(game, openBoards(game).filter((b) => taken(b).length > 0));
  const cell = board === null ? null : top(taken(board), (c) => weight(hopes(game, board).filter((line) => line.cells.includes(c))));
  return board === null || cell === null ? null : { id: 'haunt', board, cell };
}

export type StrikeContext = Pick<BattleState, 'game' | 'lastTechnique' | 'closed' | 'envelope'> & Partial<Pick<BattleState, 'velha' | 'chain' | 'blank' | 'shine' | 'lastDamage'>>;

/**
 * Golpes que travam o alvo antes, e quantos turnos antes: o quadrante marcado não muda mais, e
 * fechá-lo a tempo faz o golpe errar (SPEC-030 §2.4).
 */
export const MARKS: Readonly<Partial<Record<StrikeKind, number>>> = { redirect: 1, bomb: 2, lock: 2, blank: 2, nibble: 2, paw: 2, rotate: 2, shuffle: 2, invert: 2, echo: 2, gravity: 2, stick: 2, haunt: 2 };

/** O quadrante que o golpe marcaria agora; `null` quando não há, ou quando mexe no tabuleiro todo. */
export function markOf(b: StrikeContext, kind: StrikeKind): number | null {
  if (kind === 'bomb') return dearest(b.game, openBoards(b.game));
  const plan = planStrike({ ...b, envelope: null }, kind);
  // O Rasgo copiado mira um quadrante já fechado: não há o que travar.
  return plan !== null && 'board' in plan && !isShut(b.game, plan.board) ? plan.board : null;
}

export function planStrike(from: StrikeContext, kind: StrikeKind): StrikePlan | null {
  // O alvo que o próprio chefe fechou não o faz errar: ele mira outro.
  const b = from.envelope !== null && ((from.game.macroO >> from.envelope) & 1) === 1 ? { ...from, envelope: null } : from;
  const { game, lastTechnique, closed, envelope } = b;
  if (kind === 'none' || kind === 'rush') return null;
  // O alvo travado foi fechado a tempo: o golpe erra.
  const only = MARKS[kind] === undefined || kind === 'redirect' || kind === 'bomb' ? null : envelope;
  if (only !== null && isShut(game, only)) return null;
  if (kind === 'nibble') return nibble(game, only);
  if (kind === 'paw') return paw(game, only);
  if (kind === 'shine') return b.shine === true ? null : { id: 'shine' };
  if (kind === 'redo') return (b.lastDamage ?? 0) < 2 ? null : { id: 'redo', amount: Math.floor(b.lastDamage! / 2) };
  if (kind === 'stick') return stick(game, only);
  if (kind === 'haunt') return haunt(game, only);
  if (kind === 'press') return (b.velha ?? 0) + (b.chain ?? 0) === 0 ? null : { id: 'press', amount: b.velha ?? 0 };
  if (kind === 'lock') {
    const open = openBoards(game);
    const board = open.length < 2 ? null : (only ?? dearest(game, open));
    return board === null ? null : { id: 'lock', board };
  }
  if (kind === 'blank') {
    const board = only ?? top(openBoards(game).filter((at) => at !== b.blank?.board && (game.x[at]! | game.o[at]!) !== 0), (at) => bitCount(game.x[at]! | game.o[at]!));
    return board === null ? null : { id: 'blank', board };
  }
  if (kind === 'bomb') {
    // Fechado antes da hora, o quadrante marcado desarma a panela.
    if (envelope !== null && isShut(game, envelope)) return null;
    const board = envelope ?? markOf(b, 'bomb');
    return board === null || (game.x[board]! | game.o[board]!) === 0 ? null : { id: 'bomb', board };
  }
  if (kind === 'redirect') {
    const board = envelope !== null && !isShut(game, envelope) ? envelope : emptiest(game);
    return board === null ? null : { id: 'redirect', board };
  }
  if (kind === 'erase') {
    const board = closed[closed.length - 1];
    return board === undefined ? null : { id: 'erase', board };
  }
  if (kind === 'rotate') return (only === null ? wheel(game) : null) ?? worstSpin(game, 'rotate', only);
  const id = kind === 'echo' ? (lastTechnique ?? 'invert') : kind;
  // Copiadas pelo Espelho, a tranca e a explosão miram onde mais dói, e não largam o alvo.
  if (id === 'lock' || id === 'bomb') return planStrike(b, id);
  if (id === 'swap') return worstSwap(game);
  if (id === 'rotate' || id === 'shuffle' || id === 'gravity') return worstSpin(game, id, only);
  if (id === 'carousel') {
    const after = applyTechnique(game, { id });
    return after === null || after.status !== 'in_progress' ? null : { id };
  }
  // No espelho, o Rasgo rasga o seu último quadrante, e o Atalho manda você para o mais vazio.
  if (id === 'tear') return planStrike(b, 'erase');
  if (id === 'detour') return planStrike(b, 'redirect');
  const board = only ?? mirrorTarget(game);
  return board === null || applyTechnique(game, { id, board }) === null ? null : { id, board };
}

/** O tabuleiro depois do golpe. */
export function applyStrike(game: GameState, plan: StrikePlan): GameState {
  if (plan.id === 'shine' || plan.id === 'redo' || plan.id === 'press' || plan.id === 'blank') return game;
  if (plan.id !== 'nibble' && plan.id !== 'redirect' && plan.id !== 'erase' && plan.id !== 'paw' && plan.id !== 'stick' && plan.id !== 'haunt') return applyTechnique(game, plan as TechniqueUse)!;
  const x = Array.from(game.x);
  const o = Array.from(game.o);
  if (plan.id === 'nibble' || plan.id === 'paw' || plan.id === 'haunt') x[plan.board]! &= ~(1 << plan.cell);
  if (plan.id === 'stick' || plan.id === 'haunt') o[plan.board]! |= 1 << plan.cell;
  if (plan.id === 'paw') x[plan.to]! |= 1 << plan.cell;
  if (plan.id === 'erase') x[plan.board] = o[plan.board] = 0;
  const at = (activeBoard: number | null): GameState => stateFromBoards({ x, o, activeBoard, player: game.player, moveCount: game.moveCount, sealed: game.sealed });
  const free = at(null);
  const target = plan.id === 'redirect' ? plan.board : game.activeBoard;
  // Quadrante que o golpe acabou de fechar não prende ninguém.
  return target === null || free.status !== 'in_progress' || isShut(free, target) ? free : at(target);
}

/** Ordem dos quadrantes fechados pelo jogador, depois de qualquer mudança no tabuleiro. */
export function trackClosed(closed: readonly number[], game: GameState, plan: StrikePlan | null = null): readonly number[] {
  const from = plan === null ? null : boardOrigins(plan);
  const moved = from === null ? closed : closed.map((b) => from.indexOf(b));
  const mine = (b: number): boolean => ((game.macroX >> b) & 1) === 1;
  return [...moved.filter(mine), ...Array.from({ length: BOARD_COUNT }, (_, b) => b).filter((b) => mine(b) && !moved.includes(b))];
}
