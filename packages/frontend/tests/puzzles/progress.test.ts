import { describe, expect, it } from 'vitest';
import { PUZZLE_PACK } from '@ttt/shared/puzzles';
import { EMPTY_PROGRESS, PROGRESS_KEY, dailyStreak, loadProgress, nextTraining, recordResult } from '../../src/puzzles/progress';

function storage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

describe('progresso de puzzles (SPEC-010 I11)', () => {
  it('só a 1ª tentativa do dia conta; resolvidos acumulam sem repetir', () => {
    const s = storage();
    recordResult(s, 'p2001', 'failed', '2026-11-30');
    const p = recordResult(s, 'p2001', 'solved', '2026-11-30');
    expect(p.daily['2026-11-30']).toBe('failed');
    expect(p.solved).toEqual(['p2001']);
    expect(recordResult(s, 'p2001', 'solved', null).solved).toEqual(['p2001']);
    expect(loadProgress(s)).toEqual(p);
  });

  it('sequência: dias UTC seguidos resolvidos até hoje ou ontem', () => {
    const daily = { '2026-11-27': 'solved', '2026-11-28': 'solved', '2026-11-29': 'solved', '2026-11-25': 'solved' } as const;
    const p = { solved: [], daily };
    expect(dailyStreak(p, '2026-11-29')).toBe(3);
    expect(dailyStreak(p, '2026-11-30')).toBe(3); // hoje ainda não jogado: conta até ontem
    expect(dailyStreak(p, '2026-12-01')).toBe(0);
    expect(dailyStreak({ solved: [], daily: { ...daily, '2026-11-30': 'failed' } }, '2026-11-30')).toBe(3);
    expect(dailyStreak({ solved: [], daily: { '2026-12-31': 'solved', '2027-01-01': 'solved' } }, '2027-01-01')).toBe(2);
  });

  it.each(['lixo', '{"solved":"p1","daily":{}}', '{"solved":["x"],"daily":{}}', '{"solved":[],"daily":{"ontem":"solved"}}', '{"solved":[],"daily":{"2026-11-30":"talvez"}}'])(
    'registro corrompido é descartado: %s',
    (raw) => {
      const s = storage();
      s.setItem(PROGRESS_KEY, raw);
      expect(loadProgress(s)).toEqual(EMPTY_PROGRESS);
      expect(s.data.has(PROGRESS_KEY)).toBe(false);
    },
  );

  it('só ids e datas são salvos (Zero-PII)', () => {
    const s = storage();
    recordResult(s, 'p3007', 'solved', '2026-11-30');
    expect(JSON.parse(s.data.get(PROGRESS_KEY) ?? '{}')).toEqual({ solved: ['p3007'], daily: { '2026-11-30': 'solved' } });
  });

  it('treino: próximo não resolvido do nível, em ciclo depois do atual', () => {
    const level3 = PUZZLE_PACK.filter((p) => p.winIn === 3);
    const first = level3[0]?.id as string;
    expect(nextTraining(PUZZLE_PACK, 3, EMPTY_PROGRESS)?.id).toBe(first);
    expect(nextTraining(PUZZLE_PACK, 3, { solved: [first], daily: {} })?.id).toBe(level3[1]?.id);
    expect(nextTraining(PUZZLE_PACK, 3, EMPTY_PROGRESS, first)?.id).toBe(level3[1]?.id);
    const all = { solved: level3.map((p) => p.id), daily: {} };
    expect(nextTraining(PUZZLE_PACK, 3, all, level3.at(-1)?.id)?.id).toBe(first); // tudo feito: recomeça
  });
});
