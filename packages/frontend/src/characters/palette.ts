/** Cores dos desenhos (SPEC-017 §2.5): uma letra por cor; os valores ficam em `characters.css`. */

const COLORS = {
  k: 'ink',
  w: 'white',
  s: 'silver',
  S: 'silver2',
  f: 'skin',
  F: 'skin2',
  b: 'blush',
  l: 'lilac',
  L: 'lilac2',
  r: 'red',
  c: 'sky',
  C: 'sky2',
  n: 'navy',
  N: 'navy2',
  g: 'gold',
  G: 'gold2',
  o: 'wood',
  O: 'wood2',
  B: 'brown',
  e: 'green',
  E: 'green2',
  p: 'pink',
  R: 'red2',
  y: 'glow',
  a: 'paper',
} as const;

/** Só as cores que o desenho usa. */
export const palette = (letters: string): Readonly<Record<string, string>> =>
  Object.fromEntries(Array.from(letters, (c) => [c, `var(--px-${COLORS[c as keyof typeof COLORS]})`]));
