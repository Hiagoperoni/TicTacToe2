import { describe, expect, it } from 'vitest';
import type { BattleConfig, BattleState, StrikeKind, TechniqueUse } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, battleEngine as engine, simpleLoadout } from '@ttt/shared/battle';
import { createRng } from '@ttt/shared/ai/rng';
import { applyMove, legalMoves, type Move } from '@ttt/shared/domain';

/** Casas de um tabuleiro, com folga para o que a Traça e o Autor reabrem. */
const MOVE_LIMIT = 1_500;
const TECHNIQUE_CHANCE = 0.2;

function randomFight(seed: number, check: (b: BattleState) => void, config: BattleConfig = BATTLE_CONFIG, onBoss?: (before: BattleState, move: Move, after: BattleState) => void): BattleState {
  const rng = createRng(seed);
  let b = engine.start(simpleLoadout(['brasa', 'cantoneira', 'cicatriz']), seed, config, seed % 12);
  let turns = 0;
  while (b.status === 'fighting') {
    if (++turns > MOVE_LIMIT) throw new Error(`luta sem fim na semente ${seed}`);
    if (b.game.player === 1 && rng.next() < TECHNIQUE_CHANCE) {
      const board = rng.nextInt(9);
      const use = ([{ id: 'invert', board }, { id: 'rotate', board }, { id: 'swap', a: board, b: rng.nextInt(9) }, { id: 'shuffle', board }, { id: 'gravity', board }, { id: 'carousel' }, { id: 'tear', board }, { id: 'detour', board }] as TechniqueUse[])[rng.nextInt(8)]!;
      if (engine.canUse(b, use)) b = engine.useTechnique(b, use);
      check(b);
      if (b.status !== 'fighting') break;
    }
    const moves = legalMoves(b.game);
    const move = moves[rng.nextInt(moves.length)]!;
    const before = b;
    b = b.game.player === 1 ? engine.playMove(b, move) : engine.bossMove(b, move);
    if (before.game.player === 2) onBoss?.(before, move, b);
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
  it.each<StrikeKind>(['rotate', 'shuffle', 'invert', 'echo', 'rush', 'nibble', 'redirect', 'erase'])('SPEC-017 I7 · SPEC-019 I8: em 200 lutas, o golpe %s é o anunciado', (strike) => {
    const config = { ...BATTLE_CONFIG, greed: { steal: 3, brokeDamage: 1 }, repeatDivisor: 2, phases: BATTLE_CONFIG.phases.map((p) => ({ ...p, strike })) };
    let strikes = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const inRange = (b: BattleState) => {
        if (b.purse < 0 || b.velha < 0 || b.velha > config.velha.max) throw new Error(`fora do limite na semente ${seed}`);
      };
      randomFight(seed, inRange, config, (before, move, after) => {
        const event = after.events.find((e) => e.type === 'strike');
        if (event?.type !== 'strike') return;
        strikes++;
        // O plano visto com o lance do chefe já na mesa.
        expect(event.use).toEqual(engine.strikePlan({ ...before, game: applyMove(before.game, move) }));
      });
    }
    expect(strikes).toBeGreaterThan(200);
  });

  it('mesma sequência, mesmo resultado', () => {
    expect(randomFight(7, () => undefined)).toEqual(randomFight(7, () => undefined));
  });
});
