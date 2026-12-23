import { describe, expect, it } from 'vitest';
import { INKS, type Ink } from '@ttt/shared/contracts';
import { ENEMIES, runEngine as engine } from '@ttt/shared/run';
import { atBoss, ended, shopAt } from './helpers';

/** O Apressado, na ilha calma. */
const rush = (ink: Ink) => {
  for (let seed = 0; ; seed++) {
    const run = engine.start(seed, { ink });
    const island = run.map[1]!.islands.findIndex((i) => i.boss === 'apressado' && i.risk === 'calm');
    if (island >= 0) return atBoss(run, 1, island as 0 | 1);
  }
};

const LIFE = ENEMIES.apressado.life;

describe('SPEC-021 I1: a tinta N aplica o peso e o prêmio de 1 a N', () => {
  it('contra o Apressado: vida, golpe, sua vida e pensamento', () => {
    const rows = INKS.map((ink) => {
      const c = engine.battleConfig(rush(ink));
      return [c.bossLife, c.phases.map((p) => p.strikeEvery).join(), c.playerLife, c.phases[0]!.difficulty];
    });
    expect(rows).toEqual([
      [LIFE, '4,3,3', 4, 'competitivo'],
      [Math.round(LIFE * 1.25), '4,3,3', 4, 'competitivo'],
      [Math.round(LIFE * 1.25), '4,3,3', 3, 'competitivo'],
      [Math.round(LIFE * 1.25), '3,2,2', 3, 'mestre'],
    ]);
  });
  it('em troca: ouro por luta, cartas na loja, espaço e páginas', () => {
    const rows = INKS.map((ink) => {
      const run = rush(ink);
      const paid = engine.settle(run, ended(run));
      const shop = shopAt({}, undefined, 1, { ink });
      const { relicSlots, pageBonus } = engine.rules(run);
      return [paid.lastIncome!.prize, shop.offers.length, relicSlots, pageBonus];
    });
    expect(rows).toEqual([[8, 5, 3, 0], [9, 5, 3, 3], [9, 6, 3, 6], [9, 6, 4, 10]]);
  });
  it('quem não tem golpe continua sem', () => {
    expect(engine.battleConfig(atBoss(engine.start(1, { ink: 4 }), 0)).phases[0]).toEqual({ strike: 'none', strikeEvery: 0, difficulty: 'casual' });
  });
  it('soma com o caderno: Capa Dura em Vermelha tem 4 vidas', () => {
    expect(engine.rules({ notebook: 'capadura', ink: 3, relicPool: [], notebookPool: [], enemyPool: [] }).playerLife).toBe(4);
  });
});
