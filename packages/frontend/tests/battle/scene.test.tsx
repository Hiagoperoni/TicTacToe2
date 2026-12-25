// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ENEMY_IDS, TECHNIQUE_IDS, type BattleState, type StrikePlan } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, battleEngine, simpleLoadout } from '@ttt/shared/battle';
import { stateFromBoards } from '@ttt/shared/domain';
import { ELEMENT } from '../../src/battle/fx/bits';
import { FALLS } from '../../src/battle/fx/defeat';
import { CLAIMS, claimOf, starFrames } from '../../src/battle/fx/claims';
import { ACTS, PROP } from '../../src/battle/fx/props';
import { SHOWS } from '../../src/battle/fx/shows';
import { STAR, stageOf } from '../../src/battle/fx/stage';
import { BANNER_MS, SCENE_MS, beatsOf, carried, castMs, hurtAhead, nextPart } from '../../src/battle/scene';
import { SEQUENCE_MS } from '../../src/battle/sequence';
import { FOE_MS } from '../../src/battle/use-battle';
import { BattleScreen } from '../../src/screens/BattleScreen';
import { PAIR, TOP, engineAt, manualAi } from './kit';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete document.documentElement.dataset['motion'];
});
const at = (id: string) => screen.getByTestId(id);
const cell = (board: number, c: number) => document.querySelector(`.ttt-cell[data-board="${board}"][data-cell="${c}"]`) as HTMLButtonElement;
const mark = (board: number, c: number) => cell(board, c).querySelector('.ttt-mark')?.getAttribute('data-mark') ?? null;
const tick = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));

/** Três peças que o Giro transforma em trinca. */
const READY = 0b1011;
function view(engine: ReturnType<typeof engineAt>, props: Partial<Parameters<typeof BattleScreen>[0]> = {}) {
  const ai = manualAi();
  const heard = vi.fn();
  render(<BattleScreen enemy="moinho" loadout={simpleLoadout([], 1)} gold={0} result={null} seed={1} ai={ai.ai} inputMode="direct" engine={engine} onFeedback={heard} onBack={vi.fn()} onEnd={vi.fn()} {...props} />);
  return { ai, heard };
}

describe('SPEC-027 §2.3: roteiro', () => {
  const game = stateFromBoards({ x: [READY, 0, 0, 0, 0, 0, 0, 0, 0], o: Array(9).fill(0), activeBoard: 0, player: 1 });
  const fight: BattleState = { ...battleEngine.start(simpleLoadout([], 1), 1), game };

  it('poder, conta e derrota tocam nessa ordem, e pular vai de parte em parte', () => {
    const won = battleEngine.useTechnique({ ...fight, bossLife: 5 }, { id: 'rotate', board: 0 });
    const beats = beatsOf(won, 'mine', game, false);
    const parts = beats.map((b) => (b.frame !== null ? 'conta' : `${b.scene!.id}:${b.phase}`));
    expect([...new Set(parts)]).toEqual(['rotate:banner', 'rotate:cast', 'rotate:act', 'conta', 'defeat:cast', 'defeat:act']);
    const second = nextPart(beats, 0);
    expect(parts[second]).toBe('conta');
    expect(parts[nextPart(beats, second)]).toBe('defeat:cast');
    expect(nextPart(beats, beats.length - 1)).toBe(beats.length);
  });

  it('com movimento reduzido sobra a faixa parada, sem cena de derrota', () => {
    const won = battleEngine.useTechnique({ ...fight, bossLife: 5 }, { id: 'rotate', board: 0 });
    expect(beatsOf(won, 'mine', game, true).filter((b) => b.scene !== null).map((b) => b.phase)).toEqual(['banner']);
  });

  it('nenhum poder segura o jogador por mais de 3,7 segundos', () => {
    for (const id of Object.keys(SCENE_MS) as (keyof typeof SCENE_MS)[]) {
      expect(BANNER_MS + castMs({ id, by: 'foe', use: null, before: game }) + SCENE_MS[id].act).toBeLessThan(3_700);
    }
  });

  it.each<[StrikePlan, ReturnType<typeof carried>]>([
    [{ id: 'rotate', board: 0 }, { board: 0, cell: 2 }],
    [{ id: 'rotate', board: 5 }, { board: 0, cell: 1 }],
    [{ id: 'carousel' }, { board: 1, cell: 1 }],
    [{ id: 'swap', a: 0, b: 7 }, { board: 7, cell: 1 }],
    [{ id: 'nibble', board: 0, cell: 1 }, null],
    [{ id: 'erase', board: 0 }, null],
    [{ id: 'redirect', board: 0 }, { board: 0, cell: 1 }],
  ])('a marca do último lance acompanha a peça: %j', (use, to) => {
    expect(carried({ board: 0, cell: 1 }, use, game)).toEqual(to);
  });

  it('todo chefe tem objeto, pedaços e queda próprios', () => {
    const path = { home: { x: 0, y: 0 }, to: { x: 90, y: 90 }, size: 60, star: 120 };
    for (const id of ENEMY_IDS) {
      const { frames, drops } = ACTS[id](path);
      const offsets = frames.map((f) => f['offset'] as number);
      expect([offsets[0], offsets.at(-1), [...offsets].sort((a, b) => a - b)]).toEqual([0, 1, offsets]);
      expect(drops.every((k) => k > 0 && k < 1)).toBe(true);
      expect(PROP[id].poses.item.length).toBeGreaterThan(0);
      expect(FALLS[id]).toBeDefined();
    }
    expect(new Set(Object.values(ELEMENT)).size).toBe(ENEMY_IDS.length);
  });
});

describe('SPEC-027 §2.3: na tela', () => {
  const choose = (id: string, board?: number) => {
    fireEvent.click(at(`technique-${id}`));
    if (board !== undefined) fireEvent.click(at(`pick-${board}`));
    fireEvent.click(at('pick-confirm'));
  };

  it('a técnica mostra o nome, move as peças, fecha o quadrante e só então fere', async () => {
    const { heard } = view(engineAt({ 4: READY }, {}, 4));
    choose('rotate', 4);
    expect(at('power-banner').textContent).toBe('Giro');
    expect([at('power-banner').getAttribute('aria-hidden'), mark(4, 3), at('boss-life').textContent]).toEqual(['true', 'X', '600']);
    await tick(BANNER_MS);
    expect([screen.queryByTestId('power-banner'), mark(4, 3)]).toEqual([null, 'X']);
    await tick(SCENE_MS.rotate.cast);
    expect([mark(4, 3), mark(4, 2), at('boss-life').textContent]).toEqual([null, 'X', '600']);
    await tick(SCENE_MS.rotate.act);
    await tick(SEQUENCE_MS.step);
    expect(at('boss-life').textContent).toBe('570');
    expect(heard.mock.calls.flat()).toEqual(['technique', 'move', 'combo', 'hit']);
    await tick(SEQUENCE_MS.land);
    expect(at('chain').textContent).toBe('Corrente 1');
  });

  it('o golpe do chefe leva o nome dele, e a frase só vem depois', async () => {
    const config = { ...BATTLE_CONFIG, phases: BATTLE_CONFIG.phases.map((p) => ({ ...p, strike: 'rotate' as const, strikeEvery: 4 })) };
    const { ai } = view(engineAt({ 2: 0b10001 }, {}, 4, { strikeIn: 1 }), { config });
    fireEvent.click(cell(4, 1));
    await tick();
    ai.reply({ board: 1, cell: 4 });
    await tick(FOE_MS.think + FOE_MS.go + FOE_MS.show);
    expect(at('power-banner').textContent).toBe('VentaniaGiro');
    expect(at('battle-news').textContent).not.toContain('girou');
    fireEvent.click(at('battle-board'));
    expect(at('battle-news').textContent).toContain('O Moinho girou o quadrante canto superior direito');
    expect(at('piece-x').dataset['turn']).toBe('true');
  });

  it('o Carrossel não pede alvo e gira o tabuleiro', async () => {
    view(engineAt({ 0: TOP, 4: PAIR }, {}, 4), { pace: 0 });
    fireEvent.click(at('technique-carousel'));
    expect(screen.queryByTestId('pick-0')).toBeNull();
    fireEvent.click(at('pick-confirm'));
    expect(document.querySelector<HTMLElement>('.ttt-quadrant[data-board="1"]')!.dataset['status']).toBe('wonX');
  });

  it('movimento reduzido: a faixa aparece parada e o objeto do chefe fica fora', async () => {
    document.documentElement.dataset['motion'] = 'reduce';
    view(engineAt({ 4: PAIR }, {}, 4));
    choose('gravity', 4);
    expect(at('power-banner').textContent).toBe('Queda');
    expect(document.querySelector<HTMLElement>('.fx-prop')!.hidden).toBe(true);
    await tick(1_200);
    expect([screen.queryByTestId('power-banner'), mark(4, 6)]).toEqual([null, 'X']);
  });

  it('todas as técnicas têm botão, nome e desenho', () => {
    view(engineAt({}, {}, 4));
    for (const id of TECHNIQUE_IDS) expect(at(`technique-${id}`).querySelector('.item-icon rect')).not.toBeNull();
  });
});

describe('SPEC-028: o chefe em cena', () => {
  const box = (x: number, y: number, w: number) => ({ x, y, w, h: w });
  const ordered = (frames: Keyframe[]) => {
    const offsets = frames.map((f) => f['offset'] as number);
    expect([offsets[0], offsets.at(-1), [...offsets].sort((a, b) => a - b)]).toEqual([0, 1, offsets]);
  };

  it('todo chefe tem número, corpo em cena e ataque próprios', () => {
    const s = stageOf(box(40, 40, 50), box(80, 200, 110), box(187, 300, 340), box(187, 406, 375), 1_900);
    for (const id of ENEMY_IDS) {
      expect([typeof SHOWS[id], CLAIMS[id].count > 0]).toEqual(['function', true]);
      ordered(STAR[id](s));
      ordered(starFrames({ home: box(40, 40, 50), from: box(80, 200, 110), ana: box(40, 600, 50), star: 110, ms: 1_300 }, claimOf(id, 'boss')));
    }
    expect(claimOf('agiota', 'minion').bit).toBe('ink');
  });

  it('ele pousa do lado oposto ao alvo e inteiro dentro da tela', () => {
    for (const x of [74, 187, 300]) {
      const { anchor, star, dir } = stageOf(box(40, 40, 50), box(x, 200, 110), box(187, 300, 340), box(187, 406, 375), 1_900);
      expect([anchor.x - star / 2 >= 0, anchor.x + star / 2 <= 375, anchor.y - star / 2 >= 0]).toEqual([true, true, true]);
      expect(Math.sign(x - anchor.x)).toBe(dir);
    }
  });

  it('fechar um quadrante vira ataque, e a vida só cai quando ele acerta', async () => {
    const { ai, heard } = view(engineAt({}, { 1: PAIR }, 4));
    fireEvent.click(cell(4, 1));
    await tick();
    ai.reply({ board: 1, cell: 2 });
    await tick(FOE_MS.think + FOE_MS.go + FOE_MS.show);
    const life = () => at('player-life').dataset['life'];
    expect([at('battle-fx').dataset['scene'], screen.queryByTestId('power-banner'), life(), screen.queryByTestId('player-loss')]).toEqual(['claim', null, '4', null]);
    await tick(SCENE_MS.claim.cast);
    expect([at('battle-fx').dataset['scene'], life(), at('player-loss').textContent]).toEqual([undefined, '3', '−1']);
    expect(heard.mock.calls.flat().filter((e) => e === 'hurt')).toHaveLength(1);
  });

  it('o roubo do Agiota e a mordida na vida são um ataque só', () => {
    const game = stateFromBoards({ x: Array(9).fill(0), o: [0, TOP, 0, 0, 0, 0, 0, 0, 0], activeBoard: 2, player: 1 });
    const fight: BattleState = { ...battleEngine.start(simpleLoadout([], 1), 1), game, events: [{ type: 'goldStolen', amount: 2 }, { type: 'playerHit', amount: 2, cause: 'quadrant' }] };
    const beats = beatsOf(fight, 'boss', game, false, { board: 1, cell: 2 });
    expect(beats.map((b) => `${b.scene!.id}:${b.phase}`)).toEqual(['greed:banner', 'greed:cast']);
    expect([beats[1]!.scene!.from, hurtAhead(beats, 0), hurtAhead(beats, 2)]).toEqual([1, 2, 0]);
    expect(beatsOf({ ...fight, events: fight.events.slice(1) }, 'boss', game, true)).toEqual([]);
  });
});
