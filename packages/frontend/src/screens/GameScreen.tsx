/**
 * Tela de partida (SPEC-005 R5.5 · SPEC-007 R7.3–R7.5): HUD com 3 elementos
 * (menu · placar · ajustes), banner de turno com a marca da vez, tabuleiro
 * protagonista e ações (desfazer/reiniciar) na zona do polegar.
 * Som e tema vivem só em Ajustes.
 */

import { bitCount, type Move, type Player } from '@ttt/shared/domain';
import type { GameSnapshot, MobileInputMode } from '@ttt/shared/contracts';
import { COPY } from '../copy/pt-br';
import { Board } from '../ui/board';
import { FxCanvas } from '../ui/fx-canvas';
import { Icon } from '../ui/icons';
import { Mark, type MarkId } from '../ui/marks';

export interface GameScreenProps {
  readonly snapshot: GameSnapshot;
  readonly inputMode: MobileInputMode;
  readonly shaking: boolean;
  readonly fxBurst: { readonly key: number; readonly board: number | null; readonly color: string; readonly intensity: 'quadrant' | 'victory' };
  readonly onPlay: (move: Move) => void;
  readonly onSelect: () => void;
  readonly onInvalidMove: () => void;
  readonly onUndo: () => void;
  readonly onReset: () => void;
  readonly onBackHome: () => void;
  readonly onOpenSettings: () => void;
}

const markOf = (p: Player): MarkId => (p === 1 ? 'X' : 'O');

function sideLabel(snapshot: GameSnapshot, player: Player): string {
  if (snapshot.mode !== 'vs-ai') return markOf(player);
  return player === snapshot.humanPlayer ? COPY.hud.you : COPY.hud.ai;
}

function statusText(snapshot: GameSnapshot): string {
  const { state, mode, humanPlayer, aiPending } = snapshot;
  if (state.status === 'wonX' || state.status === 'wonO') {
    const winner: Player = state.status === 'wonX' ? 1 : 2;
    if (mode === 'vs-ai') return winner === humanPlayer ? COPY.turn.youWon : COPY.turn.aiWon;
    return COPY.turn.won(markOf(winner));
  }
  if (state.status === 'draw') return COPY.turn.draw;
  if (aiPending) return COPY.turn.thinking;
  if (mode === 'vs-ai') return state.player === humanPlayer ? COPY.turn.yours : COPY.turn.ai;
  return COPY.turn.of(markOf(state.player));
}

export function GameScreen({
  snapshot,
  inputMode,
  shaking,
  fxBurst,
  onPlay,
  onSelect,
  onInvalidMove,
  onUndo,
  onReset,
  onBackHome,
  onOpenSettings,
}: GameScreenProps) {
  const { state, aiPending, aiError, canUndo, lastMove } = snapshot;
  const terminal = state.status !== 'in_progress';
  const scores: Record<Player, number> = { 1: bitCount(state.macroX), 2: bitCount(state.macroO) };
  const sides: readonly Player[] = [1, 2];

  return (
    <>
      <header className="game-hud" data-testid="game-hud">
        <button type="button" className="icon-btn icon-btn--square" data-testid="back-home" aria-label={COPY.hud.menu} onClick={onBackHome}>
          <Icon id="menu" />
        </button>
        <div
          className="score-pill"
          data-testid="score-pill"
          aria-label={COPY.hud.scoreLabel(sideLabel(snapshot, 1), scores[1], sideLabel(snapshot, 2), scores[2])}
        >
          {sides.map((p) => (
            <span
              key={p}
              className={`score-pill__side score-pill__${markOf(p).toLowerCase()}${!terminal && state.player === p ? ' score-pill__side--turn' : ''}`}
            >
              <span className="score-pill__mark">
                <Mark id={markOf(p)} />
              </span>
              <span className="score-pill__name">{sideLabel(snapshot, p)}</span>
              <strong>{scores[p]}</strong>
            </span>
          ))}
        </div>
        <button type="button" className="icon-btn icon-btn--square" data-testid="game-settings-btn" aria-label={COPY.hud.settings} onClick={onOpenSettings}>
          <Icon id="settings" />
        </button>
      </header>

      <div className="turn-banner" role="status" data-testid="turn-banner" data-turn={terminal ? 'over' : markOf(state.player).toLowerCase()}>
        {!terminal ? (
          <span className={`turn-banner__mark turn-banner__mark--${markOf(state.player).toLowerCase()}${aiPending ? ' turn-banner__mark--thinking' : ''}`}>
            <Mark id={markOf(state.player)} />
          </span>
        ) : null}
        <span data-testid="turn-status">{statusText(snapshot)}</span>
      </div>

      {aiError !== null ? (
        <div className="ai-error-banner" role="alert" data-testid="ai-error">
          Erro na IA: {aiError}. Use {COPY.hud.reset} ou {COPY.hud.undo}.
        </div>
      ) : null}

      <main className={`board-stage${shaking ? ' board-stage--shake' : ''}`}>
        <Board
          state={state}
          inputMode={inputMode}
          disabled={aiPending || terminal}
          lastMove={lastMove}
          onPlay={onPlay}
          onSelect={onSelect}
          onInvalidMove={onInvalidMove}
        />
        <FxCanvas burstKey={fxBurst.key} boardIndex={fxBurst.board} color={fxBurst.color} intensity={fxBurst.intensity} />
      </main>

      <nav className="game-actions" data-testid="game-actions">
        <button type="button" className="icon-btn" data-testid="undo-btn" disabled={!canUndo} onClick={onUndo}>
          <Icon id="undo" />
          {COPY.hud.undo}
        </button>
        <button type="button" className="icon-btn" data-testid="reset-btn" onClick={onReset}>
          <Icon id="reset" />
          {COPY.hud.reset}
        </button>
      </nav>
    </>
  );
}
