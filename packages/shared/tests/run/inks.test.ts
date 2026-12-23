import { describe, expect, it } from 'vitest';
import { INKS, type Ink } from '@ttt/shared/contracts';
import { runEngine as engine } from '@ttt/shared/run';
import { ended } from './helpers';

const at = (ink: Ink, fight: number) => ({ ...engine.start(1, { ink }), fight });

describe('SPEC-018 I3: a tinta N aplica as regras de 1 a N', () => {
  it('contra o Apressado, cada tinta só acrescenta a sua', () => {
    const rows = INKS.map((ink) => {
      const run = at(ink, 4);
      const c = engine.battleConfig(run);
      const flawless = engine.settle(run, ended(run, 'won', c.playerLife)).lastIncome!.flawless;
      return [c.bossLife, flawless, c.phases.map((p) => p.strikeEvery).join(), c.playerLife, c.phases[0]!.difficulty];
    });
    expect(rows).toEqual([
      [380, 2, '4,3,3', 4, 'competitivo'],
      [437, 2, '4,3,3', 4, 'competitivo'],
      [437, 0, '4,3,3', 4, 'competitivo'],
      [437, 0, '3,2,2', 4, 'competitivo'],
      [437, 0, '3,2,2', 3, 'competitivo'],
      [437, 0, '3,2,2', 3, 'mestre'],
    ]);
  });
  it('quem não tem golpe continua sem', () => {
    expect(engine.battleConfig(at(6, 1)).phases[0]).toEqual({ strike: 'none', strikeEvery: 0, difficulty: 'casual' });
  });
  it('soma com o caderno: Capa Dura em Vermelha tem 4 vidas', () => {
    expect(engine.rules({ notebook: 'capadura', ink: 5, relicPool: [], notebookPool: [], enemyPool: [] }).playerLife).toBe(4);
  });
});
