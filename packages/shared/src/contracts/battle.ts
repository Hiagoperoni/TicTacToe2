/**
 * Contrato da luta contra chefe (SPEC-014 §3.1 · ADR-015): fechar quadrante causa
 * Força × Mult de dano. A vez é `battle.game.player` (1 = jogador, 2 = chefe).
 */

import type { Difficulty } from '../ai/difficulty';
import type { GameState, Move } from '../domain';

/** As cinco primeiras estão abertas desde o começo; as outras se abrem lendo páginas (SPEC-018 §2.4). */
export const RELIC_IDS = ['esquadro', 'cantoneira', 'emboscada', 'brasa', 'cicatriz', 'miolo', 'clipe', 'margem', 'cofrinho', 'borracha', 'ultimafolha'] as const;
export type RelicId = (typeof RELIC_IDS)[number];

export const TECHNIQUE_IDS = ['invert', 'rotate', 'swap'] as const;
export type TechniqueId = (typeof TECHNIQUE_IDS)[number];

export type RelicLevel = 1 | 2 | 3;
export interface OwnedRelic {
  readonly id: RelicId;
  readonly level: RelicLevel;
}
export interface OwnedTechnique {
  /** Usos por luta (no estado da luta: usos que restam). */
  readonly uses: number;
  /** Fechar no turno em que a usou dá Mult extra (SPEC-015 §2.3). */
  readonly sharp: boolean;
}
export type Techniques = Readonly<Record<TechniqueId, OwnedTechnique>>;

/** O que o jogador leva para a luta (SPEC-015 §3.1). */
export interface BattleLoadout {
  readonly relics: readonly OwnedRelic[]; // 0 a relicSlots
  readonly techniques: Techniques;
}

/** `rush`: joga duas vezes; `echo`: repete a última técnica do jogador (SPEC-017 §2.3). */
export type StrikeKind = 'none' | 'rotate' | 'invert' | 'rush' | 'echo';

export type TechniqueUse =
  | { readonly id: 'invert' | 'rotate'; readonly board: number }
  | { readonly id: 'swap'; readonly a: number; readonly b: number };

export type HitKind = 'straight' | 'diagonal' | 'double' | 'execution';

/** Um passo da conta, para a tela animar de onde veio o dano. */
export interface ScoreStep {
  readonly source: 'base' | 'chain' | 'velha' | 'sharp' | RelicId;
  readonly force: number; // valores acumulados DEPOIS deste passo
  readonly mult: number;
}

export interface ScoredHit {
  /** `tie`: dano da Borracha, fora da conta de Força × Mult. */
  readonly kind: HitKind | 'tie';
  readonly board: number | null; // null na Execução
  readonly steps: readonly ScoreStep[]; // só passos que mudaram a conta; o 1º é 'base' (ou 'borracha')
  readonly damage: number;
}

export type BattleEvent =
  | { readonly type: 'bossHit'; readonly hit: ScoredHit }
  | { readonly type: 'playerHit'; readonly amount: number; readonly cause: 'quadrant' | 'line' }
  | { readonly type: 'techniqueUsed'; readonly use: TechniqueUse }
  | { readonly type: 'strike'; readonly kind: StrikeKind; readonly use: TechniqueUse | null } // null: falhou, ou `rush`
  | { readonly type: 'velha'; readonly gained: number; readonly cause: 'block' | 'tie' }
  | { readonly type: 'goldStolen'; readonly amount: number }
  | { readonly type: 'nextBoard'; readonly boardNumber: number }
  | { readonly type: 'ended'; readonly result: 'won' | 'lost' };

export interface BattlePhase {
  readonly strike: StrikeKind;
  /** Turnos do chefe entre golpes; sem efeito com `none`. */
  readonly strikeEvery: number;
  readonly difficulty: Difficulty;
}

/** O Agiota: cobra ouro a cada quadrante que fecha. */
export interface Greed {
  readonly steal: number;
  /** Vida a mais quando falta ouro. */
  readonly brokeDamage: number;
}

export interface BattleConfig {
  readonly playerLife: number;
  readonly bossLife: number;
  readonly relicSlots: number;
  /** Peças de cada lado sorteadas em cada quadrante no início de todo tabuleiro (0 a 2). */
  readonly openingPieces: number;
  readonly quadrantDamage: number;
  readonly lineDamage: number;
  readonly base: Readonly<Record<HitKind, { readonly force: number; readonly mult: number }>>;
  /** `false`: fechar em turnos seguidos não dá Mult. */
  readonly chainMult: boolean;
  /** "Deu Velha": quantas se guardam e quanto Mult cada uma dá. */
  readonly velha: { readonly max: number; readonly mult: number };
  readonly greed: Greed | null;
  /** Uma entrada por tabuleiro; o tamanho é o máximo de tabuleiros. */
  readonly phases: readonly BattlePhase[];
}

export interface BattleState {
  readonly config: BattleConfig;
  /** Semente da abertura dos tabuleiros. */
  readonly seed: number;
  readonly relics: readonly OwnedRelic[];
  readonly game: GameState;
  readonly boardNumber: number; // 1..phases.length
  readonly playerLife: number;
  readonly bossLife: number;
  readonly chain: number; // fechamentos seguidos, contando o último
  /** Velhas guardadas: ganhas ao bloquear, gastas no próximo golpe. */
  readonly velha: number;
  /** Ouro levado para a luta. */
  readonly purse: number;
  /** Última técnica do jogador nesta luta: é a que o Espelho copia. */
  readonly lastTechnique: TechniqueId | null;
  /** Falta o segundo lance seguido do chefe. */
  readonly rushing: boolean;
  readonly techniques: Techniques;
  readonly techniqueUsedThisTurn: boolean;
  /** A técnica deste turno era afiada. */
  readonly sharpened: boolean;
  readonly strikeIn: number;
  readonly status: 'fighting' | 'won' | 'lost';
  readonly lossReason: 'life' | 'boards' | null;
  /** Eventos da última ação, em ordem. */
  readonly events: readonly BattleEvent[];
}

/** Fronteira tela ↔ motor. Ações ilegais lançam RangeError, como `applyMove`. */
export interface BattleEngine {
  readonly start: (loadout: BattleLoadout, seed: number, config?: BattleConfig, purse?: number) => BattleState;
  readonly playMove: (battle: BattleState, move: Move) => BattleState; // jogador
  readonly bossMove: (battle: BattleState, move: Move) => BattleState; // chefe + golpe
  readonly useTechnique: (battle: BattleState, use: TechniqueUse) => BattleState;
  readonly canUse: (battle: BattleState, use: TechniqueUse) => boolean;
  /** Tabuleiro resultante, para a prévia; null se ilegal. */
  readonly previewTechnique: (battle: BattleState, use: TechniqueUse) => GameState | null;
  /** O que o golpe faria agora; `null` se falharia ou se não mexe no tabuleiro. */
  readonly strikePlan: (battle: BattleState) => TechniqueUse | null;
}
