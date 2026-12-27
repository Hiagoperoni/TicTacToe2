/**
 * IA da partida com poderes (SPEC-032 §3): decide o turno inteiro — carta, uso e lance. Testar um
 * uso é aplicá-lo, buscar pouco e comparar com não usar; o lance sai da busca clássica. Ela não
 * prevê poderes futuros. Tudo por iterações e semente: o relógio só limita a busca do lance.
 */

import type { Difficulty } from '../ai/difficulty';
import { createAiEngine } from '../ai/engine';
import { search, type MctsOptions } from '../ai/mcts';
import { createRng, type Rng } from '../ai/rng';
import type { TechniqueUse } from '../contracts/battle';
import type { VersusAction, VersusState } from '../contracts/versus';
import { legalMoves, type GameState, type Move, type Player } from '../domain';
import { isStrong } from './config';
import { turnOf, versusEngine as engine } from './engine';
import { legalUses } from './uses';

export interface VersusSkill {
  /** Chance de olhar os poderes neste turno. */
  readonly looks: number;
  /** Quantos usos experimenta. */
  readonly tries: number;
  /** `false`: usa sem pensar. */
  readonly judges: boolean;
  /** Como escolhe a carta. */
  readonly picks: 'random' | 'strong' | 'best';
}

export const VERSUS_SKILLS: Readonly<Record<Difficulty, VersusSkill>> = {
  iniciante: { looks: 0.25, tries: 1, judges: false, picks: 'random' },
  casual: { looks: 0.5, tries: 6, judges: true, picks: 'strong' },
  competitivo: { looks: 1, tries: 12, judges: true, picks: 'best' },
  mestre: { looks: 1, tries: Infinity, judges: true, picks: 'best' },
};

/** Iterações para peneirar, para confirmar os finalistas, e o ganho que paga a carta (valor de -1 a 1). */
export interface Judge {
  readonly screen: number;
  readonly confirm: number;
  readonly finalists: number;
  readonly margin: number;
}

export const JUDGE: Judge = { screen: 100, confirm: 500, finalists: 3, margin: 0.18 };

const TURN_STRIDE = 104_729;

/** Valor da posição para quem está na vez. */
function valueOf(game: GameState, me: Player, seed: number, iterations: number): number {
  if (game.status !== 'in_progress') return game.winner === me ? 1 : game.winner === null ? 0 : -1;
  const { stats } = search(game, { iterations, timeBudgetMs: 0, rollout: 'light', exploration: 1.414, seed });
  return stats.reduce((best, s) => (s.visits > best.visits ? s : best)).value;
}

interface Judged {
  readonly use: TechniqueUse;
  readonly gain: number;
}

/** O uso que mais melhora a posição, entre os que ela experimenta; `null` se não há uso. */
function bestUse(s: VersusState, tries: number, judge: Judge, rng: Rng, seed: number): Judged | null {
  const me = s.game.player;
  const all = legalUses(s).map((use) => ({ use, game: engine.preview(s, use)! }));
  const win = all.find(({ game }) => game.winner === me);
  if (win !== undefined) return { use: win.use, gain: Infinity };
  const rest = [...all];
  const tried = tries >= rest.length ? rest : Array.from({ length: tries }, () => rest.splice(rng.nextInt(rest.length), 1)[0]!);
  // A busca trataria a tranca como eterna, e ela solta logo: vale a média entre trancado e solto.
  const judged = (use: TechniqueUse, game: GameState, at: number, iterations: number): number => {
    const value = valueOf(game, me, at, iterations);
    return use.id === 'lock' ? (value + valueOf(s.game, me, at, iterations)) / 2 : value;
  };
  const finalists = tried
    .map((t) => ({ ...t, value: judged(t.use, t.game, seed, judge.screen) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, judge.finalists)
    .map((t) => ({ ...t, value: judged(t.use, t.game, seed + 1, judge.confirm) }))
    .sort((a, b) => b.value - a.value);
  const top = finalists[0];
  return top === undefined ? null : { use: top.use, gain: top.value - valueOf(s.game, me, seed + 1, judge.confirm) };
}

function chooseCard(s: VersusState, { picks, tries }: VersusSkill, judge: Judge, rng: Rng, seed: number): VersusAction {
  const cards = s.offer!.cards;
  const strong = cards.findIndex(isStrong);
  let option = rng.nextInt(cards.length);
  if (picks === 'strong' && strong !== -1) option = strong;
  if (picks === 'best') {
    // Como se cada carta já valesse agora: a posição ainda muda pouco até o turno seguinte.
    const me = s.game.player;
    const gains = cards.map((id) => bestUse({ ...s, offer: null, hands: { ...s.hands, [me]: [{ id, readyAt: turnOf(s, me) }] } }, Math.min(tries, 9), judge, rng, seed)?.gain ?? -Infinity);
    option = gains.indexOf(Math.max(...gains));
  }
  return { kind: 'choose', option: option as 0 | 1 | 2 | 3 };
}

/** O turno inteiro de quem está na vez. `think` escolhe o lance da posição que sobrar. */
export function planTurn(state: VersusState, skill: VersusSkill, seed: number, think: (game: GameState, seed: number) => Move | null, judge: Judge = JUDGE): readonly VersusAction[] {
  const me = state.game.player;
  const now = seed + (state.turns[1] + state.turns[2]) * TURN_STRIDE;
  const rng = createRng(now);
  const actions: VersusAction[] = [];
  let s = state;
  const act = (action: VersusAction): void => {
    s = engine.apply(s, action);
    actions.push(action);
  };
  if (s.offer !== null) act(chooseCard(s, skill, judge, rng, now));
  if (!s.usedThisTurn && rng.next() < skill.looks) {
    if (skill.judges) {
      const best = bestUse(s, skill.tries, judge, rng, now);
      if (best !== null && best.gain > judge.margin) act({ kind: 'use', use: best.use });
    } else {
      // Ao acaso, mas nunca um que entregue a partida.
      const uses = legalUses(s).filter((use) => [null, me].includes(engine.preview(s, use)!.winner));
      if (uses.length > 0) act({ kind: 'use', use: uses[rng.nextInt(uses.length)]! });
    }
  }
  if (s.game.status !== 'in_progress') return actions;
  act({ kind: 'move', move: think(s.game, now) ?? legalMoves(s.game)[0]! });
  return actions;
}

export interface VersusAi {
  readonly turn: (state: VersusState, difficulty: Difficulty, seed: number, overrides?: Partial<MctsOptions>) => readonly VersusAction[];
}

export function createVersusAi(judge: Judge = JUDGE): VersusAi {
  const classic = createAiEngine();
  return {
    turn: (state, difficulty, seed, overrides) => planTurn(state, VERSUS_SKILLS[difficulty], seed, (game, s) => classic.think(game, difficulty, s, overrides).move, judge),
  };
}
