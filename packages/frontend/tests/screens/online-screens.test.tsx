// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DEFAULT_STATS, type OnlineSnapshot } from '@ttt/shared/contracts';
import { createInitialState } from '@ttt/shared/domain';
import { HomeScreen } from '../../src/screens/HomeScreen';
import { OnlineGameScreen } from '../../src/screens/OnlineGameScreen';
import { OnlineLobbyScreen } from '../../src/screens/OnlineLobbyScreen';
import { OnlineResultModal } from '../../src/screens/OnlineResultModal';

afterEach(cleanup);

const snap = (over: Partial<OnlineSnapshot> = {}): OnlineSnapshot => ({
  state: createInitialState(),
  status: 'IN_PROGRESS',
  myPlayer: 1,
  turn: 1,
  clocks: { p1: 125_000, p2: 9_400 },
  clocksAt: 0,
  sequence: 0,
  opponentConnected: true,
  pending: 'idle',
  connection: 'open',
  result: null,
  lastError: null,
  lastMove: null,
  moves: [],
  ...over,
});

function game(over: Partial<OnlineSnapshot> = {}, opponent: 'human' | 'bot' = 'bot', now = 0) {
  const props = { onPlay: vi.fn(), onSelect: vi.fn(), onInvalidMove: vi.fn(), onResign: vi.fn(), onReconnect: vi.fn(), onBackHome: vi.fn() };
  const view = render(<OnlineGameScreen snapshot={snap(over)} opponent={opponent} now={now} inputMode="direct" shaking={false} {...props} />);
  return { ...props, view };
}

describe('OnlineGameScreen (SPEC-008 R8.5–R8.7)', () => {
  it('relógios visíveis, oponente identificado como Bot e vez do jogador', () => {
    game({}, 'bot', 0);
    expect(screen.getByTestId('clock-me').textContent).toContain('2:05');
    expect(screen.getByTestId('clock-opponent').textContent).toContain('Bot');
    expect(screen.getByTestId('clock-opponent').textContent).toContain('9.4');
    expect(screen.getByTestId('clock-me').dataset.active).toBe('true');
    expect(screen.getByTestId('online-turn').textContent).toContain('Sua vez');
  });

  it('humano é "Oponente"; vez do outro mostra a espera certa', () => {
    game({ turn: 2 }, 'human');
    expect(screen.getByTestId('clock-opponent').textContent).toContain('Oponente');
    expect(screen.getByTestId('online-turn').textContent).toContain('Vez do oponente');
  });

  it('desistir pede confirmação; voltar no meio da partida também', () => {
    const h = game();
    fireEvent.click(screen.getByTestId('resign-btn'));
    expect(h.onResign).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('resign-no'));
    expect(screen.queryByTestId('resign-confirm')).toBeNull();
    fireEvent.click(screen.getByTestId('online-game-back'));
    expect(h.onBackHome).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('resign-yes'));
    expect(h.onResign).toHaveBeenCalledTimes(1);
  });

  it('SPEC-036 Q17: conexão perdida diz o que houve, tenta de novo e deixa sair sem desistir', () => {
    const h = game({ connection: 'closed' });
    expect(screen.getByTestId('banner-lost').textContent).toContain('não voltou');
    expect(screen.getByTestId('online-turn').textContent).not.toContain('Sua vez');
    fireEvent.click(screen.getByTestId('online-reconnect'));
    expect(h.onReconnect).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(h.onBackHome).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('resign-confirm')).toBeNull();
  });

  it('sem rede, confirmar a desistência sai da partida em vez de não fazer nada', () => {
    const h = game({ connection: 'reconnecting' });
    fireEvent.click(screen.getByTestId('resign-btn'));
    fireEvent.click(screen.getByTestId('resign-yes'));
    expect([h.onResign.mock.calls.length, h.onBackHome.mock.calls.length]).toEqual([0, 1]);
  });

  it('SPEC-036 Q28: desistir é uma janela, e Esc fecha só ela', () => {
    const h = game();
    fireEvent.click(screen.getByTestId('resign-btn'));
    expect(screen.getByTestId('resign-confirm').getAttribute('role')).toBe('dialog');
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByTestId('resign-confirm')).toBeNull();
    expect([h.onResign.mock.calls.length, h.onBackHome.mock.calls.length]).toEqual([0, 0]);
  });

  it('avisos: reconectando e queda do oponente com contagem do W.O.', () => {
    game({ connection: 'reconnecting' });
    expect(screen.getByTestId('banner-reconnecting')).toBeTruthy();
    cleanup();
    const grace = { status: 'DISCONNECTED_GRACE_PERIOD', opponentConnected: false } as const;
    const h = game(grace, 'human', 1_000);
    expect(screen.getByTestId('banner-opponent-left').textContent).toContain('30s');
    expect(screen.getByTestId('online-turn').textContent).toContain('Partida pausada');
    h.view.rerender(
      <OnlineGameScreen
        snapshot={snap(grace)}
        opponent="human"
        now={11_000}
        inputMode="direct"
        shaking={false}
        onPlay={h.onPlay}
        onSelect={h.onSelect}
        onInvalidMove={h.onInvalidMove}
        onResign={h.onResign}
        onReconnect={h.onReconnect}
        onBackHome={h.onBackHome}
      />,
    );
    expect(screen.getByTestId('banner-opponent-left').textContent).toContain('20s');
  });

  it('fim de partida: texto de encerrado e voltar sem confirmação', () => {
    const h = game({ status: 'FINISHED', result: { winner: 2, reason: 'TIMEOUT' } });
    expect(screen.getByTestId('online-turn').textContent).toContain('Partida encerrada');
    fireEvent.click(screen.getByTestId('online-game-back'));
    expect(h.onBackHome).toHaveBeenCalled();
  });
});

describe('OnlineResultModal (SPEC-008 R8.6)', () => {
  it.each([
    [{ winner: 2, reason: 'TIMEOUT' } as const, 'loss', 'Seu tempo acabou.'],
    [{ winner: 1, reason: 'WO' } as const, 'win', 'O oponente não voltou a tempo (W.O.).'],
    [{ winner: null, reason: 'WIN' } as const, 'draw', 'Ninguém fechou três quadrantes em linha.'],
  ])('%o ⇒ %s com motivo', (result, outcome, reason) => {
    const onAgain = vi.fn();
    render(<OnlineResultModal result={result} myPlayer={1} state={createInitialState()} onAgain={onAgain} onMenu={() => {}} onInspect={() => {}} />);
    expect(screen.getByTestId('online-result').dataset.outcome).toBe(outcome);
    expect(screen.getByTestId('online-result-reason').textContent).toBe(reason);
    fireEvent.click(screen.getByTestId('online-result-again'));
    expect(onAgain).toHaveBeenCalled();
  });

  it('quem convidou recomeça por outro convite, e o botão diz isso', () => {
    render(<OnlineResultModal hosting result={{ winner: 1, reason: 'WO' }} myPlayer={1} state={createInitialState()} onAgain={() => {}} onMenu={() => {}} onInspect={() => {}} />);
    expect(screen.getByTestId('online-result-again').textContent).toBe('Convidar amigo');
  });
});

describe('OnlineLobbyScreen (SPEC-008 C2 · R8.9)', () => {
  const handlers = () => ({
    onCancel: vi.fn(),
    onRetry: vi.fn(),
    onPlayAi: vi.fn(),
    onShare: vi.fn(async () => false),
    onCopy: vi.fn(async () => true),
  });

  it('procurando: tempo na fila e prazo do Bot à vista', () => {
    render(<OnlineLobbyScreen state={{ phase: 'searching', timeControl: 'blitz', startedAt: 0, fallbackAt: 15_000 }} now={4_000} {...handlers()} />);
    expect(screen.getByTestId('queue-elapsed').textContent).toContain('4s na fila');
    expect(screen.getByTestId('bot-countdown').textContent).toContain('11s');
  });

  it('servidor fora: mensagem clara e atalho para a IA', () => {
    const h = handlers();
    render(<OnlineLobbyScreen state={{ phase: 'failed', reason: 'UNREACHABLE', entry: { kind: 'quick', timeControl: 'blitz' } }} now={0} {...h} />);
    expect(screen.getByTestId('online-failed').textContent).toContain('indisponível');
    fireEvent.click(screen.getByTestId('online-play-ai'));
    fireEvent.click(screen.getByTestId('online-retry'));
    expect(h.onPlayAi).toHaveBeenCalled();
    expect(h.onRetry).toHaveBeenCalled();
  });

  it('convite: mostra o link e, sem Web Share, copia', async () => {
    const h = handlers();
    const link = 'https://jogo.example/#room=x&tc=blitz';
    render(<OnlineLobbyScreen state={{ phase: 'inviting', roomId: 'x', timeControl: 'blitz', link }} now={0} {...h} />);
    expect(screen.getByTestId('invite-link').textContent).toBe(link);
    fireEvent.click(screen.getByTestId('invite-share'));
    await vi.waitFor(() => expect(h.onCopy).toHaveBeenCalledWith(link));
    await vi.waitFor(() => expect(screen.getByTestId('invite-share').textContent).toBe('Link copiado!'));
  });

  it('SPEC-036 Q18: se não deu para copiar, não diz que copiou', async () => {
    const h = { ...handlers(), onCopy: vi.fn(async () => false) };
    render(<OnlineLobbyScreen state={{ phase: 'inviting', roomId: 'x', timeControl: 'blitz', link: 'https://jogo.example/' }} now={0} {...h} />);
    fireEvent.click(screen.getByTestId('invite-share'));
    await vi.waitFor(() => expect(screen.getByTestId('invite-failed').textContent).toContain('Não deu para copiar'));
    expect(screen.getByTestId('invite-share').textContent).not.toBe('Link copiado!');
  });
});

describe('HomeScreen — seção Online (SPEC-008 C1)', () => {
  it('modo Online mostra ritmos, partida rápida e convite', () => {
    const h = { onQuickMatch: vi.fn(), onInvite: vi.fn(), onTimeControlChange: vi.fn() };
    render(
      <HomeScreen
        mode="online"
        timeControl="blitz"
        difficulty="casual"
        humanPlayer={1}
        theme="light"
        soundEnabled
        stats={DEFAULT_STATS}
        onModeChange={() => {}}
        onDifficultyChange={() => {}}
        onHumanPlayerChange={() => {}}
        onStart={() => {}}
        onOpenTutorial={() => {}}
        onOpenSettings={() => {}}
        onToggleTheme={() => {}}
        onToggleSound={() => {}}
        {...h}
      />,
    );
    expect(screen.queryByTestId('start-game')).toBeNull();
    expect(screen.getByTestId('tc-blitz').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByTestId('tc-bullet'));
    fireEvent.click(screen.getByTestId('online-quick'));
    fireEvent.click(screen.getByTestId('online-invite'));
    expect(h.onTimeControlChange).toHaveBeenCalledWith('bullet');
    expect(h.onQuickMatch).toHaveBeenCalled();
    expect(h.onInvite).toHaveBeenCalled();
  });
});
