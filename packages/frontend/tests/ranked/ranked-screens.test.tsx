// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TIER_IDS, type RankedOutcome, type RankedPort, type RankedProfile, type RuleSet } from '@ttt/shared/contracts';
import { NEW_PROFILE, TIER_FLOOR, gamesOf, rankOf, settle } from '@ttt/shared/ranked';
import { App } from '../../src/App';
import { FakeAi } from '../../src/mocks/fake-ai';
import { TIER_ART } from '../../src/ranked/badges';
import { RankBadge } from '../../src/ranked/RankBadge';
import { RANK_MS, RankChange } from '../../src/ranked/RankChange';
import { RankedScreen } from '../../src/ranked/RankedScreen';
import { RANKED_KEYS, deviceRanked, today } from '../../src/ranked/ranked-storage';
import { useRankedApp } from '../../src/ranked/use-ranked-app';
import { useRanked } from '../../src/ranked/use-ranked';

beforeEach(() => localStorage.clear());
afterEach(() => (cleanup(), vi.useRealTimers()));
const text = (id: string) => screen.getByTestId(id).textContent;
const click = (id: string) => fireEvent.click(screen.getByTestId(id));

const at = (points: number, over: Partial<RankedProfile> = {}): RankedProfile => ({ ...NEW_PROFILE, points, deviation: 60, wins: 24, losses: 20, draws: 2, rank: rankOf(points), best: rankOf(points), lastDay: today(), ...over });
const settled = (before: RankedProfile, outcome: RankedOutcome) => settle(before, { points: before.points, deviation: 60 }, outcome, today());
const page = (profile: RankedProfile, onPlay: (() => void) | null = null) => render(<RankedScreen profiles={{ classic: profile, powers: NEW_PROFILE }} rules="classic" onRules={vi.fn()} onPlay={onPlay} onBack={vi.fn()} />);

describe('SPEC-034 §3: os elos', () => {
  it('cada elo tem um desenho diferente, e a silhueta também', () => {
    const shape = (id: (typeof TIER_IDS)[number]) => TIER_ART[id].poses.item!.join('').replace(/[^.]/g, '#');
    expect(new Set(TIER_IDS.map(shape)).size).toBe(TIER_IDS.length);
  });

  it('diz elo e divisão em texto, e risca a divisão', () => {
    const { container } = render(<RankBadge rank={rankOf(1_500)} />);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Ouro III');
    expect(container.querySelectorAll('.rank-badge__marks i')).toHaveLength(3);
  });
});

describe('SPEC-034 §4: página', () => {
  it('sem elo: mostra a classificação e esconde os pontos', () => {
    page(NEW_PROFILE);
    expect(text('ranked-name')).toBe('Sem elo');
    expect(text('ranked-next')).toBe('Classificação: 0 de 5 partidas');
    expect(screen.queryByTestId('ranked-points')).toBeNull();
    expect(text('ranked-closed')).toContain('Em breve');
  });

  it('com elo: pontos, quanto falta, onde cai, quanto vale e a linha certa na escada', () => {
    page(at(1_520));
    expect([text('ranked-name'), text('ranked-points'), text('ranked-next'), text('ranked-drop')]).toEqual(['Ouro III', '1520 pontos', 'Faltam 30 para Ouro II', 'Você só desce abaixo de 1475 pontos']);
    expect(text('ranked-stakes')).toMatch(/^\+\d+ \/ −\d+$/);
    const here = Array.from(screen.getByTestId('ranked-ladder').querySelectorAll<HTMLElement>('[aria-current]'));
    expect(here.map((e) => e.dataset.tier)).toEqual(['gold']);
    expect(screen.getByTestId('ranked-ladder').textContent).toContain(`${TIER_FLOOR.gold} a ${TIER_FLOOR.platinum - 1}`);
  });

  it('protegido mostra a proteção; no topo não há próxima linha', () => {
    page(at(2_000, { shield: 2 }));
    expect(text('ranked-shield')).toContain('2');
    expect(text('ranked-next')).toBe('Você está no elo mais alto');
  });

  it('sem proteção e abaixo da linha: avisa que a próxima derrota derruba', () => {
    page(at(1_460, { rank: rankOf(1_500), shield: 0 }));
    expect(text('ranked-risk')).toContain('próxima derrota');
    expect(screen.queryByTestId('ranked-drop')).toBeNull();
  });

  it('na classificação, as últimas partidas não entregam os pontos', () => {
    page(settled(NEW_PROFILE, 'loss').after);
    expect(text('ranked-recent')).toBe('Derrota');
  });

  it('o botão só joga quando há onde jogar', () => {
    const onPlay = vi.fn();
    page(at(1_520), onPlay);
    click('ranked-play');
    expect(onPlay).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('ranked-closed')).toBeNull();
  });
});

describe('SPEC-034 §5: a cena dos pontos', () => {
  const CASES: readonly (readonly [string, RankedProfile, RankedOutcome, string])[] = [
    ['sobe de elo', at(1_645), 'win', 'Você subiu de elo!'],
    ['sobe de divisão', at(1_545), 'win', 'Você subiu de divisão!'],
    ['desce de elo', at(1_480, { rank: rankOf(1_500) }), 'loss', 'Você desceu de elo'],
    ['desce de divisão', at(1_530, { rank: rankOf(1_550) }), 'loss', 'Você desceu de divisão'],
    ['proteção segura', at(1_470, { rank: rankOf(1_500), shield: 3 }), 'loss', 'Elo protegido'],
    ['classifica', at(1_620, { deviation: 150, wins: 3, losses: 1, draws: 0, rank: null, best: null }), 'win', 'Seu elo saiu!'],
    ['fica', at(1_510), 'win', 'Vitória'],
  ];
  it.each(CASES)('%s', (_, before, outcome, title) => {
    vi.useFakeTimers();
    const change = settled(before, outcome);
    render(<RankChange change={change} onClose={vi.fn()} />);
    expect(screen.getByTestId('rank-change').textContent).toContain(outcome === 'win' ? 'Vitória' : 'Derrota');
    act(() => void vi.advanceTimersByTime(RANK_MS.count + 250));
    act(() => void vi.advanceTimersByTime(RANK_MS.swap + 50));
    expect(screen.getByRole('heading').textContent).toBe(title);
    expect(Number(screen.getByTestId('rank-badge').dataset.rank)).toBe(change.after.rank);
  });

  it('tocar pula para o fim', () => {
    render(<RankChange change={settled(at(1_645), 'win')} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('heading'));
    expect(text('rank-change-name')).toBe('Platina III');
  });
});

describe('SPEC-034 §2.4: guardar e contar', () => {
  const memory = (): RankedPort & { readonly saved: RankedProfile[] } => {
    const all: Record<RuleSet, RankedProfile> = { classic: NEW_PROFILE, powers: NEW_PROFILE };
    const saved: RankedProfile[] = [];
    return { saved, load: (r) => all[r], save: (r, p) => void (saved.push(p), (all[r] = p)) };
  };

  it('cada partida mexe nos pontos uma vez só, e só se valia', () => {
    const port = memory();
    const { result } = renderHook(() => useRanked(port));
    act(() => result.current.settle('win'));
    expect(port.saved).toHaveLength(0);
    act(() => result.current.begin());
    act(() => result.current.settle('win'));
    act(() => result.current.settle('win'));
    expect(port.saved).toHaveLength(1);
    act(() => result.current.rearm());
    act(() => result.current.settle('loss'));
    expect(port.saved).toHaveLength(2);
    act(() => result.current.cancel());
    act(() => result.current.rearm());
    act(() => result.current.settle('win'));
    expect(port.saved).toHaveLength(2);
    expect(port.load('powers')).toEqual(NEW_PROFILE);
  });

  it('convite e casual não valem pontos; largar a ranqueada no meio conta como derrota', () => {
    let phase = 'idle';
    let tell = () => undefined as void;
    const go = (next: string) => act(() => ((phase = next), tell()));
    const flow = { getState: () => ({ phase }), subscribe: (f: () => void) => ((tell = f), () => undefined) } as unknown as Parameters<typeof useRankedApp>[0]['flow'];
    const { result } = renderHook(() => useRankedApp({ flow, startOnline: vi.fn(), onFeedback: vi.fn() }));
    const games = () => gamesOf(deviceRanked.load('classic'));
    act(() => result.current.route.begin());
    ['searching', 'playing', 'playing'].forEach(go);
    act(() => result.current.onFeedback('win'));
    expect([games(), result.current.badge === null]).toEqual([1, false]);
    ['searching', 'playing'].forEach(go); // jogar de novo
    go('idle'); // voltar do aparelho, no meio
    expect([games(), deviceRanked.load('classic').losses, result.current.badge]).toEqual([2, 1, null]);
    ['searching', 'playing'].forEach(go); // casual
    act(() => result.current.onFeedback('win'));
    go('idle');
    act(() => result.current.route.begin());
    ['searching', 'idle'].forEach(go); // desistiu da fila
    go('playing'); // convite
    act(() => result.current.onFeedback('loss'));
    ['searching', 'playing'].forEach(go);
    act(() => result.current.onFeedback('loss'));
    expect(games()).toBe(2);
  });

  it('o teto do bot só vale quando é ele do outro lado, e a cena explica', () => {
    let state: object = { phase: 'idle' };
    let tell = () => undefined as void;
    const go = (next: object) => act(() => ((state = next), tell()));
    const flow = { getState: () => state, subscribe: (f: () => void) => ((tell = f), () => undefined) } as unknown as Parameters<typeof useRankedApp>[0]['flow'];
    const top = at(1_649);
    const { result } = renderHook(() => useRankedApp({ flow, startOnline: vi.fn(), onFeedback: vi.fn() }));
    const win = (opponent: 'bot' | 'human') => {
      deviceRanked.save('classic', top);
      act(() => result.current.route.begin());
      go({ phase: 'searching' });
      go({ phase: 'playing', opponent });
      act(() => result.current.onFeedback('win'));
      return result.current.route.change!;
    };
    const change = win('bot');
    expect([change.capped, change.delta]).toEqual([true, 0]);
    render(<RankChange change={change} onClose={vi.fn()} />);
    expect(screen.getByTestId('rank-change-detail').textContent).toBe('Contra o Bot, os pontos só sobem até o elo Ouro. Dali em diante, só contra pessoas.');
    expect([win('human').capped, result.current.route.change!.delta > 0]).toEqual([false, true]);
  });

  it('dado estragado no aparelho volta ao começo, sem quebrar', () => {
    for (const bad of ['{', '{"points":"x"}', 'null', '[]']) {
      localStorage.setItem(RANKED_KEYS.classic, bad);
      expect(deviceRanked.load('classic')).toEqual(NEW_PROFILE);
    }
    deviceRanked.save('classic', at(1_520));
    expect(deviceRanked.load('classic')).toEqual(at(1_520));
  });

  it('no jogo: o elo gravado aparece no online e na página, e o voltar fecha', () => {
    deviceRanked.save('classic', at(1_700));
    render(<App ai={new FakeAi()} />);
    click('open-online');
    expect(text('open-ranked')).toContain('Platina II');
    click('open-ranked');
    expect(text('ranked-name')).toBe('Platina II');
    click('ranked-powers');
    expect(text('ranked-name')).toBe('Sem elo');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('ranked-screen')).toBeNull();
  });
});
