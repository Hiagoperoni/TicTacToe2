/**
 * Progresso entre runs (SPEC-018 §2.4): páginas lidas abrem relíquias e cadernos. Só
 * aumenta as opções; o poder inicial é sempre o mesmo (ADR-015 §7).
 */

import { ENEMY_IDS, INKS, NOTEBOOK_IDS, type EnemyId, type Ink, type NotebookId, type NotebookRecord, type Progress, type ProgressEngine, type RunState, type Unlock } from '../contracts';
import { FIRST_ENEMIES, FIRST_RELICS, RIVALS, nodeOf, pageOf, runEngine } from '../run';

interface Rung {
  readonly at: number;
  readonly unlock: Unlock;
}

const relic = (at: number, id: Extract<Unlock, { kind: 'relic' }>['id']): Rung => ({ at, unlock: { kind: 'relic', id } });
const notebook = (at: number, id: NotebookId): Rung => ({ at, unlock: { kind: 'notebook', id } });

/** Páginas lidas para abrir cada coisa. Calibrar SÓ aqui. */
export const LADDER: readonly Rung[] = [
  relic(3, 'miolo'),
  relic(5, 'compasso'),
  notebook(6, 'receitas'),
  relic(8, 'rabisco'),
  relic(10, 'carbono'),
  relic(13, 'tesoura'),
  notebook(15, 'contas'),
  relic(17, 'matamoscas'),
  relic(20, 'margem'),
  relic(23, 'clipe'),
  notebook(26, 'caligrafia'),
  relic(30, 'carimbo'),
  relic(33, 'cofrinho'),
  relic(37, 'elastico'),
  notebook(41, 'rascunho'),
  relic(45, 'caneta'),
  relic(50, 'borracha'),
  notebook(60, 'capadura'),
  relic(64, 'grampeador'),
  relic(72, 'ultimafolha'),
  notebook(85, 'rasgado'),
];

const NONE: NotebookRecord = { bestInk: 0, bestPage: 0 };
const recordOf = (p: Progress, id: NotebookId): NotebookRecord => p.notebooks[id] ?? NONE;

/** Quem já venceu a campanha está sempre um caderno à frente: cada um abre no degrau do anterior. */
function ladder(p: Progress): readonly Rung[] {
  if (!NOTEBOOK_IDS.some((id) => recordOf(p, id).bestInk > 0)) return LADDER;
  const steps = LADDER.filter((r) => r.unlock.kind === 'notebook').map((r) => r.at);
  let n = 0;
  return LADDER.map((r) => (r.unlock.kind === 'notebook' ? { ...r, at: [0, ...steps][n++]! } : r));
}

/** Sem repetir e sempre na mesma ordem: juntar aparelhos não depende de quem veio antes. */
const union = (...lists: readonly (readonly EnemyId[])[]): readonly EnemyId[] => ENEMY_IDS.filter((id) => lists.some((list) => list.includes(id)));

/** Vencer um chefe abre o par dele. */
const rivals = (p: Progress): readonly EnemyId[] => RIVALS.flatMap(([first, rival]) => (p.beaten.includes(first) ? [rival] : []));

const unlocked = (p: Progress): readonly Unlock[] => [
  ...ladder(p).filter((r) => r.at <= p.pagesRead).map((r) => r.unlock),
  ...rivals(p).map((id) => ({ kind: 'enemy', id }) as const),
];

function record(p: Progress, before: RunState, after: RunState): Progress {
  const node = nodeOf(before);
  const won = before.stage === 'fight' && (after.stage === 'map' || after.stage === 'turn');
  // Lacaio não lê página: a campanha continua valendo cinco (SPEC-023 §2.3).
  if (!won || node?.kind !== 'fight' || node.rank === 'minion') return p;
  const boss = node.rank === 'boss';
  const crowned = boss && after.stage === 'turn';
  const old = recordOf(p, after.notebook);
  // Uma tinta de cada vez: vencer abre só a seguinte.
  const bestInk = crowned ? (Math.max(old.bestInk, Math.min(after.ink, old.bestInk + 1)) as Ink) : old.bestInk;
  const bestPage = boss ? Math.max(old.bestPage, pageOf(before)) : old.bestPage;
  const changed = bestInk !== old.bestInk || bestPage !== old.bestPage;
  const bonus = crowned ? runEngine.rules(after).pageBonus : 0;
  return { ...p, pagesRead: p.pagesRead + 1 + bonus, beaten: boss ? union(p.beaten, [node.enemy]) : p.beaten, notebooks: changed ? { ...p.notebooks, [after.notebook]: { bestInk, bestPage } } : p.notebooks };
}

function merge(a: Progress, b: Progress): Progress {
  const notebooks: Partial<Record<NotebookId, NotebookRecord>> = {};
  for (const id of NOTEBOOK_IDS) {
    if (a.notebooks[id] === undefined && b.notebooks[id] === undefined) continue;
    const [x, y] = [recordOf(a, id), recordOf(b, id)];
    notebooks[id] = { bestInk: Math.max(x.bestInk, y.bestInk) as Ink | 0, bestPage: Math.max(x.bestPage, y.bestPage) };
  }
  return { version: 3, pagesRead: Math.max(a.pagesRead, b.pagesRead), notebooks, beaten: union(a.beaten, b.beaten), met: union(a.met, b.met) };
}

export const progressEngine: ProgressEngine = {
  empty: { version: 3, pagesRead: 0, notebooks: {}, beaten: [], met: [] },
  unlocked,
  pending: (p) =>
    ladder(p)
      .filter((r) => r.at > p.pagesRead)
      .map((r) => ({ unlock: r.unlock, missing: r.at - p.pagesRead }))
      .sort((a, b) => a.missing - b.missing),
  relicPool: (p) => [...FIRST_RELICS, ...unlocked(p).flatMap((u) => (u.kind === 'relic' ? [u.id] : []))],
  notebooks: (p) => ['velho', ...unlocked(p).flatMap((u) => (u.kind === 'notebook' ? [u.id] : []))],
  enemies: (p) => [...FIRST_ENEMIES, ...rivals(p)],
  fresh: (p) => rivals(p).filter((id) => !p.met.includes(id)),
  begin: (p, run) => ({ ...p, met: union(p.met, run.map.flatMap((s) => s.islands.map((i) => i.boss))) }),
  topInk: (p, id) => Math.min(INKS.length, recordOf(p, id).bestInk + 1) as Ink,
  record,
  merge,
};
