/** Run salva no aparelho (SPEC-015 §2.5, I9). Dado inválido ou de outra versão é ignorado. */

import { RunStateSchema, type RunState } from '@ttt/shared/contracts';

const KEY = 'ttt2:run:v1';

export function loadRun(): RunState | null {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw === null ? null : RunStateSchema.safeParse(JSON.parse(raw));
    if (parsed === null || !parsed.success) return null;
    return parsed.data.stage === 'fight' || parsed.data.stage === 'shop' ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Run encerrada não tem o que retomar: apaga. */
export function saveRun(run: RunState | null): void {
  try {
    if (run === null || run.stage === 'won' || run.stage === 'lost') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(run));
  } catch {
    // Sem armazenamento (modo privado, cota): a run segue só em memória.
  }
}
