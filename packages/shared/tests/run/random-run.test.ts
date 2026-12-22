import { describe, expect, it } from 'vitest';
import { RunStateSchema, type RunState } from '@ttt/shared/contracts';
import { createRng } from '@ttt/shared/ai/rng';
import { runEngine as engine } from '@ttt/shared/run';
import { ended } from './helpers';

/** As lutas em si já são sorteadas em battle/random-play; aqui varia a run em volta. */
function randomRun(seed: number): RunState {
  const rng = createRng(seed);
  let run = engine.start(seed);
  while (run.stage === 'fight' || run.stage === 'shop') {
    if (run.stage === 'fight') {
      run = engine.settle(run, ended(run, rng.next() < 0.9 ? 'won' : 'lost', 1 + rng.nextInt(4)));
      continue;
    }
    const pick = rng.nextInt(7);
    const relic = run.loadout.relics[0];
    if (pick < 4 && engine.canBuy(run, pick) === 'ok') run = engine.buy(run, pick);
    else if (pick === 4 && relic !== undefined) run = engine.sell(run, relic.id);
    else if (pick === 5 && run.gold >= engine.rerollPrice(run)) run = engine.reroll(run);
    else if (pick === 6) run = engine.leaveShop(run);
    if (!RunStateSchema.safeParse(run).success) throw new Error(`estado inválido na semente ${seed}`);
  }
  return run;
}

describe('SPEC-015 I13: runs aleatórias', () => {
  it('200 terminam, sempre em estado válido', () => {
    const ends = new Set(Array.from({ length: 200 }, (_, seed) => randomRun(seed).stage));
    expect(ends).toEqual(new Set(['won', 'lost']));
  });
});
