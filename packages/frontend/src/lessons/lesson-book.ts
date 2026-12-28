/** O que já foi ensinado neste aparelho (SPEC-026 §2.4). Sem armazenamento, vale até fechar o jogo. */

import { createContext, useMemo, useState } from 'react';
import { LESSON_IDS, type LessonId } from './lessons';
import { deviceStorage } from '../platform/device-storage';

const KEY = 'ttt2:lessons:v1';

export interface LessonBook {
  readonly seen: readonly LessonId[];
  readonly learn: (...ids: readonly LessonId[]) => void;
  /** Pula o que falta, menos o treino da regra do quadrante: sem ela não dá para jogar. */
  readonly skip: () => void;
  /** Ensina de novo, do começo. */
  readonly restart: () => void;
}

/** Sem caderno de lições (testes, telas soltas), nada é ensinado. */
export const Lessons = createContext<LessonBook | null>(null);

export function loadLessons(): readonly LessonId[] {
  try {
    const saved: unknown = JSON.parse(deviceStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? LESSON_IDS.filter((id) => saved.includes(id)) : [];
  } catch {
    return [];
  }
}

export function saveLessons(seen: readonly LessonId[]): void {
  try {
    deviceStorage.setItem(KEY, JSON.stringify(seen));
  } catch {
    // As lições só voltam a aparecer na próxima visita.
  }
}

/** O treino terminado já mostrou, quatro vezes, que uma jogada leva à outra. */
export const TRAINED: readonly LessonId[] = ['route', 'send'];

/** Já passou pelo treino da regra do quadrante neste aparelho. */
export const trained = (): boolean => loadLessons().includes('route');

/** Treino terminado fora da História. */
export const markTrained = (): void => saveLessons([...new Set([...loadLessons(), ...TRAINED])]);

export function useLessonBook(): LessonBook {
  const [seen, setSeen] = useState(loadLessons);
  return useMemo(() => {
    const keep = (next: readonly LessonId[]) => {
      saveLessons(next);
      setSeen(next);
    };
    return { seen, learn: (...ids) => keep([...seen.filter((s) => !ids.includes(s)), ...ids]), skip: () => keep(LESSON_IDS.filter((id) => id !== 'route' || seen.includes(id))), restart: () => keep([]) };
  }, [seen]);
}
