import { describe, expect, it } from 'vitest';
import { applyMove, createInitialState, legalMoves, stateFromBoards, stateKey, type GameState } from '../../src/domain';
import { hashAfter, hashOf, sameHash } from '../../src/domain/zobrist';
import { createRng } from '../../src/ai/rng';

const key = (h: { hi: number; lo: number }): string => `${h.hi}:${h.lo}`;

function randomGames(count: number, seed: number, visit: (prev: GameState, next: GameState, h: ReturnType<typeof hashOf>) => void): void {
  const rng = createRng(seed);
  for (let g = 0; g < count; g++) {
    let state = createInitialState();
    let hash = hashOf(state);
    while (state.status === 'in_progress') {
      const moves = legalMoves(state);
      const move = moves[rng.nextInt(moves.length)]!;
      const next = applyMove(state, move);
      hash = hashAfter(hash, state, move, next);
      visit(state, next, hash);
      state = next;
    }
  }
}

describe('hash de Zobrist (SPEC-011 I1)', () => {
  it('incremental = completo em todo lance de 300 partidas (incl. quadrante ganho, empatado, jogada livre e fim)', () => {
    let plies = 0;
    randomGames(300, 11, (_prev, next, h) => {
      expect(key(h)).toBe(key(hashOf(next)));
      plies++;
    });
    expect(plies).toBeGreaterThan(10_000);
  });

  it('mesma posição por ordens diferentes ⇒ mesmo hash (transposição)', () => {
    const groups = new Map<string, Set<string>>();
    const start = createInitialState();
    for (const a of legalMoves(start)) {
      const s1 = applyMove(start, a);
      for (const b of legalMoves(s1)) {
        const s2 = applyMove(s1, b);
        for (const c of legalMoves(s2)) {
          const s3 = applyMove(s2, c);
          const set = groups.get(stateKey(s3)) ?? new Set<string>();
          set.add(key(hashOf(s3)));
          groups.set(stateKey(s3), set);
        }
      }
    }
    expect([...groups.values()].every((hashes) => hashes.size === 1)).toBe(true);
    expect(groups.size).toBeLessThan(81 * 9 * 9); // houve transposições de fato
  });

  it('posições diferentes ⇒ hashes diferentes (sem colisão em ~25 mil posições)', () => {
    const byHash = new Map<string, string>();
    randomGames(400, 23, (_prev, next, h) => {
      const k = stateKey(next);
      const seen = byHash.get(key(h));
      if (seen !== undefined) expect(seen).toBe(k);
      byHash.set(key(h), k);
    });
    expect(byHash.size).toBeGreaterThan(20_000);
  });

  it('lado da vez e quadrante-alvo fazem parte da posição', () => {
    const base = { x: [1, 0, 0, 0, 0, 0, 0, 0, 0], o: [0, 2, 0, 0, 0, 0, 0, 0, 0] };
    const free = hashOf(stateFromBoards({ ...base, player: 1, activeBoard: null }));
    expect(sameHash(free, hashOf(stateFromBoards({ ...base, player: 2, activeBoard: null })))).toBe(false);
    expect(sameHash(free, hashOf(stateFromBoards({ ...base, player: 1, activeBoard: 4 })))).toBe(false);
    expect(sameHash(free, hashOf(stateFromBoards({ ...base, player: 1, activeBoard: null })))).toBe(true);
  });

  it('chaves estáveis entre versões (mudar a semente quebra este teste de propósito)', () => {
    const after = applyMove(createInitialState(), { board: 4, cell: 4 });
    expect(key(hashOf(after))).toMatchInlineSnapshot(`"52978534:1425773306"`);
  });
});
