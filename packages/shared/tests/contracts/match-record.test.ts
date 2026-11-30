import { describe, expect, it } from 'vitest';
import { MatchTerminationSchema, endingFromOnline } from '@ttt/shared/contracts';

describe('registro de partida (SPEC-009 B0)', () => {
  it.each([
    [{ winner: 1, reason: 'WIN' }, { winner: 1, termination: 'line' }],
    [{ winner: 2, reason: 'TIMEOUT' }, { winner: 2, termination: 'time' }],
    [{ winner: 1, reason: 'RESIGNATION' }, { winner: 1, termination: 'resignation' }],
    [{ winner: 2, reason: 'WO' }, { winner: 2, termination: 'abandon' }],
    [{ winner: null, reason: 'WIN' }, { winner: null, termination: 'line' }],
  ] as const)('resultado online %o ⇒ fim %o', (result, ending) => {
    expect(endingFromOnline(result)).toEqual(ending);
  });

  it('término desconhecido é rejeitado pelo schema', () => {
    expect(MatchTerminationSchema.safeParse('resignation').success).toBe(true);
    expect(MatchTerminationSchema.safeParse('forfeit').success).toBe(false);
  });
});
