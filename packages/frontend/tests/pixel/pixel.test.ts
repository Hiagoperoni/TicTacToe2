import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../../src/i18n/languages';
import { drawAttic, drawDesk, drawStall } from '../../src/pixel/attic';
import { COLORS, LIT, PALETTE, SHADES, type Color } from '../../src/pixel/palette';
import { STORY_FRAMES, STORY_HEIGHT, STORY_WIDTH, drawStory } from '../../src/pixel/story-art';
import { Surface } from '../../src/pixel/surface';
import { buildFont, pixelsOf } from '../../../../scripts/pixel-font.mjs';

const read = (path: string) => readFileSync(new URL(`../../src/${path}`, import.meta.url));
const css = read('styles/pixel.css').toString() + read('styles/characters.css').toString();

const luminance = (color: Color) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(PALETTE[color].slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: Color, b: Color) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

describe('SPEC-022 §2.2: paleta', () => {
  it('o CSS usa as mesmas cores do desenho', () => {
    const tokens = [...css.matchAll(/--px-(\w+): (#\w{6});/g)];
    expect(tokens.length).toBeGreaterThan(30);
    for (const [, name, value] of tokens) expect(PALETTE[name as Color], name).toBe(value);
  });

  it('a sombra nunca sai da paleta nem clareia', () => {
    expect(COLORS).toHaveLength(38);
    SHADES.forEach((level) => level.forEach((shaded, i) => expect(luminance(COLORS[shaded]!), COLORS[i]).toBeLessThanOrEqual(luminance(COLORS[i]!) + 0.001)));
  });

  it('a luz nunca sai da paleta nem escurece', () => {
    for (const tone of [LIT.warm, LIT.cool, LIT.sun]) {
      expect(tone.map((level) => level.length)).toEqual(Array(4).fill(COLORS.length));
      tone.forEach((level) => level.forEach((found, i) => expect(luminance(COLORS[found]!), COLORS[i]).toBeGreaterThanOrEqual(luminance(COLORS[i]!) - 0.02)));
    }
  });

  it.each([['ink', 'paper'], ['ink', 'paper1'], ['ink', 'gold'], ['ink', 'glow'], ['ink', 'white'], ['night4', 'paper'], ['red2', 'paper'], ['navy', 'paper'], ['white', 'navy']] as const)('texto %s em %s ≥ 4,5:1', (text, ground) => {
    expect(ratio(text, ground)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('SPEC-022 §2.3: cenário', () => {
  it.each([[188, 334], [188, 406], [427, 267], [640, 360]])('%i×%i: preenche tudo, igual a cada vez, de dia e de noite', (width, height) => {
    const night = drawAttic(width, height, 'night');
    expect(night.pixels).toHaveLength(width * height);
    expect(drawAttic(width, height, 'night').pixels).toEqual(night.pixels);
    expect(drawAttic(width, height, 'day').pixels).not.toEqual(night.pixels);
  });

  it.each([[188, 334], [406, 188], [427, 267], [640, 360]])('mesa %i×%i: preenche tudo, igual a cada vez, de dia e de noite', (width, height) => {
    const night = drawDesk(width, height, 'night');
    expect(night.pixels).toHaveLength(width * height);
    expect(drawDesk(width, height, 'night').pixels).toEqual(night.pixels);
    expect(drawDesk(width, height, 'day').pixels).not.toEqual(night.pixels);
  });

  it.each([[188, 334], [406, 188], [427, 267], [640, 360]])('loja %i×%i: preenche tudo, igual a cada vez, de dia e de noite', (width, height) => {
    const night = drawStall(width, height, 'night');
    expect(night.pixels).toHaveLength(width * height);
    expect(drawStall(width, height, 'night').pixels).toEqual(night.pixels);
    expect(drawStall(width, height, 'day').pixels).not.toEqual(night.pixels);
  });

  it('a abertura tem 5 quadros diferentes, do mesmo tamanho', () => {
    const drawn = STORY_FRAMES.map((frame) => drawStory(frame).pixels);
    for (const pixels of drawn) expect(pixels).toHaveLength(STORY_WIDTH * STORY_HEIGHT);
    expect(new Set(drawn.map(String)).size).toBe(5);
  });

  it('o halo clareia perto da luz, some na borda e respeita o tamanho da folha', () => {
    const s = new Surface(40, 40);
    s.rect(0, 0, 40, 40, 'night2');
    s.glow({ x: 2, y: 20, radius: 16 }, 'warm');
    const at = (x: number, y: number) => COLORS[s.pixels[y * 40 + x]!];
    expect([at(2, 20) === 'night2', at(30, 20), at(39, 19)]).toEqual([false, 'night2', 'night2']);
  });

  it('desenhar fora da folha não estraga a linha vizinha', () => {
    const s = new Surface(4, 2);
    s.rect(3, 0, 5, 1, 'gold');
    expect([...s.pixels].filter((c) => c === COLORS.indexOf('gold'))).toHaveLength(1);
  });
});

describe('SPEC-022 §3: letra de pixel', () => {
  it('o arquivo é o que o script gera', () => {
    expect(read('pixel/last-cross.ttf').equals(buildFont())).toBe(true);
  });

  const LATIN = LANGUAGES.filter((l) => !['zh-Hans', 'ko', 'ja', 'ru', 'am', 'ar', 'fa', 'he', 'hi'].includes(l.code));
  it.each(LATIN)('cobre toda letra de $code', async ({ code, load }) => {
    const { default: messages } = await load();
    const missing = new Set<string>();
    for (const value of Object.values(messages)) {
      for (const text of typeof value === 'string' ? [value] : Object.values(value)) {
        for (const char of (text ?? '').toLocaleUpperCase(code)) if (/\p{L}/u.test(char) && pixelsOf(char) === null) missing.add(char);
      }
    }
    expect([...missing]).toEqual([]);
  });
});
