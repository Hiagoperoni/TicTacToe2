/** Caminho da campanha (SPEC-019 §2.1): um inimigo por luta, sorteado pela semente. */

import { ENEMY_IDS, FIGHT_COUNT, type EnemyId } from '../contracts';
import { createRng } from '../ai/rng';
import { CAMPAIGN } from './config';

const PATH_STRIDE = 32_452_843;

/** Abertos desde o começo; os outros vêm do progresso. */
export const FIRST_ENEMIES: readonly EnemyId[] = ENEMY_IDS.slice(0, FIGHT_COUNT);

export function drawPath(seed: number, pool: readonly EnemyId[], fresh: readonly EnemyId[]): readonly EnemyId[] {
  const rng = createRng(seed + PATH_STRIDE);
  return CAMPAIGN.map(([first, rival]) => {
    const heads = rng.nextInt(2) === 1; // sorteia sempre: abrir um inimigo não muda as outras lutas
    if (rival === undefined || !pool.includes(rival)) return first;
    return fresh.includes(rival) || heads ? rival : first;
  });
}
