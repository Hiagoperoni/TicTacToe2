import { describe, expect, it } from 'vitest';
import { runEngine as engine } from '@ttt/shared/run';
import { ended } from './helpers';

const at = (fight: number, gold: number) => ({ ...engine.start(1), fight, gold });

describe('SPEC-015 I3–I4: ouro e juros', () => {
  it.each([[0, 0, 5], [4, 0, 1], [5, 1, 5], [9, 1, 1], [24, 4, 1], [25, 5, null], [80, 5, null]])('%i de ouro rende %i', (gold, now, toNext) => {
    expect(engine.interest(gold)).toEqual({ now, toNext });
  });

  it('exemplo da SPEC: 11 guardados, luta 3 sem perder vida', () => {
    const run = at(3, 11);
    const next = engine.settle(run, ended(run));
    expect([next.lastIncome, next.gold, next.stage]).toEqual([{ interest: 2, prize: 7, flawless: 2 }, 22, 'shop']);
  });

  it('perder vida tira só o bônus; os prêmios seguem a luta', () => {
    const totals = [1, 2, 3, 4].map((fight) => engine.settle(at(fight, 0), ended(at(fight, 0), 'won', 3)).gold);
    expect(totals).toEqual([8, 6, 7, 8]);
  });
});
