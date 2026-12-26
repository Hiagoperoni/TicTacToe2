import { describe, expect, it } from 'vitest';
import { DAILY_LEVEL_BY_WEEKDAY, PUZZLE_PACK, dailyPuzzle, dayKey } from '@ttt/shared/puzzles';

const DAY_MS = 86_400_000;
const at = (iso: string) => new Date(iso);

describe('Desafio do dia (SPEC-010 I7)', () => {
  it('mesmo dia UTC ⇒ mesmo puzzle, em qualquer hora/fuso', () => {
    const a = dailyPuzzle(at('2026-11-30T00:00:00Z'), PUZZLE_PACK);
    const b = dailyPuzzle(at('2026-11-30T23:59:59Z'), PUZZLE_PACK);
    const c = dailyPuzzle(at('2026-11-30T20:30:00-03:00'), PUZZLE_PACK); // 23:30 UTC
    expect(a).toBe(b);
    expect(a).toBe(c);
    expect(dayKey(at('2026-11-30T23:30:00-03:00'))).toBe('2026-12-01');
  });

  it('nível segue a tabela do dia da semana (UTC)', () => {
    for (let i = 0; i < 14; i++) {
      const date = new Date(Date.UTC(2026, 10, 30) + i * DAY_MS);
      expect(dailyPuzzle(date, PUZZLE_PACK).winIn).toBe(DAILY_LEVEL_BY_WEEKDAY[date.getUTCDay()]);
    }
  });

  it('ocorrências seguidas do mesmo nível não repetem enquanto houver puzzle novo', () => {
    for (const level of [1, 2, 3, 4] as const) {
      const seen: string[] = [];
      for (let i = 0; seen.length < 40; i++) {
        const date = new Date(Date.UTC(2026, 0, 1) + i * DAY_MS);
        if (DAILY_LEVEL_BY_WEEKDAY[date.getUTCDay()] !== level) continue;
        seen.push(dailyPuzzle(date, PUZZLE_PACK).id);
      }
      expect(new Set(seen).size, `nível ${level}`).toBe(40);
    }
  });

  it('pacote vazio é erro explícito', () => {
    expect(() => dailyPuzzle(new Date(), [])).toThrow(RangeError);
  });
});
