/**
 * Sombra, reflexo e rastro com a cor de quem os faz (SPEC-036 §8, SPEC-039 §6). A mesa é amarela, e
 * violeta por cima de amarelo dá cinza: a sombra puxa para a ameixa, no meio do caminho entre os
 * dois. O corpo devolve a própria cor para o chão, mais forte junto dos pés.
 */

import { bayer } from '../../pixel/surface';

export type Rgb = readonly [number, number, number];

/** A cor da sombra ao meio-dia; `tintAt` (pixel/sky.ts) diz a de cada hora. */
export const PLUM: Rgb = [84, 20, 104];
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
  return [...seen.values()].sort((a, b) => weight(b) - weight(a))[0]?.color ?? PLUM;
}

/** Tons de uma sombra: contato, miolo e a luz rebatida na borda. */
export interface Shade {
  readonly accent: Rgb;
  readonly core: Rgb;
  readonly body: Rgb;
  readonly bounce: Rgb;
}
export const shadeOf = (accent: Rgb, tint: Rgb = PLUM): Shade => ({ accent, core: blend(blend([0, 0, 0], tint, 0.55), accent, 0.06), body: blend(tint, accent, 0.16), bounce: blend(tint, accent, 0.6) });

/** A cor que falta numa luz: é a que sobra na sombra dela. Escura, porque ali quase não chega luz. */
export function opposite(color: Rgb): Rgb {
  const sum = Math.max(...color) + Math.min(...color);
  return blend([0, 0, 0], color.map((v) => sum - v) as unknown as Rgb, 0.6);
}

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
  return { color: blend(own, PLUM, 0.12 + h * 0.4), alpha: band(h, [1, 0.8, 0.55, 0.32, 0.14, 0, 0, 0]) };
}

/** Uma luz de golpe perto do corpo: faz outra sombra, do lado contrário e na cor oposta. */
export interface Kick {
  readonly lean: number;
  readonly power: number;
  readonly color: Rgb;
}
export interface Fall {
  readonly x: number;
  readonly floor: number;
  /** Largura do corpo, e -1 quando ele está virado. */
  readonly w: number;
  readonly flip: 1 | -1;
  /** 1 = encostado no chão; 0 = alto demais para fazer sombra. */
  readonly near: number;
  /** Quanto a sombra escorrega para o lado, em corpos: a luz da janela e o balanço do corpo. */
  readonly lean: number;
  /** Esticada do corpo: subindo, a sombra afina; no baque, espalha. */
  readonly long: number;
  /** Quem está sumindo leva a sombra junto. */
  readonly fade: number;
  /** Chão coberto pelo desenho, em corpos: meio e metade da largura. */
  readonly base: readonly [mid: number, half: number];
  readonly kicks: readonly Kick[];
  readonly tones: Shade;
  readonly cast: HTMLCanvasElement;
  readonly mirror: HTMLCanvasElement;
}

let scratch: HTMLCanvasElement | null = null;
/** A mesma silhueta, tomada por outra cor. */
function dyed(img: HTMLCanvasElement, color: Rgb): HTMLCanvasElement {
  scratch ??= document.createElement('canvas');
  scratch.width = scratch.height = img.width;
  const ctx = scratch.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = css(color, 0.8);
  ctx.fillRect(0, 0, img.width, img.width);
  return scratch;
}

/** Pinta no chão, em meio pixel da tela por ponto: a sombra deitada, o reflexo e o contato dos pés. */
export function paintFall(ctx: CanvasRenderingContext2D, { x, floor, w, flip, near, lean, long, fade, base: [mid, half], kicks, tones, cast, mirror }: Fall): void {
  const [cx, cy, side] = [x / 2, floor / 2, w / 2];
  const high = 1 - near;
  // Longe do chão a sombra encolhe, clareia e se afasta do corpo.
  const size = side * (0.72 + near * 0.28);
  const wide = size * (1 - long * 0.6);
  const put = (img: HTMLCanvasElement, alpha: number, squash: number, slide: number, down: number): void => {
    ctx.globalAlpha = alpha * fade;
    // O desenho vira de ponta-cabeça a partir dos pés; `slide` empurra a cabeça para o lado.
    ctx.setTransform(flip, 0, -slide, -squash, cx, cy + down);
    ctx.drawImage(img, -wide / 2, -size, wide, size);
  };
  ctx.imageSmoothingEnabled = false;
  const drop = high * side * 0.12;
  for (const kick of kicks) put(dyed(cast, kick.color), kick.power * (0.25 + near * 0.4), 0.44, kick.lean, drop);
  put(cast, 0.22 + near * 0.5, 0.34 * (1 + long), lean, drop);
  if (near > 0.35) put(mirror, (near - 0.35) * 0.62, 0.42, 0, high * side * 0.3);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const spot = cx + mid * side * flip;
  const oval = (rx: number, ry: number, color: Rgb, alpha: number, ink: number): void => {
    ctx.fillStyle = css(color);
    ctx.globalAlpha = Math.min(1, alpha) * fade;
    for (let j = -ry; j < ry; j++) {
      const reach = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((j + 0.5) / ry) ** 2)));
      const row = Math.round(cy) + j;
      if (ink >= 16) ctx.fillRect(Math.round(spot - reach), row, reach * 2, 1);
      else for (let i = -reach; i < reach; i++) if (bayer(Math.round(spot) + i + 64, row + 64) < ink) ctx.fillRect(Math.round(spot) + i, row, 1, 1);
    }
  };
  // No baque (`long` negativo) o contato abre como tinta pisada.
  const spread = Math.max(0.6, 1 - long * 1.6);
  const [rx, ry] = [side * half * (0.5 + near * 0.5) * spread, Math.max(2, Math.round(side * 0.075))];
  oval(rx * 1.35, Math.round(ry * 1.6), tones.bounce, 0.2 + near * 0.3, 8);
  oval(rx, ry, tones.body, 0.25 + near * 0.4, 16);
  if (near > 0.6) oval(rx * 0.66, Math.max(1, Math.round(ry * 0.5)), tones.core, (near - 0.6) * 1.9, 16);
}

/** Sombra de quem está no ar, sem chão marcado: descola quando voa e gruda quando para. */
export interface Drop {
  readonly matrix: DOMMatrix;
  readonly w: number;
  /** 0 = encostado no papel; 1 = no alto do voo. */
  readonly lift: number;
  readonly slope: number;
  readonly fade: number;
  readonly blot: HTMLCanvasElement;
}
export function paintDrop(ctx: CanvasRenderingContext2D, { matrix: { a, b, c, d, e, f }, w, lift, slope, fade, blot }: Drop): void {
  const reach = Math.min(w, 120);
  const [dx, dy] = [slope * reach * (0.05 + lift * 0.1), reach * (0.09 + lift * 0.26)];
  const k = (1 - lift * 0.14) / 2;
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = (0.7 - lift * 0.3) * fade;
  ctx.setTransform(a * k, b * k, c * k, d * k, (e + w / 2 + dx) / 2, (f + w / 2 + dy) / 2);
  ctx.drawImage(blot, -w / 2, -w / 2, w, w);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
