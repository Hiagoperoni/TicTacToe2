/**
 * O que a partida clássica faz ver e ouvir além do tabuleiro (SPEC-005 · SPEC-036): peça da IA,
 * quadrante fechado, fim, janela de resultado e a conta nas estatísticas, uma vez por partida.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameSnapshot, HapticsPort } from '@ttt/shared/contracts';
import type { SynthController } from '../audio/synth';
import type { GameScreenProps } from '../screens/GameScreen';
import type { StatsOutcome } from './use-local-stats';

/** Tempo para se ver a linha que decidiu, antes de a janela cobrir o tabuleiro. */
export const RESULT_DELAY_MS = 1_200;

export interface MatchMomentsOptions {
  readonly snapshot: GameSnapshot;
  /** A partida está na tela. */
  readonly active: boolean;
  readonly synth: SynthController;
  readonly haptics: HapticsPort;
  readonly record: (outcome: StatsOutcome) => void;
}

export interface MatchMoments {
  readonly burst: GameScreenProps['fxBurst'];
  readonly showResult: boolean;
  readonly inspect: () => void;
  /** Partida nova: a próxima volta a contar. */
  readonly begin: () => void;
}

const colorOf = (player: 1 | 2 | null): string => (player === 1 ? 'var(--piece-x)' : 'var(--piece-o)');

export function useMatchMoments({ snapshot, active, synth, haptics, record }: MatchMomentsOptions): MatchMoments {
  const { state, mode, humanPlayer, lastCapturedBoard } = snapshot;
  const [burst, setBurst] = useState<GameScreenProps['fxBurst']>({ key: 0, board: null, color: colorOf(1), intensity: 'quadrant' });
  const [showResult, setShowResult] = useState(false);
  /** Desfazer depois do fim não conta a mesma partida duas vezes. */
  const recorded = useRef(false);
  const moves = useRef(state.moveCount);

  useEffect(() => {
    const isNew = state.moveCount > moves.current;
    moves.current = state.moveCount;
    if (state.status !== 'in_progress') return;
    if (lastCapturedBoard !== null) {
      synth.play('quadrantWin');
      haptics.trigger('quadrantWin');
      setBurst((prev) => ({ key: prev.key + 1, board: lastCapturedBoard, color: colorOf(state.player === 2 ? 1 : 2), intensity: 'quadrant' }));
    } else if (isNew && active && mode === 'vs-ai' && state.player === humanPlayer) synth.play('impact');
  }, [lastCapturedBoard, state.moveCount, state.player, state.status]);

  useEffect(() => {
    if (state.status === 'in_progress') return setShowResult(false);
    if (!active) return;
    const draw = state.status === 'draw';
    const won = mode === 'local-2p' || state.winner === humanPlayer;
    if (!draw) {
      synth.play(won ? 'gameOverWin' : 'gameOverLose');
      haptics.trigger(won ? 'victory' : 'error');
      setBurst((prev) => ({ key: prev.key + 1, board: null, color: colorOf(state.winner), intensity: 'victory' }));
    }
    if (mode === 'vs-ai' && !recorded.current) {
      recorded.current = true;
      record(draw ? 'draw' : won ? 'win' : 'loss');
    }
    const timer = setTimeout(() => setShowResult(true), RESULT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [state.status, state.winner, mode, humanPlayer, active]);

  return {
    burst,
    showResult: showResult && state.status !== 'in_progress',
    inspect: useCallback(() => setShowResult(false), []),
    begin: useCallback(() => {
      recorded.current = false;
      setShowResult(false);
    }, []),
  };
}
