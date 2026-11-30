import { describe, expect, it, vi } from 'vitest';
import type { GameSnapshot, MatchRecord, OnlineSnapshot } from '@ttt/shared/contracts';
import { applyMoves, createInitialState, legalMoves, type Move } from '@ttt/shared/domain';
import { parsePgn, parseReplayHash } from '@ttt/shared/notation';
import { dayOf, recordFromLocal, recordFromOnline } from '../../src/replay/match-record';
import { clearHash, readReplayLink } from '../../src/replay/replay-route';
import { copyPgn, replayUrl, shareReplay, type ShareEnv } from '../../src/replay/share-replay';

function firstMoves(n: number): Move[] {
  const moves: Move[] = [];
  let s = createInitialState();
  for (let i = 0; i < n; i++) {
    const m = legalMoves(s)[0] as Move;
    moves.push(m);
    s = applyMoves(s, [m]);
  }
  return moves;
}

const MOVES = firstMoves(6);
const STATE = applyMoves(createInitialState(), MOVES);
const RECORD: MatchRecord = {
  startFen: null,
  moves: MOVES,
  ending: { winner: 2, termination: 'resignation' },
  meta: { kind: 'online', date: '2026-11-30', timeControl: 'blitz', x: 'Você', o: 'Bot' },
};
const HREF = 'https://jogo.example/app/?x=1#room=abc';

describe('registro a partir das sessões (SPEC-009 A2)', () => {
  it('local: rótulos genéricos, só o dia, fim pelas regras', () => {
    const snap = { state: STATE, mode: 'vs-ai', difficulty: 'mestre', humanPlayer: 2, moves: MOVES } as unknown as GameSnapshot;
    expect(recordFromLocal(snap, '2026-11-30')).toEqual({
      startFen: null,
      moves: MOVES,
      ending: null,
      meta: { kind: 'vs-ai', date: '2026-11-30', timeControl: null, x: 'IA (Mestre)', o: 'Você' },
    });
    expect(recordFromLocal({ ...snap, mode: 'local-2p' }, 'd').meta).toMatchObject({ x: 'X', o: 'O' });
    expect(dayOf(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('online: fim do servidor; histórico incompleto ⇒ null (sem replay mentiroso)', () => {
    const snap = { state: STATE, moves: MOVES, myPlayer: 1, result: { winner: 2, reason: 'RESIGNATION' } } as unknown as OnlineSnapshot;
    expect(recordFromOnline(snap, 'blitz', 'bot', '2026-11-30')).toEqual(RECORD);
    expect(recordFromOnline({ ...snap, myPlayer: 2 }, 'blitz', 'human', 'd')?.meta).toMatchObject({ x: 'Oponente', o: 'Você' });
    expect(recordFromOnline({ ...snap, moves: MOVES.slice(1) }, 'blitz', 'bot', 'd')).toBeNull();
  });
});

describe('compartilhar replay (SPEC-009 I10–I11)', () => {
  it('URL troca o hash da página e reabre o mesmo registro (sem meta, sem PII)', () => {
    const url = replayUrl(RECORD, HREF) ?? '';
    expect(url.startsWith('https://jogo.example/app/?x=1#replay=1.')).toBe(true);
    expect(url).not.toMatch(/room=|Você|Bot|2026|blitz/);
    const back = parseReplayHash(new URL(url).hash);
    expect(back?.ok && back.value).toMatchObject({ moves: MOVES, ending: RECORD.ending });
  });

  it('Web Share quando existe; cancelado cai no copiar; sem nada ⇒ failed', async () => {
    const share = vi.fn(async () => undefined);
    const copy = vi.fn(async () => undefined);
    expect(await shareReplay(RECORD, { share, copy, href: HREF }, 'Replay')).toBe('shared');
    expect(share).toHaveBeenCalledWith({ url: replayUrl(RECORD, HREF), title: 'Replay' });
    const refuse = vi.fn(async () => Promise.reject(new Error('AbortError')));
    expect(await shareReplay(RECORD, { share: refuse, copy, href: HREF }, 'Replay')).toBe('copied');
    expect(copy).toHaveBeenLastCalledWith(replayUrl(RECORD, HREF));
    const env: ShareEnv = { href: HREF };
    expect(await shareReplay(RECORD, env, 'Replay')).toBe('failed');
    expect(await shareReplay({ ...RECORD, startFen: 'x' }, { copy, href: HREF }, 'Replay')).toBe('failed');
  });

  it('PGN copiado é válido e só tem rótulos genéricos e o dia', async () => {
    let text = '';
    expect(await copyPgn(RECORD, { copy: async (t) => void (text = t), href: HREF })).toBe('copied');
    expect(text).toContain('[Date "2026.11.30"]');
    expect(text).toContain('[X "Você"]');
    const parsed = parsePgn(text);
    expect(parsed.ok && parsed.value).toEqual(RECORD);
    expect(await copyPgn(RECORD, { copy: async () => Promise.reject(new Error('negado')), href: HREF })).toBe('failed');
  });
});

describe('rota do link (SPEC-009 I10)', () => {
  it('lê replay válido, inválido e ignora outros hashes', () => {
    const hash = new URL(replayUrl(RECORD, HREF) ?? '').hash;
    expect(readReplayLink(hash)).toMatchObject({ kind: 'ok', record: { moves: MOVES } });
    expect(readReplayLink('#replay=1.4444')).toEqual({ kind: 'invalid' });
    expect(readReplayLink('#room=abc&tc=blitz')).toEqual({ kind: 'none' });
    expect(readReplayLink('')).toEqual({ kind: 'none' });
  });

  it('limpa o hash sem recarregar', () => {
    const replaceState = vi.fn();
    clearHash({ history: { replaceState } as unknown as History, location: { pathname: '/app/', search: '?x=1' } as Location });
    expect(replaceState).toHaveBeenCalledWith(null, '', '/app/?x=1');
  });
});
