/** Inimigos da campanha (SPEC-017 · SPEC-019): os cinco primeiros são o caminho original. */

export const ENEMY_IDS = ['aprendiz', 'moinho', 'agiota', 'apressado', 'espelho', 'traca', 'carteiro', 'professora', 'autor'] as const;
export type EnemyId = (typeof ENEMY_IDS)[number];

/** Lutas da campanha. */
export const FIGHT_COUNT = 5;
