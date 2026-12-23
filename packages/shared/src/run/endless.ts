/** Páginas em branco (SPEC-018 §2.3): quem vem em cada luta e quão mais forte. */

import { FIGHT_COUNT, type EnemyId, type RunState } from '../contracts';
import { createRng } from '../ai/rng';
import { ENEMIES, RUN_CONFIG } from './config';

const PAGE_STRIDE = 49_979_687;

/** 0 na campanha; 1, 2, 3… nas páginas em branco. */
export const pageOf = (fight: number): number => Math.max(0, fight - FIGHT_COUNT);

/** Inimigo de uma luta. Nas páginas, sorteado entre os abertos, sem repetir o anterior. */
export function enemyAt({ seed, path, enemyPool }: Pick<RunState, 'seed' | 'path' | 'enemyPool'>, fight: number): EnemyId {
  if (fight <= FIGHT_COUNT) return path[fight - 1]!;
  let enemy = path[FIGHT_COUNT - 1]!;
  for (let page = 1; page <= pageOf(fight); page++) {
    const others = enemyPool.filter((id) => id !== enemy && id !== 'aprendiz') // o Aprendiz não volta;
    enemy = others[createRng(seed + page * PAGE_STRIDE).nextInt(others.length)]!;
  }
  return enemy;
}

export function lifeAt(enemy: EnemyId, fight: number): number {
  const page = pageOf(fight);
  return page === 0 ? ENEMIES[enemy].life : RUN_CONFIG.endless.life * RUN_CONFIG.endless.lifeGrowth ** page;
}

/** Turnos a menos entre golpes especiais. */
export const soonerAt = (fight: number): number => Math.floor(pageOf(fight) / RUN_CONFIG.endless.soonerEvery);
