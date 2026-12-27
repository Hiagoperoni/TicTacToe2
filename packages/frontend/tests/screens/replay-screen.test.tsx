// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { MatchRecord } from '@ttt/shared/contracts';
import { applyMoves, createInitialState, legalMoves, type Move } from '@ttt/shared/domain';
import { toDan } from '@ttt/shared/notation';
import { ReplayScreen } from '../../src/screens/ReplayScreen';
import { OnlineResultModal } from '../../src/screens/OnlineResultModal';
import { ResultModal } from '../../src/screens/ResultModal';
import { DEFAULT_STATS, type GameSnapshot } from '@ttt/shared/contracts';
import type { ShareOutcome } from '../../src/replay/share-replay';

afterEach(cleanup);

function moves(n: number): Move[] {
  const out: Move[] = [];
  let s = createInitialState();
  for (let i = 0; i < n; i++) {
    const m = legalMoves(s)[0] as Move;
    out.push(m);
    s = applyMoves(s, [m]);
  }
  return out;
}

const MOVES = moves(6);
const RECORD: MatchRecord = {
  startFen: null,
  moves: MOVES,
  ending: { winner: 1, termination: 'time' },
  meta: { kind: 'online', date: '2026-11-30', timeControl: 'bullet', x: 'Você', o: 'Bot' },
};

function view(over: { share?: ShareOutcome; pgn?: ShareOutcome } = {}) {
  const onShare = vi.fn(async () => over.share ?? 'copied');
  const onCopyPgn = vi.fn(async () => over.pgn ?? 'copied');
  const onBack = vi.fn();
  render(
    <ReplayScreen
      record={RECORD}
      shareEnv={{ href: 'https://jogo.example/' }}
      onShare={onShare}
      onCopyPgn={onCopyPgn}
      onBack={onBack}
      timers={{ setTimeout: () => 0, clearTimeout: () => undefined }}
    />,
  );
  const status = () => screen.getByTestId('replay-status').textContent ?? '';
  return { onShare, onCopyPgn, onBack, status };
}

describe('tela de replay (SPEC-009 I8)', () => {
  it('abre no último lance, com jogadores, resultado em texto e "Jogada k de n"', () => {
    const v = view();
    expect(v.status()).toContain('Jogada 6 de 6');
    expect(v.status()).toContain(`O jogou ${toDan(MOVES[5] as Move)}`);
    expect(screen.getByTestId('replay-players').textContent).toContain('Você × Bot');
    expect(screen.getByTestId('replay-result').textContent).toBe('Você venceu — tempo esgotado');
    expect(screen.getByTestId('move-6').getAttribute('aria-current')).toBe('step');
  });

  it('teclado navega: ←, →, Home, End; botões desabilitam nas pontas', () => {
    const v = view();
    fireEvent.keyDown(window, { key: 'Home' });
    expect(v.status()).toContain('Jogada 0 de 6');
    expect((screen.getByTestId('replay-first') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(v.status()).toContain('Jogada 2 de 6');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(v.status()).toContain('Jogada 1 de 6');
    fireEvent.keyDown(window, { key: 'End' });
    expect((screen.getByTestId('replay-next') as HTMLButtonElement).disabled).toBe(true);
  });

  it('clicar num lance da lista e mover o trilho pulam para ele', () => {
    const v = view();
    fireEvent.click(screen.getByTestId('move-3'));
    expect(v.status()).toContain('Jogada 3 de 6');
    expect(screen.getByTestId('move-3').getAttribute('aria-current')).toBe('step');
    fireEvent.change(screen.getByTestId('replay-slider'), { target: { value: '1' } });
    expect(v.status()).toContain('Jogada 1 de 6');
  });

  it('tabuleiro é só leitura e a dica narra o próximo destino', () => {
    view();
    fireEvent.keyDown(window, { key: 'Home' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    const playable = document.querySelectorAll('.ttt-board button:not([aria-disabled="true"])');
    expect(playable).toHaveLength(0);
    expect(screen.getByTestId('board-hint').textContent).toMatch(/^Próximo lance/);
    fireEvent.keyDown(window, { key: 'End' });
    expect(screen.getByTestId('board-hint').textContent).toBe(''); // acabou por tempo: não há próximo lance
  });

  it('compartilhar e copiar PGN avisam; sem área de transferência mostra o texto para copiar', async () => {
    const ok = view();
    await act(async () => void fireEvent.click(screen.getByTestId('replay-share')));
    expect(ok.onShare).toHaveBeenCalledWith(RECORD);
    expect(screen.getByTestId('replay-notice').textContent).toMatch(/Copiado/);
    cleanup();
    view({ pgn: 'failed' });
    await act(async () => void fireEvent.click(screen.getByTestId('replay-pgn')));
    const manual = screen.getByTestId('replay-manual') as HTMLTextAreaElement;
    expect(manual.value).toContain('[Result "1-0"]');
    expect(manual.value).toContain('[Termination "time"]');
  });

  it('Voltar fecha', () => {
    const v = view();
    fireEvent.click(screen.getByTestId('replay-back'));
    expect(v.onBack).toHaveBeenCalled();
  });
});

describe('entrada no resultado online (SPEC-009 I9)', () => {
  const base = { result: { winner: 1 as const, reason: 'WIN' as const }, myPlayer: 1 as const, state: createInitialState(), onAgain: vi.fn(), onMenu: vi.fn(), onInspect: vi.fn() };

  it('com histórico: "Rever partida" abre', () => {
    const onReplay = vi.fn();
    render(<OnlineResultModal {...base} onReplay={onReplay} />);
    fireEvent.click(screen.getByTestId('online-result-replay'));
    expect(onReplay).toHaveBeenCalled();
  });

  it('histórico incompleto: botão desabilitado com o motivo', () => {
    render(<OnlineResultModal {...base} replayUnavailable="Histórico incompleto" />);
    expect((screen.getByTestId('online-result-replay') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId('online-result-replay-why').textContent).toBe('Histórico incompleto');
  });
});

describe('entrada no resultado local (SPEC-009 I9)', () => {
  it('"Rever partida" chama onReplay', () => {
    const onReplay = vi.fn();
    const snapshot = { state: applyMoves(createInitialState(), MOVES), mode: 'local-2p', humanPlayer: 1, difficulty: 'casual', moves: MOVES } as unknown as GameSnapshot;
    render(<ResultModal snapshot={snapshot} stats={DEFAULT_STATS} onRematch={vi.fn()} onMenu={vi.fn()} onInspect={vi.fn()} onReplay={onReplay} />);
    fireEvent.click(screen.getByTestId('result-replay'));
    expect(onReplay).toHaveBeenCalled();
  });
});
