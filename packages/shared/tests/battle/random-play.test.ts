import { describe, expect, it } from 'vitest';
import type { BattleState, TechniqueUse } from '@ttt/shared/contracts';
import { battleEngine as engine, simpleLoadout } from '@ttt/shared/battle';
import { createRng } from '@ttt/shared/ai/rng';
import { legalMoves } from '@ttt/shared/domain';

const TECHNIQUE_CHANCE = 0.2;

function randomFight(seed: number, check: (b: BattleState) => void): BattleState {
  const rng = createRng(seed);
  let b = engine.start(simpleLoadout(['brasa', 'cantoneira', 'cicatriz']), seed);
  while (b.status === 'fighting') {
    if (b.game.player === 1 && rng.next() < TECHNIQUE_CHANCE) {
      const board = rng.nextInt(9);
      const use = ([{ id: 'invert', board }, { id: 'rotate', board }, { id: 'swap', a: board, b: rng.nextInt(9) }] as TechniqueUse[])[rng.nextInt(3)]!;
      if (engine.canUse(b, use)) b = engine.useTechnique(b, use);
      check(b);
      if (b.status !== 'fighting') break;
    }
    const moves = legalMoves(b.game);
    const move = moves[rng.nextInt(moves.length)]!;
    b = b.game.player === 1 ? engine.playMove(b, move) : engine.bossMove(b, move);
    check(b);
  }
  return b;
}

describe('SPEC-014 I9: lutas aleatórias', () => {
  it('500 lutas terminam, sem casa dupla e sem vida negativa', () => {
    const results = new Set<string>();
    let overlaps = 0;
    let negatives = 0;
    for (let seed = 1; seed <= 500; seed++) {
      const end = randomFight(seed, (b) => {
        for (let i = 0; i < 9; i++) if ((b.game.x[i]! & b.game.o[i]!) !== 0) overlaps++;
        if (b.playerLife < 0 || b.bossLife < 0) negatives++;
      });
      results.add(end.status);
    }
    expect([overlaps, negatives]).toEqual([0, 0]);
    expect(results).toEqual(new Set(['won', 'lost']));
  });
  it('mesma sequência, mesmo resultado', () => {
    expect(randomFight(7, () => undefined)).toEqual(randomFight(7, () => undefined));
  });
});
