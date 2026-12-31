/** Sombra, reflexo e rastro com a cor do chefe (SPEC-036 §8). */
import { describe, expect, it } from 'vitest';
import { ENEMY_IDS } from '@ttt/shared/contracts';
import { AGES, PLUM, accentOf, castAt, echoAt, mirrorAt, opposite, shadeOf, type Rgb } from '../../src/battle/fx/shade';
import { rgbOf } from '../../src/battle/fx/raster';
import { ENEMY_SPRITES } from '../../src/characters/enemies';
import { COLORS, PALETTE, type Color } from '../../src/pixel/palette';
import { lurk } from '../../src/pixel/stamp';
import { Surface } from '../../src/pixel/surface';
import { NOON, tintAt } from '../../src/pixel/sky';

const light = ([r, g, b]: Rgb): number => 0.299 * r + 0.587 * g + 0.114 * b;
const vivid = (c: Rgb): number => Math.max(...c) - Math.min(...c);
const accents = ENEMY_IDS.map((id) => {
  const { poses, palette } = ENEMY_SPRITES[id];
  const inks = poses.idle.flatMap((row) => Array.from(row)).filter((l) => l !== '.' && l !== 'k');
  return accentOf(inks.map((l) => rgbOf(PALETTE[palette[l]!.slice('var(--px-'.length, -1) as Color])));
});

describe('sombra com cor', () => {
  it('nenhuma sombra é preta, e a borda é mais clara e viva que o contato', () => {
    for (const accent of accents) {
      const { core, body, bounce } = shadeOf(accent);
      for (const tone of [core, body, bounce]) expect(vivid(tone)).toBeGreaterThan(20);
      expect(light(core)).toBeLessThan(light(body));
      expect(light(body)).toBeLessThanOrEqual(light(bounce));
    }
  });
  it('chefes diferentes fazem sombras diferentes', () => expect(new Set(accents.map((a) => shadeOf(a).bounce.join())).size).toBeGreaterThanOrEqual(5));
  it('a sombra clareia até a cabeça e o reflexo some antes dela', () => {
    const tones = shadeOf(accents[0]!);
    const heights = [0, 0.25, 0.5, 0.75, 0.99];
    const cast = heights.map((h) => castAt(tones, h).alpha);
    expect([...cast].sort((a, b) => b - a)).toEqual(cast);
    expect([mirrorAt([255, 0, 0], 0).alpha, mirrorAt([255, 0, 0], 0.8).alpha]).toEqual([1, 0]);
  });
  it('o rastro se desfaz em pontinhos com a idade', () => {
    const left = Array.from({ length: AGES }, (_, age) => Array.from({ length: 16 }, (_, i) => echoAt([200, 40, 40], [200, 40, 40], age, i % 4, i >> 2).alpha).reduce((a, b) => a + b));
    expect(left[0]).toBe(16);
    expect(left.at(-1)).toBe(4);
    expect([...left].sort((a, b) => b - a)).toEqual(left);
  });
  it('lê as três escritas de cor', () => expect([rgbOf('#fff'), rgbOf('#2b2136'), rgbOf('rgb(1 2 3 / 0.5)')]).toEqual([[255, 255, 255], [43, 33, 54], [1, 2, 3]]));
});

describe('SPEC-039 §6: a cor da sombra segue a luz', () => {
  const hours = [tintAt(NOON, 'light'), tintAt({ at: 0.95, moon: 0.5 }, 'light'), tintAt(NOON, 'dark')];
  it('meio-dia, sol baixo e noite fazem sombras diferentes, todas com cor', () => {
    expect(hours[0]).toEqual(PLUM);
    expect(new Set(hours.map(String)).size).toBe(3);
    for (const tint of hours) for (const accent of accents) expect(vivid(shadeOf(accent, tint).core)).toBeGreaterThan(20);
  });
  it('em cima da madeira amarela a sombra continua com cor, e não vira cinza', () => {
    const wood = rgbOf(PALETTE.wood);
    for (const [r, g, b] of hours) expect(vivid([(wood[0] + r) / 2, (wood[1] + g) / 2, (wood[2] + b) / 2])).toBeGreaterThan(30);
  });
  it('o clarão joga do outro lado a cor que falta nele', () => {
    const [warm, cool] = [opposite([255, 200, 80]), opposite([90, 160, 255])];
    expect(warm[2]).toBeGreaterThan(warm[0]);
    expect(cool[0]).toBeGreaterThan(cool[2]);
  });
});

describe('o chefe no mapa', () => {
  it('não é um recorte de uma cor só', () => {
    for (const id of ENEMY_IDS) {
      const s = new Surface(60, 60);
      s.rect(0, 0, 60, 60, 'paper');
      lurk(s, ENEMY_SPRITES[id], 'idle', 10, 10);
      const paper = COLORS.indexOf('paper');
      expect(new Set([...s.pixels].filter((p) => p !== paper)).size, id).toBeGreaterThanOrEqual(5);
    }
  });
});
