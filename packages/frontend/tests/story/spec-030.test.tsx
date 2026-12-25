// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ENEMY_IDS } from '@ttt/shared/contracts';
import { progressEngine } from '@ttt/shared/progress';
import { Entrance, ENTRANCE_MS } from '../../src/battle/Entrance';
import { ENEMY_SPRITES } from '../../src/characters/enemies';
import { Album } from '../../src/run/Album';
import { loadBattle, saveBattle } from '../../src/run/battle-storage';
import { Epilogue } from '../../src/story/Epilogue';
import { Talk } from '../../src/story/Talk';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});
const at = (id: string) => screen.getByTestId(id);

describe('SPEC-030 §2.8: entrada do chefe', () => {
  it('todos têm nome e título, e a entrada acaba sozinha', () => {
    vi.useFakeTimers();
    for (const enemy of ENEMY_IDS) {
      const onDone = vi.fn();
      const { unmount } = render(<Entrance enemy={enemy} pace={1} onDone={onDone} />);
      expect(at('entrance').querySelector('span')!.textContent!.length).toBeGreaterThan(5);
      act(() => vi.advanceTimersByTime(ENTRANCE_MS - 1));
      expect(onDone).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(1));
      expect(onDone).toHaveBeenCalledTimes(1);
      unmount();
    }
  });
  it('toque ou tecla pulam', () => {
    const onDone = vi.fn();
    render(<Entrance enemy="gato" pace={1} onDone={onDone} />);
    fireEvent.pointerDown(at('entrance'));
    fireEvent.keyDown(window, { key: 'a' });
    expect(onDone).toHaveBeenCalledTimes(2);
  });
});

describe('SPEC-030 §2.8: conversa e finais', () => {
  it('cada fala tem o retrato de quem fala; a narração não', () => {
    render(<Talk sprite={ENEMY_SPRITES.gato} lines={[{ who: 'page', text: 'Chove.' }, { who: 'foe', text: 'Miau.' }, { who: 'ana', text: 'Já comi.' }]} />);
    expect(Array.from(at('story-line').children, (p) => [p.textContent, p.querySelector('svg') !== null])).toEqual([['Chove.', false], ['Miau.', true], ['Já comi.', true]]);
  });
  it('no fim do Bicho Ruim, só o último X vira a página', () => {
    const onDone = vi.fn();
    render(<Epilogue boss="bicho" onDone={onDone} />);
    // As falas da queda vêm antes: "Ainda falta uma casa", e só depois se marca.
    expect(at('story-line').textContent).toContain('Deixa que eu marco');
    for (let i = 0; i < 3; i++) fireEvent.click(at('epilogue-next'));
    expect(screen.queryByTestId('epilogue-next')).toBeNull();
    fireEvent.click(at('last-x'));
    fireEvent.click(at('epilogue-next'));
    fireEvent.click(at('epilogue-next'));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});

describe('SPEC-030 §2.8: álbum', () => {
  it('memória lida aparece; a de quem nunca se viu fica escondida', () => {
    render(<Album progress={{ ...progressEngine.empty, beaten: ['aprendiz'] }} onClose={() => undefined} />);
    expect(at('memory-aprendiz').dataset.locked).toBeUndefined();
    expect(at('memory-bicho').textContent).toContain('???');
    expect(screen.getByRole('status').textContent).toContain(String(ENEMY_IDS.length));
    fireEvent.click(at('album-relics'));
    expect(at('album').querySelectorAll('[data-locked]').length).toBeGreaterThan(0);
  });
});

describe('SPEC-030 §2.9: luta salva', () => {
  it('guarda as ações da semente certa e ignora lixo', () => {
    const move = { by: 'player' as const, board: 4, cell: 0 };
    saveBattle(7, [move]);
    expect([loadBattle(7), loadBattle(8)]).toEqual([[move], []]);
    localStorage.setItem('ttt2:battle:v1', '{quebrado');
    expect(loadBattle(7)).toEqual([]);
  });
});
