/**
 * Conta do dano (SPEC-014 §2.2–2.3): base → folha da jogada → corrente → Velha (cada uma com
 * a sua folha) → técnica afiada → relíquias da
 * esquerda para a direita, cada uma com o seu acabamento → Apontador → repetição (Professora). Cada passo que muda a conta é registrado para a tela explicar o dano.
 */

import type { BattleConfig, FinishId, HitKind, OwnedRelic, RelicId, ScoredHit, ScoreStep, SheetId } from '../contracts/battle';
import { COFRINHO_STEP, FINISHES, RELIC_LEVELS, SHARP_MULT, SHEET_STEP } from './config';

export interface HitContext {
  readonly kind: HitKind;
  /** `null` na Execução. */
  readonly board: number | null;
  readonly hasDiagonal: boolean;
  /** O chefe foi mandado para um quadrante aberto que o jogador pode fechar. */
  readonly ambush: boolean;
  /** Elos com bônus: fechamentos seguidos além do primeiro. */
  readonly links: number;
  /** Velhas guardadas, todas gastas neste golpe. */
  readonly velha: number;
  readonly lifeLost: number;
  readonly lifeLeft: number;
  /** Quadrantes do jogador colados por um lado ao que fechou. */
  readonly neighbors: number;
  /** Ouro levado na luta. */
  readonly purse: number;
  /** Fechou no turno em que usou uma técnica afiada. */
  readonly sharp: boolean;
  /** Fechou do mesmo jeito que no golpe anterior. */
  readonly repeated: boolean;
  /** Primeiro quadrante fechado na luta. */
  readonly first: boolean;
  /** Casas vazias no quadrante que fechou. */
  readonly empties: number;
  /** Quadrantes do jogador fechados neste tabuleiro, com o deste golpe. */
  readonly closed: number;
  /** Técnicas já usadas na luta. */
  readonly spent: number;
}

interface Tally {
  readonly force: number;
  readonly mult: number;
}

const CORNERS: readonly number[] = [0, 2, 6, 8];
const EDGES: readonly number[] = [1, 3, 5, 7];
const CENTER = 4;

type Effect = (t: Tally, ctx: HitContext, power: number) => Tally;

const RELICS: Readonly<Record<RelicId, Effect>> = {
  esquadro: (t, c, n) => (c.hasDiagonal ? { ...t, mult: t.mult + n } : t),
  cantoneira: (t, c, n) => (c.board !== null && CORNERS.includes(c.board) ? { ...t, mult: t.mult * n } : t),
  emboscada: (t, c, n) => (c.ambush ? { ...t, mult: t.mult + n } : t),
  brasa: (t, c, n) => ({ ...t, mult: t.mult + c.links * n }),
  cicatriz: (t, c, n) => ({ ...t, force: t.force + c.lifeLost * n }),
  miolo: (t, c, n) => (c.board === CENTER ? { ...t, mult: t.mult * n } : t),
  clipe: (t, c, n) => ({ ...t, mult: t.mult + c.neighbors * n }),
  margem: (t, c, n) => (c.board !== null && EDGES.includes(c.board) ? { ...t, mult: t.mult + n } : t),
  cofrinho: (t, c, n) => ({ ...t, mult: t.mult + Math.floor(c.purse / COFRINHO_STEP) * n }),
  borracha: (t) => t, // age no empate: ver `tieHit`
  ultimafolha: (t, c, n) => (c.lifeLeft === 1 ? { ...t, mult: t.mult * n } : t),
  regua: (t, c, n) => (c.kind === 'straight' ? { ...t, force: t.force + n } : t),
  lupa: (t, c, n) => ({ ...t, force: t.force + c.empties * n }),
  fita: (t) => t, // segura dano: ver o motor
  bilhete: (t) => t, // rende ouro: ver a run
  elastico: (t, c, n) => ({ ...t, mult: t.mult + c.spent * n }),
  carimbo: (t, c, n) => (c.repeated ? { ...t, mult: t.mult + n } : t),
  grampeador: (t, c, n) => (c.board !== null && c.closed >= 2 ? { ...t, mult: t.mult + n } : t),
};

const POLISH: Readonly<Record<FinishId, (t: Tally) => Tally>> = {
  verniz: (t) => ({ ...t, force: t.force + FINISHES.verniz }),
  purpurina: (t) => ({ ...t, mult: t.mult + FINISHES.purpurina }),
  folhadeouro: (t) => t,
  vegetal: (t) => t,
};

export function scoreHit(ctx: HitContext, relics: readonly OwnedRelic[], config: BattleConfig): ScoredHit {
  let tally: Tally = config.base[ctx.kind];
  const steps: ScoreStep[] = [{ source: 'base', force: tally.force, mult: tally.mult }];
  const step = (source: ScoreStep['source'], next: Tally): void => {
    if (next.force === tally.force && next.mult === tally.mult) return;
    tally = next;
    steps.push({ source, force: next.force, mult: next.mult });
  };
  /** Folha: soma ao Mult conforme o nível, tantas vezes quanto pedido. */
  const sheet = (id: SheetId, times = 1): void => step(id, { ...tally, mult: tally.mult + times * config.sheets[id] * SHEET_STEP[id] });
  sheet(ctx.kind);
  if (config.chainMult) {
    step('chain', { ...tally, mult: tally.mult + ctx.links });
    sheet('chainMult', ctx.links);
  }
  step('velha', { ...tally, mult: tally.mult + ctx.velha * config.velha.mult });
  sheet('velhaMult', ctx.velha);
  if (ctx.sharp && ctx.kind !== 'execution') step('sharp', { ...tally, mult: tally.mult + SHARP_MULT });
  for (const { id, level, finish } of relics) {
    step(id, RELICS[id](tally, ctx, RELIC_LEVELS[id][level]));
    if (finish !== undefined) step(finish, POLISH[finish](tally));
  }
  if (ctx.first && ctx.kind !== 'execution') step('apontador', { ...tally, mult: tally.mult * config.boons.firstHit });
  // Força para cima: a conta continua em números inteiros.
  if (ctx.repeated && ctx.kind !== 'execution') step('repeat', { ...tally, force: Math.ceil(tally.force / config.repeatDivisor) });
  return { kind: ctx.kind, board: ctx.board, steps, damage: tally.force * tally.mult };
}

/** Borracha: quadrante empatado causa dano fixo, sem gastar Velha nem corrente. */
export function tieHit(board: number, relics: readonly OwnedRelic[]): ScoredHit | null {
  const relic = relics.find((r) => r.id === 'borracha');
  if (relic === undefined) return null;
  const damage = RELIC_LEVELS.borracha[relic.level];
  return { kind: 'tie', board, steps: [{ source: 'borracha', force: damage, mult: 1 }], damage };
}
