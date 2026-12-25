/** Mapa de mentira (SPEC-023 A3): cada situação que a tela precisa saber mostrar. */

import type { MapView } from '@ttt/shared/contracts';

const base: MapView = { steps: 6, choices: [], visited: [], boss: 'moinho', stepsToBoss: 3, locked: null };

export const MAPS = {
  islands: { ...base, steps: 0, boss: null, stepsToBoss: null, choices: [{ kind: 'island', boss: 'moinho', risk: 'calm', life: 360, payer: 'elite' }, { kind: 'island', boss: 'traca', risk: 'dangerous', life: 324, payer: 'elite' }] },
  locked: { ...base, steps: 0, boss: null, stepsToBoss: null, choices: [{ kind: 'island', boss: 'espelho', risk: 'calm', life: 1030, payer: 'elite' }], locked: 'autor' },
  fork: { ...base, visited: [{ kind: 'fight', rank: 'minion', enemy: 'moinho' }], choices: [{ kind: 'fight', rank: 'minion', enemy: 'moinho', life: 140, prize: 4, loot: 'cola', quirk: null }, { kind: 'shop', stalls: ['care', 'velha'] }] },
  boss: { ...base, stepsToBoss: 0, choices: [{ kind: 'fight', rank: 'boss', enemy: 'moinho', life: 360, prize: 8, loot: null, quirk: null }] },
} as const satisfies Record<string, MapView>;
