// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createInitialState } from '@ttt/shared/domain';
import type { GameSnapshot, MatchMode } from '@ttt/shared/contracts';
import { GameScreen } from '../../src/screens/GameScreen';

afterEach(cleanup);

function snapshotOf(mode: MatchMode): GameSnapshot {
  return {
    state: createInitialState(),
    mode,
    difficulty: 'casual',
    humanPlayer: 1,
    turn: 1,
    aiPending: false,
    aiError: null,
    canUndo: true,
    lastMove: null,
    lastCapturedBoard: null,
    moves: [],
  };
}

function renderScreen(mode: MatchMode) {
  const handlers = { onUndo: vi.fn(), onReset: vi.fn(), onBackHome: vi.fn(), onOpenSettings: vi.fn() };
  render(
    <GameScreen
      snapshot={snapshotOf(mode)}
      inputMode="direct"
      shaking={false}
      fxBurst={{ key: 0, board: null, color: '#000', intensity: 'quadrant' }}
      onPlay={() => {}}
      onSelect={() => {}}
      onInvalidMove={() => {}}
      {...handlers}
    />,
  );
  return handlers;
}

describe('GameScreen HUD (SPEC-007 A3)', () => {
  it('topo tem só menu, placar e ajustes', () => {
    renderScreen('vs-ai');
    const hud = screen.getByTestId('game-hud');
    expect(within(hud).getAllByRole('button')).toHaveLength(2);
    expect(within(hud).getByTestId('score-pill')).toBeTruthy();
  });

  it('desfazer e reiniciar ficam na barra de ações inferior', () => {
    const { onUndo, onReset } = renderScreen('vs-ai');
    const bar = screen.getByTestId('game-actions');
    fireEvent.click(within(bar).getByTestId('undo-btn'));
    fireEvent.click(within(bar).getByTestId('reset-btn'));
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('placar nomeia papéis: Você e o rival pelo nome no modo vs IA e X/O no modo local', () => {
    renderScreen('vs-ai');
    expect(screen.getByTestId('score-pill').textContent).toContain('Você');
    expect(screen.getByTestId('score-pill').textContent).toContain('O Carteiro');
    cleanup();
    renderScreen('local-2p');
    expect(screen.getByTestId('score-pill').textContent).not.toContain('Você');
  });

  it('banner de turno mostra a marca do jogador da vez', () => {
    renderScreen('vs-ai');
    expect(screen.getByTestId('turn-banner').querySelector('svg[data-mark="X"]')).toBeTruthy();
  });
});
