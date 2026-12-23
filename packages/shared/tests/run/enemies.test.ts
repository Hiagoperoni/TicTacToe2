import { describe, expect, it } from 'vitest';
import { ENEMY_IDS } from '@ttt/shared/contracts';
import { CAMPAIGN, ENEMIES } from '@ttt/shared/run';

describe('SPEC-015 I2: inimigos', () => {
  it('golpes na ordem da SPEC e vida sempre crescente', () => {
    expect(ENEMY_IDS.map((id) => ENEMIES[id].phases[0]!.strike)).toEqual(['none', 'rotate', 'none', 'rush', 'echo', 'nibble', 'redirect', 'none', 'erase']);
    // Qualquer caminho sobe: o mais forte de uma luta tem menos vida que o mais fraco da seguinte.
    const lives = CAMPAIGN.map((row) => row.map((id) => ENEMIES[id!].life));
    lives.slice(1).forEach((row, i) => expect(Math.min(...row)).toBeGreaterThan(Math.max(...lives[i]!)));
    expect(CAMPAIGN.flat().sort()).toEqual([...ENEMY_IDS].sort());
    ENEMY_IDS.forEach((id) => expect(ENEMIES[id].phases).toHaveLength(3));
  });
});
