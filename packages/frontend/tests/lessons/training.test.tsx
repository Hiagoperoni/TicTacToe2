// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { simpleLoadout } from '@ttt/shared/battle';
import { App } from '../../src/App';
import { TrainingCard } from '../../src/lessons/TrainingCard';
import { battleLessons } from '../../src/lessons/lessons';
import { DANGER, FIRST, GOAL, REPLY, nextTraining, playTraining, startTraining, type Training } from '../../src/lessons/training';
import { FakeAi } from '../../src/mocks/fake-ai';
import { engineAt } from '../battle/kit';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const click = (id: string) => fireEvent.click(screen.getByTestId(id));
const press = (board: number, cell: number) => fireEvent.click(document.querySelector(`.training .ttt-cell[data-board="${board}"][data-cell="${cell}"]`)!);
const step = () => document.querySelector('.training')?.getAttribute('data-step');

describe('SPEC-026 §2.5: roteiro do treino', () => {
  it('cada casa manda o outro para o quadrante de mesma posição', () => {
    const start = startTraining();
    expect(playTraining(start, { board: 4, cell: 0 })).toBe(start);
    const sent = playTraining(start, FIRST);
    expect([sent.step, sent.game.activeBoard]).toEqual(['sent', FIRST.cell]);
    const back = nextTraining(sent);
    expect([back.step, back.last, back.game.activeBoard]).toEqual(['back', REPLY, REPLY.cell]);
    for (let cell = 0; cell < 9; cell++) {
      const again = playTraining(back, { board: REPLY.cell, cell });
      expect([again.step, again.game.activeBoard]).toEqual(['again', cell]);
    }
  });

  it('nas metas, a casa errada não vira peça e dá para tentar de novo', () => {
    const quiz = nextTraining({ ...startTraining(), step: 'again' } as Training);
    const wrong = playTraining(quiz, { board: 0, cell: 2 });
    expect([wrong.step, wrong.wrong, wrong.game]).toEqual(['quiz', { board: 0, cell: 2 }, quiz.game]);
    const right = playTraining(wrong, { board: 0, cell: GOAL });
    expect([right.step, right.wrong]).toEqual(['right', null]);
    const avoid = nextTraining(right);
    const { activeBoard } = avoid.game;
    expect(playTraining(avoid, { board: activeBoard!, cell: DANGER }).step).toBe('avoid');
    expect(playTraining(avoid, { board: activeBoard!, cell: 4 }).step).toBe('done');
  });
});

describe('SPEC-026 §2.5: toda posição obedece à regra', () => {
  it('o quadrante aceso é sempre o da casa de uma peça do inimigo', () => {
    const quiz = nextTraining({ ...startTraining(), step: 'again' } as Training);
    const avoid = nextTraining({ ...quiz, step: 'right' } as Training);
    for (const { game } of [quiz, avoid]) expect(Array.from(game.o).some((mask) => ((mask >> game.activeBoard!) & 1) === 1)).toBe(true);
  });
});

describe('SPEC-026 §2.5: na tela', () => {
  it('do começo ao fim, com foco onde se age e a seta à mostra', async () => {
    const done = vi.fn();
    render(<TrainingCard onDone={done} />);
    expect(document.activeElement?.className).toContain('ttt-cell');
    expect(screen.queryByTestId('route')).toBeNull();
    press(4, 2);
    expect(document.activeElement).toBe(screen.getByTestId('training-next'));
    expect(screen.getByTestId('route')).toBeTruthy();
    click('training-next');
    expect([step(), document.activeElement?.className.includes('ttt-cell')]).toEqual(['back', true]);
    press(3, 7);
    click('training-next');
    press(0, 2);
    expect([step(), screen.getByTestId('route').dataset.bad, screen.getByTestId('training-text').dataset.bad]).toEqual(['quiz', 'true', 'true']);
    expect((await axe.run(document.body, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } })).violations).toEqual([]);
    press(0, 4);
    click('training-next');
    press(2, 4);
    expect([step(), screen.getByTestId('training-count').textContent]).toEqual(['done', '4 de 4']);
    click('training-next');
    expect(done).toHaveBeenCalledOnce();
  }, 30_000);

  it('vem depois da trinca, antes do primeiro lance, e volta pela ajuda da luta', () => {
    localStorage.setItem('ttt2:story:v1', '1');
    render(<App ai={new FakeAi()} />);
    click('campaign-card');
    click('path-go');
    click('lesson-next');
    click('lesson-next');
    click('path-go');
    click('lesson-next');
    click('lesson-next');
    expect(step()).toBe('aim');
    click('training-skip');
    expect(screen.queryByTestId('training')).toBeNull();
    click('battle-help-open');
    click('battle-help-training');
    expect(step()).toBe('aim');
  });

  it('quem pula o tutorial no mapa ainda treina antes do primeiro lance', () => {
    localStorage.setItem('ttt2:story:v1', '1');
    render(<App ai={new FakeAi()} />);
    click('campaign-card');
    click('path-go');
    click('lesson-skip');
    expect(screen.queryByTestId('lesson')).toBeNull();
    click('path-go');
    expect(step()).toBe('aim');
    click('training-skip');
    expect([screen.queryByTestId('training'), screen.queryByTestId('lesson')]).toEqual([null, null]);
  });

  it('na luta, a lição liga a casa do inimigo ao quadrante; destino trocado por golpe não ensina', () => {
    const battle = engineAt({}, {}, 5).start(simpleLoadout([], 0), 1);
    const send = (cell: number) => battleLessons({ battle, mine: [], boss: [], step: 2, lastMove: { board: 1, cell } }).find((l) => l.id === 'send');
    expect(send(5)).toMatchObject({ mark: '.ttt-cell[data-board="1"][data-cell="5"]', to: '.ttt-quadrant[data-board="5"]' });
    expect(send(3)).toBeUndefined();
  });
});
