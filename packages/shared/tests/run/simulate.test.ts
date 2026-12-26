import { describe, expect, it } from 'vitest';
import { shopFor, simulateRun } from '@ttt/shared/run/simulate';
import { shopAt } from './helpers';

const FAST = { playerIterations: 30, bossIterations: { iniciante: 30, casual: 30, competitivo: 30 } };

describe('SPEC-015 B4: simulação da run', () => {
  it('mesma semente, mesmo relatório', () => {
    const report = simulateRun('spender', 4, FAST);
    expect(simulateRun('spender', 4, FAST)).toEqual(report);
    expect(report.fights.filter((f) => !f.won)).toHaveLength(report.won ? 0 : 1);
  });
  it('o Médio joga sempre igual com a mesma semente e não gasta o que não tem', () => {
    const report = simulateRun('medium', 4, { ...FAST, policy: 'medium' });
    expect(simulateRun('medium', 4, { ...FAST, policy: 'medium' })).toEqual(report);
    const shop = shopAt({ gold: 9 });
    const after = shopFor(shop, 'medium');
    expect(after).toEqual(shopFor(shop, 'medium'));
    expect(after.gold).toBeGreaterThanOrEqual(0);
    expect(after.gold).toBeLessThan(9);
  });
  it('o Poupador guarda reserva, menos na última loja', () => {
    expect(shopFor(shopAt({ gold: 9 }), 'saver').gold).toBeGreaterThanOrEqual(5);
    expect(shopFor(shopAt({ gold: 9 }, { stage: 2, step: 2 }), 'saver').gold).toBeLessThan(9);
  });
});
