// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { BattleEngine, BattleLoadout, EnemyId } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, simpleLoadout } from '@ttt/shared/battle';
import { SEQUENCE_MS } from '../../src/battle/sequence';
import { BattleScreen } from '../../src/screens/BattleScreen';
import { LOADOUT, PAIR, TOP, engineAt, manualAi } from './kit';

afterEach(cleanup);
const at = (id: string) => screen.getByTestId(id);
const text = (id: string) => at(id).textContent;
const cell = (board: number, c: number) => document.querySelector(`.ttt-cell[data-board="${board}"][data-cell="${c}"]`) as HTMLButtonElement;

function view(engine: BattleEngine, pace = 0, loadout: BattleLoadout = LOADOUT, enemy: EnemyId = 'espelho') {
  const ai = manualAi();
  const props = { onBack: vi.fn(), onEnd: vi.fn(), onFeedback: vi.fn() };
  render(<BattleScreen enemy={enemy} loadout={loadout} gold={7} result={<i data-testid="result" />} seed={1} ai={ai.ai} inputMode="direct" engine={engine} pace={pace} {...props} />);
  const boss = async (board: number, c: number) => {
    await waitFor(() => expect(ai.request).toHaveBeenCalled());
    await act(async () => ai.reply({ board, cell: c }));
  };
  return { ...props, ai, boss };
}

describe('SPEC-014 I12: placar', () => {
  it('vidas, tabuleiro, corrente, relíquias em ordem e golpe anunciado', () => {
    view(engineAt({ 4: PAIR }, {}, 4));
    expect([text('boss-life'), at('player-life').dataset.life, screen.queryByTestId('board-number'), text('chain')]).toEqual(['600', '4', null, 'Corrente 0']);
    expect(Array.from(at('relics').querySelectorAll('button'), (b) => b.getAttribute('aria-label'))).toEqual(['Esquadro', 'Cantoneira', 'Brasa']);
    expect(text('strike')).toBe('Inverte em 4 turnos · alvo: central');
    expect(at('battle-board').dataset.strike).toBe('4');
  });

  it('avisa o golpe iminente e narra quando acontece', async () => {
    const v = view(engineAt({ 3: 0b1 }, {}, 4, { strikeIn: 1 }));
    expect(text('strike')).toContain('Inverte em 1 turno ·');
    fireEvent.click(cell(4, 8));
    await v.boss(8, 0);
    expect(text('battle-news')).toContain('O Espelho inverteu o quadrante do meio à esquerda');
    expect(v.onFeedback).toHaveBeenLastCalledWith('strike');
  });
});

describe('SPEC-015 I10 e I12: ouro, inimigo e poderes na luta', () => {
  it('mostra o ouro e só as técnicas que o jogador tem', () => {
    const loadout = { relics: [{ id: 'brasa', level: 2 }], techniques: { ...simpleLoadout([], 0).techniques, swap: { uses: 1, sharp: true } } } as const;
    view(engineAt({}, {}, 4), 0, loadout);
    expect([text('gold'), at('my-brasa').getAttribute('aria-label')]).toEqual(['7', 'Brasa II']);
    expect(document.querySelectorAll('[data-testid^="technique-"]')).toHaveLength(1);
    fireEvent.mouseEnter(at('technique-swap').closest('.tip-host')!);
    expect(text('tip')).toContain('+3 Mult');
  });

  it('sem poderes e contra inimigo sem golpe, explica em vez de mostrar vazio', () => {
    const phases = BATTLE_CONFIG.phases.map((p) => ({ ...p, strike: 'none' as const }));
    view(engineAt({ 4: PAIR }, {}, 4, { config: { ...BATTLE_CONFIG, phases } }), 0, simpleLoadout([], 0), 'aprendiz');
    expect(text('strike')).toBe('Sem golpe especial');
    expect(at('battle-board').dataset.strike).toBeUndefined();
    expect(screen.queryByTestId('techniques')).toBeNull();
    expect(text('battle-screen')).toContain('O Aprendiz');
    expect(text('battle-screen')).not.toContain('Espelho');
  });
});

describe('SPEC-014 I13: conta visível', () => {
  it('mostra os passos em ordem e o dano', () => {
    const v = view(engineAt({ 0: 0b000010001 }, {}, 0));
    fireEvent.click(cell(0, 8));
    expect(text('score-hit')).toBe('Trinca diagonal 30×2Esquadro +4 MultCantoneira Mult ×230×12 = 360 de dano');
    expect(text('boss-life')).toBe('240');
    expect(v.onFeedback).toHaveBeenLastCalledWith('hit');
  });
});

describe('SPEC-014 I17: sequência do golpe', () => {
  it('revela um passo por vez, acende a relíquia e só então derruba a vida', () => {
    vi.useFakeTimers();
    try {
      const v = view(engineAt({ 0: 0b000010001 }, {}, 0), 1);
      const next = (ms: number) => act(() => vi.advanceTimersByTime(ms));
      fireEvent.click(cell(0, 8));
      expect(text('callout')).toBe('Trinca diagonal30Força×2Mult');
      expect(text('boss-life')).toBe('600');
      next(SEQUENCE_MS.step);
      expect(text('callout')).toContain('Esquadro +4 Mult');
      expect(at('my-esquadro').className).toBe('is-acting');
      next(SEQUENCE_MS.step);
      expect(text('callout')).toContain('Cantoneira Mult ×2');
      expect([text('boss-life'), v.onFeedback.mock.lastCall]).toEqual(['600', ['combo', expect.any(Number)]]);
      next(SEQUENCE_MS.step);
      expect([text('boss-life'), text('boss-loss'), v.onFeedback.mock.lastCall]).toEqual(['240', '−360', ['hit', 1]]);
      expect(text('callout')).toContain('360 de dano');
      expect(v.ai.request).not.toHaveBeenCalled();
      next(SEQUENCE_MS.land);
      expect(screen.queryByTestId('callout')).toBeNull();
      expect(text('score-hit')).toContain('360 de dano');
      expect(v.ai.request).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a janela de fim espera a conta; tocar no tabuleiro pula', () => {
    view(engineAt({ 4: PAIR }, {}, 4, { bossLife: 20 }), 1);
    fireEvent.click(cell(4, 2));
    expect(screen.queryByTestId('battle-end')).toBeNull();
    fireEvent.click(at('battle-board'));
    // A derrota do chefe é outra parte do roteiro: outro toque pula.
    expect([text('boss-life'), at('battle-fx').dataset['scene'], screen.queryByTestId('battle-end')]).toEqual(['0', 'defeat', null]);
    fireEvent.click(at('battle-board'));
    expect([text('boss-life'), text('battle-end')?.includes('caiu')]).toEqual(['0', true]);
  });

  it('o tabuleiro encerrado fica à mostra até continuar', () => {
    view(engineAt({ 0: TOP, 1: TOP, 2: PAIR }, {}, 2));
    fireEvent.click(cell(2, 2));
    expect([screen.queryByTestId('board-number'), document.querySelector<HTMLElement>('.ttt-quadrant[data-board="2"]')!.dataset.status]).toEqual([null, 'wonX']);
  });
});

describe('SPEC-014 I18: dicas e ajuda', () => {
  const hover = (id: string) => fireEvent.mouseEnter(at(id).closest('.tip-host')!);
  it('relíquia e técnica se explicam com o mouse em cima', () => {
    view(engineAt({}, {}, 4));
    hover('my-cantoneira');
    expect(text('tip')).toContain('Mult ×2');
    fireEvent.mouseLeave(at('my-cantoneira').closest('.tip-host')!);
    expect(screen.queryByTestId('tip')).toBeNull();
    hover('technique-rotate');
    expect(text('tip')).toContain('andam uma casa em volta do centro');
    expect(text('tip')).toContain('Pronta para usar agora');
  });

  it('técnica travada diz por quê', () => {
    view(engineAt({}, {}, 4));
    fireEvent.click(cell(4, 2));
    hover('technique-rotate');
    expect(text('tip')).toContain('Espere a sua vez');
  });

  it('a ajuda lista a conta, as relíquias e as técnicas', () => {
    view(engineAt({}, {}, 4));
    fireEvent.click(at('battle-help-open'));
    ['Força × Mult', 'Esquadro', 'Permuta', 'Os usos voltam a cada luta'].forEach((t) => expect(text('battle-help')).toContain(t));
    fireEvent.click(at('battle-help-close'));
    expect(screen.queryByTestId('battle-help')).toBeNull();
  });
});

describe('SPEC-014 I14: técnicas e fim', () => {
  it('mira tocando no tabuleiro, mostra a prévia e só gasta ao confirmar', () => {
    view(engineAt({ 4: PAIR }, {}, 4));
    fireEvent.click(at('technique-invert'));
    expect((at('pick-confirm') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(cell(4, 5));
    expect(cell(4, 0).getAttribute('aria-label')).toContain('marca O');
    fireEvent.click(at('pick-cancel'));
    expect(cell(4, 0).getAttribute('aria-label')).toContain('marca X');
    expect(text('technique-invert')).toBe('Inversão1 uso');

    fireEvent.click(at('technique-invert'));
    fireEvent.click(at('pick-4'));
    fireEvent.click(at('pick-confirm'));
    expect(cell(4, 0).getAttribute('aria-label')).toContain('marca O');
    expect(text('technique-invert')).toBe('Inversãousada');
    expect(at('technique-swap').getAttribute('aria-disabled')).toBe('true');
    expect(cell(4, 5).disabled).toBe(false);
  });

  it('Permuta alcança quadrante fechado e alvo ilegal não confirma', () => {
    view(engineAt({ 0: TOP, 4: PAIR }, {}, 4));
    fireEvent.click(at('technique-swap'));
    fireEvent.click(document.querySelector('.ttt-quadrant[data-board="0"]')!);
    fireEvent.click(at('pick-5'));
    expect((at('pick-confirm') as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(at('pick-cancel'));
    fireEvent.click(at('technique-rotate'));
    fireEvent.click(at('pick-0'));
    expect((at('pick-confirm') as HTMLButtonElement).disabled).toBe(true);
    expect(text('picker')).toContain('já está fechado');
  });

  it('na vez do chefe tudo trava', () => {
    view(engineAt({}, {}, 4));
    fireEvent.click(cell(4, 2));
    expect(document.querySelectorAll('.ttt-board button:not([aria-disabled="true"]), .techniques button:not([aria-disabled="true"])')).toHaveLength(0);
  });

  it('falha da IA oferece tentar de novo', async () => {
    const v = view(engineAt({}, {}, 4));
    fireEvent.click(cell(4, 2));
    await waitFor(() => expect(v.ai.request).toHaveBeenCalled());
    await act(async () => v.ai.fail());
    fireEvent.click(at('ai-retry'));
    await waitFor(() => expect(v.ai.request).toHaveBeenCalledTimes(2));
  });

  it('entre tabuleiros mostra a Execução e o novo ritmo', () => {
    view(engineAt({ 0: TOP, 1: TOP, 2: PAIR }, {}, 2));
    fireEvent.click(cell(2, 2));
    expect(text('interlude')).toContain('Execução 100×3= 300 de dano');
    expect(text('interlude')).toContain('Agora inverte a cada 3 turnos');
    fireEvent.click(at('interlude-go'));
    expect(screen.queryByTestId('interlude')).toBeNull();
    expect(text('board-number')).toBe('Tabuleiro 2 de 3');
  });

  it('vitória: números da luta, aviso de fim e o próximo passo', () => {
    const v = view(engineAt({ 4: PAIR }, {}, 4, { bossLife: 20 }));
    fireEvent.click(cell(4, 2));
    expect(text('battle-end')).toContain('O Espelho caiu!');
    expect(v.onFeedback).toHaveBeenLastCalledWith('won');
    expect(at('result')).toBeTruthy();
    expect(v.onEnd.mock.calls.map(([b]) => b.status)).toEqual(['won']);
  });

  it('derrota explica o motivo', async () => {
    const v = view(engineAt({}, { 2: PAIR }, 4, { playerLife: 1 }));
    fireEvent.click(cell(4, 2));
    await v.boss(2, 2);
    expect(text('battle-end')).toContain('Você caiu');
    expect(text('battle-end')).toContain('Faltavam 600 de vida do inimigo');
  });
});
