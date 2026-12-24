/**
 * Contrato da luta contra chefe (SPEC-014 §3.1 · ADR-015): fechar quadrante causa
 * Força × Mult de dano. A vez é `battle.game.player` (1 = jogador, 2 = chefe).
 */

import type { Difficulty } from '../ai/difficulty';
import type { GameState, Move } from '../domain';

/** Quais já estão abertas no começo: `run/engine.ts`; as outras se abrem lendo páginas (SPEC-018 §2.4). */
export const RELIC_IDS = ['esquadro', 'cantoneira', 'emboscada', 'brasa', 'cicatriz', 'miolo', 'clipe', 'margem', 'cofrinho', 'borracha', 'ultimafolha', 'regua', 'lupa', 'fita', 'bilhete', 'elastico', 'carimbo', 'grampeador'] as const;
export type RelicId = (typeof RELIC_IDS)[number];

/** Acabamentos: melhoram uma relíquia que já se tem (SPEC-020 §2.2). */
export const FINISH_IDS = ['verniz', 'purpurina', 'folhadeouro', 'vegetal'] as const;
export type FinishId = (typeof FINISH_IDS)[number];

/**
 * No quadrante: `rotate` anda uma casa em volta do centro, `shuffle` espalha, `gravity` derruba.
 * No tabuleiro: `carousel` anda os quadrantes, `tear` reabre um fechado, `detour` troca o seu destino (SPEC-027 §2.1).
 */
export const TECHNIQUE_IDS = ['invert', 'rotate', 'swap', 'shuffle', 'gravity', 'carousel', 'tear', 'detour'] as const;
export type TechniqueId = (typeof TECHNIQUE_IDS)[number];

/** Folhas de exercício: valem a run inteira, sem ocupar espaço (SPEC-023 §2.6). */
export const SHEET_IDS = ['straight', 'diagonal', 'double', 'execution', 'velhaMult', 'velhaMax', 'chainMult', 'chainStart'] as const;
export type SheetId = (typeof SHEET_IDS)[number];
/** 0 = ainda não comprada. */
export type SheetLevel = 0 | 1 | 2 | 3;
export type Sheets = Readonly<Record<SheetId, SheetLevel>>;

export type RelicLevel = 1 | 2 | 3;
export interface OwnedRelic {
  readonly id: RelicId;
  readonly level: RelicLevel;
  readonly finish?: FinishId;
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

/**
 * `rush`: joga duas vezes; `echo`: repete a última técnica do jogador (SPEC-017 §2.3).
 * `rotate`: o giro que mais atrapalha, de um quadrante ou do tabuleiro; `shuffle`: espalha as peças (SPEC-027 §2.2).
 * `nibble`: come uma peça; `redirect`: troca o destino; `erase`: apaga um quadrante (SPEC-019 §2.2).
 */
export type StrikeKind = 'none' | 'rotate' | 'shuffle' | 'invert' | 'rush' | 'echo' | 'nibble' | 'redirect' | 'erase';

export type TechniqueUse =
  | { readonly id: 'invert' | 'rotate' | 'shuffle' | 'gravity' | 'tear' | 'detour'; readonly board: number }
  | { readonly id: 'carousel' }
  | { readonly id: 'swap'; readonly a: number; readonly b: number };

/** O que o golpe do chefe fará. */
export type StrikePlan =
  | TechniqueUse
  | { readonly id: 'nibble'; readonly board: number; readonly cell: number }
  | { readonly id: 'redirect' | 'erase'; readonly board: number };

export type HitKind = 'straight' | 'diagonal' | 'double' | 'execution';

/** Um passo da conta, para a tela animar de onde veio o dano. */
export interface ScoreStep {
  readonly source: 'base' | 'chain' | 'velha' | 'sharp' | 'apontador' | 'repeat' | RelicId | FinishId | SheetId;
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
  | { readonly type: 'blocked'; readonly amount: number } // a Fita Adesiva segurou
  | { readonly type: 'techniqueUsed'; readonly use: TechniqueUse }
  | { readonly type: 'strike'; readonly kind: StrikeKind; readonly use: StrikePlan | null } // null: falhou, ou `rush`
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

/** O que os materiais comprados dão a esta luta (SPEC-020 §2.3). */
export interface Boons {
  /** Velhas guardadas no começo. */
  readonly velha: number;
  /** Turnos a mais até o primeiro golpe especial. */
  readonly strikeDelay: number;
  /** Multiplica o primeiro quadrante fechado. */
  readonly firstHit: number;
}

export interface BattleConfig {
  /** Vida máxima. */
  readonly playerLife: number;
  /** Vida com que se entra: o dano acumula dentro da ilha (SPEC-023 §2.4). */
  readonly startLife: number;
  readonly bossLife: number;
  readonly relicSlots: number;
  /** Peças de cada lado sorteadas em cada quadrante no início de todo tabuleiro (0 a 2). */
  readonly openingPieces: number;
  /** Quantos quadrantes da abertura têm uma peça a mais do jogador. */
  readonly headStart: number;
  readonly quadrantDamage: number;
  readonly lineDamage: number;
  readonly base: Readonly<Record<HitKind, { readonly force: number; readonly mult: number }>>;
  /** `false`: fechar em turnos seguidos não dá Mult. */
  readonly chainMult: boolean;
  /** Elos que já valem até o primeiro quadrante fechado na luta. */
  readonly startChain: number;
  readonly sheets: Sheets;
  /** "Deu Velha": quantas se guardam e quanto Mult cada uma dá. */
  readonly velha: { readonly max: number; readonly mult: number };
  readonly greed: Greed | null;
  /** Fechar do mesmo jeito que no golpe anterior divide a Força por isto; 1 = sem efeito. */
  readonly repeatDivisor: number;
  readonly boons: Boons;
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
  /** Jeito do último quadrante fechado nesta luta: é o que a Professora já corrigiu. */
  readonly lastKind: HitKind | null;
  /** Quadrantes do jogador neste tabuleiro, na ordem em que fecharam: o Autor apaga o último. */
  readonly closed: readonly number[];
  /** Destino já lacrado pelo Carteiro, um turno antes do golpe. */
  readonly envelope: number | null;
  /** Falta o segundo lance seguido do chefe. */
  readonly rushing: boolean;
  readonly techniques: Techniques;
  readonly techniqueUsedThisTurn: boolean;
  /** Técnicas usadas nesta luta. */
  readonly techniquesSpent: number;
  /** Dano que a Fita Adesiva ainda segura. */
  readonly shield: number;
  /** A técnica deste turno já fechou um quadrante: a corrente não cai no lance seguinte. */
  readonly techniqueClosed: boolean;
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
  readonly strikePlan: (battle: BattleState) => StrikePlan | null;
}
