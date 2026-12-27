/** Técnicas (SPEC-014 I14): escolher, apontar o alvo, ver a prévia e só então usar. */

import type { BattleState, TechniqueId, TechniqueUse } from '@ttt/shared/contracts';
import { quadrantName } from '../i18n/names';
import type { Translate } from '../i18n/types';
import { useT } from '../i18n/use-i18n';
import { SHARP_MULT } from '@ttt/shared/battle';
import { ItemIcon } from '../items/ItemIcon';
import { Tip } from './Tip';

export interface Picking {
  readonly id: TechniqueId;
  readonly boards: readonly number[];
}

/** Uso completo, ou `null` enquanto faltar alvo. */
export function techniqueUse({ id, boards }: Picking): TechniqueUse | null {
  // O Carrossel gira o tabuleiro inteiro: não há o que mirar.
  if (id === 'carousel') return { id };
  const [a, b] = boards;
  if (a === undefined) return null;
  if (id !== 'swap') return { id, board: a };
  return b === undefined ? null : { id, a, b };
}

/** Alvo tocado: repete para desmarcar; além do limite, troca o último. */
export function pickBoard(picking: Picking, board: number): Picking {
  if (picking.boards.includes(board)) return { ...picking, boards: picking.boards.filter((b) => b !== board) };
  const room = picking.id === 'swap' ? 1 : 0;
  return { ...picking, boards: [...picking.boards.slice(0, room), board] };
}

export interface TechniqueBarProps {
  readonly battle: BattleState;
  /** Só estas aparecem (SPEC-015 I12). */
  readonly owned: readonly TechniqueId[];
  readonly enabled: boolean;
  readonly onChoose: (id: TechniqueId) => void;
}

/** O Atalho troca o destino: em jogada livre não há o que trocar. */
const idle = (battle: BattleState, id: TechniqueId): boolean => id === 'detour' && battle.game.activeBoard === null;

/** Por que a técnica pode ou não ser usada agora. */
function availability(t: Translate, battle: BattleState, enabled: boolean, id: TechniqueId): string {
  if (battle.techniques[id].uses === 0) return t('technique.spent');
  if (!enabled) return t('technique.wait');
  if (battle.techniqueUsedThisTurn) return t('technique.oncePerTurn');
  return idle(battle, id) ? t('technique.detour.free') : t('technique.ready');
}

export function TechniqueBar({ battle, owned, enabled, onChoose }: TechniqueBarProps) {
  const t = useT();
  if (owned.length === 0) return null;
  return (
    <div className="techniques tip-row" data-testid="techniques">
      {owned.map((id) => {
        const { uses, sharp } = battle.techniques[id];
        const blocked = !enabled || uses === 0 || battle.techniqueUsedThisTurn || idle(battle, id);
        return (
          <Tip key={id} title={t(`technique.${id}.name`)} lines={[t(`technique.${id}.text`), ...(sharp ? [t('technique.sharpText', { n: SHARP_MULT })] : []), t('technique.when'), availability(t, battle, enabled, id)]}>
          <button
            type="button"
            className="secondary-btn"
            data-testid={`technique-${id}`}
            aria-disabled={blocked}
            onClick={() => (blocked ? undefined : onChoose(id))}
          >
            <ItemIcon id={id} />
            {t(`technique.${id}.name`)}
            <small>{uses > 0 ? t('technique.uses', { n: uses }) : t('technique.used')}</small>
          </button>
          </Tip>
        );
      })}
    </div>
  );
}

export interface TechniquePickerProps {
  readonly picking: Picking;
  /** `null` = falta alvo. */
  readonly legal: boolean | null;
  readonly onPick: (board: number) => void;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

export function TechniquePicker({ picking, legal, onPick, onConfirm, onCancel }: TechniquePickerProps) {
  const t = useT();
  // Rasgo e Atalho têm alvos próprios: o pedido já diz quais servem.
  const text = legal === null || (!legal && (picking.id === 'tear' || picking.id === 'detour')) ? t(`technique.${picking.id}.pick`) : legal ? t('technique.preview') : t('technique.illegal');
  return (
    <div className="picker" data-testid="picker">
      {picking.id === 'carousel' ? null : <div className="picker__map" dir="ltr" role="group" aria-label={t(`technique.${picking.id}.pick`)}>
        {Array.from({ length: 9 }, (_, board) => (
          <button
            key={board}
            type="button"
            autoFocus={board === 0}
            data-testid={`pick-${board}`}
            aria-label={t('technique.target', { quadrant: quadrantName(t, board) })}
            aria-pressed={picking.boards.includes(board)}
            onClick={() => onPick(board)}
          />
        ))}
      </div>}
      <div className="picker__side">
        <p role="status">
          <strong>{t(`technique.${picking.id}.name`)}:</strong> {text}
        </p>
        <div className="picker__actions">
          <button type="button" className="secondary-btn" data-testid="pick-cancel" onClick={onCancel}>
            {t('common.cancel')}
          </button>
          <button type="button" className="primary-btn" data-testid="pick-confirm" autoFocus={picking.id === 'carousel'} disabled={legal !== true} onClick={onConfirm}>
            {t('technique.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
