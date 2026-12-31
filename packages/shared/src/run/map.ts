/** Mapa da campanha (SPEC-023 §2.1): sorteio das ilhas por semente e o caminho dentro delas. */

import { ENEMY_IDS, STAGE_COUNT, type Branch, type EnemyId, type FightNode, type FoeRank, type Island, type IslandRisk, type MapNode, type MapPlace, type MapStage, type MapStep, type RunState } from '../contracts';
import { createRng, type Rng } from '../ai/rng';
import { DANGER_ORDER, RIVALS, STAGE_BOSSES } from './config';

const MAP_STRIDE = 32_452_843;
const PAGE_STRIDE = 49_979_687;

/** Abertos desde o começo; os outros vêm do progresso. */
export const FIRST_ENEMIES: readonly EnemyId[] = ENEMY_IDS.filter((id) => !RIVALS.some(([, rival]) => rival === id));

/** Luta, loja, chefe e loja, sempre nesta ordem (SPEC-038 §2.1). */
type Shape = FoeRank | 'shop';
const SHAPES: readonly (readonly Shape[])[] = [
  ['minion', 'shop', 'boss', 'shop'],
  ['minion', 'shop', 'boss', 'shop'],
  ['elite', 'shop', 'boss'],
];
/** Vem sempre depois de um chefe: abre com a loja dele e segue o mesmo ritmo, sem duas lojas seguidas (SPEC-041). */
const PAGE_SHAPE: readonly Shape[] = ['shop', 'minion', 'shop', 'boss'];

const SHOP: MapNode = { kind: 'shop' };

function island(boss: EnemyId, shape: readonly Shape[], risk: IslandRisk = 'calm'): Island {
  const fight = (rank: FoeRank): FightNode => ({ kind: 'fight', rank, enemy: boss });
  const steps = shape.map((s): MapStep => [s === 'shop' ? SHOP : fight(s)]);
  return { boss, risk, steps };
}

const take = (from: EnemyId[], rng: Rng): EnemyId => from.splice(rng.nextInt(from.length), 1)[0]!;

export function drawMap(seed: number, pool: readonly EnemyId[], fresh: readonly EnemyId[]): readonly MapStage[] {
  const rng = createRng(seed + MAP_STRIDE);
  return STAGE_BOSSES.map((bosses, n): MapStage => {
    const shape = SHAPES[n]!;
    // Os recém-abertos vêm com certeza (SPEC-019 §2.1).
    const open = bosses.filter((id) => pool.includes(id));
    const news = open.filter((id) => fresh.includes(id));
    const rest = open.filter((id) => !news.includes(id));
    const picks = [0, 1].flatMap(() => (news.length > 0 ? [take(news, rng)] : rest.length > 0 ? [take(rest, rng)] : []));
    // Coberto de tinta só aparece quem dá para abrir já: vencendo alguém que está no sorteio.
    const closed = bosses.filter((id) => !pool.includes(id) && RIVALS.some(([opener, rival]) => rival === id && pool.includes(opener)));
    const [first, second] = picks as [EnemyId, EnemyId?];
    if (second === undefined) return { islands: [island(first, shape)], locked: closed.length === 0 ? null : take(closed, rng) };
    // Perigosa é a do chefe que mais derruba gente: o nome não pode mentir.
    const hot = DANGER_ORDER.indexOf(second) < DANGER_ORDER.indexOf(first) ? second : first;
    const pair = [first, second].map((id) => island(id, shape, id === hot ? 'dangerous' : 'calm'));
    if (rng.nextInt(2) === 1) pair.reverse();
    return { islands: pair as [Island, Island], locked: null };
  });
}

/** 0 na campanha; 1, 2, 3… nas páginas em branco. */
export const pageOf = ({ place }: Pick<RunState, 'place'>): number => Math.max(0, place.stage - STAGE_COUNT + 1);

/** Chefe de uma página em branco: sorteado entre os abertos, sem repetir o anterior. */
function pageBoss({ seed, map, enemyPool }: Pick<RunState, 'seed' | 'map' | 'enemyPool'>, page: number): EnemyId {
  let before: readonly EnemyId[] = map[STAGE_COUNT - 1]!.islands.map((i) => i.boss);
  for (let n = 1; ; n++) {
    const others = enemyPool.filter((id) => !before.includes(id) && !STAGE_BOSSES[0]!.includes(id)); // os da primeira etapa não voltam
    const boss = others[createRng(seed + n * PAGE_STRIDE).nextInt(others.length)]!;
    if (n === page) return boss;
    before = [boss];
  }
}

type Located = Pick<RunState, 'seed' | 'map' | 'enemyPool' | 'place'>;

export const stageOf = (run: Located): MapStage =>
  pageOf(run) === 0 ? run.map[run.place.stage]! : { islands: [island(pageBoss(run, pageOf(run)), PAGE_SHAPE)], locked: null };

export const islandOf = (run: Located): Island | null => (run.place.island === null ? null : (stageOf(run).islands[run.place.island] ?? null));

/** Opções do passo da vez; vazio enquanto se escolhe a ilha. */
export const stepOf = (run: Located): readonly MapNode[] => islandOf(run)?.steps[run.place.trail.length] ?? [];

/** Onde se está: a luta ou a loja da vez; `null` no mapa. */
export const nodeOf = (run: Located): MapNode | null => (run.place.branch === null ? null : (stepOf(run)[run.place.branch] ?? null));

/** Entrada de uma etapa: com uma ilha só, já se está nela. */
export function enterStage(run: Located, stage: number): MapPlace {
  const place: MapPlace = { stage, island: null, trail: [], branch: null };
  return stageOf({ ...run, place }).islands.length === 1 ? { ...place, island: 0 } : place;
}

/** Depois de vencer o ponto da vez: o próximo passo, ou a próxima etapa. */
export function nextPlace(run: Located): MapPlace {
  const { place } = run;
  if (place.branch === null) throw new RangeError('nenhum ponto em curso');
  const trail = [...place.trail, place.branch];
  return trail.length < islandOf(run)!.steps.length ? { ...place, trail, branch: null } : enterStage(run, place.stage + 1);
}

/** Um número por ponto do mapa, para separar as sementes de lutas e lojas. */
export const placeKey = ({ stage, island: at, trail }: MapPlace, branch: Branch): number => 1 + stage * 32 + (at ?? 0) * 16 + trail.length * 2 + branch;

/** A próxima luta desta ilha, depois do passo da vez; `null` se não há mais nenhuma. */
export const fightAhead = (run: Located): FightNode | null =>
  (islandOf(run)?.steps ?? []).slice(run.place.trail.length + 1).flat().find((n): n is FightNode => n.kind === 'fight') ?? null;

/** Minibosses e chefes já vencidos na run: cada um é uma página lida. */
export function pagesWon(run: Located & Pick<RunState, 'stage'>): number {
  const { place } = run;
  const worth = (steps: readonly MapStep[]): number => steps.filter(([n]) => n.kind === 'fight' && n.rank !== 'minion').length;
  const before = Array.from({ length: place.stage }, (_, stage) => worth(stageOf({ ...run, place: { ...place, stage } }).islands[0].steps));
  const here = islandOf(run)?.steps.slice(0, place.trail.length + (run.stage === 'turn' ? 1 : 0)) ?? [];
  return [...before, worth(here)].reduce((a, b) => a + b, 0);
}

/** O lugar existe no mapa e combina com a fase da run: dado salvo pode ter sido alterado. */
export function isConsistent(run: RunState): boolean {
  const { place, stage } = run;
  if (stageOf(run).islands[place.island ?? 0] === undefined) return false;
  if (place.island === null) return stage === 'map' && place.trail.length === 0 && place.branch === null;
  const steps = islandOf(run)!.steps;
  if (place.trail.some((b, i) => steps[i]?.[b] === undefined) || steps[place.trail.length] === undefined) return false;
  const node = nodeOf(run);
  if (stage === 'map') return place.branch === null;
  return node !== null && (stage === 'shop') === (node.kind === 'shop');
}

/** Páginas em branco salvas quando eram loja, desvio e chefe: segue no ponto equivalente. */
function mendPage(run: RunState): RunState {
  const { place, stage } = run;
  const detour = place.trail[1] ?? (place.trail.length === 1 ? place.branch : null);
  const atBoss = place.trail.length === 2 && (detour === 1 || stage === 'fight');
  if ((detour !== 1 && !atBoss) || place.trail.length > 2 || place.trail[0] === 1) return run;
  return { ...run, place: { ...place, trail: atBoss ? [0, 0, 0] : [0, 0], branch: place.branch === null ? null : 0 } };
}

/** Mapa salvo com desvios (antes da SPEC-038): fica o ponto escolhido; no que falta, a loja, que vinha sempre depois de luta. */
function mendMap(run: RunState): RunState {
  const { map, place } = run;
  if (!map.some(({ islands }) => islands.some(({ steps }) => steps.some((s) => s.length === 2)))) return run;
  const taken = [...place.trail, ...(place.branch === null ? [] : [place.branch])];
  const here = map[place.stage]?.islands[place.island ?? 0]?.steps;
  if (pageOf(run) === 0 && taken.some((b, k) => here?.[k]?.[b] === undefined)) return run; // lugar que não existia: quem abre confere e recusa
  const stages = map.map((stage, n): MapStage => {
    const islands = stage.islands.map((isle, i): Island => ({
      ...isle,
      steps: isle.steps.map((s, k): MapStep => [s[(n === place.stage && i === place.island ? taken[k] : undefined) ?? s.length - 1] ?? s[0]]),
    }));
    return { ...stage, islands: islands as [Island] | [Island, Island] };
  });
  return { ...run, map: stages, place: pageOf(run) > 0 ? place : { ...place, trail: place.trail.map(() => 0 as const), branch: place.branch === null ? null : 0 } };
}

/** Jogo salvo antes da SPEC-041, com desvios no caminho: segue de onde estava. */
export function mendRun(run: RunState): RunState {
  const mended = mendMap(run);
  return pageOf(mended) > 0 ? mendPage(mended) : mended;
}
