/**
 * Sessão local pura (SPEC-003 B2 / SPEC-005 B2): `createLocalSession(deps)` → `GameSession`.
 * Suporta `vs-ai` (com `humanPlayer: 1 | 2`), `local-2p`, `undo()` imutável,
 * detecção de quadrante recém-conquistado e tratamento seguro de erro da IA.
 */

import type {
  AiPort,
  GameSession,
  GameSnapshot,
  MatchMode,
  ResetOptions,
} from '@ttt/shared/contracts';
import type { Difficulty } from '@ttt/shared/ai/difficulty';
import {
  applyMove,
  createInitialState,
  isLegalMove,
  type GameState,
  type Move,
  type Player,
} from '@ttt/shared/domain';

interface LocalSessionDeps {
  readonly ai: AiPort;
  readonly mode?: MatchMode;
  readonly difficulty?: Difficulty;
  readonly humanPlayer?: Player;
  readonly seed?: number;
}

interface HistoryEntry {
  readonly state: GameState;
  readonly lastMove: Move | null;
  readonly lastCapturedBoard: number | null;
}

interface SessionState {
  readonly state: GameState;
  readonly mode: MatchMode;
  readonly difficulty: Difficulty;
  readonly humanPlayer: Player;
  readonly seed: number;
  readonly aiPending: boolean;
  readonly aiError: string | null;
  readonly lastMove: Move | null;
  readonly lastCapturedBoard: number | null;
  readonly history: readonly HistoryEntry[];
  /** SPEC-009 B0: lances desde o início (fonte do replay). */
  readonly moves: readonly Move[];
  /** Token por mutação de estado: resposta a IA antiga é descartada. */
  readonly revision: number;
  readonly requestId: number;
}

const DEFAULT_MODE: MatchMode = 'vs-ai';
const DEFAULT_DIFFICULTY: Difficulty = 'casual';
const DEFAULT_HUMAN: Player = 1;
const DEFAULT_SEED = 1;

function capturedBoard(prev: GameState, played: GameState, board: number): number | null {
  const bit = 1 << board;
  const before = (prev.macroX | prev.macroO) & bit;
  const after = (played.macroX | played.macroO) & bit;
  return before === 0 && after !== 0 ? board : null;
}

function undoTargetIndex(s: SessionState): number {
  if (s.aiPending || s.history.length === 0) return -1;
  if (s.mode === 'local-2p') return s.history.length - 1;
  for (let i = s.history.length - 1; i >= 0; i--) {
    if (s.history[i].state.player === s.humanPlayer) return i;
  }
  return -1;
}

export function createLocalSession(deps: LocalSessionDeps): GameSession {
  const listeners = new Set<() => void>();

  let next: SessionState = {
    state: createInitialState(),
    mode: deps.mode ?? DEFAULT_MODE,
    difficulty: deps.difficulty ?? DEFAULT_DIFFICULTY,
    humanPlayer: deps.humanPlayer ?? DEFAULT_HUMAN,
    seed: deps.seed ?? DEFAULT_SEED,
    aiPending: false,
    aiError: null,
    lastMove: null,
    lastCapturedBoard: null,
    history: [],
    moves: [],
    revision: 0,
    requestId: 0,
  };

  function notify(): void {
    for (const listener of [...listeners]) listener();
  }

  function snapshot(): GameSnapshot {
    return {
      state: next.state,
      mode: next.mode,
      difficulty: next.difficulty,
      humanPlayer: next.humanPlayer,
      turn: next.state.player,
      aiPending: next.aiPending,
      aiError: next.aiError,
      canUndo: undoTargetIndex(next) >= 0,
      lastMove: next.lastMove,
      lastCapturedBoard: next.lastCapturedBoard,
      moves: next.moves,
    };
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function setDifficulty(difficulty: Difficulty): void {
    next = { ...next, difficulty };
    notify();
  }

  async function runAi(revision: number): Promise<void> {
    if (next.state.status !== 'in_progress') return;
    const request = {
      id: next.requestId + 1,
      state: next.state,
      difficulty: next.difficulty,
      seed: next.seed + next.state.moveCount,
    };
    next = { ...next, requestId: request.id, aiPending: true, aiError: null };
    notify();

    try {
      const response = await deps.ai.request(request);
      if (revision !== next.revision || request.id !== next.requestId) return;
      if (response.move === null || next.state.status !== 'in_progress') {
        next = { ...next, aiPending: false };
        notify();
        return;
      }
      const prev = next.state;
      const entry: HistoryEntry = {
        state: prev,
        lastMove: next.lastMove,
        lastCapturedBoard: next.lastCapturedBoard,
      };
      const played = applyMove(prev, response.move);
      next = {
        ...next,
        history: [...next.history, entry],
        moves: [...next.moves, response.move],
        state: played,
        lastMove: response.move,
        lastCapturedBoard: capturedBoard(prev, played, response.move.board),
        aiPending: false,
        aiError: null,
      };
      notify();
    } catch (cause) {
      if (revision !== next.revision || request.id !== next.requestId) return;
      next = {
        ...next,
        aiPending: false,
        aiError: cause instanceof Error ? cause.message : 'erro na IA',
      };
      notify();
    }
  }

  function reset(options?: ResetOptions): void {
    next = {
      state: createInitialState(),
      mode: options?.mode ?? next.mode,
      difficulty: options?.difficulty ?? next.difficulty,
      humanPlayer: options?.humanPlayer ?? next.humanPlayer,
      seed: options?.seed ?? next.seed,
      aiPending: false,
      aiError: null,
      lastMove: null,
      lastCapturedBoard: null,
      history: [],
      moves: [],
      revision: next.revision + 1,
      requestId: next.requestId,
    };
    notify();
    if (next.mode === 'vs-ai' && next.humanPlayer === 2) {
      void runAi(next.revision);
    }
  }

  function undo(): void {
    const idx = undoTargetIndex(next);
    if (idx < 0) return;
    const target = next.history[idx];
    next = {
      ...next,
      state: target.state,
      lastMove: target.lastMove,
      lastCapturedBoard: target.lastCapturedBoard,
      history: next.history.slice(0, idx),
      moves: next.moves.slice(0, idx),
      aiPending: false,
      aiError: null,
      revision: next.revision + 1,
    };
    notify();
  }

  function play(move: Move): void {
    if (!isLegalMove(next.state, move)) {
      throw new RangeError(`jogada ilegal: board=${move.board} cell=${move.cell}`);
    }
    if (next.aiPending) return;
    if (next.mode === 'vs-ai' && next.state.player !== next.humanPlayer) return;
    const prev = next.state;
    const revision = next.revision;
    const entry: HistoryEntry = {
      state: prev,
      lastMove: next.lastMove,
      lastCapturedBoard: next.lastCapturedBoard,
    };
    const played = applyMove(prev, move);
    next = {
      ...next,
      history: [...next.history, entry],
      moves: [...next.moves, move],
      state: played,
      lastMove: move,
      lastCapturedBoard: capturedBoard(prev, played, move.board),
      aiError: null,
    };
    notify();
    if (next.mode === 'vs-ai' && played.status === 'in_progress') {
      void runAi(revision);
    }
  }

  if (next.mode === 'vs-ai' && next.humanPlayer === 2) {
    void runAi(next.revision);
  }

  return { subscribe, getSnapshot: snapshot, play, undo, reset, setDifficulty };
}
