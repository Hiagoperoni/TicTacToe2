import { describe, expect, it } from 'vitest';
import { RELIC_IDS } from '@ttt/shared/contracts';
import { simpleLoadout } from '@ttt/shared/battle';
import { relicBuilds, simulateFight } from '@ttt/shared/battle/simulate';

const FAST = { playerIterations: 30, bossIterations: { casual: 30, competitivo: 30 } };

describe('SPEC-014 I15: simulação', () => {
  it('gera as 10 combinações de 3 relíquias', () => {
    const builds = relicBuilds(RELIC_IDS.slice(0, 5), 3);
    expect([builds.length, new Set(builds.map(String)).size]).toEqual([10, 10]);
  });
  it.each(['classic', 'combo', 'careful', 'medium'] as const)('mesma semente, mesmo relatório (%s)', (policy) => {
    const run = () => simulateFight(simpleLoadout(['esquadro', 'cantoneira', 'brasa']), policy, 11, FAST);
    const report = run();
    expect(run()).toEqual(report);
    expect(report.playerMoves).toBeGreaterThan(0);
  });
});
