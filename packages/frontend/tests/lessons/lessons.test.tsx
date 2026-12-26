// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { battleEngine, simpleLoadout } from '@ttt/shared/battle';
import type { RunState } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import { App } from '../../src/App';
import { Coach } from '../../src/lessons/Coach';
import { Lessons, loadLessons, saveLessons, useLessonBook } from '../../src/lessons/lesson-book';
import { LESSON_IDS, battleLessons, closingMove, mapLessons, shopLessons, type BattleMoment, type Lesson } from '../../src/lessons/lessons';
import { placeCard } from '../../src/lessons/place';
import { FakeAi } from '../../src/mocks/fake-ai';
import { PAIR, TOP, engineAt } from '../battle/kit';
import { offer, placed, shopping } from '../run/kit';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const click = (id: string) => fireEvent.click(screen.getByTestId(id));
const shown = () => document.querySelector('[data-lesson]')?.getAttribute('data-lesson') ?? null;
const ids = (list: readonly Lesson[]) => list.map((l) => l.id);

type Boards = Parameters<typeof engineAt>[0];
function moment(x: Boards, o: Boards, active: number | null, patch: Partial<BattleMoment> = {}, loadout = simpleLoadout([], 0)): BattleMoment {
  return { battle: engineAt(x, o, active).start(loadout, 1), mine: [], boss: [], step: 2, lastMove: { board: 0, cell: 0 }, ...patch };
}

describe('SPEC-026 §2.2: quando cada lição cabe', () => {
  it('luta: a ameaça aponta a casa certa, só no quadrante em que se pode jogar', () => {
    const { battle } = moment({ 4: PAIR }, { 5: PAIR }, 4);
    expect([closingMove(battle.game, 'x'), closingMove(battle.game, 'o')]).toEqual([{ board: 4, cell: 2 }, null]);
    const list = battleLessons(moment({ 4: PAIR }, { 5: PAIR }, 4));
    expect(list.find((l) => l.id === 'finish')?.mark).toBe('.ttt-cell[data-board="4"][data-cell="2"]');
    expect(ids(list)).not.toContain('block');
    expect(ids(battleLessons(moment({}, { 5: PAIR }, 5)))).toContain('block');
  });

  it('luta: execução com dois quadrantes em linha, jogada livre sem destino', () => {
    const list = battleLessons(moment({ 0: TOP, 1: TOP }, {}, null));
    expect(list.find((l) => l.id === 'execution')?.mark).toBe('.ttt-quadrant[data-board="2"]');
    expect(ids(list)).toContain('free');
    expect(ids(battleLessons(moment({}, {}, null, { step: 0, lastMove: null })))).not.toContain('free');
  });

  it('luta: o que acabou de acontecer vem antes do que dá para fazer', () => {
    const start = engineAt({ 0: PAIR }, {}, 0).start(simpleLoadout([], 0), 1);
    const after = battleEngine.playMove(start, { board: 0, cell: 2 });
    const list = ids(battleLessons({ ...moment({ 4: PAIR }, {}, 4), mine: after.events, boss: [{ type: 'playerHit', amount: 1, cause: 'quadrant' }] }));
    expect(list.indexOf('damage')).toBeLessThan(list.indexOf('hurt'));
    expect(list.indexOf('hurt')).toBeLessThan(list.indexOf('finish'));
  });

  it('luta: técnica e relíquia só para quem tem', () => {
    expect(ids(battleLessons(moment({}, {}, 4)))).not.toEqual(expect.arrayContaining(['technique']));
    expect(ids(battleLessons(moment({}, {}, 4, {}, simpleLoadout(['brasa'], 1))))).toEqual(expect.arrayContaining(['technique', 'relic']));
  });

  it('mapa: objetivo e caminho na chegada; vida e ouro só depois da primeira luta', () => {
    const run = runEngine.start(1);
    expect(ids(mapLessons(run, runEngine.view(run)))).toEqual(['goal', 'path']);
    const later: RunState = { ...placed(run, 0, 1, null), stage: 'map' };
    expect(ids(mapLessons(later, runEngine.view(later)))).toEqual(expect.arrayContaining(['life', 'coins']));
  });

  it('loja: a folha e os seus poderes só quando existem', () => {
    const bare = shopping({ stalls: ['novelty'], offers: [offer({ kind: 'relic', id: 'brasa' })] });
    expect(ids(shopLessons(bare))).toEqual(['shop', 'kinds', 'interest', 'reroll']);
    const rich = shopping({ stalls: ['plays'], offers: [offer({ kind: 'sheet', id: 'straight', to: 1 }, 3, 'plays')] });
    expect(shopLessons(rich).find((l) => l.id === 'sheet')?.target).toBe('.stall--plays');
  });
});

describe('SPEC-026 §2.3: uma de cada vez', () => {
  function Host({ moment: m, limit = 1 }: { readonly moment: string; readonly limit?: number }) {
    return <Lessons.Provider value={useLessonBook()}><Coach moment={m} limit={limit} lessons={[{ id: 'goal' }, { id: 'path' }, { id: 'life' }]} /></Lessons.Provider>;
  }

  it('respeita o limite do momento, segue no próximo e não repete', () => {
    const { rerender } = render(<Host moment="a" limit={2} />);
    expect([shown(), screen.getByTestId('lesson-count').textContent]).toEqual(['goal', '1 de 2']);
    click('lesson-next');
    expect(shown()).toBe('path');
    click('lesson-next');
    expect(shown()).toBeNull();
    rerender(<Host moment="b" />);
    expect(shown()).toBe('life');
    expect(loadLessons()).toEqual(['goal', 'path']);
  });

  it('teclado: o foco começa em seguir e Esc fecha só esta lição', () => {
    render(<Host moment="a" limit={2} />);
    expect(document.activeElement?.getAttribute('data-testid')).toBe('lesson-next');
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(shown()).toBe('path');
  });

  it('pular encerra todas, menos o treino; dado estragado ensina do começo', () => {
    render(<Host moment="a" />);
    click('lesson-skip');
    expect([shown(), loadLessons()]).toEqual([null, LESSON_IDS.filter((id) => id !== 'route')]);
    localStorage.setItem('ttt2:lessons:v1', '{');
    expect(loadLessons()).toEqual([]);
  });

  it('o recado não cobre o que explica quando há lugar, e nunca sai da tela', () => {
    const card = { width: 360, height: 220 };
    const phone = { width: 375, height: 667 };
    for (const view of [phone, { width: 812, height: 375 }, { width: 1280, height: 800 }]) {
      for (const spot of [null, { left: 0, top: 0, width: view.width, height: 60 }, { left: 0, top: view.height - 80, width: 200, height: 80 }, { left: 0, top: 0, width: view.width, height: view.height }]) {
        const at = placeCard(spot, card, view);
        expect(at.left >= 0 && at.top >= 0 && at.left + card.width <= view.width && at.top + card.height <= view.height).toBe(true);
      }
    }
    expect(placeCard({ left: 0, top: 0, width: 375, height: 60 }, card, phone).top).toBeGreaterThan(60);
  });
});

describe('SPEC-026: na História', () => {
  it('ensina no mapa e na luta, e dá para rever pela escolha do caderno', () => {
    localStorage.setItem('ttt2:story:v1', '1');
    render(<App ai={new FakeAi()} />);
    click('campaign-card');
    expect(screen.getByTestId('lessons-on')).toBeTruthy();
    click('path-go');
    expect(shown()).toBe('goal');
    click('lesson-next');
    click('lesson-next');
    click('path-go');
    expect(shown()).toBe('quadrants');
    click('lesson-next');
    expect([shown(), screen.getByTestId('lesson-art')]).toEqual(['line', expect.anything()]);
    click('lesson-skip');
    expect(shown()).toBeNull();
    click('battle-back');
    click('path-abandon');
    click('path-abandon');
    click('lessons-replay');
    expect(loadLessons()).toEqual([]);
    click('path-go');
    expect(shown()).toBe('goal');
  });

  it('quem já viu tudo joga sem interrupção', () => {
    saveLessons(LESSON_IDS);
    render(<App ai={new FakeAi()} />);
    click('campaign-card');
    click('path-go');
    expect(shown()).toBeNull();
  });
});
