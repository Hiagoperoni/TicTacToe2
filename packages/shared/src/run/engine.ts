/** Motor da run (SPEC-015 §2.1 · SPEC-018 · SPEC-023): mapa → luta ou loja → mapa. Puro e por semente. */

import { STAGE_COUNT, type BattleState, type Branch, type RelicId, type RunEngine, type RunState } from '../contracts';
import { NO_SHEETS, techniquesWith } from '../battle';
import { battleConfig, fightOf } from './battle-config';
import { combo } from './combo';
import { FOES } from './config';
import { incomeOf, interest, totalIncome } from './economy';
import { FIRST_ENEMIES, drawMap, enterStage, islandOf, nextPlace, nodeOf, placeKey, stepOf } from './map';
import { rulesOf } from './notebooks';
import { buy, canBuy, drawOffers, reroll, rerollPrice, sell, sellPrice } from './shop';
import { drawStalls, lootOf } from './stalls';
import { at, view } from './view';

const BATTLE_STRIDE = 15_485_863;
/** Abertas desde o começo; as outras vêm do progresso. */
export const FIRST_RELICS: readonly RelicId[] = ['esquadro', 'cantoneira', 'emboscada', 'brasa', 'cicatriz', 'regua', 'lupa', 'fita', 'bilhete'];

/** De volta ao mapa, um passo adiante; ilha ou página nova devolve a vida. */
function advance(run: RunState): RunState {
  const place = nextPlace(run);
  const fresh = place.stage !== run.place.stage;
  const next: RunState = { ...run, place, stage: 'map', stalls: [], offers: [], rerolls: 0 };
  return fresh ? { ...next, life: rulesOf(run).playerLife, healed: false } : next;
}

function choose(run: RunState, choice: Branch): RunState {
  if (run.stage !== 'map') throw new RangeError('não se está no mapa');
  if (run.place.island === null) {
    const inside: RunState = { ...run, place: { ...run.place, island: choice } };
    if (islandOf(inside) === null) throw new RangeError('ilha inexistente');
    return inside;
  }
  if (stepOf(run)[choice] === undefined) throw new RangeError('opção inexistente');
  const next = at(run, choice);
  if (nodeOf(next)!.kind === 'fight') return { ...next, stage: 'fight' };
  const shop: RunState = { ...next, stage: 'shop', rerolls: 0, stalls: drawStalls(next) };
  return { ...shop, offers: drawOffers(shop) };
}

function settle(run: RunState, battle: BattleState): RunState {
  if (run.stage !== 'fight' || battle.status === 'fighting') throw new RangeError('a luta ainda não terminou');
  if (battle.status === 'lost') return { ...run, stage: 'lost' };
  const node = fightOf(run);
  const lastIncome = incomeOf(run, node, battle.purse, battle.playerLife === battle.config.startLife);
  const loot = lootOf(run);
  // O lacaio do desvio custa uma loja: em troca, devolve vida.
  const rest = loot !== null && node.rank === 'minion' ? FOES.minion.heal : 0;
  // O Café empresta vida só para a luta: a run nunca sai dela com mais do que entrou.
  // O Mata-moscas leva a conta de bloqueios de uma luta para a outra.
  const relics = run.loadout.relics.map((r) => { const stack = battle.relics.find((b) => b.id === r.id)?.stack; return stack === undefined ? r : { ...r, stack }; });
  const paid: RunState = { ...run, loadout: { ...run.loadout, relics }, gold: battle.purse + totalIncome(lastIncome), lastIncome, supplies: loot === null ? [] : [loot], life: Math.min(rulesOf(run).playerLife, Math.min(run.life, battle.playerLife) + rest) };
  return node.rank === 'boss' && run.place.stage === STAGE_COUNT - 1 ? { ...paid, stage: 'turn' } : advance(paid);
}

const atTurn = (run: RunState): RunState => {
  if (run.stage !== 'turn') throw new RangeError('só depois de vencer a campanha');
  return run;
};

export const runEngine: RunEngine = {
  start(seed, { fresh = [], ...setup } = {}) {
    const chosen = { notebook: 'velho', ink: 1, relicPool: FIRST_RELICS, notebookPool: ['velho'], enemyPool: FIRST_ENEMIES, ...setup } as const;
    const rules = rulesOf(chosen);
    const map = drawMap(seed, chosen.enemyPool, fresh);
    return {
      version: 6,
      ...chosen,
      seed,
      map,
      place: enterStage({ seed, map, enemyPool: chosen.enemyPool, place: { stage: 0, island: null, trail: [], branch: null } }, 0),
      stage: 'map',
      gold: rules.startGold,
      life: rules.playerLife,
      healed: false,
      sheets: NO_SHEETS,
      loadout: { relics: rules.startRelics.map((id) => ({ id, level: 1 })), techniques: { ...techniquesWith(0), ...Object.fromEntries(rules.startTechniques.map((id) => [id, { uses: 1, sharp: false }])) } },
      supplies: [],
      spent: {},
      stalls: [],
      offers: [],
      rerolls: 0,
      lastIncome: null,
    };
  },
  rules: rulesOf,
  view,
  choose,
  enemy(run) {
    const node = nodeOf(run);
    const enemy = node?.kind === 'fight' ? node.enemy : islandOf(run)?.boss;
    if (enemy === undefined) throw new RangeError('nenhuma ilha escolhida');
    return enemy;
  },
  battleConfig,
  battleSeed: (run) => run.seed + placeKey(run.place, run.place.branch ?? 0) * BATTLE_STRIDE,
  settle,
  canBuy,
  buy,
  sellPrice,
  sell,
  reorder(run, from, to) {
    const relics = [...run.loadout.relics];
    if (run.stage !== 'shop' || relics[from] === undefined || relics[to] === undefined) throw new RangeError('ordem ilegal');
    relics.splice(to, 0, ...relics.splice(from, 1));
    return { ...run, loadout: { ...run.loadout, relics } };
  },
  rerollPrice,
  reroll,
  leaveShop(run) {
    if (run.stage !== 'shop') throw new RangeError('não há loja aberta');
    return advance(run);
  },
  turnPage: (run) => advance(atTurn(run)),
  finish: (run) => ({ ...atTurn(run), stage: 'won' }),
  interest: (run) => interest(run.gold, rulesOf(run).interestMax),
  combo,
};
