/** Paleta fechada do jogo (SPEC-022 §2.2). O CSS usa as mesmas cores em `--px-*`; um teste compara. */

export const PALETTE = {
  night0: '#17111f', night1: '#241a30', night2: '#35263f', night3: '#4c3650', night4: '#6b4a5c', night5: '#8a6470',
  ink: '#2b2136', white: '#ffffff', silver: '#dfe3ec', silver2: '#aab2c4', skin: '#f3c7a0', skin2: '#d99a74', blush: '#ee9a8c',
  lilac: '#8d6bc4', lilac2: '#6a4aa0', red: '#d1495b', red2: '#9c2f48', sky: '#a9dcf5', sky2: '#5fa8d8', navy: '#2f4d8c', navy2: '#223763',
  gold: '#f0b83c', gold2: '#b97f1d', glow: '#ffe6a3', wood: '#e0b787', wood2: '#a87347', brown: '#7a4e33', brown2: '#573437', brown3: '#3a2430',
  green: '#3f8f5f', green2: '#2a6644', pink: '#f08fa8', paper: '#f3ecd9', paper1: '#e6d9bd', paper2: '#cdb995', paper3: '#a08a74', rule: '#d9e4e8', margin: '#e0a9a0',
} as const;

export type Color = keyof typeof PALETTE;
export type Rgb = readonly [number, number, number];

export const COLORS = Object.keys(PALETTE) as readonly Color[];
export const RGB: readonly Rgb[] = COLORS.map((name) => {
  const value = parseInt(PALETTE[name].slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
});

/** OKLab: distância parecida com a que o olho percebe. */
function lab([r, g, b]: Rgb): Rgb {
  const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  const l = Math.cbrt(0.4122 * x + 0.5363 * y + 0.0515 * z);
  const m = Math.cbrt(0.2119 * x + 0.6807 * y + 0.1074 * z);
  const s = Math.cbrt(0.0883 * x + 0.2817 * y + 0.63 * z);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
}

const LAB = RGB.map(lab);

/** Tons de rosto: madeira ao sol não pode virar rosa. */
const FACE: readonly Color[] = ['skin', 'skin2', 'blush', 'pink'];

function nearest(color: Rgb, skip: readonly Color[] = []): number {
  const [l, a, b] = lab(color);
  let best = 0;
  let least = Infinity;
  LAB.forEach(([l2, a2, b2], i) => {
    if (skip.includes(COLORS[i]!)) return;
    const distance = (l - l2) ** 2 + 2 * (a - a2) ** 2 + 2 * (b - b2) ** 2;
    if (distance < least) [best, least] = [i, distance];
  });
  return best;
}

const SHADOW: Rgb = [26, 18, 40];

/** `SHADES[nível][cor]`: a mesma cor na sombra, andando para o violeta e sem sair da paleta. */
export const SHADES: readonly (readonly number[])[] = [0, 0.3, 0.52, 0.72, 0.88].map((t) =>
  RGB.map((color, i) => (t === 0 ? i : nearest(color.map((v, k) => v * (1 - t) + SHADOW[k]! * t) as unknown as Rgb))),
);

const LIGHT = { warm: [255, 176, 72], cool: [150, 205, 255], sun: [255, 238, 170] } as const satisfies Record<string, Rgb>;
/** O abajur é quente, o sol é claro e dourado, a lua é fria. A sombra, violeta, faz o contraste dos três. */
export type Tone = keyof typeof LIGHT;

const brightness = ([r, g, b]: Rgb): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const lit = (light: Rgb, skip?: readonly Color[]) =>
  [0, 0.16, 0.32, 0.5].map((t) =>
    RGB.map((color, i) => {
      const found = nearest(color.map((v, k) => v * (1 - t) + light[k]! * t) as unknown as Rgb, skip);
      return brightness(RGB[found]!) >= brightness(color) ? found : i;
    }),
  );

/** `LIT[tom][nível][cor]`: a mesma cor sob a luz, sem nunca escurecer nem sair da paleta. */
export const LIT: Readonly<Record<Tone, readonly (readonly number[])[]>> = { warm: lit(LIGHT.warm), cool: lit(LIGHT.cool), sun: lit(LIGHT.sun, FACE) };
