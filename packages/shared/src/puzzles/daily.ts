/**
 * Desafio do dia sem servidor (SPEC-010 R10.4 · ADR-012 §5): mesmo dia UTC ⇒ mesmo
 * puzzle para todos, offline. Nível pela tabela do dia da semana; dentro do nível,
 * permutação fixa (PRNG semeado) percorrida pela ocorrência daquele nível.
 */

import type { Puzzle, PuzzleLevel } from '../contracts';
import { createRng } from '../ai/rng';

/** dom, seg, ter, qua, qui, sex, sáb (UTC): fim de semana tem o Mestre e o Fácil. */
export const DAILY_LEVEL_BY_WEEKDAY: readonly PuzzleLevel[] = [1, 2, 2, 3, 2, 3, 4];
export const DAILY_SEED = 20_261_130;

const DAY_MS = 86_400_000;
const WEEK = 7;

const dayNumber = (date: Date): number => Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / DAY_MS);

/** 'AAAA-MM-DD' em UTC. */
export const dayKey = (date: Date): string => date.toISOString().slice(0, 10);

export function puzzlesOfLevel(pack: readonly Puzzle[], level: PuzzleLevel): readonly Puzzle[] {
  return pack.filter((p) => p.winIn === level);
}

function shuffled<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  const rng = createRng(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

export function dailyPuzzle(date: Date, pack: readonly Puzzle[]): Puzzle {
  if (pack.length === 0) throw new RangeError('pacote de puzzles vazio');
  const day = dayNumber(date);
  const weekday = new Date(day * DAY_MS).getUTCDay();
  const level = DAILY_LEVEL_BY_WEEKDAY[weekday] as PuzzleLevel;
  const sameLevelDays = DAILY_LEVEL_BY_WEEKDAY.map((l, wd) => (l === level ? wd : -1)).filter((wd) => wd >= 0);
  // Ocorrência do nível: semanas inteiras × dias do nível por semana + posição deste dia na semana.
  const week = Math.floor((day - weekday) / WEEK);
  const occurrence = week * sameLevelDays.length + sameLevelDays.indexOf(weekday);
  const list = puzzlesOfLevel(pack, level);
  const pool = list.length > 0 ? list : pack;
  const order = shuffled(pool, DAILY_SEED + level);
  const index = ((occurrence % order.length) + order.length) % order.length;
  return order[index] as Puzzle;
}
