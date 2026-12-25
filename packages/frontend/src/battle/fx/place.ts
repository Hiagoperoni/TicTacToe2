/** Lugar e caminho dos objetos de cena, em pontos da camada de efeitos. */

import type { Point } from './debris';

export interface Path {
  readonly home: Point;
  readonly to: Point;
  /** Lado do alvo. */
  readonly size: number;
  /** Tamanho do chefe no palco. */
  readonly star: number;
}

export interface Act {
  readonly frames: Keyframe[];
  /** Em que momento (0 a 1) caem pedaços do objeto. */
  readonly drops: readonly number[];
  /** Tamanho do objeto em relação ao alvo. */
  readonly scale: number;
  /** Largura certa, quando o objeto acompanha o chefe e não o alvo. */
  readonly width?: number;
  /** Quem está em cena não cobre o alvo o tempo todo. */
  readonly thud?: number;
}

export const pose = ({ x, y }: Point, scale: number, turn = 0, sx = 1): string => `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${turn}deg) scale(${scale * sx}, ${scale})`;
export const mix = (a: Point, b: Point, k: number, up = 0): Point => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - up });
export const off = ({ x, y }: Point, dx: number, dy: number): Point => ({ x: x + dx, y: y + dy });
