/** Quem joga em cada nível da IA (SPEC-036 §6): os mesmos chefes da História. */

import type { Difficulty } from '@ttt/shared/ai/difficulty';
import type { EnemyId } from '@ttt/shared/contracts';

export const RIVAL_OF: Readonly<Record<Difficulty, EnemyId>> = { iniciante: 'aprendiz', casual: 'carteiro', competitivo: 'professora', mestre: 'autor' };
