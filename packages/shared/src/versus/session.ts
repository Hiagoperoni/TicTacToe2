/** Sessão local da partida com poderes (SPEC-032 §2.4 e §6): uma pessoa contra a IA, com desfazer por ações. */

import type { Difficulty } from '../ai/difficulty';
import type { VersusAction, VersusAiPort, VersusSession, VersusSnapshot, VersusState } from '../contracts/versus';
import type { Player } from '../domain';
import { versusEngine as engine } from './engine';

export interface VersusSessionDeps {
  readonly ai: VersusAiPort;
  readonly seed: number;
  readonly difficulty: Difficulty;
  readonly humanPlayer: Player;
}

/** Quantas ações manter para voltar ao começo do turno anterior de `player`; -1 = não há para onde. */
function undoTo(states: readonly VersusState[], actions: readonly VersusAction[], player: Player): number {
  // Com algo já feito neste turno (carta ou poder), volta ao começo dele; senão, ao do turno anterior.
  const starts = states.flatMap((s, i) => (i < actions.length && s.game.player === player && (i === 0 || states[i - 1]!.game.player !== player) ? [i] : []));
  return starts.at(-1) ?? -1;
}

export function createVersusSession({ ai, seed, difficulty, humanPlayer }: VersusSessionDeps): VersusSession {
  const listeners = new Set<() => void>();
  let states: readonly VersusState[] = [engine.start(seed)];
  let actions: readonly VersusAction[] = [];
  let aiPending = false;
  let aiError: string | null = null;
  let request = 0;
  let disposed = false;
  let snapshot: VersusSnapshot = read();

  function read(): VersusSnapshot {
    const lastMove = actions.reduce<VersusSnapshot['lastMove']>((last, a) => (a.kind === 'move' ? a.move : last), null);
    return { state: states.at(-1)!, actions, humanPlayer, difficulty, aiPending, aiError, canUndo: !aiPending && undoTo(states, actions, humanPlayer) !== -1, lastMove };
  }

  function publish(): void {
    snapshot = read();
    for (const listener of [...listeners]) listener();
  }

  function push(action: VersusAction): void {
    states = [...states, engine.apply(states.at(-1)!, action)];
    actions = [...actions, action];
  }

  async function think(): Promise<void> {
    const state = states.at(-1)!;
    if (state.game.status !== 'in_progress' || state.game.player === humanPlayer) return;
    const id = ++request;
    [aiPending, aiError] = [true, null];
    publish();
    try {
      const answer = await ai.request({ id, state, difficulty, seed });
      if (disposed || id !== request) return;
      const [before, done] = [states, actions];
      try {
        for (const action of answer.actions) push(action);
        const after = states.at(-1)!.game;
        if (after.status === 'in_progress' && after.player !== humanPlayer) throw new Error('turno da IA incompleto');
      } catch (cause) {
        [states, actions] = [before, done];
        throw cause;
      }
      aiPending = false;
    } catch (cause) {
      if (disposed || id !== request) return;
      [aiPending, aiError] = [false, cause instanceof Error ? cause.message : 'erro na IA'];
    }
    publish();
  }

  void think();

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    act(action) {
      if (aiPending || states.at(-1)!.game.player !== humanPlayer) throw new RangeError('ação ilegal: não é a sua vez');
      push(action);
      publish();
      void think();
    },
    undo() {
      const keep = aiPending ? -1 : undoTo(states, actions, humanPlayer);
      if (keep === -1) return;
      request++;
      aiError = null;
      [states, actions] = [states.slice(0, keep + 1), actions.slice(0, keep)];
      publish();
    },
    retryAi: () => void think(),
    dispose() {
      disposed = true;
      listeners.clear();
      ai.dispose?.();
    },
  };
}
