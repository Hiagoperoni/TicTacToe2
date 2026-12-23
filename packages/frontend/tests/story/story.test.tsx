// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { runEngine } from '@ttt/shared/run';
import { App } from '../../src/App';
import { FakeAi } from '../../src/mocks/fake-ai';
import { saveRun } from '../../src/run/run-storage';
import { press } from '../a11y/keyboard';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const click = (id: string) => fireEvent.click(screen.getByTestId(id));
const text = (id: string) => screen.getByTestId(id).textContent;
const intro = () => screen.queryByTestId('story-intro');
const open = () => {
  render(<App locked={[]} ai={new FakeAi()} />);
  click('campaign-card');
};

describe('SPEC-017 I9: abertura', () => {
  it('passa os 5 quadros, com Pular sempre à vista, e não volta a aparecer', () => {
    open();
    const seen = Array.from({ length: 5 }, () => {
      expect(text('story-skip')).toBe('Pular');
      const now = text('story-text');
      click('story-next');
      return now;
    });
    expect(new Set(seen).size).toBe(5);
    expect(seen[0]).toContain('Dona Ana encontra um caderno');
    expect(intro()).toBeNull();
    cleanup();
    open();
    expect(intro()).toBeNull();
  });

  it('pula em um toque', () => {
    open();
    click('story-skip');
    expect(intro()).toBeNull();
  });

  it('pula com Esc, sem fechar a campanha, e pode ser revista', () => {
    open();
    press('Escape');
    expect([intro(), screen.queryByTestId('run-path') !== null]).toEqual([null, true]);
    click('story-replay');
    expect(text('story-intro')).toContain('Página 1 de 5');
  });

  it('quem retoma uma run vai direto', () => {
    saveRun(runEngine.start(1));
    open();
    expect(intro()).toBeNull();
  });
});

describe('SPEC-017 I9: falas', () => {
  it('a de antes não impede a jogada e some depois dela', () => {
    open();
    click('story-skip');
    click('path-go');
    click('path-go');
    expect(text('story-line')).toContain('Um pingo de tinta');
    expect(text('announcer')).toContain('Um pingo de tinta');
    fireEvent.click(document.querySelector('.battle .ttt-cell[data-playable="true"]')!);
    expect(screen.queryByTestId('story-line')).toBeNull();
  });
});
