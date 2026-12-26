/**
 * Inimigos da campanha (SPEC-017 · SPEC-019 · SPEC-030). A ordem é a do salvamento: os novos entram
 * sempre no fim.
 */

export const ENEMY_IDS = ['aprendiz', 'moinho', 'agiota', 'apressado', 'espelho', 'traca', 'carteiro', 'professora', 'autor', 'gato', 'panela', 'diario', 'branco', 'trofeu', 'bicho'] as const;
export type EnemyId = (typeof ENEMY_IDS)[number];
