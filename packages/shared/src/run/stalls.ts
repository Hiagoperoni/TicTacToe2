/** Bancas (SPEC-023 §2.5): quais abrem numa loja e o que cada uma pode vender. */

import { FINISH_IDS, STAGE_COUNT, SUPPLY_IDS, TECHNIQUE_IDS, STALL_IDS, type RunState, type SheetId, type ShopCard, type StallId, type SupplyId, type TechniqueId } from '../contracts';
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
  // Na última loja da história, o que só rende ouro não serve para nada.
  const last = run.place.stage === STAGE_COUNT - 1 && fightsAhead(run)[0]?.rank === 'boss';
  const { canSell, relicSlots, sellsTechniques, chainMult } = rulesOf(run);
  switch (stall) {
    case 'novelty': {
      const owned = new Set(loadout.relics.map((r) => r.id));
      // Sem poder vender, relíquia não serve a quem está com os espaços cheios.
      const relics = !canSell && slotsUsed(loadout.relics) >= relicSlots ? [] : relicPool.filter((id) => !owned.has(id) && run.place.stage >= (RELIC_STAGE[id] ?? 0) && !(last && id === 'bilhete'));
      return [
        ...relics.map((id): ShopCard => ({ kind: 'relic', id })),
        ...TECHNIQUE_IDS.filter((id) => sellsTechniques && loadout.techniques[id].uses < C.maxTechniqueUses && hasRoom(run, id)).map((id): ShopCard => ({ kind: 'technique', id })),
        ...supplyCards(run),
      ];
    }
    case 'level':
      return [
        ...loadout.relics.flatMap(({ id, level }): ShopCard[] => (level === 3 || id === 'carbono' || (last && id === 'bilhete') ? [] : [{ kind: 'upgrade', id, to: level === 1 ? 2 : 3 }])),
        ...TECHNIQUE_IDS.filter((id) => sellsTechniques && loadout.techniques[id].uses > 0 && !loadout.techniques[id].sharp).map((id): ShopCard => ({ kind: 'sharpen', id })),
        ...loadout.relics.filter((r) => r.finish === undefined).flatMap((r) => FINISH_IDS.filter((id) => !last || id !== 'folhadeouro').map((id): ShopCard => ({ kind: 'finish', id, relic: r.id }))),
      ];
    case 'care': return canHeal(run) ? [{ kind: 'heal' }, ...supplyCards(run)] : [];
    case 'velha': return sheetCards(run, ['velhaMult', 'velhaMax']);
    case 'chain': return chainMult ? sheetCards(run, ['chainMult', 'chainStart']) : [];
    case 'plays': return sheetCards(run, ['straight', 'diagonal', 'double', 'execution']);
  }
}

const REROLL_STRIDE = 32_452_843;
/** Bancas que só vendem folhas. */
const PAPER: readonly StallId[] = ['velha', 'chain', 'plays'];
/** Vida em que a cura não pode faltar na última loja da ilha. */
const HURT = 2;

/** Espaço vazio pede Novidades; quem chega ferido à última loja encontra a cura (SPEC-030 §2.8). */
function needed(run: RunState): readonly StallId[] {
  const roomy = slotsUsed(run.loadout.relics) < rulesOf(run).relicSlots;
  const hurt = run.life <= HURT && canHeal(run) && fightsAhead(run)[0]?.rank === 'boss';
  // Trocar as cartas não tira a cura de quem precisa nem as relíquias de quem tem espaço; mas uma banca sempre muda.
  if (hurt && run.rerolls > 0) return ['care'];
  return [...(hurt ? (['care'] as const) : []), ...(roomy ? (['novelty'] as const) : [])];
}

/**
 * Duas bancas diferentes, pela semente e pelo ponto do mapa. Trocar cartas sorteia de novo, e pelo
 * menos uma banca é outra (SPEC-030): quem paga pela troca quer ver coisa diferente.
 */
export function drawStalls(run: RunState): readonly StallId[] {
  if (run.rerolls === 0 && run.place.stage === 0 && run.place.trail.length === 1) return ['novelty', 'plays'];
  const rng = createRng(run.seed + placeKey(run.place, run.place.branch ?? 0) * STALL_STRIDE + run.rerolls * REROLL_STRIDE);
  const open = STALL_IDS.filter((id) => stallCards(run, id).length > 0);
  const chosen: StallId[] = [];
  const must = needed(run).filter((id) => open.includes(id));
  while (chosen.length < 2 && open.length > 0) {
    if (must[chosen.length] !== undefined) {
      chosen.push(...open.splice(open.indexOf(must[chosen.length]!), 1));
      continue;
    }
    const other = chosen.some((id) => !run.stalls.includes(id)) ? [] : open.filter((id) => !run.stalls.includes(id));
    // Duas bancas de papel na mesma loja, só se não houver outra.
    const mixed = chosen.some((id) => PAPER.includes(id)) ? open.filter((id) => !PAPER.includes(id)) : [];
    const from = run.rerolls > 0 && other.length > 0 ? other : mixed.length > 0 ? mixed : open;
    let ticket = rng.nextInt(from.reduce((sum, id) => sum + C.stallWeight[id], 0));
    const pick = from.find((id) => (ticket -= C.stallWeight[id]) < 0)!;
    chosen.push(...open.splice(open.indexOf(pick), 1));
  }
  return chosen;
}

