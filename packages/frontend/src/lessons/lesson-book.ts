/** O que já foi ensinado neste aparelho (SPEC-026 §2.4). Sem armazenamento, vale até fechar o jogo. */

import { createContext, useMemo, useState } from 'react';
import { LESSON_IDS, type LessonId } from './lessons';

const KEY = 'ttt2:lessons:v1';

export interface LessonBook {
  readonly seen: readonly LessonId[];
  readonly learn: (id: LessonId) => void;
  /** Pula o que falta, menos o treino da regra do quadrante: sem ela não dá para jogar. */
  readonly skip: () => void;
  /** Ensina de novo, do começo. */
  readonly restart: () => void;
}

/** Sem caderno de lições (testes, telas soltas), nada é ensinado. */
export const Lessons = createContext<LessonBook | null>(null);

export function loadLessons(): readonly LessonId[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? LESSON_IDS.filter((id) => saved.includes(id)) : [];
  } catch {
    return [];
  }
}

export function saveLessons(seen: readonly LessonId[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(seen));
  } catch {
    // As lições só voltam a aparecer na próxima visita.
  }
}

export function useLessonBook(): LessonBook {
  const [seen, setSeen] = useState(loadLessons);
  return useMemo(() => {
    const keep = (next: readonly LessonId[]) => {
      saveLessons(next);
      setSeen(next);
    };
    return { seen, learn: (id) => keep([...seen.filter((s) => s !== id), id]), skip: () => keep(LESSON_IDS.filter((id) => id !== 'route' || seen.includes(id))), restart: () => keep([]) };
  }, [seen]);
}
