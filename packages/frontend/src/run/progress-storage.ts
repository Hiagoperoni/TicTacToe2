/** Progresso entre runs, salvo no aparelho (SPEC-018 I6), e o último caderno escolhido. */

import { INKS, NOTEBOOK_IDS, ProgressSchema, type Ink, type NotebookId, type Progress, type StartOptions } from '@ttt/shared/contracts';
import { progressEngine } from '@ttt/shared/progress';
import { deviceStorage } from '../platform/device-storage';

const KEY = 'ttt2:progress:v1';
const LAST_KEY = 'ttt2:notebook:v1';
const INK_KEY = 'ttt2:ink:v1';

function read(key: string): string | null {
  try {
    return deviceStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    deviceStorage.setItem(key, value);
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

/** O que está aberto agora, para começar uma run com a escolha feita. */
export const setupOf = (progress: Progress, choice: Pick<StartOptions, 'notebook' | 'ink'>): StartOptions => ({
  ...choice,
  relicPool: progressEngine.relicPool(progress),
  notebookPool: progressEngine.notebooks(progress),
  enemyPool: progressEngine.enemies(progress),
  fresh: progressEngine.fresh(progress),
});

/** A última tinta usada: abrir uma nova não muda a dificuldade sem ninguém pedir. */
export const lastInk = (progress: Progress, notebook: NotebookId): Ink => {
  const saved = INKS.find((i) => String(i) === read(INK_KEY)) ?? 1;
  return Math.min(saved, progressEngine.topInk(progress, notebook)) as Ink;
};

export const rememberInk = (ink: Ink): void => write(INK_KEY, String(ink));

export const rememberNotebook = (id: NotebookId): void => write(LAST_KEY, id);
