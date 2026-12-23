/** O que uma luta, ou a run inteira, somou ao progresso (SPEC-018 I7). */

import { FIGHT_COUNT, type Ink, type Progress, type RunState, type Unlock } from '@ttt/shared/contracts';
import { progressEngine as engine } from '@ttt/shared/progress';
import { runEngine } from '@ttt/shared/run';

export interface Gains {
  readonly pages: number;
  readonly opened: readonly Unlock[];
  /** Tinta aberta agora no caderno da run. */
  readonly ink: Ink | null;
}

export function fightGains(before: Progress, after: Progress, run: RunState | null): Gains {
  const old = new Set(engine.unlocked(before).map((u) => u.id));
  const ink = run === null ? 1 : engine.topInk(after, run.notebook);
  return {
    pages: after.pagesRead - before.pagesRead,
    opened: engine.unlocked(after).filter((u) => !old.has(u.id)),
    ink: run !== null && ink > engine.topInk(before, run.notebook) ? ink : null,
  };
}

/** A run guarda o que estava aberto quando começou. */
export function runGains(progress: Progress, settled: RunState, ink: Ink | null): Gains {
  const fights = settled.stage === 'lost' ? settled.fight - 1 : settled.fight;
  const bonus = fights >= FIGHT_COUNT ? runEngine.rules(settled).pageBonus : 0;
  const old = new Set<string>([...settled.relicPool, ...settled.notebookPool, ...settled.enemyPool]);
  return { pages: fights + bonus, opened: engine.unlocked(progress).filter((u) => !old.has(u.id)), ink };
}
