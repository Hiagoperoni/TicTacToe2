// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { BattleState, EnemyId } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import { ENEMY_IDS } from '@ttt/shared/contracts';
import { RUSH_PAUSE_MS } from '../../src/battle/use-battle';
import { BattleScreen } from '../../src/screens/BattleScreen';
import { LOADOUT, PAIR, TOP, engineAt, manualAi } from './kit';

afterEach(cleanup);
const at = (id: string) => screen.getByTestId(id);
const text = (id: string) => at(id).textContent;
const cell = (board: number, c: number) => document.querySelector(`.ttt-cell[data-board="${board}"][data-cell="${c}"]`) as HTMLButtonElement;

function fight(enemy: EnemyId, x: Record<number, number>, o: Record<number, number>, active: number, patch: Partial<BattleState> = {}, gold = 7, pace = 0) {
  const ai = manualAi();
  const config = runEngine.battleConfig({ ...runEngine.start(1), fight: ENEMY_IDS.indexOf(enemy) + 1 });
  render(<BattleScreen enemy={enemy} loadout={LOADOUT} config={config} gold={gold} result={null} seed={1} ai={ai.ai} inputMode="direct" engine={engineAt(x, o, active, patch)} pace={pace} onBack={vi.fn()} onEnd={vi.fn()} />);
  const boss = async (board: number, c: number, calls = 1) => {
    await waitFor(() => expect(ai.request).toHaveBeenCalledTimes(calls));
    await act(async () => ai.reply({ board, cell: c }));
  };
  return { ai, boss };
}

describe('SPEC-017 I11: Velha à vista', () => {
  it('bloquear acende a marca, avisa e o golpe seguinte mostra o passo', async () => {
    const { boss } = fight('aprendiz', { 4: PAIR }, { 0: PAIR }, 0);
    expect(at('velha').getAttribute('aria-label')).toBe('Velha: 0 de 3');
    fireEvent.click(cell(0, 2));
    expect([at('velha').getAttribute('aria-label'), text('battle-news'), at('battle-board').dataset.velha]).toEqual(['Velha: 1 de 3', 'Deu Velha! +1', 'true']);
    await boss(2, 4);
    fireEvent.click(cell(4, 2));
    expect(text('score-hit')).toContain('Velha +1 Mult');
    expect(at('velha').dataset.velha).toBe('0');
  });

  it('a dica e a ajuda explicam a regra', () => {
    fight('aprendiz', {}, {}, 4);
    fireEvent.mouseEnter(at('velha').closest('.tip-host')!);
    expect(text('tip')).toContain('+1 Mult por Velha');
    fireEvent.click(at('battle-help-open'));
    expect(text('battle-help')).toContain('Quadrante empatado enche tudo');
  });
});

describe('SPEC-017 I10: poses', () => {
  const faces = () => [document.querySelector('.me__face')!.getAttribute('data-pose'), document.querySelector('.boss__face')!.getAttribute('data-pose')];

  it('esperta ao bloquear, dolorida ao apanhar, contente ao bater', async () => {
    const { boss } = fight('aprendiz', { 4: PAIR }, { 0: PAIR, 2: PAIR }, 0);
    expect(faces()).toEqual(['calm', 'idle']);
    fireEvent.click(cell(0, 2));
    expect(faces()).toEqual(['clever', 'idle']);
    await boss(2, 2);
    expect(faces()).toEqual(['hurt', 'idle']);
    fireEvent.click(cell(4, 2));
    expect(faces()).toEqual(['happy', 'hit']);
  });

  it('atenta quando o golpe vem no próximo turno', () => {
    fight('moinho', { 4: PAIR }, {}, 0, { strikeIn: 1 });
    expect(faces()).toEqual(['alert', 'idle']);
  });

  it('os retratos não são lidos em voz alta', () => {
    fight('moinho', {}, {}, 0);
    expect(document.querySelectorAll('.pixel-sprite:not([aria-hidden="true"])')).toHaveLength(0);
  });
});

describe('SPEC-018 I11: a cena reage ao que acontece', () => {
  const mood = () => at('battle-screen').dataset.moment;

  it('cada chefe traz a sua luz; apanhar acende a cena e a jogada seguinte apaga', async () => {
    const { boss } = fight('moinho', { 4: PAIR }, { 2: PAIR }, 0);
    expect([at('battle-screen').dataset.enemy, mood()]).toEqual(['moinho', undefined]);
    fireEvent.click(cell(0, 2));
    await boss(2, 2);
    expect(mood()).toBe('hurt');
    fireEvent.click(cell(4, 2));
    expect(mood()).toBeUndefined();
  });

  it('só golpe que tira um terço da vida ou mais é dos grandes', async () => {
    fight('aprendiz', { 4: PAIR }, {}, 4, {}, 7, 0.2);
    fireEvent.click(cell(4, 2));
    await waitFor(() => expect(at('callout').dataset.landed).toBe('true'));
    expect([at('callout').dataset.big, mood()]).toEqual(['false', undefined]);
    cleanup();
    fight('aprendiz', { 4: PAIR }, {}, 4, { velha: 1 }, 7, 0.2);
    fireEvent.click(cell(4, 2));
    await waitFor(() => expect(at('callout').dataset.landed).toBe('true'));
    expect([at('callout').dataset.big, mood()]).toEqual(['true', 'big']);
  });
});

describe('SPEC-017 I11: cada chefe avisa e narra', () => {
  it('Agiota: preço à vista, ouro levado e saldo novo', async () => {
    const { boss } = fight('agiota', {}, { 4: PAIR }, 0);
    expect([text('strike'), text('gold')]).toEqual(['Cobra 3 de ouro por quadrante que fechar', '7']);
    fireEvent.click(cell(0, 4));
    await boss(4, 2);
    expect([text('gold'), text('gold-loss'), at('player-life').dataset.life]).toEqual(['4', '−3', '3']);
    expect(text('battle-news')).toContain('O Agiota levou 3 de ouro');
  });

  it('Apressado: avisa, joga duas vezes e só então devolve a vez', async () => {
    const { ai, boss } = fight('apressado', {}, {}, 4, { strikeIn: 1 });
    expect(text('strike')).toBe('Joga duas vezes em 1 turno');
    fireEvent.click(cell(4, 0));
    await boss(0, 5);
    expect(text('battle-news')).toContain('O Apressado joga de novo!');
    expect(cell(5, 0).getAttribute('aria-disabled')).toBe('true');
    await boss(5, 8, 2);
    expect(ai.request.mock.calls[1]![0].state.activeBoard).toBe(5);
    expect(text('strike')).toBe('Joga duas vezes em 4 turnos');
    expect(cell(8, 0).getAttribute('aria-disabled')).not.toBe('true');
  });

  it('Apressado: há uma pausa antes do segundo lance', async () => {
    const { ai, boss } = fight('apressado', {}, {}, 4, { strikeIn: 1 }, 7, 0.1);
    fireEvent.click(cell(4, 0));
    await boss(0, 5);
    expect(ai.request).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(ai.request).toHaveBeenCalledTimes(2), { timeout: RUSH_PAUSE_MS });
  });

  it('Espelho: mostra a técnica copiada e troca o aviso na hora', () => {
    fight('espelho', { 0: TOP, 1: TOP, 4: PAIR }, {}, 4);
    expect(text('strike')).toBe('Copia em 4 turnos · Inversão · alvo: central');
    fireEvent.click(at('technique-rotate'));
    fireEvent.click(at('pick-4'));
    fireEvent.click(at('pick-confirm'));
    expect(text('strike')).toBe('Copia em 4 turnos · Giro · alvo: central');
  });

  it('Espelho: a Permuta copiada marca e narra os dois quadrantes', async () => {
    const { boss } = fight('espelho', { 0: TOP, 1: TOP }, {}, 4, { strikeIn: 1, lastTechnique: 'swap' });
    expect(text('strike')).toMatch(/^Copia em 1 turno · Permuta · alvos: .+ e .+$/);
    expect([at('battle-board').dataset.strike, at('battle-board').dataset.strikeB]).not.toContain(undefined);
    fireEvent.click(cell(4, 8));
    await boss(8, 0);
    expect(text('battle-news')).toContain('O Espelho trocou de lugar:');
  });
});
