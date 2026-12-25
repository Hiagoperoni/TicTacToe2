/**
 * Marcas da luta (SPEC-030 §2.3): só o que estragaria a folha de verdade deixa sinal — a bomba, a
 * execução, a tesoura e poucos poderes de chefe. São leves e raras: jogar não quebra o tabuleiro.
 */

import { createRng } from '@ttt/shared/ai/rng';
import type { Scene } from '../scene';

export type ScarKind = 'crack' | 'burn' | 'cut' | 'stamp' | 'smear' | 'skid' | 'bite';
export interface Scar {
  readonly kind: ScarKind;
  /** Lugar e raio, em frações do tabuleiro. */
  readonly u: number;
  readonly v: number;
  readonly r: number;
  readonly seed: number;
}
/** Passou disso, a mais antiga some: a folha continua limpa. */
export const SCAR_LIMIT = 4;

const INK: Readonly<Record<ScarKind, string>> = { crack: '43 33 54', burn: '58 34 26', cut: '90 66 48', stamp: '196 62 70', smear: '240 143 168', skid: '34 55 99', bite: '122 78 51' };

/** Onde e quando esta cena estraga a folha; `null` = não estraga, que é o normal. */
export function scarOf({ id, use, by }: Scene): { readonly kind: ScarKind; readonly board: number | null; readonly r: number; readonly when: number } | null {
  if (id === 'rush') return { kind: 'skid', board: null, r: 0.4, when: 0.5 };
  if (use === null || !('board' in use)) return null;
  const at = (kind: ScarKind, r: number, when: number) => ({ kind, board: use.board, r, when });
  if (use.id === 'nibble') return at('bite', 0.05, 0.8);
  if (use.id === 'redirect') return at('stamp', 0.11, 0.7);
  if (use.id === 'bomb') return at('burn', 0.15, by === 'me' ? 0.95 : 0.92);
  if (use.id === 'erase') return at('smear', 0.14, 0.86);
  return use.id === 'tear' ? at('cut', 0.15, by === 'me' ? 0.62 : 0.84) : null;
}

/** Marca nova: no mesmo lugar, troca a que estava. */
export const addScar = (all: readonly Scar[], fresh: Scar): readonly Scar[] => [...all.filter((s) => Math.hypot(s.u - fresh.u, s.v - fresh.v) > 0.1).slice(1 - SCAR_LIMIT), fresh];

/** Desenha na escala de um pixel do jogo: `size` é o lado do tabuleiro em pixels. */
export function drawScar(ctx: CanvasRenderingContext2D, { kind, u, v, r, seed }: Scar, size: number): void {
  const rng = createRng(seed);
  const [cx, cy, R] = [u * size, v * size, r * size];
  const spread = (n: number): number => (rng.next() - 0.5) * n;
  const dot = (x: number, y: number, alpha: number): void => {
    ctx.fillStyle = `rgb(${INK[kind]} / ${alpha})`;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  };
  const line = (x0: number, y0: number, x1: number, y1: number, alpha: number, gap = 0): void => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) if (gap === 0 || i % (gap * 2) < gap) dot(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, alpha);
  };
  if (kind === 'crack') {
    for (let i = 0; i < 4; i++) {
      let [x, y, a] = [cx, cy, (i / 4) * Math.PI * 2 + 0.6 + spread(0.6)];
      for (let s = 0; s < 4; s++) {
        a += spread(1);
        const [nx, ny] = [x + (Math.cos(a) * R) / 4, y + (Math.sin(a) * R) / 4];
        line(x, y, nx, ny, 0.34 - s * 0.06);
        [x, y] = [nx, ny];
      }
    }
  } else if (kind === 'burn') {
    // Fuligem pontilhada, só na beirada: o meio do quadrante continua legível.
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const d = Math.hypot(x, y) / R + spread(0.24);
      if (d < 1 && (Math.round(cx + x) + Math.round(cy + y)) % 2 === 0) dot(cx + x, cy + y, d > 0.62 ? 0.3 : 0.1);
    }
  } else if (kind === 'cut') {
    // Picote da tesoura em volta.
    const c = [[-R, -R], [R, -R], [R, R], [-R, R], [-R, -R]] as const;
    c.slice(1).forEach(([x, y], i) => line(cx + c[i]![0], cy + c[i]![1], cx + x, cy + y, 0.4, 3));
  } else if (kind === 'stamp') {
    for (let i = 0; i < 64; i++) if (rng.next() < 0.6) dot(cx + Math.cos(i * 0.098) * R, cy + Math.sin(i * 0.098) * R * 0.8, 0.28);
    line(cx - R * 0.6, cy + 1, cx + R * 0.6, cy - 1, 0.24, 2);
  } else if (kind === 'skid') {
    for (const lane of [-2, 2]) line(cx - R, cy + lane + R * 0.1, cx + R, cy + lane - R * 0.1, 0.16, 4);
  } else if (kind === 'smear') {
    for (let i = -2; i <= 2; i++) line(cx - R * 0.8, cy + i * R * 0.34 + 1, cx + R * 0.8, cy + i * R * 0.34 - 1, 0.24, 5);
  } else {
    // Migalhas de papel roído.
    for (let i = 0; i < 16; i++) dot(cx + Math.cos(i * 0.4) * R + spread(1.5), cy + Math.sin(i * 0.4) * R + spread(1.5), 0.4);
  }
}
