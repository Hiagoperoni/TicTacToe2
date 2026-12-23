import { describe, expect, it } from 'vitest';
import { beamAt, beamOf, LIGHT_TINTS, pageLight, paneOf, type Light, type SceneId } from '../../src/pixel/lights';
import { PALETTE, type Color } from '../../src/pixel/palette';

type Rgb = readonly number[];
const rgb = (color: Color): Rgb => [1, 3, 5].map((i) => parseInt(PALETTE[color].slice(i, i + 2), 16) / 255);
const under = (color: Color, tint: Color): Rgb => rgb(color).map((v, i) => v * rgb(tint)[i]!);
const luminance = (color: Rgb) => {
  const [r, g, b] = color.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: Rgb, b: Rgb) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

const SIZE = { width: 427, height: 267 };
const PAGE = { x: 60, y: 66, width: 324, height: 160 };
const count = (cells: readonly Color[], color: Color) => cells.filter((c) => c === color).length;

describe('SPEC-022 §2.3: luz sobre o papel', () => {
  const tints = [...new Set((['day', 'night'] as const).flatMap((light) => Object.values(LIGHT_TINTS[light])))];

  it.each(tints)('sob %s, todo texto do papel segue ≥ 4,5:1', (tint) => {
    for (const [text, ground] of [['ink', 'paper'], ['ink', 'paper1'], ['ink', 'gold'], ['night4', 'paper'], ['red2', 'paper'], ['navy', 'paper'], ['white', 'navy']] as const) {
      expect(ratio(under(text, tint), under(ground, tint)), `${text} em ${ground}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each([['attic', 'day'], ['attic', 'night'], ['desk', 'day'], ['desk', 'night']] as const)('%s, %s: o feixe da janela cai no caderno e ainda sobra sombra', (scene: SceneId, light: Light) => {
    const cells = pageLight(PAGE, scene, SIZE, light);
    expect(cells).toHaveLength(PAGE.width * PAGE.height);
    expect(count(cells, LIGHT_TINTS[light].ray) / cells.length).toBeGreaterThan(0.08);
    expect(count(cells, LIGHT_TINTS[light].shade) / cells.length).toBeGreaterThan(0.2);
  });

  it('de noite o abajur aquece a página do lado dele', () => {
    const cells = pageLight(PAGE, 'attic', SIZE, 'night');
    const half = (left: boolean) => cells.filter((c, i) => c === LIGHT_TINTS.night.lamp && (i % PAGE.width < PAGE.width / 2) === left).length;
    expect(half(true)).toBeGreaterThan(half(false) * 3);
  });

  it('o feixe acompanha a curva da janela, sem começar reto embaixo', () => {
    const beam = beamOf('attic', SIZE.width, SIZE.height);
    const pane = paneOf(SIZE.width);
    expect(beamAt(beam, pane.x, pane.y)).toBe(0);
    expect(beamAt(beam, pane.x, pane.y - pane.radius - 6)).toBe(0);
    // A mesma distância do centro, em ângulos diferentes: ilumina dos dois lados do eixo.
    for (const angle of [80, 100, 140, 160]) {
      const [i, j] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)].map((v) => Math.round(v * (pane.radius + 5))) as [number, number];
      expect(beamAt(beam, pane.x + i, pane.y + j), `${angle}°`).toBeGreaterThan(0);
    }
  });

  it.each(['attic', 'desk'] as const)('%s: a grade em cruz projeta um só corte atravessado', (scene) => {
    const beam = beamOf(scene, SIZE.width, SIZE.height);
    let cuts = 0;
    let lit = true;
    for (let y = Math.max(0, beam.y + beam.radius + 12); y < SIZE.height; y++) {
      const now = beamAt(beam, beam.x + (y - beam.y) * beam.slant + 12, y) > 0;
      if (lit && !now) cuts++;
      lit = now;
    }
    expect(cuts).toBe(1);
  });
});
