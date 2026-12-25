// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FOE_SPRITES } from '../../src/characters/blots';
import { HERO } from '../../src/characters/hero';
import { PixelSprite } from '../../src/characters/PixelSprite';
import type { Sprite } from '../../src/characters/types';

afterEach(cleanup);
const css = readFileSync('packages/frontend/src/styles/characters.css', 'utf8');
const ALL: readonly (readonly [string, Sprite<string>])[] = [['ana', HERO], ...Object.entries(FOE_SPRITES).flatMap(([rank, all]) => Object.entries(all).map(([id, s]) => [`${id} (${rank})`, s] as const))];

describe.each(ALL)('SPEC-017 I10: %s', (_, sprite) => {
  it('toda pose tem 24×24 e só usa cores da paleta, que existem no CSS', () => {
    for (const color of Object.values(sprite.palette)) expect(css).toContain(`${color.slice(4, -1)}:`);
    for (const rows of Object.values(sprite.poses)) {
      expect(rows.map((r) => r.length)).toEqual(Array(24).fill(24));
      for (const c of new Set(rows.join('').replaceAll('.', ''))) expect(sprite.palette[c], c).toBeDefined();
    }
  });

  it('as poses são diferentes entre si', () => {
    const drawn = Object.values(sprite.poses).map((rows) => rows.join('\n'));
    expect(new Set(drawn).size).toBe(drawn.length);
  });
});

it('SPEC-017 §2.5: o desenho é decorativo e cobre exatamente os pixels da pose', () => {
  const { container } = render(<PixelSprite sprite={HERO} pose="clever" />);
  expect(container.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  const covered = Array.from(container.querySelectorAll('rect')).reduce((sum, r) => sum + Number(r.getAttribute('width')), 0);
  expect(covered).toBe(HERO.poses.clever.join('').replaceAll('.', '').length);
});

it('SPEC-023 A1: 15 lacaios e 15 minibosses, todos diferentes', () => {
  const blots = [FOE_SPRITES.minion, FOE_SPRITES.elite].flatMap((all) => Object.values(all).map((s) => s.poses.idle.join()));
  expect([blots.length, new Set(blots).size]).toEqual([30, 30]);
});
