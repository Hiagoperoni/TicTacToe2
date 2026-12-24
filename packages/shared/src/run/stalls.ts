/** Bancas (SPEC-023 §2.5): quais abrem numa loja e o que cada uma pode vender. */

import { FINISH_IDS, SUPPLY_IDS, TECHNIQUE_IDS, STALL_IDS, type RunState, type SheetId, type ShopCard, type StallId, type SupplyId, type TechniqueId } from '../contracts';
import { createRng } from '../ai/rng';
import { slotsUsed } from '../battle';
import { ENEMIES, RELIC_STAGE, RUN_CONFIG as C, SHEET_PRICE } from './config';
import { fightsAhead, placeKey, stepOf } from './map';
import { rulesOf } from './notebooks';

const STALL_STRIDE = 15_487_469;

const sheetCards = (run: RunState, ids: readonly SheetId[]): ShopCard[] =>
  ids.flatMap((id): ShopCard[] => {
    const to = run.sheets[id] + 1;
    return to > SHEET_PRICE[id].length ? [] : [{ kind: 'sheet', id, to: to as 1 | 2 | 3 }];
  });

/** O Mata-borrão só serve contra quem tem golpe por turnos, e lacaio não tem. */
const facesStrike = (run: RunState): boolean => fightsAhead(run).some((f) => f.rank !== 'minion' && ENEMIES[f.enemy].phases[0]!.strike !== 'none');
const supplyCards = (run: RunState): ShopCard[] =>
  SUPPLY_IDS.filter((id) => !run.supplies.includes(id) && (id !== 'mataborrao' || facesStrike(run))).map((id) => ({ kind: 'supply', id }));

const LOOT_STRIDE = 67_867_967;

/** O material que o lacaio de um desvio deixa cair: compensa a loja que se perdeu. */
export function lootOf(run: RunState): SupplyId | null {
  if (stepOf(run).length < 2) return null;
  const cards = SUPPLY_IDS.filter((id) => id !== 'mataborrao' || facesStrike(run));
  return cards[createRng(run.seed + placeKey(run.place, 0) * LOOT_STRIDE).nextInt(cards.length)]!;
}

/** Perdeu vida, ainda não curou e a ilha tem luta pela frente. */
export const canHeal = (run: RunState): boolean => !run.healed && run.life < rulesOf(run).playerLife && fightsAhead(run).length > 0;

/** Já tem esta técnica ou ainda cabe uma diferente. */
export const hasRoom = ({ loadout: { techniques } }: RunState, id: TechniqueId): boolean =>
  techniques[id].uses > 0 || TECHNIQUE_IDS.filter((t) => techniques[t].uses > 0).length < C.techniqueSlots;

/** Tudo o que uma banca pode vender agora: nenhuma carta inútil. */
export function stallCards(run: RunState, stall: StallId): ShopCard[] {
  const { loadout, relicPool } = run;
  const { canSell, relicSlots, sellsTechniques, chainMult } = rulesOf(run);
  switch (stall) {
    case 'novelty': {
      const owned = new Set(loadout.relics.map((r) => r.id));
      // Sem poder vender, relíquia não serve a quem está com os espaços cheios.
      const relics = !canSell && slotsUsed(loadout.relics) >= relicSlots ? [] : relicPool.filter((id) => !owned.has(id) && run.place.stage >= (RELIC_STAGE[id] ?? 0));
      return [
        ...relics.map((id): ShopCard => ({ kind: 'relic', id })),
        ...TECHNIQUE_IDS.filter((id) => sellsTechniques && loadout.techniques[id].uses < C.maxTechniqueUses && hasRoom(run, id)).map((id): ShopCard => ({ kind: 'technique', id })),
        ...supplyCards(run),
      ];
    }
    case 'level':
      return [
        ...loadout.relics.flatMap(({ id, level }): ShopCard[] => (level === 3 ? [] : [{ kind: 'upgrade', id, to: level === 1 ? 2 : 3 }])),
        ...TECHNIQUE_IDS.filter((id) => sellsTechniques && loadout.techniques[id].uses > 0 && !loadout.techniques[id].sharp).map((id): ShopCard => ({ kind: 'sharpen', id })),
        ...loadout.relics.filter((r) => r.finish === undefined).flatMap((r) => FINISH_IDS.map((id): ShopCard => ({ kind: 'finish', id, relic: r.id }))),
      ];
    case 'care': return canHeal(run) ? [{ kind: 'heal' }, ...supplyCards(run)] : [];
    case 'velha': return sheetCards(run, ['velhaMult', 'velhaMax']);
    case 'chain': return chainMult ? sheetCards(run, ['chainMult', 'chainStart']) : [];
    case 'plays': return sheetCards(run, ['straight', 'diagonal', 'double', 'execution']);
  }
}

/** Duas bancas diferentes, pela semente e pelo ponto do mapa; trocar cartas não as muda. */
export function drawStalls(run: RunState): readonly StallId[] {
  if (run.place.stage === 0 && run.place.trail.length === 1) return ['novelty', 'plays'];
  const rng = createRng(run.seed + placeKey(run.place, run.place.branch ?? 0) * STALL_STRIDE);
  const open = STALL_IDS.filter((id) => stallCards(run, id).length > 0);
  const chosen: StallId[] = [];
  while (chosen.length < 2 && open.length > 0) {
    let ticket = rng.nextInt(open.reduce((sum, id) => sum + C.stallWeight[id], 0));
    const i = open.findIndex((id) => (ticket -= C.stallWeight[id]) < 0);
    chosen.push(...open.splice(i, 1));
  }
  return chosen;
}

