import { describe, expect, it } from 'vitest';
import { ENEMY_IDS, INKS, NOTEBOOK_IDS, RELIC_IDS, RunStateSchema, type Branch, type RunState } from '@ttt/shared/contracts';
import { createRng } from '@ttt/shared/ai/rng';
import { isConsistent, runEngine as engine } from '@ttt/shared/run';
import { ended } from './helpers';

/** As lutas em si já são sorteadas em battle/random-play; aqui varia a run em volta. */
function randomRun(seed: number): RunState {
  const rng = createRng(seed);
  const setup = { notebook: NOTEBOOK_IDS[rng.nextInt(NOTEBOOK_IDS.length)]!, ink: INKS[rng.nextInt(INKS.length)]!, relicPool: RELIC_IDS, enemyPool: ENEMY_IDS };
  let run = engine.start(seed, setup);
  while (run.stage !== 'won' && run.stage !== 'lost') {
    if (run.stage === 'turn') {
      run = rng.next() < 0.7 ? engine.turnPage(run) : engine.finish(run);
      continue;
    }
    if (run.stage === 'map') {
      run = engine.choose(run, rng.nextInt(engine.view(run).choices.length) as Branch);
      continue;
    }
    if (run.stage === 'fight') {
      run = engine.settle(run, ended(run, rng.next() < 0.93 ? 'won' : 'lost', 1 + rng.nextInt(run.life)));
      continue;
    }
    const pick = rng.nextInt(7);
    const relic = run.loadout.relics[0];
    if (pick < 4 && engine.canBuy(run, pick) === 'ok') run = engine.buy(run, pick);
    else if (pick === 4 && relic !== undefined && engine.rules(run).canSell) run = engine.sell(run, relic.id);
    else if (pick === 5 && run.gold >= engine.rerollPrice(run)) run = engine.reroll(run);
    else if (pick === 6) run = engine.leaveShop(run);
    if (!RunStateSchema.safeParse(run).success || !isConsistent(run) || run.life > engine.rules(run).playerLife) throw new Error(`estado inválido na semente ${seed}`);
  }
  return run;
}

describe('SPEC-015 I13 · SPEC-018 I5: runs aleatórias, com cadernos, tintas e páginas em branco', () => {
  it('200 terminam, sempre em estado válido', () => {
    const ends = new Set(Array.from({ length: 200 }, (_, seed) => randomRun(seed).stage));
    expect(ends).toEqual(new Set(['won', 'lost']));
  });
});
