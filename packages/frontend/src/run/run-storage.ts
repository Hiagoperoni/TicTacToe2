/** Run salva no aparelho (SPEC-015 §2.5, I9). Dado inválido ou de outra versão é ignorado. */

import { INK_FROM_SIX, RunStateSchema, type RunState } from '@ttt/shared/contracts';
import { slotsUsed } from '@ttt/shared/battle';
import { FIRST_ENEMIES, convertRun, isConsistent, runEngine, type RunFive } from '@ttt/shared/run';
import { deviceStorage } from '../platform/device-storage';

const KEY = 'ttt2:run:v1';

/** A versão 5 (SPEC-021) tinha cinco lutas em linha; a run segue na etapa equivalente do mapa. */
function upgrade(saved: unknown): unknown {
  const run = fromFour(saved);
  // `convertRun` só lê; o que vier estragado cai no schema ou no `catch` de quem chama.
  return typeof run === 'object' && run !== null && 'version' in run && run.version === 5 ? convertRun(run as RunFive) : run;
}

/** A versão 4 (SPEC-019) tinha seis tintas; a run segue na equivalente. */
function fromFour(saved: unknown): unknown {
  const run = fromThree(saved);
  if (typeof run !== 'object' || run === null || !('version' in run) || run.version !== 4) return run;
  return { ...run, version: 5, ink: 'ink' in run ? INK_FROM_SIX[Number(run.ink)] : undefined };
}

/** A versão 3 (SPEC-018) só tinha o caminho original e nenhum material: segue de onde parou. */
function fromThree(saved: unknown): unknown {
  if (typeof saved !== 'object' || saved === null || !('version' in saved) || saved.version !== 3) return saved;
  const lastIncome = 'lastIncome' in saved && typeof saved.lastIncome === 'object' && saved.lastIncome !== null ? { ...saved.lastIncome, items: 0 } : null;
  return { ...saved, version: 4, path: FIRST_ENEMIES, enemyPool: FIRST_ENEMIES, supplies: [], lastIncome };
}

const isOver = ({ stage }: RunState): boolean => stage === 'won' || stage === 'lost';

export function loadRun(): RunState | null {
  try {
    const raw = deviceStorage.getItem(KEY);
    const parsed = raw === null ? null : RunStateSchema.safeParse(upgrade(JSON.parse(raw)));
    if (parsed === null || !parsed.success) return null;
    const run = parsed.data;
    const { playerLife, relicSlots } = runEngine.rules(run);
    // Dado alterado à mão: relíquia demais derrubaria a luta ao abrir.
    if (isOver(run) || !isConsistent(run) || slotsUsed(run.loadout.relics) > relicSlots) return null;
    // Vida fora da faixa (também só à mão): volta para dentro dela.
    const life = Math.max(1, Math.min(run.life, playerLife));
    return life === run.life ? run : { ...run, life };
  } catch {
    return null;
  }
}

/** Run encerrada não tem o que retomar: apaga. */
export function saveRun(run: RunState | null): void {
  try {
    if (run === null || isOver(run)) deviceStorage.removeItem(KEY);
    else deviceStorage.setItem(KEY, JSON.stringify(run));
  } catch {
    // Sem armazenamento (modo privado, cota): a run segue só em memória.
  }
}
