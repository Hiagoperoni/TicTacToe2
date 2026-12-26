import { describe, expect, it } from 'vitest';
import type { MatchRecord } from '@ttt/shared/contracts';
import { applyMoves, createInitialState, stateKey } from '@ttt/shared/domain';
import { buildReplay, endingOf, parseReplayHash, toReplayHash } from '@ttt/shared/notation';
import { SEEDS, randomGame } from './support';

const META: MatchRecord['meta'] = { kind: 'vs-ai', date: '2026-11-30', timeControl: null, x: 'Você', o: 'IA' };

describe('replay (SPEC-009 I6)', () => {
  it('um quadro por lance, igual a aplicar o prefixo, com quadrante capturado', () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const game = randomGame(seed);
      const r = buildReplay({ startFen: null, moves: game.moves, ending: null, meta: META });
      expect(r.ok).toBe(true);
      if (!r.ok) continue;
      expect(r.value.frames).toHaveLength(game.moves.length + 1);
      for (const [k, frame] of r.value.frames.entries()) {
        expect(stateKey(frame.state)).toBe(stateKey(applyMoves(createInitialState(), game.moves.slice(0, k))));
        const prev = r.value.frames[k - 1];
        if (prev === undefined) continue;
        const gained = (frame.state.macroX | frame.state.macroO) & ~(prev.state.macroX | prev.state.macroO);
        expect(frame.capturedBoard).toBe(gained === 0 ? null : frame.move?.board);
        expect(frame.player).toBe(prev.state.player);
      }
      expect(r.value.ending).toEqual(endingOf(game.states.at(-1) ?? createInitialState()));
    }
  });

  it('servidor diz WIN/line num desempate: o término vem das regras', () => {
    const deadlockSeed = SEEDS.find((s) => endingOf(randomGame(s).states.at(-1) ?? createInitialState())?.termination === 'deadlock');
    expect(deadlockSeed).toBeDefined();
    const game = randomGame(deadlockSeed ?? 1);
    const final = game.states.at(-1) ?? createInitialState();
    const r = buildReplay({ startFen: null, moves: game.moves, ending: { winner: final.winner, termination: 'line' }, meta: META });
    expect(r.ok && r.value.ending).toEqual({ winner: final.winner, termination: 'deadlock' });
  });

  it('vencedor contraditório ou fim por regra numa partida em curso ⇒ RESULT_MISMATCH', () => {
    const game = randomGame(4);
    const final = game.states.at(-1) ?? createInitialState();
    const other = final.winner === 1 ? 2 : 1;
    const bad = buildReplay({ startFen: null, moves: game.moves, ending: { winner: other, termination: 'line' }, meta: META });
    expect(!bad.ok && bad.error.code).toBe('RESULT_MISMATCH');
    const open = buildReplay({ startFen: null, moves: game.moves.slice(0, 5), ending: { winner: 1, termination: 'line' }, meta: META });
    expect(!open.ok && open.error.code).toBe('RESULT_MISMATCH');
  });
});

describe('link de replay (SPEC-009 I10–I11, parte pura)', () => {
  it('ida e volta em 200 partidas (sem a meta) e alfabeto restrito', () => {
    for (const seed of SEEDS) {
      const game = randomGame(seed);
      const record: MatchRecord = { startFen: null, moves: game.moves, ending: endingOf(game.states.at(-1) ?? createInitialState()), meta: META };
      const hash = toReplayHash(record) ?? '';
      expect(hash).toMatch(/^[0-9.&=a-zXO]+$/);
      expect(hash.length).toBeLessThanOrEqual(7 + 2 + 162 + 6);
      const back = parseReplayHash(`#${hash}`);
      expect(back?.ok && { ...back.value, meta: META }).toEqual(record);
    }
  });

  it('fim externo vai no link; nenhum rótulo, data ou sala', () => {
    const game = randomGame(9, 10);
    const record: MatchRecord = { startFen: null, moves: game.moves, ending: { winner: 1, termination: 'resignation' }, meta: META };
    const hash = toReplayHash(record) ?? '';
    expect(hash).toMatch(/&end=Xr$/);
    expect(hash).not.toMatch(/Você|IA|2026/);
    const back = parseReplayHash(hash);
    expect(back?.ok && back.value).toMatchObject({ ending: { winner: 1, termination: 'resignation' }, meta: { kind: 'shared', x: 'X', o: 'O' } });
  });

  it('partida de FEN não gera link; hash sem replay ⇒ null; lixo ⇒ erro', () => {
    expect(toReplayHash({ startFen: 'qualquer', moves: [], ending: null, meta: META })).toBeNull();
    expect(parseReplayHash('#room=abc&tc=blitz')).toBeNull();
    for (const bad of ['#replay=2.44', '#replay=1.449', '#replay=1.99', '#replay=1.4444', '#replay=1.44&end=Xz', '#replay=1.44&end=Xl']) {
      const r = parseReplayHash(bad);
      expect(r?.ok).toBe(false);
    }
  });
});
