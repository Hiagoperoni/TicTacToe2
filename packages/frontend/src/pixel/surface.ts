/** Folha de pixels: guarda índices da paleta, então nenhuma cor de fora entra no desenho. */

import { COLORS, LIT, RGB, SHADES, type Color, type Tone } from './palette';

const INDEX = Object.fromEntries(COLORS.map((name, i) => [name, i])) as Readonly<Record<Color, number>>;
/** Pontilhado ordenado 4×4. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x: number, y: number): number => BAYER[(y & 3) * 4 + (x & 3)]!;

export interface Lamp {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export class Surface {
  readonly pixels: Uint8Array;

  constructor(readonly width: number, readonly height: number) {
    this.pixels = new Uint8Array(width * height);
  }

  dot(x: number, y: number, color: Color): void {
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.pixels[y * this.width + x] = INDEX[color];
  }

  rect(x: number, y: number, width: number, height: number, color: Color): void {
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) this.dot(x + i, y + j, color);
  }

  /** `density`: quantos pontos a cada 16. */
  dither(x: number, y: number, width: number, height: number, color: Color, density: number): void {
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) if (bayer(x + i, y + j) < density) this.dot(x + i, y + j, color);
  }

  /** Escurece conforme a distância da luz mais próxima, até `max` níveis de sombra. */
  shade(lamps: readonly Lamp[], max: number): void {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const far = Math.min(...lamps.map((lamp) => Math.hypot(x - lamp.x, y - lamp.y) / lamp.radius));
        const level = Math.min(max, Math.max(0, far - 0.45) * 3.2);
        const step = Math.floor(level) + ((level % 1) * 16 > bayer(x, y) ? 1 : 0);
        const at = y * this.width + x;
        this.pixels[at] = SHADES[Math.min(4, step)]![this.pixels[at]!]!;
      }
    }
  }

  /** Risco de sombra, `steps` níveis mais escuro. */
  dim(x: number, y: number, width: number, steps: number): void {
    if (y < 0 || y >= this.height) return;
    for (let i = Math.max(0, x); i < Math.min(this.width, x + width); i++) this.pixels[y * this.width + i] = SHADES[steps]![this.pixels[y * this.width + i]!]!;
  }

  /** Clareia um ponto; frações de nível viram pontilhado. */
  lift(x: number, y: number, tone: Tone, level: number): void {
    if (level <= 0 || x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const step = Math.floor(level) + ((level % 1) * 16 > bayer(x, y) ? 1 : 0);
    const at = y * this.width + x;
    this.pixels[at] = LIT[tone][Math.min(3, step)]![this.pixels[at]!]!;
  }

  /** Halo pontilhado em volta de uma luz: até `power` níveis no centro, sumindo na borda. */
  glow({ x, y, radius }: Lamp, tone: Tone, power = 3): void {
    for (let j = -radius; j <= radius; j++) {
      for (let i = -radius; i <= radius; i++) this.lift(x + i, y + j, tone, power * (1 - Math.hypot(i, j) / radius));
    }
  }

  /** Faixa de luz que entra pela janela: desce `length` linhas, andando `slant` por linha. */
  shaft(x: number, y: number, width: number, slant: number, length: number, tone: Tone, power = 1.4): void {
    for (let j = 0; j < length; j++) {
      const wide = Math.round(width * (1 + j / length));
      const left = Math.round(x + slant * j - (wide - width) / 2);
      for (let i = 0; i < wide; i++) this.lift(left + i, y + j, tone, power * (1 - j / length));
    }
  }

  paint(canvas: HTMLCanvasElement): void {
    canvas.width = this.width;
    canvas.height = this.height;
    const context = canvas.getContext('2d');
    // No Android, a página pode abrir antes de ter tamanho: desenha quando ele chegar (SPEC-037 S11).
    if (context === null || !(this.width > 0 && this.height > 0)) return;
    const image = context.createImageData(this.width, this.height);
    this.pixels.forEach((color, i) => image.data.set([...RGB[color]!, 255], i * 4));
    context.putImageData(image, 0, 0);
  }
}
