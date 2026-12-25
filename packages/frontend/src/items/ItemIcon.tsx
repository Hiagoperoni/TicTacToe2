/** O desenho de um item da loja, com o selo do acabamento quando houver (SPEC-020 §2.6). */

import type { FinishId, RelicId, SheetId, SupplyId, TechniqueId } from '@ttt/shared/contracts';
import { PixelSprite } from '../characters/PixelSprite';
import { FINISH_ART, SUPPLY_ART } from './extras';
import type { ItemSprite } from './item';
import { RELICS_1 } from './relics-1';
import { RELICS_2 } from './relics-2';
import { RELICS_3, TECHNIQUES_3 } from './relics-3';
import { HEAL_ART, SHEET_ART } from './sheets';
import { TECHNIQUE_ART } from './techniques';

export type ItemId = RelicId | FinishId | SupplyId | TechniqueId | SheetId | 'heal';

export const ITEM_ART: Readonly<Record<ItemId, ItemSprite>> = { ...RELICS_1, ...RELICS_2, ...RELICS_3, ...FINISH_ART, ...SUPPLY_ART, ...TECHNIQUE_ART, ...TECHNIQUES_3, ...SHEET_ART, heal: HEAL_ART };

/** Decorativo: o nome do item está sempre escrito ou no rótulo ao lado. */
export function ItemIcon({ id, finish }: { readonly id: ItemId; readonly finish?: FinishId | undefined }) {
  return (
    <span className={`item-icon${finish === undefined ? '' : ` item-icon--${finish}`}`} aria-hidden="true">
      <PixelSprite sprite={ITEM_ART[id]} pose="item" />
      {finish === undefined ? null : <PixelSprite sprite={ITEM_ART[finish]} pose="item" className="item-icon__finish" />}
    </span>
  );
}
