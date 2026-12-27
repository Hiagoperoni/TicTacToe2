/**
 * Progresso de puzzles no aparelho (SPEC-010 R10.7 · ADR-012 §6): ids resolvidos e
 * resultado da 1ª tentativa de cada Desafio do dia. Só ids e datas (Zero-PII).
 */

import type { Puzzle, PuzzleLevel } from '@ttt/shared/contracts';

export const PROGRESS_KEY = 'ttt.puzzles.v1';

export type DailyResult = 'solved' | 'failed';

export interface PuzzleProgress {
  readonly solved: readonly string[];
  readonly daily: Readonly<Record<string, DailyResult>>;
}

export type ProgressStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const EMPTY_PROGRESS: PuzzleProgress = { solved: [], daily: {} };

const ID_RE = /^p\d{4}$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

function valid(raw: unknown): raw is PuzzleProgress {
  if (typeof raw !== 'object' || raw === null) return false;
  const { solved, daily } = raw as Record<string, unknown>;
  if (!Array.isArray(solved) || !solved.every((id) => typeof id === 'string' && ID_RE.test(id))) return false;
  if (typeof daily !== 'object' || daily === null || Array.isArray(daily)) return false;
  return Object.entries(daily).every(([k, v]) => DAY_RE.test(k) && (v === 'solved' || v === 'failed'));
}

export function loadProgress(storage: ProgressStorage): PuzzleProgress {
  const raw = storage.getItem(PROGRESS_KEY);
  if (raw === null) return EMPTY_PROGRESS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (valid(parsed)) return { solved: [...parsed.solved], daily: { ...parsed.daily } };
  } catch {
    // corrompido: descarta abaixo
  }
  storage.removeItem(PROGRESS_KEY);
  return EMPTY_PROGRESS;
}

/** Registra o resultado; no diário só a 1ª tentativa do dia conta. */
export function recordResult(storage: ProgressStorage, puzzleId: string, result: DailyResult, dailyKey: string | null): PuzzleProgress {
  const current = loadProgress(storage);
  const solved = result === 'solved' && !current.solved.includes(puzzleId) ? [...current.solved, puzzleId] : current.solved;
  const daily = dailyKey !== null && current.daily[dailyKey] === undefined ? { ...current.daily, [dailyKey]: result } : current.daily;
  const next = { solved, daily };
  storage.setItem(PROGRESS_KEY, JSON.stringify(next));
  return next;
}

const shiftDay = (key: string, days: number): string => new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** 'AAAA-MM-DD' no relógio de quem joga: o desafio vira à meia-noite dele, não à de Londres. */
export const localDay = (date: Date): string => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

/** Dias seguidos resolvidos, terminando hoje (ou ontem, se hoje ainda não foi jogado). */
export function dailyStreak(progress: PuzzleProgress, today: string): number {
  let day = progress.daily[today] === 'solved' ? today : shiftDay(today, -1);
  let streak = 0;
  while (progress.daily[day] === 'solved') {
    streak += 1;
    day = shiftDay(day, -1);
  }
  return streak;
}

/** Próximo do treino: o 1º não resolvido do nível depois de `after`; todos feitos ⇒ segue em ciclo. */
export function nextTraining(pack: readonly Puzzle[], level: PuzzleLevel, progress: PuzzleProgress, after?: string): Puzzle | null {
  const list = pack.filter((p) => p.winIn === level);
  const start = after === undefined ? 0 : list.findIndex((p) => p.id === after) + 1;
  const rotated = [...list.slice(start), ...list.slice(0, start)];
  return rotated.find((p) => !progress.solved.includes(p.id)) ?? rotated[0] ?? null;
}
