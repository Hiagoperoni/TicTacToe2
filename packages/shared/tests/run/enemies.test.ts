import { describe, expect, it } from 'vitest';
import { ENEMY_IDS } from '@ttt/shared/contracts';
import { ENEMIES, FOES, RIVALS, STAGE_BOSSES } from '@ttt/shared/run';

describe('SPEC-015 I2 · SPEC-023 §2.3: inimigos', () => {
  it('golpes na ordem da SPEC; todo inimigo é chefe de uma etapa', () => {
    expect(ENEMY_IDS.map((id) => ENEMIES[id].phases[0]!.strike)).toEqual(['shuffle', 'rotate', 'none', 'rush', 'echo', 'nibble', 'redirect', 'none', 'erase']);
    expect(STAGE_BOSSES.flat().sort()).toEqual([...ENEMY_IDS].sort());
    ENEMY_IDS.forEach((id) => expect(ENEMIES[id].phases).toHaveLength(3));
    expect(new Set(RIVALS.flat()).size).toBe(8);
  });
  it('a vida sobe do lacaio ao chefe e de uma etapa à outra', () => {
    const weakest = STAGE_BOSSES.map((ids) => Math.min(...ids.map((id) => ENEMIES[id].life)));
    const strongest = STAGE_BOSSES.map((ids) => Math.max(...ids.map((id) => ENEMIES[id].life)));
    weakest.forEach((life, i) => {
      expect(FOES.minion.life[i]!).toBeLessThan(life);
      if (i > 0) expect(FOES.minion.life[i]!).toBeLessThan(FOES.elite.life[i]!);
      if (i > 0) expect(FOES.elite.life[i]!).toBeLessThan(life);
      if (i > 0) expect(life).toBeGreaterThan(strongest[i - 1]!);
    });
  });
});
