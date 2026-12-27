/** Contrato da partida com poderes (SPEC-032 §6 · ADR-022): semente e lista de ações refazem a partida. */

import type { Difficulty } from '../ai/difficulty';
import type { GameState, Move, Player } from '../domain';
import type { TechniqueId, TechniqueUse, Timed } from './battle';

export type RuleSet = 'classic' | 'powers';
export type OfferRound = 0 | 1 | 2;
export type Offer = readonly [TechniqueId, TechniqueId, TechniqueId, TechniqueId];

export interface HeldPower {
  readonly id: TechniqueId;
  /** Turno do dono em que passa a valer. */
  readonly readyAt: number;
}

export type VersusAction =
  | { readonly kind: 'choose'; readonly option: 0 | 1 | 2 | 3 }
  | { readonly kind: 'use'; readonly use: TechniqueUse }
  | { readonly kind: 'move'; readonly move: Move };

export interface VersusState {
  readonly seed: number;
  readonly game: GameState;                              // a vez é `game.player`
  readonly turns: Readonly<Record<Player, number>>;      // turnos já terminados de cada um
  readonly hands: Readonly<Record<Player, readonly HeldPower[]>>;
  /** Oferta esperando a escolha de `game.player`; `null` = pode usar ou jogar. */
  readonly offer: { readonly round: OfferRound; readonly cards: Offer } | null;
  readonly usedThisTurn: boolean;
  readonly seals: readonly Timed[];                      // `turns` conta lances
}

export interface VersusEngine {
  readonly start: (seed: number) => VersusState;
  /** Lança `RangeError` se ilegal ou fora de fase; nunca muda o estado recebido. */
  readonly apply: (state: VersusState, action: VersusAction) => VersusState;
  readonly canUse: (state: VersusState, use: TechniqueUse) => boolean;
  /** Tabuleiro resultante para a prévia; `null` se ilegal. */
  readonly preview: (state: VersusState, use: TechniqueUse) => GameState | null;
  readonly offerOf: (seed: number, round: OfferRound) => Offer;
  readonly replay: (seed: number, actions: readonly VersusAction[]) => readonly VersusState[];
}

export interface VersusAiRequest {
  readonly id: number;
  readonly state: VersusState;
  readonly difficulty: Difficulty;
  readonly seed: number;
}
export interface VersusAiResponse {
  readonly id: number;
  /** O turno inteiro, na ordem: escolha, uso e lance, só o que houver. */
  readonly actions: readonly VersusAction[];
}
export interface VersusAiPort {
  readonly request: (request: VersusAiRequest) => Promise<VersusAiResponse>;
  readonly dispose?: () => void;
}

export interface VersusSnapshot {
  readonly state: VersusState;
  readonly actions: readonly VersusAction[];
  readonly humanPlayer: Player;
  readonly difficulty: Difficulty;
  readonly aiPending: boolean;
  readonly aiError: string | null;
  readonly canUndo: boolean;
  readonly lastMove: Move | null;
}
export interface VersusSession {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => VersusSnapshot;
  readonly act: (action: VersusAction) => void;
  readonly undo: () => void;
  readonly retryAi: () => void;
  readonly dispose: () => void;
}
