import { describe, expect, it } from 'vitest';
import type { RunState } from '@ttt/shared/contracts';
import { RISK, runEngine as engine } from '@ttt/shared/run';
import { atBoss, ended, placed } from './helpers';

/** Chefe da segunda ilha, sem a ilha perigosa mudar nada no prêmio dele. */
const boss = (gold: number, id = 'moinho'): RunState => {
  for (let seed = 0; ; seed++) {
    const run = engine.start(seed);
    const island = run.map[1]!.islands.findIndex((i) => i.boss === id);
    if (island >= 0) return { ...atBoss(run, 1, island as 0 | 1), gold };
  }
};

/** O chefe paga 2 a mais na ilha calma e 6 na perigosa (SPEC-038 §2.1). */
const prizeAt = (run: RunState): number => 8 + RISK[run.map[1]!.islands[run.place.island!]!.risk].prize;

describe('SPEC-015 I3–I4: ouro e juros', () => {
  it.each([[0, 0, 5], [4, 0, 1], [5, 1, 5], [9, 1, 1], [24, 4, 1], [25, 5, null], [80, 5, null]])('%i de ouro rende %i', (gold, now, toNext) => {
    expect(engine.interest({ ...engine.start(1), gold })).toEqual({ now, toNext });
  });

  it('chefe: 11 guardados, sem perder vida', () => {
    const next = engine.settle(boss(11), ended(boss(11)));
    expect([next.lastIncome, next.gold, next.stage]).toEqual([{ interest: 2, prize: prizeAt(boss(11)), flawless: 2, items: 0 }, 15 + prizeAt(boss(11)), 'map']);
  });

  it('SPEC-023 §2.3: lacaio não paga juros nem o bônus sem dano; miniboss paga os dois (SPEC-030 §2.8)', () => {
    const income = (stage: number) => {
      const run = { ...placed(engine.start(1), { stage, step: 0 }), gold: 30 };
      return engine.settle(run, ended(run)).lastIncome;
    };
    expect(income(1)).toEqual({ interest: 0, prize: 5, flawless: 0, items: 0 });
    expect(income(2)).toEqual({ interest: 5, prize: 10, flawless: 2, items: 0 });
  });

  it('SPEC-017 I6: o Agiota paga juros em dobro, até 10, sobre o ouro que sobrou', () => {
    const settle = (purse: number) => engine.settle(boss(30, 'agiota'), { ...ended(boss(30, 'agiota')), purse });
    expect([settle(12).lastIncome!.interest, settle(12).gold]).toEqual([4, 12 + 4 + prizeAt(boss(30, 'agiota')) + 2]);
    expect(settle(60).lastIncome!.interest).toBe(10);
    expect(engine.settle(boss(60), ended(boss(60))).lastIncome!.interest).toBe(5);
  });
});
