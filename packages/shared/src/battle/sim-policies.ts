/** Como os jogadores simulados escolhem (SPEC-014 §5.3 · SPEC-018 §5.2). */

import { TECHNIQUE_IDS, type BattleState, type TechniqueUse } from '../contracts/battle';
import { BOARD_COUNT, WIN_MASKS, bitCount, legalMoves, type Move } from '../domain';
import type { Rng } from '../ai/rng';
import { battleEngine as engine } from './engine';

export interface Plan {
  readonly gain: number;
  readonly technique: TechniqueUse | null;
  readonly move: Move | null;
}

function techniqueTargets(b: BattleState): TechniqueUse[] {
  const uses: TechniqueUse[] = [];
  for (const id of TECHNIQUE_IDS) {
    if (b.techniques[id].uses === 0) continue;
    if (id === 'carousel') {
      uses.push({ id });
      continue;
    }
    for (let a = 0; a < BOARD_COUNT; a++) {
      if (id !== 'swap') uses.push({ id, board: a });
      else for (let c = a + 1; c < BOARD_COUNT; c++) uses.push({ id, a, b: c });
    }
  }
  return uses.filter((use) => engine.canUse(b, use));
}

/** Lance de maior dano imediato; sem dano, o que mais junta Velha. `gain` 0: nenhum serve. */
function bestMove(b: BattleState): { readonly gain: number; readonly move: Move | null } {
  let best: { gain: number; move: Move | null } = { gain: 0, move: null };
  for (const move of legalMoves(b.game)) {
    const after = engine.playMove(b, move);
    // Bloquear vale menos que qualquer golpe, mas mais que um lance qualquer.
    const gain = b.bossLife - after.bossLife || (after.velha - b.velha) / 10;
    if (gain > best.gain) best = { gain, move };
  }
  return best;
}

/** Jogador Combo: maior dano neste turno, com técnica só quando ela o aumenta. */
export function comboPlan(b: BattleState): Plan {
  let best: Plan = { ...bestMove(b), technique: null };
  for (const technique of techniqueTargets(b)) {
    const after = engine.useTechnique(b, technique);
    const dealt = b.bossLife - after.bossLife;
    // Se a técnica já encerrou o tabuleiro ou a luta, o lance seguinte é decidido depois.
    const follow = after.status === 'fighting' && after.boardNumber === b.boardNumber ? bestMove(after) : { gain: 0, move: null };
    if (dealt + follow.gain > best.gain) best = { gain: dealt + follow.gain, technique, move: follow.move };
  }
  return best;
}

const LIFE_WORTH = 45;
const VELHA_WORTH = 12;
/** Lances examinados a fundo por turno, e por técnica experimentada. */
const DEEP = { plain: 12, technique: 2 } as const;

/** O pior que o inimigo pode fazer no lance seguinte, em pontos. */
export function danger(b: BattleState): number {
  if (b.status !== 'fighting' || b.game.player !== 2) return 0;
  let worst = 0;
  for (const reply of legalMoves(b.game)) {
    const after = engine.bossMove(b, reply);
    worst = Math.max(worst, after.status === 'lost' ? 1_000 : (b.playerLife - after.playerLife) * LIFE_WORTH);
  }
  return worst;
}

const worth = (from: BattleState, to: BattleState): number => (to.status === 'won' ? 10_000 : from.bossLife - to.bossLife + (to.velha - from.velha) * VELHA_WORTH);

/**
 * Jogador Cuidadoso, mais perto de uma pessoa: pesa o dano que causa contra o que a
 * resposta pode custar. Joga também quando não há dano, para não abrir a guarda.
 */
export function carefulPlan(b: BattleState): Plan {
  let best = { gain: -Infinity, technique: null as TechniqueUse | null, move: null as Move | null };
  const look = (from: BattleState, technique: TechniqueUse | null, limit: number, cost: number): void => {
    const near = legalMoves(from.game)
      .map((move) => ({ move, after: engine.playMove(from, move) }))
      .map((m) => ({ ...m, gain: worth(b, m.after) }))
      .sort((x, y) => y.gain - x.gain)
      .slice(0, limit);
    for (const { move, after, gain } of near) {
      const total = gain - danger(after) - cost;
      if (total > best.gain) best = { gain: total, technique, move };
    }
  };
  look(b, null, DEEP.plain, 0);
  for (const technique of techniqueTargets(b)) {
    const after = engine.useTechnique(b, technique);
    if (after.status === 'fighting' && after.boardNumber === b.boardNumber) look(after, technique, DEEP.technique, 25);
    else if (worth(b, after) - 25 > best.gain) best = { gain: worth(b, after) - 25, technique, move: null };
  }
  return best;
}

/** O quanto uma pessoa média enxerga em cada turno. */
const MEDIUM = {
  /** Chance de notar um lance que dá dano ou bloqueia; os outros são todos iguais para ela. */
  notices: 0.85,
  /** Chance de olhar o que o chefe pode responder. */
  looksAhead: 0.5,
  /** Chance de lembrar das técnicas, e quantas opções experimenta. */
  remembers: 0.5,
  tries: 6,
  /** Lances que compara antes de decidir, e o erro na conta de cada um. */
  compares: 6,
  blur: 0.25,
  /** Pôr duas em linha com a terceira livre: todo mundo que conhece jogo da velha tenta. */
  pair: 8,
} as const;

/** O lance deixou uma linha do quadrante com duas peças do jogador e a terceira livre. */
function makesPair({ game }: BattleState, { board, cell }: Move): boolean {
  const [mine, taken] = [game.x[board]!, game.x[board]! | game.o[board]!];
  return WIN_MASKS.some((line) => (line & (1 << cell)) !== 0 && bitCount(line & mine) === 2 && (line & ~taken) !== 0);
}

/**
 * Jogador Médio: a pessoa para quem a História é calibrada. Vê o golpe que está na cara, mas
 * calcula no olho, às vezes não confere a resposta do chefe e às vezes esquece das técnicas.
 */
export function mediumPlan(b: BattleState, rng: Rng): Plan {
  const careful = rng.next() < MEDIUM.looksAhead;
  let best = { gain: -Infinity, technique: null as TechniqueUse | null, move: null as Move | null };
  const look = (from: BattleState, technique: TechniqueUse | null, limit: number, cost: number): void => {
    const seen = legalMoves(from.game)
      .map((move) => ({ move, after: engine.playMove(from, move) }))
      .map((m) => ({ ...m, gain: worth(b, m.after) }))
      .map((m) => ({ ...m, gain: m.gain > 0 || !makesPair(m.after, m.move) ? m.gain : m.gain + MEDIUM.pair }))
      .map((m) => ({ ...m, gain: m.gain > 0 && rng.next() >= MEDIUM.notices ? 0 : m.gain * (1 + (rng.next() * 2 - 1) * MEDIUM.blur), tie: rng.next() }))
      .sort((x, y) => y.gain - x.gain || x.tie - y.tie)
      .slice(0, limit);
    for (const { move, after, gain } of seen) {
      const total = gain - (careful ? danger(after) : 0) - cost;
      if (total > best.gain) best = { gain: total, technique, move };
    }
  };
  look(b, null, MEDIUM.compares, 0);
  if (rng.next() >= MEDIUM.remembers) return best;
  const uses = techniqueTargets(b);
  for (let n = Math.min(MEDIUM.tries, uses.length); n > 0; n--) {
    const [technique] = uses.splice(rng.nextInt(uses.length), 1);
    const after = engine.useTechnique(b, technique!);
    if (after.status === 'fighting' && after.boardNumber === b.boardNumber) look(after, technique!, DEEP.technique, 25 + (b.playerLife - after.playerLife) * LIFE_WORTH);
    else if (after.status !== 'lost' && worth(b, after) - 25 > best.gain) best = { gain: worth(b, after) - 25, technique: technique!, move: null };
  }
  return best;
}
