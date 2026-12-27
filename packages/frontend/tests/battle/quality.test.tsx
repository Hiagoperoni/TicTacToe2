// @vitest-environment jsdom
/** SPEC-036: risco do lance, número junto da cena e dica ligada ao botão. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { battleEngine } from '@ttt/shared/battle';
import type { BattleState } from '@ttt/shared/contracts';
import { Forecast, forecastOf } from '../../src/battle/Forecast';
import { owed, type Beat, type Scene } from '../../src/battle/scene';
import { Tip } from '../../src/battle/Tip';
import { BattleScreen } from '../../src/screens/BattleScreen';
import { LOADOUT, PAIR, engineAt, manualAi } from './kit';

afterEach(cleanup);
const start = (o: Readonly<Record<number, number>>, patch: Partial<BattleState> = {}) => engineAt({}, o, 4, patch).start(LOADOUT, 1);

describe('Q1: risco do lance', () => {
  it('mandar o chefe a um quadrante com duas dele avisa, com a conta do motor', () => {
    const battle = start({ 7: PAIR });
    const move = { board: 4, cell: 7 };
    const after = battleEngine.playMove(battle, move);
    const lost = after.playerLife - battleEngine.bossMove(after, { board: 7, cell: 2 }).playerLife;
    expect(lost).toBeGreaterThan(0);
    expect(forecastOf(battleEngine, battle, move)).toEqual({ hits: [], lethal: false, risk: lost });
    render(<Forecast hits={[]} lethal={false} risk={lost} />);
    expect(screen.getByTestId('forecast').textContent).toBe(`Risco: −${lost} de vida`);
  });
  it('lance seguro não avisa nada, e quadrante escondido não entrega o que tem', () => {
    expect(forecastOf(battleEngine, start({ 7: PAIR }), { board: 4, cell: 0 }).risk).toBe(0);
    const hidden = start({ 7: PAIR }, { blank: { board: 7, turns: 3 } as unknown as NonNullable<BattleState['blank']> });
    expect(forecastOf(battleEngine, hidden, { board: 4, cell: 7 }).risk).toBe(0);
  });
});

it('Q13: vida e ouro só mudam quando a cena passa', () => {
  const beat = (scene: Partial<Scene> | null) => ({ ms: 1, frame: null, phase: null, scene }) as unknown as Beat;
  const beats = [beat({ id: 'redo', use: { id: 'redo', amount: 30 } as never }), beat({ id: 'greed', use: null }), beat(null)];
  const events = [{ type: 'goldStolen', amount: 2 }] as never;
  expect([0, 1, 2].map((i) => owed(beats, i, events))).toEqual([{ healed: 30, stolen: 2 }, { healed: 0, stolen: 2 }, { healed: 0, stolen: 0 }]);
});

it('Q14: dois toques no mesmo instante valem uma jogada', () => {
  const engine = engineAt({}, {}, 4);
  render(<BattleScreen enemy="espelho" loadout={LOADOUT} gold={0} result={null} seed={1} ai={manualAi().ai} inputMode="direct" engine={engine} pace={0} onBack={vi.fn()} onEnd={vi.fn()} onFeedback={vi.fn()} />);
  const cells = document.querySelectorAll('.ttt-cell[data-playable="true"]');
  // Dentro de um `act` só, a tela ainda não se redesenhou entre um toque e o outro.
  act(() => [cells[0], cells[1]].forEach((c) => (c as HTMLElement).click()));
  expect(document.querySelectorAll('.ttt-cell .ttt-mark[data-mark="X"]')).toHaveLength(1);
});

it('Q22: a dica descreve o próprio botão, e Esc a fecha sem sair da tela', () => {
  render(<Tip title="Chefe" lines={['Gira 90°']}><button type="button">!</button></Tip>);
  const button = screen.getByText('!');
  fireEvent.mouseEnter(button.closest('.tip-host')!);
  expect(document.getElementById(button.getAttribute('aria-describedby')!)?.textContent).toContain('Gira 90°');
  expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(false);
  expect([screen.queryByTestId('tip'), button.getAttribute('aria-describedby')]).toEqual([null, null]);
});
