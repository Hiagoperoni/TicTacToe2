// @vitest-environment jsdom
/** Terceira rodada de qualidade (SPEC-036 §6): o que não pode se perder nem travar. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { createInitialState, stateFromBoards } from '@ttt/shared/domain';
import { battleEngine } from '@ttt/shared/battle';
import { useFreshTap } from '../../src/a11y/use-fresh-tap';
import { useLeave } from '../../src/app/use-leave';
import { forecastOf } from '../../src/battle/Forecast';
import { shownPlan, strikeWarning } from '../../src/battle/warning';
import { translate as t } from '../../src/i18n/store';
import { hasInvite, parseInvite } from '../../src/net/room-link';
import { safeStorage } from '../../src/platform/safe-storage';
import { localDay } from '../../src/puzzles/progress';
import { dailyText, shareDaily } from '../../src/puzzles/share-daily';
import { ResultModal } from '../../src/screens/ResultModal';
import { endingTold, markEndingTold } from '../../src/story/story-storage';
import { LOADOUT, PAIR, engineAt } from '../battle/kit';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('armazenamento', () => {
  it('cheio ou bloqueado, segue em memória', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('cheio', 'QuotaExceededError'); });
    const store = safeStorage('localStorage');
    store.setItem('a', '1');
    expect(store.getItem('a')).toBe('1');
    store.removeItem('a');
    expect(store.getItem('a')).toBeNull();
  });
});

describe('desafio do dia', () => {
  it('vira à meia-noite de quem joga', () => expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05'));
  it('o convite não entrega a solução; sem partilha, copia', async () => {
    const text = dailyText(t, '2026-01-05', 'solved', 3);
    expect(text).toMatch(/Desafio do dia · 2026-01-05 · Resolvido!/);
    const copy = vi.fn(async () => undefined);
    expect(await shareDaily({ copy, href: 'https://x.test/#a' }, text)).toBe('copied');
    expect(copy).toHaveBeenCalledWith(`${text}\nhttps://x.test/`);
    expect(await shareDaily({ href: '' }, text)).toBe('failed');
  });
});

describe('convite', () => {
  it('estragado é reconhecido como convite, e não ignorado', () => {
    expect([hasInvite('#room=abc'), parseInvite('#room=abc'), hasInvite('#replay=2.a.')]).toEqual([true, null, false]);
  });
});

describe('sair da partida', () => {
  it('a pergunta some quando a partida acaba', () => {
    const { result, rerender } = renderHook(({ live }) => useLeave(live), { initialProps: { live: true } });
    act(() => result.current.ask(() => undefined));
    expect(result.current.asking).toBe(true);
    rerender({ live: false });
    rerender({ live: true });
    expect(result.current.asking).toBe(false);
  });
});

describe('toque duplo', () => {
  function Panel({ id, onTap }: { readonly id: string; readonly onTap: () => void }) {
    const fresh = useFreshTap(id);
    return <button type="button" onClick={(e) => (fresh(e) ? undefined : onTap())}>x</button>;
  }
  it('o segundo toque não aciona o botão que acabou de aparecer; o teclado aciona', () => {
    const onTap = vi.fn();
    const { rerender } = render(<Panel id="a" onTap={onTap} />);
    fireEvent.click(screen.getByText('x'), { detail: 1 });
    rerender(<Panel id="b" onTap={onTap} />);
    fireEvent.click(screen.getByText('x'), { detail: 2 });
    expect(onTap).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('x'), { detail: 0 });
    expect(onTap).toHaveBeenCalledTimes(2);
  });
});

describe('resultado no desempate', () => {
  it('não diz que houve três em linha', () => {
    // X com 0, 1, 5, 6; O com 2, 3, 4; 7 e 8 empatados: ninguém alinhou.
    const [line, tiedX, tiedO] = [0b111, 0b110001101, 0b001110010];
    const x = [line, line, 0, 0, 0, line, line, tiedX, tiedX];
    const o = [0, 0, line, line, line, 0, 0, tiedO, tiedO];
    const state = stateFromBoards({ x, o, activeBoard: null, player: 2 });
    expect(state.status).toBe('wonX');
    const none = () => undefined;
    render(<ResultModal snapshot={{ state, mode: 'vs-ai', humanPlayer: 1, difficulty: 'mestre' }} stats={{ wins: 0, losses: 0, draws: 0, currentStreak: 0, bestStreak: 0 } as never} onRematch={none} onMenu={none} onInspect={none} onReplay={none} />);
    expect(screen.getByTestId('result-reason').textContent).toBe(t('result.tiebreak'));
    expect(createInitialState().status).toBe('in_progress');
  });
});

describe('final da história', () => {
  it('fica guardado por história', () => {
    expect(endingTold(7)).toBe(false);
    markEndingTold(7);
    expect([endingTold(7), endingTold(8)]).toEqual([true, false]);
  });
});

describe('luta honesta', () => {
  it('a previsão avisa quando o chefe vai se segurar', () => {
    const base = engineAt({ 4: PAIR }, {}, 4);
    const start = base.start(LOADOUT, 1);
    const at = { ...start, bossLife: 40, config: { ...start.config, bossLife: 60, secondPage: true } };
    const move = { board: 4, cell: 2 };
    const { hits, held, lethal } = forecastOf(battleEngine, at, move);
    expect([hits[0]!.damage, held, lethal]).toEqual([30, 25, false]);
  });
  it('a panela só mostra o alvo depois de travado', () => {
    const start = battleEngine.start(LOADOUT, 1);
    const phases = start.config.phases.map((p) => ({ ...p, strike: 'bomb' as const, strikeEvery: 5 }));
    const at = { ...start, strikeIn: 4, config: { ...start.config, phases } };
    const plan = { id: 'bomb', board: 3 } as const;
    expect([shownPlan(at, plan), strikeWarning(t, at, null).where]).toEqual([null, t('battle.choosing')]);
    expect(shownPlan({ ...at, strikeIn: 2, envelope: 3 }, plan)).toBe(plan);
  });
});
