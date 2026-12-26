/**
 * Simulação da run (SPEC-015 §5.3 · SPEC-023 §5.2): joga, compra e escolhe o caminho com
 * atitudes fixas. Usa a IA, por isso fica fora de `run/index.ts`.
 */

import type { Branch, EnemyId, FoeRank, RunState, ShopCard, StartOptions } from '../contracts';
import { SIM_DEFAULTS, simulateFight, type SimOptions, type SimPolicy } from '../battle/simulate';
import { RUN_CONFIG } from './config';
import { comboPower } from './combo';
import { runEngine as engine } from './engine';
import { createRng } from '../ai/rng';
import { fightsAhead, nodeOf, pageOf, placeKey } from './map';
import { takeCard } from './take-card';

/**
 * `saver` mantém uma reserva para render juros; `spender` compra tudo o que pode; os dois
 * preferem relíquias. `technician` põe as técnicas na frente. `expert` só pensa no combo.
 * `medium` cura quando precisa e, no resto, compra o que chamar a atenção.
 */
export type Buyer = 'spender' | 'saver' | 'technician' | 'expert' | 'medium';
/** No desvio: sempre lacaio, sempre loja, ou loja só para quem tem ouro ou está ferido. */
export type Route = 'minion' | 'shop' | 'mixed';
export type Risk = 'calm' | 'dangerous' | 'any';

export interface SimFight {
  readonly foe: EnemyId;
  readonly rank: FoeRank;
  readonly stage: number;
  readonly won: boolean;
  readonly moves: number;
  readonly lifeLost: number;
}

export interface RunReport {
  /** Venceu a campanha, mesmo que tenha caído depois. */
  readonly won: boolean;
  /** Páginas em branco vencidas. */
  readonly pages: number;
  readonly fights: readonly SimFight[];
  readonly interest: number;
  readonly best: number;
}

const RESERVE = RUN_CONFIG.interestStep;
const MAX_REROLLS = 4;
/** Preço de uma carta comum: com menos que isto, trocar não adianta. */
const CHEAP = 5;
type Order = Readonly<Record<ShopCard['kind'], number>>;
/** Preferência simples: curar, encher os espaços, melhorar o que tem, depois o resto. */
const RELICS_FIRST: Order = { heal: 0, relic: 1, upgrade: 2, sheet: 3, finish: 4, technique: 5, sharpen: 6, supply: 7 };
const TECHNIQUES_FIRST: Order = { heal: 0, technique: 1, sharpen: 2, relic: 3, sheet: 4, upgrade: 5, finish: 6, supply: 7 };

/** Ganho de força por ouro abaixo do qual o especialista não compra, e quanto uma troca precisa render. */
const EXPERT = { minGain: 0.004, swap: 1.1 } as const;

/** Compra o que mais aumenta a força por ouro e troca a relíquia fraca por uma melhor. */
function expertShop(start: RunState): RunState {
  let run = start;
  for (;;) {
    const now = comboPower(run);
    const wish = run.offers
      .map(({ card, price }, i) => ({ i, gain: card.kind === 'heal' ? Infinity : (comboPower(takeCard(run, card)) / now - 1) / price }))
      .filter(({ i, gain }) => gain > EXPERT.minGain && engine.canBuy(run, i) === 'ok')
      .sort((a, b) => b.gain - a.gain)[0];
    if (wish !== undefined) {
      run = engine.buy(run, wish.i);
      continue;
    }
    const swap = !engine.rules(run).canSell ? undefined : run.offers
      .flatMap(({ card, price }, i) => (card.kind !== 'relic' || engine.canBuy(run, i) !== 'slots' ? [] : run.loadout.relics.map((relic) => {
        const sold = engine.sell(run, relic.id);
        return { i, sold, gain: sold.gold < price || engine.canBuy(sold, i) !== 'ok' ? 0 : comboPower(takeCard(sold, card)) / now };
      })))
      .filter(({ gain }) => gain > EXPERT.swap)
      .sort((a, b) => b.gain - a.gain)[0];
    if (swap !== undefined) run = engine.buy(swap.sold, swap.i);
    else if (run.rerolls < MAX_REROLLS && run.gold - engine.rerollPrice(run) >= CHEAP - 1) run = engine.reroll(run);
    else return engine.leaveShop(run);
  }
}

/** Metade das vezes leva uma relíquia, se houver; na outra metade, qualquer carta. Troca as cartas uma vez. */
function mediumShop(start: RunState): RunState {
  let run = start;
  const rng = createRng(start.seed * 31 + placeKey(start.place, 0));
  for (;;) {
    const can = run.offers.map(({ card }, i) => ({ card, i })).filter(({ i }) => engine.canBuy(run, i) === 'ok');
    const heal = can.find(({ card }) => card.kind === 'heal');
    const relics = can.filter(({ card }) => card.kind === 'relic');
    const from = heal !== undefined ? [heal] : relics.length > 0 && rng.next() < 0.5 ? relics : can;
    if (from.length > 0) run = engine.buy(run, from[rng.nextInt(from.length)]!.i);
    else if (run.rerolls < 1 && run.gold - engine.rerollPrice(run) >= CHEAP) run = engine.reroll(run);
    else return engine.leaveShop(run);
  }
}

export function shopFor(start: RunState, buyer: Buyer): RunState {
  if (buyer === 'expert') return expertShop(start);
  if (buyer === 'medium') return mediumShop(start);
  let run = start;
  // Na última loja da campanha não há mais o que render.
  const last = run.place.stage === 2 && fightsAhead(run)[0]?.rank === 'boss';
  const reserve = buyer === 'saver' && !last ? RESERVE : 0;
  const order = buyer === 'technician' ? TECHNIQUES_FIRST : RELICS_FIRST;
  for (;;) {
    const wish = run.offers
      .map((offer, i) => ({ offer, i }))
      .filter(({ offer, i }) => engine.canBuy(run, i) === 'ok' && run.gold - offer.price >= reserve)
      .sort((a, b) => order[a.offer.card.kind] - order[b.offer.card.kind])[0];
    if (wish !== undefined) run = engine.buy(run, wish.i);
    // Com ouro sobrando, troca as cartas como uma pessoa faria.
    else if (run.rerolls < MAX_REROLLS && run.gold - engine.rerollPrice(run) >= reserve + CHEAP) run = engine.reroll(run);
    else return engine.leaveShop(run);
  }
}

export interface RunOptions extends SimOptions {
  readonly setup?: StartOptions;
  readonly policy?: SimPolicy;
  readonly route?: Route;
  readonly risk?: Risk;
  /** Seguir pelas páginas em branco depois de vencer. */
  readonly endless?: boolean;
  /** Mexe na run antes de cada luta: mede o que um item dado de graça vale. */
  readonly gift?: (run: RunState) => RunState;
}

function pick(run: RunState, seed: number, { route = 'mixed', risk = 'any' }: RunOptions): Branch {
  const { choices } = engine.view(run);
  if (choices.length < 2) return 0;
  if (run.place.island === null) {
    if (risk === 'any') return ((seed >> run.place.stage) & 1) as Branch;
    return choices[0]!.kind === 'island' && choices[0]!.risk === risk ? 0 : 1;
  }
  const shop = route === 'shop' || (route === 'mixed' && (run.gold >= 8 || run.life < engine.rules(run).playerLife));
  return shop ? 1 : 0; // no desvio, o lacaio vem primeiro
}

export function simulateRun(buyer: Buyer, seed: number, options: RunOptions = SIM_DEFAULTS): RunReport {
  let run = engine.start(seed, options.setup);
  const fights: SimFight[] = [];
  let interest = 0;
  let best = 0;
  let won = false;
  for (;;) {
    if (run.stage === 'map') run = engine.choose(run, pick(run, seed, options));
    else if (run.stage === 'shop') run = shopFor(run, buyer);
    else if (run.stage === 'fight') {
      run = options.gift?.(run) ?? run;
      const node = nodeOf(run)!;
      if (node.kind !== 'fight') throw new Error('luta fora do lugar');
      const report = simulateFight(run.loadout, options.policy ?? 'combo', engine.battleSeed(run), { ...options, config: engine.battleConfig(run), purse: run.gold });
      fights.push({ foe: node.enemy, rank: node.rank, stage: run.place.stage, won: report.won, moves: report.playerMoves, lifeLost: Math.max(0, run.life - report.end.playerLife) });
      best = Math.max(best, report.best);
      run = engine.settle(run, report.end);
      if (report.won) interest += run.lastIncome?.interest ?? 0;
    } else if (run.stage === 'turn') {
      won = true;
      if (options.endless !== true) break;
      run = engine.turnPage(run);
    } else break;
  }
  return { won, pages: Math.max(0, pageOf(run) - 1), fights, interest, best };
}
