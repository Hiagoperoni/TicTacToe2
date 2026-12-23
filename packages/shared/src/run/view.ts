/** O que se vê do mapa (SPEC-023 §2.2): onde se passou e, no máximo, duas opções. */

import type { Branch, MapChoice, MapView, RunState } from '../contracts';
import { lifeFor } from './battle-config';
import { islandOf, nodeOf, stageOf, stepOf } from './map';
import { prizeFor } from './economy';
import { drawStalls, lootOf } from './stalls';

/** A loja se sorteia pelo que o jogador já tem: a mesma conta aqui e ao entrar. */
export const at = (run: RunState, branch: Branch): RunState => ({ ...run, place: { ...run.place, branch } });

function choicesOf(run: RunState): readonly MapChoice[] {
  if (run.stage !== 'map') return [];
  if (run.place.island === null)
    return stageOf(run).islands.map(({ boss, risk }, i): MapChoice => {
      const inside = { ...run, place: { ...run.place, island: i as Branch } };
      return { kind: 'island', boss, risk, life: lifeFor(inside, { kind: 'fight', rank: 'boss', enemy: boss }) };
    });
  return stepOf(run).map((node, i): MapChoice => (node.kind === 'shop' ? { kind: 'shop', stalls: drawStalls(at(run, i as Branch)) } : { ...node, life: lifeFor(run, node), prize: prizeFor(run, node.rank), loot: lootOf(run) }));
}

export function view(run: RunState): MapView {
  const island = islandOf(run);
  const { trail } = run.place;
  const here = nodeOf(run);
  const visited = trail.map((branch, i) => island!.steps[i]![branch]!);
  const bossAt = island?.steps.findIndex(([n]) => n.kind === 'fight' && n.rank === 'boss') ?? -1;
  return {
    steps: island?.steps.length ?? 0,
    choices: choicesOf(run),
    visited: here === null ? visited : [...visited, here],
    boss: island?.boss ?? null,
    stepsToBoss: bossAt < trail.length ? null : bossAt - trail.length,
    locked: island === null ? stageOf(run).locked : null,
  };
}
