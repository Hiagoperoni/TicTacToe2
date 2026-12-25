/**
 * Árvore do MCTS em arena (ADR-003) e reaproveitamento entre turnos (SPEC-011 ·
 * ADR-013): depois do lance da IA e da resposta do adversário, a sub-árvore da
 * posição nova já tem visitas — em vez de jogá-las fora, ela vira a raiz da busca
 * seguinte. A posição é localizada pelo hash de Zobrist (não pela lista de
 * lances), então funciona igual para resposta humana, desfazer ou partida nova.
 *
 * `rewards[n]` é a soma dos resultados na perspectiva de quem joga no nó `n`
 * (não da raiz), por isso continua válido depois de trocar a raiz.
 */

import { decodeMove, type GameState } from '../domain';
import { hashAfter, hashOf, sameHash, type ZobristHash } from '../domain/zobrist';

export const TREE_LIMITS = {
  /** Profundidade máxima procurada: lance da IA + resposta do adversário. */
  reuseDepth: 2,
  /** Teto de nós herdados (memória do worker): sub-árvores maiores são podadas por visitas. */
  maxReusedNodes: 200_000,
} as const;

export class SearchTree {
  size = 0;
  visits: Int32Array;
  rewards: Float64Array;
  parent: Int32Array;
  firstChild: Int32Array;
  nextSibling: Int32Array;
  nodeMove: Int32Array;
  states: GameState[];

  constructor(root: GameState, capacity: number) {
    const cap = Math.max(1, capacity);
    this.visits = new Int32Array(cap);
    this.rewards = new Float64Array(cap);
    this.parent = new Int32Array(cap).fill(-1);
    this.firstChild = new Int32Array(cap).fill(-1);
    this.nextSibling = new Int32Array(cap).fill(-1);
    this.nodeMove = new Int32Array(cap).fill(-1);
    this.states = new Array<GameState>(cap);
    this.states[0] = root;
    this.size = 1;
  }

  get capacity(): number {
    return this.visits.length;
  }

  get root(): GameState {
    return this.states[0] as GameState;
  }

  /** Cria o filho `code` de `node`; a arena deve ter espaço (ver `withRoom`). */
  addChild(node: number, code: number, state: GameState): number {
    const child = this.size++;
    this.states[child] = state;
    this.parent[child] = node;
    this.nodeMove[child] = code;
    this.nextSibling[child] = this.firstChild[node] as number;
    this.firstChild[node] = child;
    return child;
  }

  /**
   * Copia a sub-árvore de `node` para uma arena nova com espaço para mais `extra`
   * nós. Busca em largura: pai antes dos filhos, ordem dos irmãos preservada
   * (determinismo). Sem lugar para tudo, ficam os nós alcançados primeiro.
   */
  rerootAt(node: number, extra: number, maxNodes: number = TREE_LIMITS.maxReusedNodes): SearchTree {
    const out = new SearchTree(this.states[node] as GameState, Math.min(this.size, maxNodes) + extra + 1);
    const from = [node];
    const to = [0];
    out.visits[0] = this.visits[node] as number;
    out.rewards[0] = this.rewards[node] as number;
    for (let head = 0; head < from.length; head++) {
      const src = from[head] as number;
      const dst = to[head] as number;
      // Coleta os filhos na ordem da lista e os insere invertidos: a lista do
      // destino termina na mesma ordem da origem.
      const kids: number[] = [];
      for (let c = this.firstChild[src] as number; c !== -1; c = this.nextSibling[c] as number) kids.push(c);
      for (let i = kids.length - 1; i >= 0; i--) {
        if (out.size >= maxNodes) break;
        const c = kids[i] as number;
        const copy = out.addChild(dst, this.nodeMove[c] as number, this.states[c] as GameState);
        out.visits[copy] = this.visits[c] as number;
        out.rewards[copy] = this.rewards[c] as number;
        from.push(c);
        to.push(copy);
      }
    }
    return out;
  }
}

const samePosition = (a: GameState, b: GameState): boolean => {
  if (a.player !== b.player || a.activeBoard !== b.activeBoard || a.moveCount !== b.moveCount || (a.sealed ?? 0) !== (b.sealed ?? 0)) return false;
  for (let i = 0; i < 9; i++) if (a.x[i] !== b.x[i] || a.o[i] !== b.o[i]) return false;
  return true;
};

/**
 * Nó da árvore anterior que representa `state` (até `TREE_LIMITS.reuseDepth`
 * lances abaixo da raiz), ou -1. Desce com o hash incremental (O(1) por nó) e
 * confirma pela grade exata: uma colisão de hash nunca troca a posição.
 */
export function findReusable(tree: SearchTree, state: GameState, depth: number = TREE_LIMITS.reuseDepth): number {
  const distance = state.moveCount - tree.root.moveCount;
  if (distance < 0 || distance > depth) return -1;
  const target = hashOf(state);
  let level: Array<{ readonly node: number; readonly hash: ZobristHash }> = [{ node: 0, hash: hashOf(tree.root) }];
  for (let d = 0; d < distance; d++) {
    const next: Array<{ readonly node: number; readonly hash: ZobristHash }> = [];
    for (const { node, hash } of level) {
      const s = tree.states[node] as GameState;
      for (let c = tree.firstChild[node] as number; c !== -1; c = tree.nextSibling[c] as number) {
        next.push({ node: c, hash: hashAfter(hash, s, decodeMove(tree.nodeMove[c] as number), tree.states[c] as GameState) });
      }
    }
    level = next;
  }
  const found = level.find(({ node, hash }) => sameHash(hash, target) && samePosition(tree.states[node] as GameState, state));
  return found === undefined ? -1 : found.node;
}
