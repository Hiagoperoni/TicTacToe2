/** Posições montadas para ver cada cena na hora (SPEC-030 §2.6). Só no ambiente de desenvolvimento. */

import { battleEngine, techniquesWith } from '@ttt/shared/battle';
import { ENEMY_IDS, RELIC_IDS, TECHNIQUE_IDS, type AiPort, type BattleConfig, type BattleEngine, type BattleLoadout, type BattleState, type EnemyId, type FoeRank, type RelicId, type TechniqueUse } from '@ttt/shared/contracts';
import { isLegalMove, legalMoves, stateFromBoards, type Move } from '@ttt/shared/domain';
import { runEngine } from '@ttt/shared/run';

export const SCENES = ['entrada', 'poder', 'ataque', 'golpe fraco', 'golpe forte', 'diagonal', 'dupla', 'execução', 'chefe perde', 'chefe vence', 'passivas', ...TECHNIQUE_IDS] as const;
export type LabScene = (typeof SCENES)[number];
export const RANKS: readonly FoeRank[] = ['boss', 'elite', 'minion'];

const mask = (...cells: number[]): number => cells.reduce((m, c) => m | (1 << c), 0);
const isTechnique = (scene: LabScene): scene is TechniqueUse['id'] => (TECHNIQUE_IDS as readonly string[]).includes(scene);

/** A luta de verdade contra este inimigo, como sai do mapa. */
function configOf(enemy: EnemyId, rank: FoeRank): BattleConfig {
  for (let seed = 0; seed < 4_000; seed++) {
    const run = runEngine.start(seed, { enemyPool: ENEMY_IDS });
    for (const [stage, { islands }] of run.map.entries()) for (const [island, { boss, steps }] of islands.entries()) {
      const step = boss === enemy ? steps.findIndex(([node]) => node !== undefined && 'rank' in node && node.rank === rank) : -1;
      if (step >= 0) return runEngine.battleConfig({ ...run, stage: 'fight', place: { stage, island, trail: Array<number>(step).fill(0), branch: 0 } } as Parameters<typeof runEngine.battleConfig>[0]);
    }
  }
  throw new Error(`sem luta para ${enemy} ${rank}`);
}

export interface Setup {
  readonly loadout: BattleLoadout;
  readonly config: BattleConfig;
  readonly engine: BattleEngine;
  readonly ai: AiPort;
  /** O que o jogador faz sozinho assim que a luta abre. */
  readonly act: { readonly move: Move } | { readonly use: TechniqueUse } | null;
}

export function setupOf(enemy: EnemyId, rank: FoeRank, scene: LabScene): Setup {
  const foes = scene === 'poder' || scene === 'ataque' || scene === 'chefe vence';
  const x = [mask(0, 5), mask(4, 7), mask(2), mask(1, 6), mask(0, 1, 5), mask(8), mask(3), mask(0, 1, 2), mask(4)];
  const o = [mask(4), mask(0, 2), mask(4, 8), mask(0, 4), mask(4, 8), mask(2, 4), mask(4, 7), mask(3), mask(0, 8)];
  if (foes && scene !== 'poder') o[1] = mask(0, 1);
  if (scene === 'diagonal') [x[4], o[4]] = [mask(0, 4), mask(1, 5)];
  if (scene === 'dupla') [x[4], o[4]] = [mask(0, 1, 5, 8), mask(3, 7)];
  if (scene === 'execução') [x[1], o[1]] = [mask(3, 4, 5), mask(0, 8)];
  const shut = scene === 'tear';
  const game = stateFromBoards({ x, o, activeBoard: foes ? 1 : 4, player: foes ? 2 : 1 });
  const base = configOf(enemy, rank);
  const strong = scene !== 'golpe fraco';
  const power = scene === 'poder';
  const config: BattleConfig = { ...base, relicSlots: RELIC_IDS.length, bossLife: strong && !power ? Math.min(base.bossLife, 240) : 2_000 };
  const relics: readonly RelicId[] = scene === 'passivas' ? RELIC_IDS : scene === 'golpe fraco' ? [] : ['brasa', 'carimbo'];
  const patch: Partial<BattleState> = {
    game,
    strikeIn: scene === 'poder' ? 1 : 5,
    closed: [7],
    lastTechnique: 'shuffle',
    envelope: enemy === 'carteiro' ? 6 : null,
    velha: scene === 'passivas' ? 2 : power && enemy === 'ferro' ? 3 : 0,
    chain: scene === 'passivas' ? 2 : 0,
    bossLife: scene === 'chefe perde' ? 1 : power ? 1_200 : 90_000,
    lastDamage: 600,
    turned: true,
    playerLife: scene === 'chefe vence' ? 1 : base.playerLife,
  };
  const board = shut ? 7 : 4;
  const use = !isTechnique(scene) ? null : scene === 'swap' ? { id: scene, a: 1, b: 3 } : scene === 'carousel' ? { id: scene } : { id: scene, board: scene === 'detour' ? 8 : board };
  return {
    loadout: { relics: relics.map((id) => ({ id, level: 1 })), techniques: techniquesWith(isTechnique(scene) ? 2 : 0) },
    config,
    engine: { ...battleEngine, start: (...args) => ({ ...battleEngine.start(...args), ...patch }) },
    // A cena pede um lance fixo; onde ele não vale, joga o primeiro que valer.
    ai: { request: async ({ state }) => { const wish = { board: 1, cell: scene === 'poder' ? 5 : 2 }; return { id: 0, move: isLegalMove(state, wish) ? wish : legalMoves(state)[0]!, iterations: 1, elapsedMs: 0 }; } },
    act: foes || scene === 'entrada' ? null : use !== null ? { use: use as TechniqueUse } : { move: { board: 4, cell: scene === 'diagonal' ? 8 : 2 } },
  };
}
