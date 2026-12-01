/**
 * Tabela de transposição (SPEC-011 · ADR-013): endereçamento direto pelos bits
 * baixos do hash de Zobrist, verificação pelas duas metades e substituição sempre
 * (a entrada mais recente vence). TypedArrays pré-alocados: zero objetos por
 * entrada, memória fixa e previsível (`bytesFor`).
 *
 * Cada entrada guarda dois inteiros pequenos (`a`, `b`, 0..255) cujo significado é
 * de quem usa a tabela (o solver guarda limites de k; ver puzzles/solver.ts).
 */

import type { ZobristHash } from '../domain/zobrist';

export const TT_LIMITS = {
  minBits: 4,
  maxBits: 24,
} as const;

/** Bytes por entrada: hi + lo (4+4) + a + b (1+1) + ocupado (1). */
const ENTRY_BYTES = 11;

export const bytesFor = (bits: number): number => (1 << bits) * ENTRY_BYTES;

export class TranspositionTable {
  readonly size: number;
  private readonly mask: number;
  private readonly hi: Uint32Array;
  private readonly lo: Uint32Array;
  private readonly a: Uint8Array;
  private readonly b: Uint8Array;
  private readonly used: Uint8Array;
  /** Consultas e acertos, para medir (bench/testes). */
  probes = 0;
  hits = 0;

  constructor(bits: number) {
    if (!Number.isInteger(bits) || bits < TT_LIMITS.minBits || bits > TT_LIMITS.maxBits) {
      throw new RangeError(`bits da tabela fora de ${TT_LIMITS.minBits}..${TT_LIMITS.maxBits}: ${bits}`);
    }
    this.size = 1 << bits;
    this.mask = this.size - 1;
    this.hi = new Uint32Array(this.size);
    this.lo = new Uint32Array(this.size);
    this.a = new Uint8Array(this.size);
    this.b = new Uint8Array(this.size);
    this.used = new Uint8Array(this.size);
  }

  private slot(hash: ZobristHash): number {
    return hash.lo & this.mask;
  }

  /** Entrada desta posição, ou `null` se ausente (ou sobrescrita por outra). */
  get(hash: ZobristHash): { readonly a: number; readonly b: number } | null {
    this.probes++;
    const i = this.slot(hash);
    if (this.used[i] === 0 || this.hi[i] !== hash.hi || this.lo[i] !== hash.lo) return null;
    this.hits++;
    return { a: this.a[i] as number, b: this.b[i] as number };
  }

  set(hash: ZobristHash, a: number, b: number): void {
    const i = this.slot(hash);
    this.hi[i] = hash.hi;
    this.lo[i] = hash.lo;
    this.a[i] = a;
    this.b[i] = b;
    this.used[i] = 1;
  }

  clear(): void {
    this.used.fill(0);
    this.probes = 0;
    this.hits = 0;
  }
}
