import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Rgb = readonly [number, number, number];
const css = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8');
const [light, dark] = css.split(":root[data-theme='dark']") as [string, string];

function parse(value: string): { readonly rgb: Rgb; readonly alpha: number } {
  const hex = /^#(..)(..)(..)$/.exec(value);
  if (hex !== null) return { rgb: hex.slice(1, 4).map((h) => parseInt(h, 16)) as unknown as Rgb, alpha: 1 };
  const [r, g, b, a] = value.match(/[\d.]+/g)!.map(Number) as [number, number, number, number];
  return { rgb: [r, g, b], alpha: a };
}
const token = (theme: string, name: string) => parse(new RegExp(`--${name}: ([^;]+);`).exec(theme)![1]!);
const over = (top: ReturnType<typeof parse>, base: Rgb): Rgb => top.rgb.map((c, i) => c * top.alpha + base[i]! * (1 - top.alpha)) as unknown as Rgb;
const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)) as unknown as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const SURFACES = ['bg-canvas', 'bg-surface', 'bg-elevated'];
/** [texto, fundo tingido por cima da superfície] */
const TINTED = [
  ['danger', 'mark-o-soft'],
  ['accent-preview-text', 'accent-preview-soft'],
  ['accent-active-text', 'accent-active-soft'],
  ['text-primary', 'accent-active-soft'],
  ['text-secondary', 'accent-active-soft'],
] as const;

describe.each([['Claro', light], ['Escuro', dark]])('SPEC-016 I10: contraste no %s', (_, theme) => {
  const solid = (name: string) => token(theme, name).rgb;

  it('texto ≥ 4,5:1 em toda superfície', () => {
    for (const text of ['text-primary', 'text-secondary', 'danger', 'accent-active-text', 'accent-preview-text', 'mark-o-text']) {
      for (const surface of SURFACES) expect(ratio(solid(text), solid(surface)), `${text} em ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
    for (const surface of ['bg-canvas', 'bg-surface']) expect(ratio(solid('mark-x'), solid(surface)), `mark-x em ${surface}`).toBeGreaterThanOrEqual(4.5);
    for (const [text, tint] of TINTED) expect(ratio(solid(text), over(token(theme, tint), solid('bg-surface'))), `${text} em ${tint}`).toBeGreaterThanOrEqual(4.5);
  });

  it('botões cheios ≥ 4,5:1; peças ≥ 3:1', () => {
    for (const fill of ['text-primary', 'danger', 'accent-active-text']) expect(ratio(solid('bg-surface'), solid(fill)), fill).toBeGreaterThanOrEqual(4.5);
    for (const piece of ['mark-x', 'mark-o', 'line-macro']) expect(ratio(solid(piece), solid('bg-surface')), piece).toBeGreaterThanOrEqual(3);
  });
});
