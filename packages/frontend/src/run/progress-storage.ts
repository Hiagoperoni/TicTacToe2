/** Progresso entre runs, salvo no aparelho (SPEC-018 I6), e o último caderno escolhido. */

import { NOTEBOOK_IDS, ProgressSchema, type NotebookId, type Progress } from '@ttt/shared/contracts';
import { progressEngine } from '@ttt/shared/progress';

const KEY = 'ttt2:progress:v1';
const LAST_KEY = 'ttt2:notebook:v1';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Sem armazenamento: vale só enquanto a página estiver aberta.
  }
}

export function loadProgress(): Progress {
  try {
    const parsed = ProgressSchema.safeParse(JSON.parse(read(KEY) ?? 'null'));
    return parsed.success ? parsed.data : progressEngine.empty;
  } catch {
    return progressEngine.empty;
  }
}

/** Junta com o que já está gravado: outra aba aberta não perde o que ganhou. */
export function saveProgress(progress: Progress): Progress {
  const merged = progressEngine.merge(loadProgress(), progress);
  write(KEY, JSON.stringify(merged));
  return merged;
}

export function lastNotebook(progress: Progress): NotebookId {
  const saved = NOTEBOOK_IDS.find((id) => id === read(LAST_KEY));
  return saved !== undefined && progressEngine.notebooks(progress).includes(saved) ? saved : 'velho';
}

export const rememberNotebook = (id: NotebookId): void => write(LAST_KEY, id);
