/** Páginas em branco (SPEC-018 §2.3): quem vem em cada luta e quão mais forte. */

import { ENEMY_IDS, FIGHT_COUNT, type EnemyId } from '../contracts';
import { createRng } from '../ai/rng';
import { ENEMIES, RUN_CONFIG } from './config';

const PAGE_STRIDE = 49_979_687;
/** O Aprendiz não volta. */
const POOL: readonly EnemyId[] = ENEMY_IDS.slice(1);
const LAST: EnemyId = ENEMY_IDS[FIGHT_COUNT - 1]!;

/** 0 na campanha; 1, 2, 3… nas páginas em branco. */
export const pageOf = (fight: number): number => Math.max(0, fight - FIGHT_COUNT);

/** Inimigo de uma luta. Nas páginas, sorteado pela semente, sem repetir o anterior. */
export function enemyAt(seed: number, fight: number): EnemyId {
  if (fight <= FIGHT_COUNT) return ENEMY_IDS[fight - 1]!;
  let enemy = LAST;
  for (let page = 1; page <= pageOf(fight); page++) {
    const others = POOL.filter((id) => id !== enemy);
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
