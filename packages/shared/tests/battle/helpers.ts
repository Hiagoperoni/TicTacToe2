import type { BattleConfig, BattleState, RelicId, StrikeKind } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, battleEngine, simpleLoadout } from '@ttt/shared/battle';
import { stateFromBoards, type GameState, type Player } from '@ttt/shared/domain';

/** Máscara de 9 bits a partir das células. */
export const mask = (...cells: number[]): number => cells.reduce((m, c) => m | (1 << c), 0);

export interface Position {
  readonly x?: Readonly<Record<number, number>>;
  readonly o?: Readonly<Record<number, number>>;
  readonly active?: number | null;
  readonly player?: Player;
}

const fill = (boards: Readonly<Record<number, number>> = {}): number[] => Array.from({ length: 9 }, (_, i) => boards[i] ?? 0);

export const position = (p: Position): GameState =>
  stateFromBoards({ x: fill(p.x), o: fill(p.o), activeBoard: p.active ?? null, player: p.player ?? 1 });

/** Luta numa posição montada; sem relíquias por padrão. */
export function fightAt(p: Position, patch: Partial<BattleState> = {}, relics: readonly RelicId[] = []): BattleState {
  return { ...battleEngine.start(simpleLoadout(relics), 1), game: position(p), ...patch };
}

/** Três linhas prontas: quadrantes 0 e 1 fechados por X. */
export const TOP = mask(0, 1, 2);
/** Quadrante cheio e empatado: X O X / X O O / O X X. */
export const TIED = { x: mask(0, 2, 3, 7, 8), o: mask(1, 4, 5, 6) } as const;

/** Luta em que todo tabuleiro tem o mesmo golpe. */
export const bossWith = (strike: StrikeKind, strikeEvery = 4): BattleConfig => ({ ...BATTLE_CONFIG, phases: BATTLE_CONFIG.phases.map((p) => ({ ...p, strike, strikeEvery })) });
