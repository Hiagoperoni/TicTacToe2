import { describe, expect, it } from 'vitest';
import type { MatchRecord } from '@ttt/shared/contracts';
import { buildMatchReplay, matchEnding, parseMatchHash, toMatchHash, versusEngine } from '@ttt/shared/versus';
import { randomGame } from './helpers';

function recordOf(seed: number): MatchRecord {
  const actions = randomGame(seed);
  return {
    startFen: null,
    moves: actions.flatMap((a) => (a.kind === 'move' ? [a.move] : [])),
    ending: matchEnding(versusEngine.replay(seed, actions).at(-1)!),
    meta: { kind: 'vs-ai', date: null, timeControl: null, x: 'Você', o: 'IA' },
    versus: { seed, actions },
  };
}

describe('replay e link com poderes (SPEC-032 §5)', () => {
  it('200 partidas vão e voltam pelo link', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const record = recordOf(seed * 9_973);
      const back = parseMatchHash(`#${toMatchHash(record)}`);
      expect(back).toMatchObject({ ok: true, value: { versus: record.versus, moves: record.moves, ending: record.ending } });
    }
  });

  it('P1: cada escolha, uso e lance é um passo', () => {
    const record = recordOf(12);
    const replay = buildMatchReplay(record);
    if (!replay.ok) throw new Error(replay.error.detail);
    expect(replay.value.frames).toHaveLength(record.versus!.actions.length + 1);
    expect(replay.value.frames.slice(1).map((f) => f.action)).toEqual(record.versus!.actions);
  });

  it('link adulterado dá erro, nunca exceção', () => {
    const good = toMatchHash(recordOf(5))!;
    const tail = good.slice(good.indexOf('.', good.indexOf('.') + 1) + 1);
    const bad = ['2.', '2.zz', '2.5.x', '2.5.c9', '2.5.0', '2.5.u', '2.5.u2', '2.5.0099', '2.5.c1', '2.zzzzzzz.00', `2.5.${'00'.repeat(150)}`, `2.6.${tail}`];
    for (const value of bad) expect(parseMatchHash(`#replay=${value}`), value).toMatchObject({ ok: false });
    for (let i = good.indexOf('.') + 1; i < good.length; i++) expect(() => parseMatchHash(`#${good.slice(0, i)}9${good.slice(i + 1)}`)).not.toThrow();
  });

  it('partida clássica e link `1.` seguem como sempre', () => {
    expect(parseMatchHash('#replay=1.44')).toMatchObject({ ok: true, value: { moves: [{ board: 4, cell: 4 }] } });
    expect(parseMatchHash('#room=abc')).toBeNull();
  });
});
