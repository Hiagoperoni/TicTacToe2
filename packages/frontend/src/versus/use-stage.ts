/**
 * O poder da IA em três tempos (SPEC-032 T4): o alvo marcado, o tabuleiro novo e só então a peça.
 * A sessão entrega o turno pronto; aqui se decide que parte dele já está à mostra.
 */

import { useCallback, useEffect, useState } from 'react';
import type { TechniqueUse, VersusSnapshot, VersusState } from '@ttt/shared/contracts';
import { versusEngine } from '@ttt/shared/versus';

export const STAGE_MS = { aim: 1_200, after: 700 } as const;

export interface Stage {
  readonly phase: 'aim' | 'after';
  readonly use: TechniqueUse;
  /** Estado à mostra nesta parte. */
  readonly state: VersusState;
  readonly next: VersusState;
}

function stageOf(prev: VersusSnapshot, now: VersusSnapshot): Stage | null {
  const fresh = now.actions.slice(prev.actions.length);
  // Só turno novo da IA: desfazer encurta a lista, e o seu próprio uso já se viu na prévia.
  if (fresh.length === 0 || prev.state.game.player === now.humanPlayer) return null;
  let state = prev.state;
  for (const action of fresh) {
    if (action.kind === 'use') return { phase: 'aim', use: action.use, state, next: versusEngine.apply(state, action) };
    state = versusEngine.apply(state, action);
  }
  return null;
}

export function useStage(snapshot: VersusSnapshot): { readonly stage: Stage | null; readonly skip: () => void } {
  const [seen, setSeen] = useState(snapshot);
  const [stage, setStage] = useState<Stage | null>(null);
  let shown = stage;
  if (seen !== snapshot) {
    // Durante o desenho: num efeito, o tabuleiro final piscaria antes da cena.
    setSeen(snapshot);
    if (seen.actions !== snapshot.actions) setStage((shown = stageOf(seen, snapshot)));
  }
  useEffect(() => {
    if (stage === null) return undefined;
    const timer = setTimeout(() => setStage(stage.phase === 'aim' && stage.next.game.status === 'in_progress' ? { ...stage, phase: 'after', state: stage.next } : null), STAGE_MS[stage.phase]);
    return () => clearTimeout(timer);
  }, [stage]);
  return { stage: shown, skip: useCallback(() => setStage(null), []) };
}
