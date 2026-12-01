import { describe, expect, it } from 'vitest';
import { applyMove, createInitialState, legalMoves, isLegalMove, type GameState } from '../../src/domain';
import { search } from '../../src/ai/mcts';
import { SearchTree, findReusable } from '../../src/ai/tree';

const OPTS = { iterations: 600, timeBudgetMs: 0, seed: 3 } as const;

function afterAiAndReply(): { readonly tree: SearchTree; readonly next: GameState; readonly expected: number } {
  const start = applyMove(createInitialState(), { board: 4, cell: 4 });
  const first = search(start, OPTS);
  const afterAi = applyMove(start, first.move!);
  // Resposta mais visitada do adversário dentro da árvore da IA.
  let best = -1;
  for (let c = first.tree.firstChild[0]!; c !== -1; c = first.tree.nextSibling[c]!) {
    if (first.tree.states[c]!.moveCount === afterAi.moveCount && sameGrid(first.tree.states[c]!, afterAi)) best = c;
  }
  let reply = -1;
  for (let c = first.tree.firstChild[best]!; c !== -1; c = first.tree.nextSibling[c]!) {
    if (reply === -1 || first.tree.visits[c]! > first.tree.visits[reply]!) reply = c;
  }
  return { tree: first.tree, next: first.tree.states[reply]!, expected: first.tree.visits[reply]! };
}

const sameGrid = (a: GameState, b: GameState): boolean => a.x.every((v, i) => v === b.x[i]) && a.o.every((v, i) => v === b.o[i]);

describe('reaproveitamento da árvore entre turnos (SPEC-011 I4)', () => {
  it('acha a posição após lance da IA + resposta e herda as visitas dela', () => {
    const { tree, next, expected } = afterAiAndReply();
    expect(expected).toBeGreaterThan(0);
    const r = search(next, OPTS, tree);
    expect(r.reusedVisits).toBe(expected);
    expect(r.tree.visits[0]).toBe(expected + r.iterations);
    expect(isLegalMove(next, r.move!)).toBe(true);
  });

  it('não altera a árvore anterior e é determinístico com a mesma árvore e semente', () => {
    const { tree, next } = afterAiAndReply();
    const size = tree.size;
    const a = search(next, OPTS, tree);
    const b = search(next, OPTS, tree);
    expect(tree.size).toBe(size);
    expect(b.move).toEqual(a.move);
    expect(b.stats.map((s) => s.visits)).toEqual(a.stats.map((s) => s.visits));
  });

  it('posição fora da árvore (desfazer, partida nova, 3+ lances) ⇒ busca do zero, igual à sem árvore', () => {
    const { tree } = afterAiAndReply();
    const fresh = createInitialState();
    const withTree = search(fresh, OPTS, tree);
    const without = search(fresh, OPTS);
    expect(withTree.reusedVisits).toBe(0);
    expect(withTree.move).toEqual(without.move);
    expect(withTree.stats.map((s) => s.visits)).toEqual(without.stats.map((s) => s.visits));
    let far = tree.root;
    for (let i = 0; i < 3; i++) far = applyMove(far, legalMoves(far)[0]!);
    expect(findReusable(tree, far)).toBe(-1);
  });

  it('a mesma posição (pedido repetido) reaproveita a raiz inteira', () => {
    const start = createInitialState();
    const first = search(start, OPTS);
    expect(findReusable(first.tree, start)).toBe(0);
    expect(search(start, OPTS, first.tree).reusedVisits).toBe(first.tree.visits[0]);
  });

  it('copia preservando pais, ordem dos irmãos e somas; respeita o teto de nós herdados', () => {
    const first = search(createInitialState(), OPTS);
    const copy = first.tree.rerootAt(0, 10);
    expect(copy.size).toBe(first.tree.size);
    const order = (t: SearchTree): number[] => {
      const codes: number[] = [];
      for (let c = t.firstChild[0]!; c !== -1; c = t.nextSibling[c]!) codes.push(t.nodeMove[c]!);
      return codes;
    };
    expect(order(copy)).toEqual(order(first.tree));
    expect(copy.capacity).toBe(first.tree.size + 11);
    const capped = first.tree.rerootAt(0, 0, 50);
    expect(capped.size).toBe(50);
    for (let n = 1; n < capped.size; n++) expect(capped.parent[n]).toBeLessThan(n);
  });
});
