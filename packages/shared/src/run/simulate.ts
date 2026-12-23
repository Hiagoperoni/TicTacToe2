/**
 * Simulação da run (SPEC-015 §5.3): joga pelo combo e compra com uma de duas atitudes.
 * Usa a IA, por isso fica fora de `run/index.ts`.
 */

import { FIGHT_COUNT, type EnemyId, type StartOptions, type RunState, type ShopCard } from '../contracts';
import { SIM_DEFAULTS, simulateFight, type SimOptions, type SimPolicy } from '../battle/simulate';
import { RUN_CONFIG } from './config';
import { runEngine as engine } from './engine';

/**
 * `saver` mantém uma reserva para render juros; `spender` compra tudo o que pode; os dois
 * preferem relíquias. `technician` põe as técnicas na frente.
 */
export type Buyer = 'spender' | 'saver' | 'technician';

export interface RunReport {
  /** Venceu a campanha, mesmo que tenha caído depois. */
  readonly won: boolean;
  /** Páginas em branco vencidas. */
  readonly pages: number;
  /** Luta em que a run acabou. */
  readonly fight: number;
  readonly moves: readonly number[];
  /** Quem se enfrentou, na ordem de `moves`. */
  readonly foes: readonly EnemyId[];
  readonly interest: number;
  readonly best: number;
  /** Dano vindo da Velha, dano total e, por luta vencida, se ela entrou em algum golpe. */
  readonly velha: { readonly damage: number; readonly total: number; readonly wins: readonly boolean[] };
}

const LAST_SHOP = FIGHT_COUNT - 1;
const RESERVE = RUN_CONFIG.interestStep;
/** Preferência simples: encher os espaços, melhorar o que tem, depois técnicas. */
const RELICS_FIRST: Readonly<Record<ShopCard['kind'], number>> = { relic: 0, upgrade: 1, finish: 2, technique: 3, sharpen: 4, supply: 5 };
const TECHNIQUES_FIRST: Readonly<Record<ShopCard['kind'], number>> = { technique: 0, sharpen: 1, relic: 2, upgrade: 3, finish: 4, supply: 5 };

export function shopFor(start: RunState, buyer: Buyer): RunState {
  let run = start;
  const reserve = buyer === 'saver' && run.fight < LAST_SHOP ? RESERVE : 0;
  const order = buyer === 'technician' ? TECHNIQUES_FIRST : RELICS_FIRST;
  for (;;) {
    const wish = run.offers
      .map((offer, i) => ({ offer, i }))
      .filter(({ offer, i }) => engine.canBuy(run, i) === 'ok' && run.gold - offer.price >= reserve)
      .sort((a, b) => order[a.offer.card.kind] - order[b.offer.card.kind])[0];
    if (wish === undefined) return engine.leaveShop(run);
    run = engine.buy(run, wish.i);
  }
}

export interface RunOptions extends SimOptions {
  readonly setup?: StartOptions;
  readonly policy?: SimPolicy;
  /** Seguir pelas páginas em branco depois de vencer. */
  readonly endless?: boolean;
  /** Mexe na run antes de cada luta: mede o que um item dado de graça vale. */
  readonly gift?: (run: RunState) => RunState;
}

export function simulateRun(buyer: Buyer, seed: number, options: RunOptions = SIM_DEFAULTS): RunReport {
  let run = engine.start(seed, options.setup);
  const moves: number[] = [];
  const foes: EnemyId[] = [];
  let interest = 0;
  let best = 0;
  const velha = { damage: 0, total: 0, wins: [] as boolean[] };
  while (run.stage === 'fight') {
    run = options.gift?.(run) ?? run;
    const report = simulateFight(run.loadout, options.policy ?? 'combo', engine.battleSeed(run), { ...options, config: engine.battleConfig(run), purse: run.gold });
    velha.damage += report.velhaDamage;
    velha.total += report.damage;
    if (report.won) velha.wins.push(report.velhaDamage > 0);
    moves.push(report.playerMoves);
    foes.push(engine.enemy(run));
    best = Math.max(best, report.best);
    run = engine.settle(run, report.end);
    if (run.stage === 'turn' && options.endless === true) run = engine.turnPage(run);
    if (run.stage !== 'shop') break;
    interest += run.lastIncome?.interest ?? 0;
    run = shopFor(run, buyer);
  }
  const won = run.stage === 'turn' || run.fight > FIGHT_COUNT;
  return { won, pages: Math.max(0, run.fight - FIGHT_COUNT - 1), fight: run.fight, moves, foes, interest, best, velha };
}
