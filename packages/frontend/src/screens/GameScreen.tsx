/**
 * Tela de partida (SPEC-005 R5.5 · SPEC-007 R7.3–R7.5): HUD com 3 elementos
 * (menu · placar · ajustes), banner de turno com a marca da vez, tabuleiro
 * protagonista e ações (desfazer/reiniciar) na zona do polegar.
 * Som e tema vivem só em Ajustes.
 */

import { bitCount, type Move, type Player } from '@ttt/shared/domain';
import type { GameSnapshot, MobileInputMode } from '@ttt/shared/contracts';
import type { Translate } from '../i18n/types';
import { useT } from '../i18n/use-i18n';
import { useScreenFocus } from '../a11y/focus';
import { useEscape } from '../a11y/use-escape';
import { useMoveAnnouncer } from '../a11y/use-move-announcer';
import { useFreshTap } from '../a11y/use-fresh-tap';
import { useMissed } from '../ui/use-missed';
import { RIVAL_OF } from '../home/rivals';
import { Board } from '../ui/board';
import { FxCanvas } from '../ui/fx-canvas';
import { Icon } from '../ui/icons';
import type { MarkId } from '../ui/marks';
import { AtticScene } from '../pixel/AtticScene';
import { Face, PieceTile, Sheet, useSheet } from '../pixel/Sheet';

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

function sideLabel(t: Translate, snapshot: GameSnapshot, player: Player): string {
  if (snapshot.mode !== 'vs-ai') return markOf(player);
  return player === snapshot.humanPlayer ? t('common.you') : t(`enemy.${RIVAL_OF[snapshot.difficulty]}.name`);
}

function statusText(t: Translate, snapshot: GameSnapshot): string {
  const { state, mode, humanPlayer, aiPending } = snapshot;
  if (state.status === 'wonX' || state.status === 'wonO') {
    const winner: Player = state.status === 'wonX' ? 1 : 2;
    if (mode === 'vs-ai') return winner === humanPlayer ? t('turn.youWon') : t('result.rivalWon', { winner: sideLabel(t, snapshot, winner) });
    return t('turn.won', { mark: markOf(winner) });
  }
  if (state.status === 'draw') return t('turn.draw');
  if (aiPending) return t('battle.thinking', { enemy: sideLabel(t, snapshot, state.player) });
  if (mode === 'vs-ai') return state.player === humanPlayer ? t('turn.yours') : t('turn.ai');
  return t('turn.of', { mark: markOf(state.player) });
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
  const t = useT();
  const screen = useScreenFocus<HTMLElement>();
  useEscape(screen, onBackHome);
  const { state, aiPending, aiError, canUndo, lastMove } = snapshot;
  /** Toques fora do lugar: o quadrante certo pisca. */
  const { missed, miss } = useMissed(state);
  /** O segundo toque de "Jogar" ou "Revanche" cairia no tabuleiro novo. */
  const fresh = useFreshTap(state.moveCount === 0 ? 'new' : 'on', true);
  const terminal = state.status !== 'in_progress';
  const scores: Record<Player, number> = { 1: bitCount(state.macroX), 2: bitCount(state.macroO) };
  const sides: readonly Player[] = [1, 2];
  useMoveAnnouncer(state, lastMove, (p) => sideLabel(t, snapshot, p));

  return (
    <section className="desk desk--match px-ui" data-testid="game-screen">
      <h1 className="ttt-visually-hidden">{t('home.classic')}</h1>
      <AtticScene scene="desk" />
      <header className="game-hud" data-testid="game-hud">
        <button type="button" className="icon-btn icon-btn--square" data-testid="back-home" aria-label={t('common.menu')} onClick={onBackHome}>
          <Icon id="menu" />
        </button>
        <div
          className="score-pill plank"
          data-testid="score-pill"
          role="img"
          aria-label={t('hud.score', { a: sideLabel(t, snapshot, 1), aScore: scores[1], b: sideLabel(t, snapshot, 2), bScore: scores[2] })}
        >
          {sides.map((p) => (
            <span
              key={p}
              className={`score-pill__side score-pill__${markOf(p).toLowerCase()}${!terminal && state.player === p ? ' score-pill__side--turn' : ''}`}
            >
              {snapshot.mode === 'vs-ai' ? <Face who={p === snapshot.humanPlayer ? 'me' : 'computer'} rival={RIVAL_OF[snapshot.difficulty]} className="score-pill__face" /> : null}
              <PieceTile mark={markOf(p)} className="score-pill__mark" />
              <span className="score-pill__name">{sideLabel(t, snapshot, p)}</span>
              <strong>{scores[p]}</strong>
            </span>
          ))}
        </div>
        <button type="button" className="icon-btn icon-btn--square" data-testid="game-settings-btn" aria-label={t('hud.settings')} onClick={onOpenSettings}>
          <Icon id="settings" />
        </button>
      </header>

      <div className="desk__news plank">
      <div className="turn-banner" role="status" data-testid="turn-banner" data-turn={terminal ? 'over' : markOf(state.player).toLowerCase()}>
        {!terminal ? (
          <PieceTile mark={markOf(state.player)} className={`turn-banner__mark${aiPending ? ' turn-banner__mark--thinking' : ''}`} />
        ) : null}
        <span data-testid="turn-status">{statusText(t, snapshot)}</span>
      </div>

      {aiError !== null ? (
        <div className="ai-error-banner" role="alert" data-testid="ai-error">
          {t('hud.aiError', { error: aiError, reset: t('hud.reset'), undo: t('hud.undo') })}
        </div>
      ) : null}
      </div>

      <main ref={screen} tabIndex={-1} data-screen aria-label={t('skins.board')} className={`board-stage${shaking ? ' board-stage--shake' : ''}`} data-notebook={useSheet()} data-missed={missed} onClickCapture={(e) => (state.moveCount === 0 && fresh(e) ? e.stopPropagation() : undefined)}>
        <Sheet>
        <Board
          state={state}
          inputMode={inputMode}
          disabled={aiPending || terminal}
          lastMove={lastMove}
          onPlay={onPlay}
          onSelect={onSelect}
          hintMode={aiPending ? 'none' : 'play'}
          onInvalidMove={() => (miss(), onInvalidMove())}
        />
        </Sheet>
        <FxCanvas burstKey={fxBurst.key} boardIndex={fxBurst.board} color={fxBurst.color} intensity={fxBurst.intensity} />
      </main>

      <nav className="game-actions" data-testid="game-actions">
        <button type="button" className="icon-btn" data-testid="undo-btn" disabled={!canUndo} onClick={onUndo}>
          <Icon id="undo" />
          {t('hud.undo')}
        </button>
        <button type="button" className="icon-btn" data-testid="reset-btn" onClick={onReset}>
          <Icon id="reset" />
          {t('hud.reset')}
        </button>
      </nav>
    </section>
  );
}
