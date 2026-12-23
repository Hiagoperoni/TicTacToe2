import { describe, expect, it } from 'vitest';
import { INKS, type Ink } from '@ttt/shared/contracts';
import { runEngine as engine } from '@ttt/shared/run';
import { ended } from './helpers';

const at = (ink: Ink, fight: number) => ({ ...engine.start(1, { ink }), fight });

describe('SPEC-021 I1: a tinta N aplica o peso e o prêmio de 1 a N', () => {
  it('contra o Apressado: vida, golpe, sua vida e pensamento', () => {
    const rows = INKS.map((ink) => {
      const c = engine.battleConfig(at(ink, 4));
      return [c.bossLife, c.phases.map((p) => p.strikeEvery).join(), c.playerLife, c.phases[0]!.difficulty];
    });
    expect(rows).toEqual([
      [380, '4,3,3', 4, 'competitivo'],
      [475, '4,3,3', 4, 'competitivo'],
      [475, '4,3,3', 3, 'competitivo'],
      [475, '3,2,2', 3, 'mestre'],
    ]);
  });
  it('em troca: ouro por luta, cartas na loja, espaço e páginas', () => {
    const rows = INKS.map((ink) => {
      const run = at(ink, 2);
      const shop = engine.settle(run, ended(run));
      const { relicSlots, pageBonus } = engine.rules(run);
      return [shop.lastIncome!.prize, shop.offers.length, relicSlots, pageBonus];
    });
    expect(rows).toEqual([[6, 5, 3, 0], [7, 5, 3, 3], [7, 6, 3, 6], [7, 6, 4, 10]]);
  });
  it('quem não tem golpe continua sem', () => {
    expect(engine.battleConfig(at(4, 1)).phases[0]).toEqual({ strike: 'none', strikeEvery: 0, difficulty: 'casual' });
  });
  it('soma com o caderno: Capa Dura em Vermelha tem 4 vidas', () => {
    expect(engine.rules({ notebook: 'capadura', ink: 3, relicPool: [], notebookPool: [], enemyPool: [] }).playerLife).toBe(4);
  });
});
