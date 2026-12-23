/**
 * Simulação da run (SPEC-015 §5.3): joga pelo combo e compra com uma de duas atitudes.
 * Usa a IA, por isso fica fora de `run/index.ts`.
 */

import type { RunState, ShopCard } from '../contracts';
import { SIM_DEFAULTS, simulateFight, type SimOptions } from '../battle/simulate';
import { RUN_CONFIG } from './config';
import { runEngine as engine } from './engine';

/** `saver` mantém uma reserva para render juros; `spender` compra tudo o que pode. */
export type Buyer = 'spender' | 'saver';

export interface RunReport {
  readonly won: boolean;
  /** Luta em que a run acabou. */
  readonly fight: number;
  readonly moves: readonly number[];
  readonly interest: number;
  readonly best: number;
  /** Dano vindo da Velha, dano total e, por luta vencida, se ela entrou em algum golpe. */
  readonly velha: { readonly damage: number; readonly total: number; readonly wins: readonly boolean[] };
}

const LAST_SHOP = RUN_CONFIG.prizes.length;
const RESERVE = RUN_CONFIG.interestStep;
/** Preferência simples: encher os espaços, melhorar o que tem, depois técnicas. */
const ORDER: Readonly<Record<ShopCard['kind'], number>> = { relic: 0, upgrade: 1, technique: 2, sharpen: 3 };

export function shopFor(start: RunState, buyer: Buyer): RunState {
  let run = start;
  const reserve = buyer === 'saver' && run.fight < LAST_SHOP ? RESERVE : 0;
  for (;;) {
    const wish = run.offers
      .map((offer, i) => ({ offer, i }))
      .filter(({ offer, i }) => engine.canBuy(run, i) === 'ok' && run.gold - offer.price >= reserve)
      .sort((a, b) => ORDER[a.offer.card.kind] - ORDER[b.offer.card.kind])[0];
    if (wish === undefined) return engine.leaveShop(run);
    run = engine.buy(run, wish.i);
  }
}

export function simulateRun(buyer: Buyer, seed: number, options: SimOptions = SIM_DEFAULTS): RunReport {
  let run = engine.start(seed);
  const moves: number[] = [];
  let interest = 0;
  let best = 0;
  const velha = { damage: 0, total: 0, wins: [] as boolean[] };
  while (run.stage === 'fight') {
    const report = simulateFight(run.loadout, 'combo', engine.battleSeed(run), { ...options, config: engine.battleConfig(run), purse: run.gold });
    velha.damage += report.velhaDamage;
    velha.total += report.damage;
    if (report.won) velha.wins.push(report.velhaDamage > 0);
    moves.push(report.playerMoves);
    best = Math.max(best, report.best);
    run = engine.settle(run, report.end);
    if (run.stage !== 'shop') break;
    interest += run.lastIncome?.interest ?? 0;
    run = shopFor(run, buyer);
  }
  return { won: run.stage === 'won', fight: run.fight, moves, interest, best, velha };
}
