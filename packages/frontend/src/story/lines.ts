/**
 * Quem fala o quê (SPEC-030 §2.8). As falas contam a história do Bento aos poucos; nenhuma pede
 * toque, e nenhuma atrasa a luta. Texto só em `locales`.
 */

import type { BattleEvent, BattleState, EnemyId, FoeRank, RunState } from '@ttt/shared/contracts';
import { pageOf } from '@ttt/shared/run';
import type { MessageKey, Translate } from '../i18n/types';

/** `page`: narração, sem retrato. */
export interface Speech {
  readonly who: 'foe' | 'ana' | 'clipe' | 'page';
  readonly text: string;
}

/** Uma de `count` frases, sempre a mesma para a mesma semente. */
const nth = (seed: number, count: number): number => (Math.abs(Math.trunc(seed)) % count) + 1;
/**
 * Lugar da luta na história: vizinhas nunca sorteiam a mesma frase. A fala de depois sai de outro
 * pedaço da semente, para as duas não andarem sempre em par.
 */
export const taleSeed = (run: Pick<RunState, 'seed' | 'place'>, when: 'before' | 'after' = 'before'): number =>
  (when === 'before' ? run.seed : Math.floor(run.seed / 5)) % 5 + run.place.stage * 3 + run.place.trail.length + pageOf(run) * 3;
const pickOf = (t: Translate, group: string, count: number, seed: number): string => t(`${group}.${nth(seed, count)}` as MessageKey);

export interface Meeting {
  readonly enemy: EnemyId;
  readonly rank: FoeRank;
  /** Já se enfrentaram neste aparelho. */
  readonly known: boolean;
  /** A primeira luta de todas. */
  readonly first: boolean;
  readonly seed: number;
}

export function openingTalk(t: Translate, { enemy, rank, known, first, seed }: Meeting): readonly Speech[] {
  if (rank === 'boss') {
    if (known) return [{ who: 'foe', text: t(`talk.${enemy}.again`) }];
    return [{ who: 'foe', text: t(`talk.${enemy}.enter`) }, { who: 'ana', text: t(`talk.${enemy}.reply`) }];
  }
  if (first) return [{ who: 'page', text: t('blot.first') }];
  return [{ who: 'page', text: rank === 'elite' ? pickOf(t, 'blot.big.before', 5, seed) : pickOf(t, 'blot.before', 5, seed) }];
}

export function victoryTalk(t: Translate, enemy: EnemyId, rank: FoeRank, seed: number): readonly Speech[] {
  if (rank !== 'boss') return [{ who: 'page', text: rank === 'elite' ? pickOf(t, 'blot.big.after', 5, seed) : pickOf(t, 'blot.after', 5, seed) }];
  return [{ who: 'foe', text: t(`talk.${enemy}.fall`) }, { who: 'ana', text: t(`talk.${enemy}.last`) }];
}

/** `early`: caiu logo no começo da história. */
export function defeatTalk(t: Translate, enemy: EnemyId, rank: FoeRank, seed: number, early: boolean): readonly Speech[] {
  const page: Speech = { who: 'page', text: early ? t('lost.early') : pickOf(t, 'lost', 4, seed) };
  return rank === 'boss' ? [{ who: 'foe', text: t(`talk.${enemy}.win`) }, page] : [page];
}

export const homeLine = (t: Translate, seed: number): string => pickOf(t, 'home.line', 4, seed);
export const clipeLine = (t: Translate, seed: number, last: boolean): string => (last ? t('clipe.last') : pickOf(t, 'clipe', 13, seed));

export type Cue = 'power' | 'half';

/** O que o chefe tem a dizer do que acabou de acontecer; cada deixa vale uma vez por luta. */
export function cueOf(battle: BattleState, mine: readonly BattleEvent[], boss: readonly BattleEvent[], said: ReadonlySet<Cue>): Cue | null {
  if (battle.status !== 'fighting') return null;
  const repeated = mine.some((e) => e.type === 'bossHit' && e.hit.steps.some((s) => s.source === 'repeat'));
  const power = repeated || boss.some((e) => (e.type === 'strike' && (e.use !== null || e.kind === 'rush')) || e.type === 'goldStolen');
  if (power && !said.has('power')) return 'power';
  return battle.bossLife * 2 <= battle.config.bossLife && !said.has('half') ? 'half' : null;
}
