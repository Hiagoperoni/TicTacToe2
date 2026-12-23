/** Motor da run (SPEC-015 §2.1 · SPEC-018): luta → contas → loja → próxima luta. Puro e por semente. */

import { FIGHT_COUNT, type BattleConfig, type BattleState, type EnemyId, type RelicId, type RunEngine, type RunState } from '../contracts';
import type { Difficulty } from '../ai/difficulty';
import { BATTLE_CONFIG, techniquesWith } from '../battle';
import { ENEMIES, RUN_CONFIG } from './config';
import { incomeOf, interest, totalIncome } from './economy';
import { enemyAt, lifeAt, soonerAt } from './endless';
import { itemGold, withSupplies } from './items';
import { rulesOf } from './notebooks';
import { FIRST_ENEMIES, drawPath } from './path';
import { buy, canBuy, drawOffers, reroll, rerollPrice, sell, sellPrice } from './shop';

const BATTLE_STRIDE = 15_485_863;
const LEVELS: readonly Difficulty[] = ['iniciante', 'casual', 'competitivo', 'mestre'];
/** Abertas desde o começo; as outras vêm do progresso. */
export const FIRST_RELICS: readonly RelicId[] = ['esquadro', 'cantoneira', 'emboscada', 'brasa', 'cicatriz', 'regua', 'lupa', 'fita', 'bilhete'];

const enemy = (run: RunState): EnemyId => enemyAt(run, run.fight);
const smarter = (level: Difficulty, by: number): Difficulty => LEVELS[Math.min(LEVELS.length - 1, LEVELS.indexOf(level) + by)]!;

function battleConfig(run: RunState): BattleConfig {
  const rules = rulesOf(run);
  const id = enemy(run);
  const { phases, greed = null, repeatDivisor = 1 } = ENEMIES[id];
  const sooner = rules.strikeSooner + soonerAt(run.fight);
  const { base } = BATTLE_CONFIG;
  const config: BattleConfig = {
    ...BATTLE_CONFIG,
    playerLife: rules.playerLife,
    relicSlots: rules.relicSlots,
    chainMult: rules.chainMult,
    base: {
      straight: { ...base.straight, force: rules.force.straight },
      diagonal: { ...base.diagonal, force: rules.force.diagonal },
      double: { ...base.double, force: rules.force.double },
      execution: { ...base.execution, force: rules.force.execution },
    },
    bossLife: Math.round(lifeAt(id, run.fight) * rules.bossLifeFactor),
    greed,
    // Sem golpe por turnos para adiantar, a Professora corta mais.
    repeatDivisor: repeatDivisor > 1 && sooner > 0 ? repeatDivisor + 1 : repeatDivisor,
    phases: phases.slice(0, rules.boards).map((p) => ({
      strike: p.strike,
      strikeEvery: p.strike === 'none' ? p.strikeEvery : Math.max(RUN_CONFIG.minStrikeEvery, p.strikeEvery - sooner),
      difficulty: smarter(p.difficulty, rules.smarter),
    })),
  };
  return withSupplies(config, run.supplies);
}

const openShop = (run: RunState): RunState => {
  const next: RunState = { ...run, stage: 'shop', rerolls: 0 };
  return { ...next, offers: drawOffers(next) };
};

function settle(run: RunState, battle: BattleState): RunState {
  if (run.stage !== 'fight' || battle.status === 'fighting') throw new RangeError('a luta ainda não terminou');
  if (battle.status === 'lost') return { ...run, stage: 'lost' };
  const lastIncome = incomeOf(battle.purse, run.fight, battle.playerLife === battle.config.playerLife, rulesOf(run), ENEMIES[enemy(run)].interestFactor, itemGold(run.loadout.relics));
  const paid: RunState = { ...run, gold: battle.purse + totalIncome(lastIncome), lastIncome, supplies: [] };
  return run.fight === FIGHT_COUNT ? { ...paid, stage: 'turn' } : openShop(paid);
}

const atTurn = (run: RunState): RunState => {
  if (run.stage !== 'turn') throw new RangeError('só depois de vencer a campanha');
  return run;
};

export const runEngine: RunEngine = {
  start(seed, { fresh = [], ...setup } = {}) {
    const chosen = { notebook: 'velho', ink: 1, relicPool: FIRST_RELICS, notebookPool: ['velho'], enemyPool: FIRST_ENEMIES, ...setup } as const;
    const rules = rulesOf(chosen);
    return {
      version: 5,
      ...chosen,
      seed,
      path: drawPath(seed, chosen.enemyPool, fresh),
      fight: 1,
      stage: 'fight',
      gold: rules.startGold,
      loadout: { relics: rules.startRelics.map((id) => ({ id, level: 1 })), techniques: { ...techniquesWith(0), ...Object.fromEntries(rules.startTechniques.map((id) => [id, { uses: 1, sharp: false }])) } },
      supplies: [],
      spent: {},
      offers: [],
      rerolls: 0,
      lastIncome: null,
    };
  },
  rules: rulesOf,
  enemy,
  battleConfig,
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
  turnPage: (run) => openShop(atTurn(run)),
  finish: (run) => ({ ...atTurn(run), stage: 'won' }),
  interest: (run) => interest(run.gold, rulesOf(run).interestMax),
};
