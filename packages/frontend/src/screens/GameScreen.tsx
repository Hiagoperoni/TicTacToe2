/**
 * Tela de partida (SPEC-005 R5.5): HUD enxuto, tabuleiro protagonista e FX 60 FPS.
 */

import { bitCount, type Move } from '@ttt/shared/domain';
import type { GameSnapshot, MobileInputMode, ThemeId } from '@ttt/shared/contracts';
import { Board } from '../ui/board';
import { FxCanvas } from '../ui/fx-canvas';

export interface GameScreenProps {
  readonly snapshot: GameSnapshot;
  readonly inputMode: MobileInputMode;
  readonly theme: ThemeId;
  readonly soundEnabled: boolean;
  readonly shaking: boolean;
  readonly fxBurst: { readonly key: number; readonly board: number | null; readonly color: string; readonly intensity: 'quadrant' | 'victory' };
  readonly onPlay: (move: Move) => void;
  readonly onSelect: () => void;
  readonly onInvalidMove: () => void;
  readonly onUndo: () => void;
  readonly onReset: () => void;
  readonly onBackHome: () => void;
  readonly onToggleTheme: () => void;
  readonly onToggleSound: () => void;
  readonly onOpenSettings: () => void;
}

export function GameScreen({
  snapshot,
  inputMode,
  theme,
  soundEnabled,
  shaking,
  fxBurst,
  onPlay,
  onSelect,
  onInvalidMove,
  onUndo,
  onReset,
  onBackHome,
  onToggleTheme,
  onToggleSound,
  onOpenSettings,
}: GameScreenProps) {
  const { state, mode, humanPlayer, aiPending, aiError, canUndo, lastMove } = snapshot;
  const xScore = bitCount(state.macroX);
  const oScore = bitCount(state.macroO);
  const terminal = state.status !== 'in_progress';

  const statusText = terminal
    ? state.status === 'wonX'
      ? 'Vitória de X'
      : state.status === 'wonO'
        ? 'Vitória de O'
        : 'Empate'
    : aiPending
      ? 'IA pensando…'
      : mode === 'vs-ai'
        ? state.player === humanPlayer
          ? `Sua vez (${humanPlayer === 1 ? 'X' : 'O'})`
          : `Turno da IA`
        : `Turno de ${state.player === 1 ? 'X' : 'O'}`;

  return (
    <>
      <header className="game-hud" data-testid="game-hud">
        <div className="game-hud__group">
          <button type="button" className="icon-btn" data-testid="back-home" onClick={onBackHome}>
            Menu
          </button>
          <div className="score-pill" aria-label={`Placar de quadrantes: X ${xScore}, O ${oScore}`}>
            <span className={`score-pill__side score-pill__x${!terminal && state.player === 1 ? ' score-pill__side--turn' : ''}`}>
              X <strong>{xScore}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className={`score-pill__side score-pill__o${!terminal && state.player === 2 ? ' score-pill__side--turn' : ''}`}>
              O <strong>{oScore}</strong>
            </span>
          </div>
        </div>

        <div className="game-hud__group">
          <button
            type="button"
            className="icon-btn"
            data-testid="undo-btn"
            disabled={!canUndo}
            onClick={onUndo}
          >
            Desfazer
          </button>
          <button type="button" className="icon-btn" data-testid="reset-btn" onClick={onReset}>
            Reiniciar
          </button>
          <button
            type="button"
            className="icon-btn"
            data-testid="game-sound-btn"
            aria-label={soundEnabled ? 'Silenciar' : 'Ativar som'}
            onClick={onToggleSound}
          >
            {soundEnabled ? 'Som' : 'Mudo'}
          </button>
          <button
            type="button"
            className="icon-btn"
            data-testid="game-theme-btn"
            onClick={onToggleTheme}
          >
            {theme === 'light' ? 'Escuro' : 'Claro'}
          </button>
          <button
            type="button"
            className="icon-btn"
            data-testid="game-settings-btn"
            aria-label="Ajustes"
            onClick={onOpenSettings}
          >
            ⚙
          </button>
        </div>
      </header>

      <div className="turn-banner" role="status" data-testid="turn-banner">
        {!terminal ? (
          <span className={`turn-banner__dot${aiPending ? ' turn-banner__dot--thinking' : ''}`} aria-hidden="true" />
        ) : null}
        <span data-testid="turn-status">{statusText}</span>
      </div>

      {aiError !== null ? (
        <div className="ai-error-banner" role="alert" data-testid="ai-error">
          Erro na IA: {aiError}. Use Reiniciar ou Desfazer.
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
        <FxCanvas
          burstKey={fxBurst.key}
          boardIndex={fxBurst.board}
          color={fxBurst.color}
          intensity={fxBurst.intensity}
        />
      </main>
    </>
  );
}
