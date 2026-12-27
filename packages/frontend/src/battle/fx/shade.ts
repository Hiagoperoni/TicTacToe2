/**
 * Sombra, reflexo e rastro com a cor de quem os faz (SPEC-036 §8). A luz do sótão é quente, então a
 * sombra anda para o violeta; e o corpo devolve a própria cor para o chão, mais forte junto dos pés.
 */

import { bayer } from '../../pixel/surface';

export type Rgb = readonly [number, number, number];

const VIOLET: Rgb = [52, 30, 92];
const DEEP: Rgb = [27, 15, 46];
/** O violeta aceso do rastro: o da sombra, transparente, viraria cinza no papel. */
const HAZE: Rgb = [122, 74, 204];
const GLOW: Rgb = [255, 230, 163];

export const blend = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => Math.round(a[i]! + (b[i]! - a[i]!) * t)) as unknown as Rgb;
export const css = ([r, g, b]: Rgb, alpha = 1): string => `rgb(${r} ${g} ${b} / ${alpha})`;
const light = ([r, g, b]: Rgb): number => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/** Cor que o corpo joga em volta: a mais viva entre as que ocupam bastante do desenho. */
export function accentOf(colors: readonly Rgb[]): Rgb {
  const seen = new Map<string, { color: Rgb; n: number }>();
  for (const color of colors) {
    const spot = seen.get(color.join()) ?? { color, n: 0 };
    spot.n++;
    seen.set(color.join(), spot);
  }
  const weight = ({ color, n }: { color: Rgb; n: number }): number => Math.sqrt(n) * (0.04 + (Math.max(...color) - Math.min(...color)) / 255) * (0.2 + light(color));
  return [...seen.values()].sort((a, b) => weight(b) - weight(a))[0]?.color ?? VIOLET;
}

/** Tons de uma sombra: contato, miolo e a luz rebatida na borda. */
export interface Shade {
  readonly accent: Rgb;
  readonly core: Rgb;
  readonly body: Rgb;
  readonly bounce: Rgb;
}
export const shadeOf = (accent: Rgb): Shade => ({ accent, core: blend(DEEP, accent, 0.06), body: blend(VIOLET, accent, 0.2), bounce: blend(VIOLET, accent, 0.62) });

/** Cor e força de um ponto no chão. Em faixas, sem pontilhado: achatado, ele viraria sujeira. */
export interface Ink {
  readonly color: Rgb;
  readonly alpha: number;
}

/** Quantas idades tem o rastro. */
export const AGES = 4;
/** O rastro nasce aceso na cor do chefe, esfria até o violeta e se desfaz em pontinhos. */
export function echoAt(own: Rgb, accent: Rgb, age: number, x: number, y: number): Ink {
  const old = age / (AGES - 1);
  const high = blend(blend(accent, GLOW, 0.4), HAZE, old * 0.7);
  const low = blend(blend(accent, HAZE, 0.3), HAZE, old);
  return { color: blend(low, high, light(own)), alpha: bayer(x, y) < 16 * (1 - old * 0.75) ? 1 : 0 };
}

const band = (h: number, steps: readonly number[]): number => steps[Math.min(steps.length - 1, Math.floor(h * steps.length))]!;

/** Sombra deitada: escura nos pés, cada vez mais rala e com mais da cor do corpo até a cabeça. `h`: 0 nos pés, 1 no alto. */
export function castAt(tones: Shade, h: number): Ink {
  return { color: blend(blend(tones.core, tones.body, 0.35), tones.bounce, band(h, [0, 0.12, 0.24, 0.36, 0.48])), alpha: band(h, [1, 0.88, 0.72, 0.54, 0.36]) };
}

/** Reflexo no tampo: só a parte de baixo do corpo, já tomada pela sombra. */
export function mirrorAt(own: Rgb, h: number): Ink {
  return { color: blend(own, VIOLET, 0.12 + h * 0.4), alpha: band(h, [1, 0.8, 0.55, 0.32, 0.14, 0, 0, 0]) };
}

export interface Fall {
  readonly x: number;
  readonly floor: number;
  /** Largura do corpo, e -1 quando ele está virado. */
  readonly w: number;
  readonly flip: 1 | -1;
  /** 1 = encostado no chão; 0 = alto demais para fazer sombra. */
  readonly near: number;
  /** Quanto a sombra escorrega para o lado, em corpos. */
  readonly lean: number;
  readonly tones: Shade;
  readonly cast: HTMLCanvasElement;
  readonly mirror: HTMLCanvasElement;
}

/** Pinta no chão, em meio pixel da tela por ponto: a sombra deitada, o reflexo e o contato dos pés. */
export function paintFall(ctx: CanvasRenderingContext2D, { x, floor, w, flip, near, lean, tones, cast, mirror }: Fall): void {
  const [cx, cy, side] = [x / 2, floor / 2, w / 2];
  const high = 1 - near;
  // Longe do chão a sombra encolhe, clareia e se afasta do corpo.
  const size = side * (0.72 + near * 0.28);
  const put = (img: HTMLCanvasElement, alpha: number, squash: number, slide: number, down: number): void => {
    ctx.globalAlpha = alpha;
    // O desenho vira de ponta-cabeça a partir dos pés; `slide` empurra a cabeça para o lado.
    ctx.setTransform(flip, 0, -slide, -squash, cx, cy + down);
    ctx.drawImage(img, -size / 2, -size, size, size);
  };
  ctx.imageSmoothingEnabled = false;
  put(cast, 0.2 + near * 0.5, 0.34, lean, high * side * 0.12);
  if (near > 0.35) put(mirror, (near - 0.35) * 0.62, 0.42, 0, high * side * 0.3);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const oval = (rx: number, ry: number, color: Rgb, alpha: number, ink: number): void => {
    ctx.fillStyle = css(color);
    ctx.globalAlpha = alpha;
    for (let j = -ry; j < ry; j++) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((j + 0.5) / ry) ** 2)));
      const row = Math.round(cy) + j;
      if (ink >= 16) ctx.fillRect(Math.round(cx - half), row, half * 2, 1);
      else for (let i = -half; i < half; i++) if (bayer(Math.round(cx) + i + 64, row + 64) < ink) ctx.fillRect(Math.round(cx) + i, row, 1, 1);
    }
  };
  const [rx, ry] = [side * (0.2 + near * 0.2), Math.max(2, Math.round(side * 0.075))];
  oval(rx * 1.35, Math.round(ry * 1.6), tones.bounce, 0.2 + near * 0.3, 8);
  oval(rx, ry, tones.body, 0.25 + near * 0.4, 16);
  if (near > 0.6) oval(rx * 0.66, Math.max(1, Math.round(ry * 0.5)), tones.core, (near - 0.6) * 1.9, 16);
}
