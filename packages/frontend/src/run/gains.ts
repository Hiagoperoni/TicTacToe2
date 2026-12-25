/** O que uma luta, ou a run inteira, somou ao progresso (SPEC-018 I7). */

import { STAGE_COUNT, type EnemyId, type Ink, type Progress, type RunState, type Unlock } from '@ttt/shared/contracts';
import { progressEngine as engine } from '@ttt/shared/progress';
import { pagesWon, runEngine } from '@ttt/shared/run';

export interface Gains {
  readonly pages: number;
  readonly opened: readonly Unlock[];
  /** Tinta aberta agora no caderno da run. */
  readonly ink: Ink | null;
  /** Chefe vencido pela primeira vez: entrega uma memória. */
  readonly memory: EnemyId | null;
}

export function fightGains(before: Progress, after: Progress, run: RunState | null): Gains {
  const old = new Set(engine.unlocked(before).map((u) => u.id));
  const ink = run === null ? 1 : engine.topInk(after, run.notebook);
  return {
    pages: after.pagesRead - before.pagesRead,
    opened: engine.unlocked(after).filter((u) => !old.has(u.id)),
    ink: run !== null && ink > engine.topInk(before, run.notebook) ? ink : null,
    memory: after.beaten.find((id) => !before.beaten.includes(id)) ?? null,
  };
}

/** A run guarda o que estava aberto quando começou. */
export function runGains(progress: Progress, settled: RunState, ink: Ink | null, memory: EnemyId | null = null): Gains {
  const won = settled.stage === 'turn' || settled.place.stage >= STAGE_COUNT;
  const bonus = won ? runEngine.rules(settled).pageBonus : 0;
  const old = new Set<string>([...settled.relicPool, ...settled.notebookPool, ...settled.enemyPool]);
  return { pages: pagesWon(settled) + bonus, opened: engine.unlocked(progress).filter((u) => !old.has(u.id)), ink, memory };
}
