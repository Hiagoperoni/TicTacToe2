/**
 * Conta do dano (SPEC-014 §2.2–2.3): base → folha da jogada → corrente → Velha (cada uma com
 * a sua folha) → técnica afiada → relíquias da
 * esquerda para a direita, cada uma com o seu acabamento → Apontador → panela desarmada → repetição (Professora)
 * → mania do borrão. Cada passo que muda a conta é registrado para a tela explicar o dano.
 */

import type { BattleConfig, FinishId, HitKind, OwnedRelic, QuirkId, RelicId, ScoredHit, ScoreStep, SheetId } from '../contracts/battle';
import { BLAST_PER_PIECE, COFRINHO_STEP, DEFUSE_MULT, FINISHES, RELIC_LEVELS, ROW_MULT, SHARP_MULT, SHEET_STEP, relicPower } from './config';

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
  /** Faz duas em linha no tabuleiro grande, e a terceira ainda pode ser sua. */
  readonly row?: boolean;
  /** Na Execução: o Mult do golpe que riscou a linha. */
  readonly carry?: number;
  /** O chefe já estava com metade da vida ou menos. */
  readonly low?: boolean;
  /** Técnicas já usadas na luta. */
  readonly spent: number;
  /** Fechou o quadrante em que a panela ia estourar. */
  readonly defused?: boolean;
}

interface Tally {
  readonly force: number;
  readonly mult: number;
}

const CORNERS: readonly number[] = [0, 2, 6, 8];
const EDGES: readonly number[] = [1, 3, 5, 7];
const CENTER = 4;

type Effect = (t: Tally, ctx: HitContext & { readonly compass?: boolean }, power: number, stack: number) => Tally;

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
  regua: (t, c, n) => (c.kind === 'straight' || (c.compass === true && c.hasDiagonal) ? { ...t, force: t.force + n } : t),
  lupa: (t, c, n) => ({ ...t, force: t.force + c.empties * n }),
  fita: (t) => t, // segura dano: ver o motor
  bilhete: (t) => t, // rende ouro: ver a run
  elastico: (t, c, n) => ({ ...t, mult: t.mult + c.spent * n }),
  carimbo: (t, c, n) => (c.repeated ? { ...t, mult: t.mult + n } : t),
  grampeador: (t, c, n) => (c.board !== null && c.closed >= 2 ? { ...t, mult: t.mult + n } : t),
  carbono: (t) => t, // copia a da direita: ver `scoreHit`
  compasso: (t, c, n) => (c.hasDiagonal ? { ...t, force: t.force + n } : t),
  tesoura: (t) => t, // devolve técnica: ver o motor
  matamoscas: (t, _, n, stack) => ({ ...t, mult: t.mult + Math.floor(stack / n) }),
  caneta: (t) => t, // abre o tabuleiro seguinte na frente: ver o motor
  rabisco: (t) => t, // guarda Velha: ver o motor
};

const POLISH: Readonly<Record<FinishId, (t: Tally) => Tally>> = {
  verniz: (t) => ({ ...t, force: t.force + FINISHES.verniz }),
  purpurina: (t) => ({ ...t, mult: t.mult + FINISHES.purpurina }),
  folhadeouro: (t) => t,
  vegetal: (t) => t,
};

/** Mania do borrão (SPEC-040 §2.4): o que dobra e o que corta a Força. Nenhuma mexe no tabuleiro: isso é coisa de chefe. */
const WHIMS: Readonly<Record<QuirkId, (ctx: HitContext) => 0.5 | 1 | 2>> = {
  slant: ({ kind }) => (kind === 'diagonal' ? 2 : kind === 'straight' ? 0.5 : 1),
  corner: ({ board }) => (board === 4 ? 0.5 : board! % 2 === 0 ? 2 : 1),
  late: ({ closed }) => (closed >= 2 ? 2 : 0.5),
  quick: ({ empties }) => (empties >= 4 ? 2 : empties <= 1 ? 0.5 : 1),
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
  const compass = relics.some((r) => r.id === 'compasso');
  if (ctx.kind === 'straight' || ctx.kind === 'diagonal') sheet(ctx.kind);
  if (compass && ctx.kind === 'diagonal') sheet('straight');
  if (ctx.board !== null && ctx.closed >= 2) sheet('double');
  if (ctx.low === true) sheet('execution');
  if (ctx.row === true) step('row', { ...tally, mult: tally.mult + ROW_MULT });
  if (config.chainMult) {
    step('chain', { ...tally, mult: tally.mult + ctx.links });
    sheet('chainMult', ctx.links);
  }
  step('velha', { ...tally, mult: tally.mult + ctx.velha * config.velha.mult });
  sheet('velhaMult', ctx.velha);
  if (ctx.sharp && ctx.kind !== 'execution') step('sharp', { ...tally, mult: tally.mult + SHARP_MULT });
  relics.forEach(({ id, level, finish, stack = 0 }, i) => {
    const right = id === 'carbono' ? relics[i + 1] : undefined;
    const [effect, power, blocks] = right === undefined ? [RELICS[id], RELIC_LEVELS[id][level], stack] : [RELICS[right.id], RELIC_LEVELS[right.id][right.level], right.stack ?? 0];
    step(id, effect(tally, { ...ctx, compass }, power, blocks));
    if (finish !== undefined) step(finish, POLISH[finish](tally));
  });
  if (ctx.first && ctx.kind !== 'execution') step('apontador', { ...tally, mult: tally.mult * config.boons.firstHit });
  if (ctx.defused === true) step('defuse', { ...tally, mult: tally.mult * DEFUSE_MULT });
  // Força para cima: a conta continua em números inteiros.
  if (ctx.repeated && ctx.kind !== 'execution') step('repeat', { ...tally, force: Math.ceil(tally.force / config.repeatDivisor) });
  const whim = config.quirk === null || ctx.board === null ? 1 : WHIMS[config.quirk](ctx);
  step('quirk', { ...tally, force: Math.ceil(tally.force * whim) });
  if (ctx.carry !== undefined) step('carry', { ...tally, mult: Math.max(tally.mult, ctx.carry) });
  return { kind: ctx.kind, board: ctx.board, steps, damage: tally.force * tally.mult };
}

/** Borracha: quadrante empatado causa dano fixo, sem gastar Velha nem corrente. */
export function tieHit(board: number, relics: readonly OwnedRelic[]): ScoredHit | null {
  const damage = relicPower(relics, 'borracha');
  if (damage === 0) return null;
  return { kind: 'tie', board, steps: [{ source: 'borracha', force: damage, mult: 1 }], damage };
}

/** Bombinha: dano por peça, sem gastar Velha nem corrente. */
export function blastHit(board: number, pieces: number): ScoredHit {
  const damage = pieces * BLAST_PER_PIECE;
  return { kind: 'blast', board, steps: [{ source: 'blast', force: damage, mult: 1 }], damage };
}

/** Lustrado, ele sente metade. */
export function dulled(hit: ScoredHit): ScoredHit {
  const { force, mult } = hit.steps[hit.steps.length - 1]!;
  const half = Math.ceil(force / 2);
  return { ...hit, steps: [...hit.steps, { source: 'shine', force: half, mult }], damage: half * mult };
}
