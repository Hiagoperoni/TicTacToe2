import { describe, expect, it } from 'vitest';
import { applyMoves, createInitialState, stateKey, type GameState } from '@ttt/shared/domain';
import { INITIAL_FEN, parseFen, toFen } from '@ttt/shared/notation';
import { SEEDS, randomGame } from './support';

function roundTrip(state: GameState): GameState {
  const parsed = parseFen(toFen(state));
  if (!parsed.ok) throw new Error(`${parsed.error.code}: ${parsed.error.detail} em ${toFen(state)}`);
  return parsed.value;
}

describe('UTTT-FEN v1 (SPEC-009 I2)', () => {
  it('posição inicial canônica', () => {
    expect(INITIAL_FEN).toBe('3/3/3|3/3/3|3/3/3|3/3/3|3/3/3|3/3/3|3/3/3|3/3/3|3/3/3 * X - 0');
    expect(toFen(createInitialState())).toBe(INITIAL_FEN);
  });

  it('exemplo legível: centro, resposta e alvo', () => {
    const s = applyMoves(createInitialState(), [
      { board: 4, cell: 4 },
      { board: 4, cell: 0 },
    ]);
    expect(toFen(s)).toBe('3/3/3|3/3/3|3/3/3|3/3/3|o2/1x1/3|3/3/3|3/3/3|3/3/3|3/3/3 A1 X - 2');
  });

  it('ida e volta sem perda em todo estado de 200 partidas aleatórias', () => {
    let terminal = 0;
    for (const seed of SEEDS) {
      for (const state of randomGame(seed).states) {
        const back = roundTrip(state);
        expect(stateKey(back)).toBe(stateKey(state));
        expect([back.moveCount, back.player, back.status, back.winner, back.activeBoard]).toEqual([
          state.moveCount,
          state.player,
          state.status,
          state.winner,
          state.activeBoard,
        ]);
      }
      terminal += 1;
    }
    expect(terminal).toBe(SEEDS.length);
  });

  it('quadrante resolvido ganha prefixo', () => {
    const final = randomGame(7).states.at(-1) as GameState;
    expect(toFen(final)).toMatch(/\[(X|O|N)\]/);
    expect(toFen(final).split(' ')[1]).toBe('*');
  });
});

describe('UTTT-FEN adulterada ⇒ erro tipado, nunca exceção (SPEC-009 I3)', () => {
  const two = toFen(applyMoves(createInitialState(), [{ board: 4, cell: 4 }, { board: 4, cell: 0 }]));
  const swap = (from: string, to: string) => two.replace(from, to);

  it.each([
    ['prefixo sem trinca', swap('o2/1x1/3', '[X]o2/1x1/3'), 'INCONSISTENT'],
    ['vez trocada', swap(' A1 X ', ' A1 O '), 'BAD_SIDE'],
    ['ply errado', swap(' - 2', ' - 3'), 'BAD_PLY'],
    ['pie desconhecido', swap(' - 2', ' PIE_AVAILABLE 2'), 'BAD_PIE'],
    ['linha com 4 casas', swap('o2/1x1/3', 'o3/1x1/3'), 'BAD_GRID'],
    ['dígitos consecutivos', swap('o2/1x1/3', 'o2/1x1/12'), 'BAD_GRID'],
    ['8 quadrantes', two.replace('3/3/3|', ''), 'BAD_GRID'],
    ['alvo inexistente', swap(' A1 ', ' D4 '), 'BAD_TARGET'],
    ['campos faltando', '3/3/3 * X', 'BAD_FORMAT'],
    ['X − O fora da paridade', swap('o2/1x1/3', 'x2/1x1/3').replace(' A1 X ', ' A1 O '), 'INCONSISTENT'],
    ['gigante', 'x'.repeat(5_000), 'TOO_LONG'],
  ])('%s', (_, text, code) => {
    const parsed = parseFen(text);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error.code).toBe(code);
  });

  it('alvo em quadrante fechado', () => {
    const mid = randomGame(3).states.find((s) => s.status === 'in_progress' && (s.macroX | s.macroO | s.macroTied) !== 0);
    expect(mid).toBeDefined();
    const fen = toFen(mid as GameState);
    const grid = fen.split(' ')[0] as string;
    const closed = grid.split('|').findIndex((q) => q.startsWith('['));
    expect(closed).toBeGreaterThanOrEqual(0);
    const name = `${'ABC'[closed % 3]}${Math.floor(closed / 3) + 1}`;
    const parts = fen.split(' ');
    parts[1] = name;
    const parsed = parseFen(parts.join(' '));
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error.code).toBe('BAD_TARGET');
  });

  it('não lança com entrada não-texto', () => {
    expect(parseFen(42 as unknown as string).ok).toBe(false);
  });
});
