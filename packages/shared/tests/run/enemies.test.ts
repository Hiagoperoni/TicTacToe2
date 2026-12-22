import { describe, expect, it } from 'vitest';
import { ENEMY_IDS } from '@ttt/shared/contracts';
import { ENEMIES } from '@ttt/shared/run';

describe('SPEC-015 I2: inimigos', () => {
  it('golpes na ordem da SPEC e vida sempre crescente', () => {
    expect(ENEMY_IDS.map((id) => ENEMIES[id].phases[0]!.strike)).toEqual(['none', 'none', 'rotate', 'rotate', 'invert']);
    const lives = ENEMY_IDS.map((id) => ENEMIES[id].life);
    expect([...lives].sort((a, b) => a - b)).toEqual(lives);
    ENEMY_IDS.forEach((id) => expect(ENEMIES[id].phases).toHaveLength(3));
  });
});
