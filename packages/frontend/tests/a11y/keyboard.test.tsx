// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { simpleLoadout } from '@ttt/shared/battle';
import { runEngine } from '@ttt/shared/run';
import { App } from '../../src/App';
import { saveLessons } from '../../src/lessons/lesson-book';
import { LESSON_IDS } from '../../src/lessons/lessons';
import { FakeAi } from '../../src/mocks/fake-ai';
import { loadRun, saveRun } from '../../src/run/run-storage';
import { BattleScreen } from '../../src/screens/BattleScreen';
import { offer, shopping } from '../run/kit';
import { press, tabTo, walkTo } from './keyboard';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const focused = () => document.activeElement?.getAttribute('data-testid');

describe('SPEC-016 I8: só com teclado', () => {
  it('uma luta inteira, com técnica e troca de tabuleiro', async () => {
    const onEnd = vi.fn();
    render(<BattleScreen enemy="aprendiz" loadout={simpleLoadout(['brasa'], 1)} gold={0} seed={1} ai={new FakeAi()} inputMode="direct" pace={0} onBack={() => undefined} onEnd={onEnd} result={<button type="button">fim</button>} />);
    expect(document.activeElement).toBe(screen.getByTestId('battle-screen'));
    const playable = () => Array.from(document.querySelectorAll('.ttt-cell[data-playable="true"]:not([aria-disabled])'));

    let turns = 0;
    let usedTechnique = false;
    while (onEnd.mock.calls.length === 0 && turns < 150) {
      if (screen.queryByTestId('interlude') !== null) {
        expect(focused()).toBe('interlude-go');
        press('Enter');
        expect(document.activeElement?.classList.contains('ttt-cell')).toBe(true);
        continue;
      }
      await waitFor(() => expect(playable().length + onEnd.mock.calls.length + Number(screen.queryByTestId('interlude') !== null)).toBeGreaterThan(0));
      if (playable().length === 0) continue;
      if (turns === 3) {
        tabTo('technique-invert');
        press('Enter');
        expect(focused()).toBe('pick-0');
        const target = document.querySelector('.ttt-quadrant[data-status="active"]:has(.ttt-cell__glyph--played)')!.getAttribute('data-board')!;
        tabTo(`pick-${target}`);
        press('Enter');
        tabTo('pick-confirm');
        press('Enter');
        expect(screen.getByTestId('technique-invert').textContent).toContain('usada');
        expect(document.activeElement?.classList.contains('ttt-cell')).toBe(true);
        usedTechnique = true;
      }
      walkTo(playable()[turns % playable().length]!);
      await act(async () => press('Enter'));
      turns += 1;
    }
    expect([onEnd.mock.calls.length, usedTechnique]).toEqual([1, true]);
    expect(screen.getByTestId('battle-end').contains(document.activeElement)).toBe(true);
  }, 60_000);

  it('uma compra, da Home até a próxima luta', () => {
    saveLessons(LESSON_IDS); // as lições têm o próprio teste de teclado
    saveRun(shopping({ gold: 12, stalls: ['novelty'], offers: [offer({ kind: 'relic', id: 'brasa' }, 5)] }));
    render(<App locked={[]} ai={new FakeAi()} />);
    tabTo('campaign-card');
    press('Enter');
    // A Home, por baixo, sai do caminho do Tab.
    expect(screen.getByTestId('home-screen').closest('[inert]')).not.toBeNull();
    tabTo('path-go');
    press('Enter');
    expect(focused()).toBe('shop');
    tabTo('offer-0');
    press('Enter');
    expect(loadRun()).toMatchObject({ gold: 7, loadout: { relics: [{ id: 'brasa' }] } });
    expect(focused()).toBe('shop');
    tabTo('leave-shop');
    press('Enter');
    expect(focused()).toBe('map');
    // No mapa, as setas trocam de opção e Enter na escolhida segue em frente.
    tabTo('choice-0');
    press('ArrowRight');
    press('ArrowRight');
    if (screen.queryByTestId('choice-1') !== null) expect(document.querySelectorAll('[role="radio"][aria-checked="true"]')).toHaveLength(1);
    press('Enter');
    expect(focused()).toBe('battle-screen');
    tabTo('battle-back');
    press('Enter');
    tabTo('path-back');
    press('Enter');
    expect(focused()).toBe('campaign-card');
  });

  it('diálogo prende o Tab, fecha com Esc e devolve o foco', () => {
    render(<App locked={[]} ai={new FakeAi()} />);
    tabTo('open-settings');
    press('Enter');
    const dialog = screen.getByTestId('settings-modal');
    for (let i = 0; i < 40; i += 1) {
      press('Tab', { shiftKey: i % 7 === 0 });
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    press('Escape');
    expect([screen.queryByTestId('settings-modal'), focused()]).toEqual([null, 'open-settings']);
  });

  it('setas atravessam quadrante encerrado e param na borda', () => {
    const run = runEngine.start(1);
    saveRun(run);
    render(<App locked={[]} ai={new FakeAi()} />);
    tabTo('open-classic');
    press('Enter');
    tabTo('start-game');
    press('Enter');
    const cells = document.querySelectorAll('.ttt-cell');
    expect(document.querySelectorAll('.ttt-cell[tabindex="0"]')).toHaveLength(1);
    walkTo(cells[80]!);
    press('ArrowRight');
    expect(document.activeElement).toBe(cells[80]);
  });
});
