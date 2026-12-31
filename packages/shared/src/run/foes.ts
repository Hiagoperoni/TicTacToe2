/** Quem se enfrenta em cada ponto (SPEC-023 §2.3): lacaio, miniboss e chefe. */

import { QUIRK_IDS, type FightNode, type IslandRisk, type QuirkId, type RunState } from '../contracts';
import { createRng } from '../ai/rng';
import { ENEMIES, FOES, RISK, RUN_CONFIG, type EnemyConfig } from './config';
import { islandOf, pageOf, placeKey, stepOf } from './map';

/** Vida sem o peso de caderno e tinta. */
function lifeOf(run: RunState, { rank, enemy }: FightNode, risk: IslandRisk): number {
  const page = pageOf(run);
  const { life, lifeGrowth } = RUN_CONFIG.endless;
  const boss = page === 0 ? ENEMIES[enemy].life : life * lifeGrowth ** page;
  if (rank === 'boss') return boss * RISK[risk].life;
  if (page > 0) return boss * FOES.pageMinion;
  return FOES[rank].life[run.place.stage]!;
}

export interface Foe extends Pick<EnemyConfig, 'phases' | 'greed' | 'repeatDivisor'> {
  readonly life: number;
  readonly headStart: number;
  readonly quirk: QuirkId | null;
  readonly secondPage: boolean;
}

const QUIRK_STRIDE = 23_456_789;
/** Mania do borrão, pela semente e pelo ponto do mapa; a primeira luta de todas não tem nenhuma. */
export const quirkOf = ({ seed, place }: RunState): QuirkId | null => (place.stage === 0 ? null : QUIRK_IDS[createRng(seed + placeKey(place, 0) * QUIRK_STRIDE).nextInt(QUIRK_IDS.length)]!);

export function foeOf(run: RunState, node: FightNode): Foe {
  const life = lifeOf(run, node, islandOf(run)?.risk ?? 'calm');
  const boss = ENEMIES[node.enemy];
  if (node.rank === 'boss') return { ...boss, life, headStart: 0, quirk: null, secondPage: true };
  // Borrão não tem golpe especial nem regra do chefe (SPEC-040 §2.4): a surpresa é do chefe.
  const { difficulty, headStart } = FOES[node.rank];
  const stage = Math.min(run.place.stage, difficulty.length - 1);
  return { phases: boss.phases.map(() => ({ strike: 'none', strikeEvery: 0, difficulty: difficulty[stage]! })), life, headStart: headStart[stage]!, quirk: quirkOf(run), secondPage: false };
}

/** Quem paga o ouro da ilha perigosa: o miniboss, antes da última loja; na ilha que não tem um, o chefe. */
export const payerOf = (run: RunState): FightNode['rank'] => (islandOf(run)?.steps.some(([n]) => n.kind === 'fight' && n.rank === 'elite') ? 'elite' : 'boss');

/** Prêmio de tabela, mais o da ilha e o do desvio: o lacaio que custa uma loja paga mais. */
export const prizeOf = (run: RunState, rank: FightNode['rank']): number =>
  FOES[rank].prize + (rank === 'minion' && stepOf(run).length > 1 ? FOES.minion.detour : 0) + (rank === payerOf(run) ? RISK[islandOf(run)?.risk ?? 'calm'].prize : 0);
