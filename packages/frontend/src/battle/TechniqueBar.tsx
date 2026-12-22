/** Técnicas (SPEC-014 I14): escolher, apontar o alvo, ver a prévia e só então usar. */

import type { BattleState, TechniqueId, TechniqueUse } from '@ttt/shared/contracts';
import { BATTLE_COPY as B } from '../copy/battle';
import { Tip } from './Tip';

export interface Picking {
  readonly id: TechniqueId;
  readonly boards: readonly number[];
}

/** Uso completo, ou `null` enquanto faltar alvo. */
export function techniqueUse({ id, boards }: Picking): TechniqueUse | null {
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

/** Por que a técnica pode ou não ser usada agora. */
function availability(battle: BattleState, enabled: boolean, uses: number): string {
  if (uses === 0) return B.technique.spent;
  if (!enabled) return B.technique.wait;
  return battle.techniqueUsedThisTurn ? B.technique.oncePerTurn : B.technique.ready;
}

export function TechniqueBar({ battle, owned, enabled, onChoose }: TechniqueBarProps) {
  if (owned.length === 0) return <p className="techniques__none" data-testid="techniques">{B.technique.none}</p>;
  return (
    <div className="techniques tip-row" data-testid="techniques">
      {owned.map((id) => {
        const { uses, sharp } = battle.techniques[id];
        return (
          <Tip key={id} title={B.techniques[id].name} lines={[B.techniques[id].text, ...(sharp ? [B.sharpText] : []), B.technique.when, availability(battle, enabled, uses)]}>
          <button
            type="button"
            className="secondary-btn"
            data-testid={`technique-${id}`}
            disabled={!enabled || uses === 0 || battle.techniqueUsedThisTurn}
            onClick={() => onChoose(id)}
          >
            {B.techniques[id].name}
            <small>{B.technique.uses(uses)}</small>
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
  const text = legal === null ? B.techniques[picking.id].pick : legal ? B.technique.preview : B.technique.illegal;
  return (
    <div className="picker" data-testid="picker">
      <div className="picker__map" role="group" aria-label={B.techniques[picking.id].pick}>
        {Array.from({ length: 9 }, (_, board) => (
          <button
            key={board}
            type="button"
            data-testid={`pick-${board}`}
            aria-label={B.technique.target(board)}
            aria-pressed={picking.boards.includes(board)}
            onClick={() => onPick(board)}
          />
        ))}
      </div>
      <div className="picker__side">
        <p role="status">
          <strong>{B.techniques[picking.id].name}.</strong> {text}
        </p>
        <div className="picker__actions">
          <button type="button" className="secondary-btn" data-testid="pick-cancel" onClick={onCancel}>
            {B.technique.cancel}
          </button>
          <button type="button" className="primary-btn" data-testid="pick-confirm" disabled={legal !== true} onClick={onConfirm}>
            {B.technique.confirm}
          </button>
        </div>
      </div>
    </div>
  );
}
