/** Motor da run (SPEC-015 §2.1): luta → contas → loja → próxima luta. Puro e por semente. */

import { ENEMY_IDS, FIGHT_COUNT, type BattleState, type EnemyId, type RunEngine, type RunState } from '../contracts';
import { BATTLE_CONFIG, techniquesWith } from '../battle';
import { ENEMIES } from './config';
import { incomeOf, interest, totalIncome } from './economy';
import { buy, canBuy, drawOffers, reroll, rerollPrice, sell, sellPrice } from './shop';

const BATTLE_STRIDE = 15_485_863;

const enemy = (run: RunState): EnemyId => ENEMY_IDS[run.fight - 1]!;

function settle(run: RunState, battle: BattleState): RunState {
  if (run.stage !== 'fight' || battle.status === 'fighting') throw new RangeError('a luta ainda não terminou');
  if (battle.status === 'lost') return { ...run, stage: 'lost' };
  if (run.fight === FIGHT_COUNT) return { ...run, stage: 'won', lastIncome: null };
  const lastIncome = incomeOf(battle.purse, run.fight, battle.playerLife === battle.config.playerLife, ENEMIES[enemy(run)].interestFactor);
  const next: RunState = { ...run, stage: 'shop', gold: battle.purse + totalIncome(lastIncome), lastIncome, rerolls: 0 };
  return { ...next, offers: drawOffers(next) };
}

export const runEngine: RunEngine = {
  start: (seed) => ({
    version: 2,
    seed,
    fight: 1,
    stage: 'fight',
    gold: 0,
    loadout: { relics: [], techniques: techniquesWith(0) },
    spent: {},
    offers: [],
    rerolls: 0,
    lastIncome: null,
  }),
  enemy,
  battleConfig(run) {
    const { life, phases, greed = null } = ENEMIES[enemy(run)];
    return { ...BATTLE_CONFIG, bossLife: life, phases, greed };
  },
  battleSeed: (run) => run.seed + run.fight * BATTLE_STRIDE,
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
    return { ...run, fight: run.fight + 1, stage: 'fight', offers: [], rerolls: 0 };
  },
  interest,
};
