import { describe, expect, it } from 'vitest';
import type { MatchRecord } from '@ttt/shared/contracts';
import { applyMoves, createInitialState } from '@ttt/shared/domain';
import { endingOf, parsePgn, toDan, toFen, toPgn } from '@ttt/shared/notation';
import { SEEDS, randomGame } from './support';

const META: MatchRecord['meta'] = { kind: 'online', date: '2026-11-30', timeControl: 'blitz', x: 'Você', o: 'Bot' };

function recordOf(seed: number, cut?: number): MatchRecord {
  const game = randomGame(seed, cut);
  return { startFen: null, moves: game.moves, ending: endingOf(game.states.at(-1) ?? createInitialState()), meta: META };
}

function parsed(text: string): MatchRecord {
  const r = parsePgn(text);
  if (!r.ok) throw new Error(`${r.error.code}: ${r.error.detail}\n${text}`);
  return r.value;
}

const errorCode = (text: string) => {
  const r = parsePgn(text);
  return r.ok ? 'ok' : r.error.code;
};

describe('PGN-UTTT: ida e volta (SPEC-009 I4)', () => {
  it('200 partidas completas', () => {
    for (const seed of SEEDS) {
      const record = recordOf(seed);
      expect(parsed(toPgn(record))).toEqual(record);
    }
  });

  it('inacabada (*), por tempo, desistência e W.O., e meta variada', () => {
    const open = recordOf(11, 9);
    expect(open.ending).toBeNull();
    expect(parsed(toPgn(open))).toEqual(open);
    for (const termination of ['time', 'resignation', 'abandon'] as const) {
      const r: MatchRecord = { ...open, ending: { winner: 2, termination } };
      expect(parsed(toPgn(r))).toEqual(r);
    }
    const local: MatchRecord = { ...open, meta: { kind: 'vs-ai', date: null, timeControl: null, x: 'IA "Mestre"\\', o: 'Você' } };
    expect(parsed(toPgn(local))).toEqual(local);
  });

  it('partindo de uma FEN com O na vez: numeração "n..." e cabeçalho FEN', () => {
    const game = randomGame(5, 12);
    const start = applyMoves(createInitialState(), game.moves.slice(0, 7));
    const r: MatchRecord = { startFen: toFen(start), moves: game.moves.slice(7), ending: null, meta: META };
    const text = toPgn(r);
    expect(text).toContain(`[FEN "${toFen(start)}"]`);
    expect(text).toMatch(/\n4\.\.\. [A-C][1-3]\.[a-c][1-3] 5\./);
    expect(parsed(text)).toEqual(r);
  });

  it('formato legível: cabeçalhos, lances numerados em DAN e resultado', () => {
    const r = recordOf(1);
    const text = toPgn(r);
    expect(text).toMatch(/^\[Event "Partida online"\]\n\[Site "Ultimate Tic-Tac-Toe"\]\n\[Date "2026\.11\.30"\]/);
    expect(text).toContain('[TimeControl "120+2"]');
    expect(text).toContain(`1. ${toDan(r.moves[0] ?? { board: 0, cell: 0 })}`);
    expect(text.split('\n').every((l) => l.length <= 80)).toBe(true);
  });
});

describe('PGN-UTTT: leitura tolerante e validação (SPEC-009 I5)', () => {
  const game = randomGame(21);
  const winner = game.states.at(-1)?.winner;
  const result = winner === 1 ? '1-0' : '0-1';

  it('estilo da base 01 §8.2: White/Black, comentário e FREE_MOVE(...)', () => {
    const moves = game.moves.map((m, i) => {
      const before = game.states[i];
      const dan = toDan(m);
      return before?.activeBoard === null && i > 0 ? `FREE_MOVE(${dan})` : dan;
    });
    const body = moves.map((d, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${d}` : d)).join(' ');
    const text = `[Event "Campeonato"]\n[White "Alpha"]\n[Black "Beta"]\n[Result "${result}"]\n\n{abertura} ${body} ${result}\n`;
    const r = parsed(text);
    expect(r.moves).toEqual(game.moves);
    expect(r.meta).toMatchObject({ x: 'Alpha', o: 'Beta', kind: 'local-2p', date: null });
    expect(r.ending?.winner).toBe(winner);
  });

  it('SWAP ⇒ PIE_UNSUPPORTED; lance ilegal ⇒ ILLEGAL_MOVE com o número', () => {
    expect(errorCode('1. B2.b2 SWAP *')).toBe('PIE_UNSUPPORTED');
    const r = parsePgn('1. B2.b2 B2.b2 *');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatchObject({ code: 'ILLEGAL_MOVE', detail: expect.stringContaining('lance 2') });
  });

  it('resultado contraditório e lances depois do fim', () => {
    const body = game.moves.map(toDan).join(' ');
    const wrong = winner === 1 ? '0-1' : '1-0';
    expect(errorCode(`[Result "${wrong}"]\n\n${body} ${wrong}`)).toBe('RESULT_MISMATCH');
    expect(errorCode(`[Result "${result}"]\n\n${body} ${wrong}`)).toBe('RESULT_MISMATCH');
    // "*" numa posição terminal não contradiz: o fim é completado pelas regras.
    expect(parsed(`${body} *`).ending?.winner).toBe(winner);
    expect(errorCode(`${body} B2.b2 *`)).toBe('ILLEGAL_MOVE');
    expect(errorCode('[Result "1-0"]\n[Termination "line"]\n\n1. B2.b2 1-0')).toBe('RESULT_MISMATCH');
    expect(errorCode('[Result "1/2-1/2"]\n[Termination "resignation"]\n\n1. B2.b2 1/2-1/2')).toBe('RESULT_MISMATCH');
  });

  it('lixo e abuso de tamanho', () => {
    expect(errorCode('1. Z9.z9 *')).toBe('BAD_FORMAT');
    expect(errorCode('1. B2.b2 * B2.a1')).toBe('BAD_FORMAT');
    expect(errorCode('[Termination "forfeit"]\n\n*')).toBe('BAD_FORMAT');
    expect(errorCode('x'.repeat(10_000))).toBe('TOO_LONG');
    expect(errorCode('[FEN "lixo"]\n\n*')).toBe('BAD_FORMAT');
  });
});
