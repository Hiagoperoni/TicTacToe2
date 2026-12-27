/**
 * Tutorial da História (SPEC-026): quais lições existem e quando cada uma cabe. Tudo aqui é
 * puro: recebe o estado e devolve as lições em ordem; quem já viu o quê fica com `Coach`.
 */

import type { BattleState, MapView, RunState } from '@ttt/shared/contracts';
import { isShut, occupiedMask, winningCell, type GameState, type Move } from '@ttt/shared/domain';
import { hitsIn } from '../battle/sequence';

export const LESSON_IDS = [
  'goal', 'path', 'life', 'coins', 'boss', 'island',
  'quadrants', 'line', 'route', 'touch', 'send', 'finish', 'damage', 'hurt', 'block', 'velha', 'chain', 'free', 'execution', 'strike', 'technique', 'relic',
  'shop', 'kinds', 'bag', 'interest', 'reroll', 'sheet',
] as const;
export type LessonId = (typeof LESSON_IDS)[number];

export interface Lesson {
  readonly id: LessonId;
  /** Seletor do que fica iluminado; o primeiro visível vale. */
  readonly target?: string;
  /** Casa ou quadrante marcado dentro da parte iluminada. */
  readonly mark?: string;
  /** Seta da casa marcada até este quadrante. */
  readonly to?: string;
}

const lessons = (...list: readonly (Lesson | false)[]): readonly Lesson[] => list.filter((l): l is Lesson => l !== false);
const quadrant = (board: number) => `.ttt-quadrant[data-board="${board}"]`;
const cell = ({ board, cell }: Move) => `.ttt-cell[data-board="${board}"][data-cell="${cell}"]`;

/** Casa que fecharia uma trinca deste lado num quadrante em que se pode jogar agora, fora o de `skip`. */
export function closingMove(game: GameState, side: 'x' | 'o', skip: number | null = null): Move | null {
  const boards = game.activeBoard === null ? Array.from({ length: 9 }, (_, i) => i) : [game.activeBoard];
  for (const board of boards) {
    if (board === skip || isShut(game, board)) continue;
    const at = winningCell(game[side][board]!, occupiedMask(game, board));
    if (at >= 0) return { board, cell: at };
  }
  return null;
}

/** O que a tela de luta sabe além do motor. */
export interface BattleMoment {
  readonly battle: BattleState;
  readonly mine: BattleState['events'];
  readonly boss: BattleState['events'];
  readonly step: number;
  readonly lastMove: Move | null;
  /** Toque em dois tempos: o primeiro aproxima, o segundo joga. */
  readonly zoom?: boolean;
}

/** Só na vez do jogador. Primeiro o que acabou de acontecer; depois o que dá para fazer. */
export function battleLessons({ battle, mine, boss, step, lastMove, zoom = false }: BattleMoment): readonly Lesson[] {
  const { game, config } = battle;
  const finish = closingMove(game, 'x');
  const block = closingMove(game, 'o');
  const third = winningCell(game.macroX, game.macroX | game.macroO | game.macroTied);
  const has = (events: BattleState['events'], type: string) => events.some((e) => e.type === type);
  return lessons(
    { id: 'quadrants', target: '.battle .ttt-board' },
    { id: 'line', target: '.boss__bar' },
    { id: 'route' },
    zoom && { id: 'touch', target: game.activeBoard === null ? '.battle .ttt-board' : quadrant(game.activeBoard) },
    // Golpe que muda o destino (Carteiro) não ensina a regra: fica para o próximo lance.
    step > 0 && lastMove !== null && game.activeBoard === lastMove.cell && { id: 'send', target: '.battle .ttt-board', mark: cell(lastMove), to: quadrant(game.activeBoard) },
    hitsIn(mine).length > 0 && { id: 'damage', target: '[data-testid="battle-news"]' },
    has(boss, 'playerHit') && { id: 'hurt', target: '.me' },
    (has(mine, 'velha') || has(boss, 'velha')) && { id: 'velha', target: '[data-testid="velha"]' },
    config.phases[battle.boardNumber - 1]!.strike !== 'none' && { id: 'strike', target: '[data-testid="strike"], [data-testid="boss-about"]' },
    Object.values(battle.techniques).some((t) => t.uses > 0) && { id: 'technique', target: '[data-testid="techniques"]' },
    battle.relics.length > 0 && { id: 'relic', target: '[data-testid="relics"]' },
    finish !== null && { id: 'finish', target: quadrant(finish.board), mark: cell(finish) },
    block !== null && { id: 'block', target: quadrant(block.board), mark: cell(block) },
    third >= 0 && { id: 'execution', target: '.battle .ttt-board', mark: quadrant(third) },
    config.chainMult && battle.chain > 0 && { id: 'chain', target: '[data-testid="chain"]' },
    game.activeBoard === null && lastMove !== null && { id: 'free', target: '.battle .ttt-board' },
  );
}

export function mapLessons(run: RunState, view: MapView): readonly Lesson[] {
  if (run.stage !== 'map') return [];
  const fought = run.place.stage > 0 || run.place.trail.length > 0;
  return lessons(
    // Antes da primeira luta só há um caminho: jogar ensina mais que ler.
    fought && { id: 'goal' },
    (fought || view.choices.length > 1) && { id: 'path', target: '.map-sheet' },
    view.choices.some((c) => c.kind === 'island' && c.risk === 'dangerous') && { id: 'island', target: '.map-choices' },
    fought && { id: 'life', target: '[data-testid="run-life"]' },
    fought && { id: 'coins', target: '.run-top .gold' },
    fought && view.stepsToBoss === 0 && { id: 'boss', target: '.map-way' },
  );
}

/** Depois de comprar, só se explica o que acabou de entrar na bolsa: o resto espera a próxima loja. */
export function shopLessons(run: RunState, sold = 0): readonly Lesson[] {
  const bag = run.loadout.relics.length > 0 && ({ id: 'bag', target: '.shop-bag' } as const);
  if (sold > 0) return lessons(bag);
  const sheet = run.offers.find((o) => o.card.kind === 'sheet' && !o.sold);
  return lessons(
    { id: 'shop', target: '.stalls' },
    run.stalls.includes('novelty') && { id: 'kinds', target: '.stall--novelty' },
    bag,
    sheet !== undefined && { id: 'sheet', target: `.stall--${sheet.stall}` },
    { id: 'interest', target: '.interest' },
    { id: 'reroll', target: '[data-testid="reroll"]' },
  );
}
