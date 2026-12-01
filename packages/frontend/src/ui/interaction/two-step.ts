/**
 * Máquina de dois passos (SPEC-005 R5.3): 1º toque pré-seleciona;
 * toque em outra célula troca a pré-seleção em 1 toque; 2º toque na mesma confirma.
 */

import type { Move } from '@ttt/shared/domain';

export type SelectionState =
  | { readonly phase: 'idle' }
  | { readonly phase: 'pending'; readonly move: Move };

export function initialSelection(): SelectionState {
  return { phase: 'idle' };
}

export interface SelectionResult {
  readonly selection: SelectionState;
  readonly moveToPlay: Move | null;
}

export function confirmSelection(current: SelectionState, move: Move): SelectionResult {
  if (current.phase !== 'pending') {
    return { selection: { phase: 'pending', move }, moveToPlay: null };
  }
  if (current.move.board === move.board && current.move.cell === move.cell) {
    return { selection: { phase: 'idle' }, moveToPlay: move };
  }
  return { selection: { phase: 'pending', move }, moveToPlay: null };
}
