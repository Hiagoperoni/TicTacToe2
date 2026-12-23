// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ENEMY_IDS, INKS } from '@ttt/shared/contracts';
import { BattleScreen } from '../../src/screens/BattleScreen';
import { BLOT_COLOR, BOSS_COLORS, INK_COLORS, PAPER, foeColor } from '../../src/skins/campaign-colors';
import { drawPoster } from '../../src/pixel/poster-art';
import { COLORS } from '../../src/pixel/palette';
import { LOADOUT, manualAi } from '../battle/kit';

afterEach(cleanup);
const linear = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
const light = (hex: string) => linear(hex).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i]!, 0);
const ratio = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
function lab(hex: string) {
  const [r, g, b] = linear(hex);
  const [l, m, s] = [0.4122 * r + 0.5363 * g + 0.0515 * b, 0.2119 * r + 0.6807 * g + 0.1074 * b, 0.0883 * r + 0.2817 * g + 0.63 * b].map(Math.cbrt) as [number, number, number];
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
}
const apart = (a: string, b: string) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]!));

const foes = [BLOT_COLOR, ...ENEMY_IDS.map((id) => BOSS_COLORS[id])];

describe('SPEC-022 §2.9: cores das peças na campanha', () => {
  it('cada tinta, cada chefe e o borrão têm cor só sua', () => {
    const all = [...INKS.map((i) => INK_COLORS[i]), ...foes];
    expect(new Set(all).size).toBe(all.length);
    expect(['minion', 'elite'].map((rank) => new Set(ENEMY_IDS.map((id) => foeColor(id, rank as 'minion'))).size)).toEqual([1, 1]);
  });

  it('contraste de 3:1 no papel claro e no sombreado', () => {
    for (const color of [...Object.values(INK_COLORS), ...foes]) for (const paper of PAPER) expect(ratio(color, paper), `${color} em ${paper}`).toBeGreaterThanOrEqual(3);
  });

  it('a sua cor nunca se confunde com a do inimigo', () => {
    for (const mine of Object.values(INK_COLORS)) for (const foe of foes) expect(apart(mine, foe), `${mine} × ${foe}`).toBeGreaterThan(0.085);
  });

  it('a gota da escolha de tinta usa a mesma cor da peça', () => {
    const css = readFileSync('packages/frontend/src/styles/notebooks.css', 'utf8');
    for (const ink of INKS) expect(css).toContain(`--ink-${ink}: ${INK_COLORS[ink]};`);
  });

  it('a luta pinta o tabuleiro com a tinta e a cor do chefe', () => {
    render(<BattleScreen enemy="agiota" ink={3} loadout={LOADOUT} gold={0} result={null} seed={1} ai={manualAi().ai} inputMode="direct" pace={0} onBack={vi.fn()} onEnd={vi.fn()} />);
    const { style } = screen.getByTestId('battle-board');
    expect([style.getPropertyValue('--piece-x'), style.getPropertyValue('--piece-o')]).toEqual([INK_COLORS[3], BOSS_COLORS.agiota]);
    // Madeira, Pixel e Papel leem a tinta, não a peça.
    expect([style.getPropertyValue('--tint-x'), style.getPropertyValue('--tint-o')]).toEqual([INK_COLORS[3], BOSS_COLORS.agiota]);
  });
});

it('SPEC-022 §2.9: no cartaz, a área do texto é toda tinta escura', () => {
  const dark = ['ink', 'night1', 'night3'].map((c) => COLORS.indexOf(c as 'ink'));
  for (const [width, height, side] of [[118, 31, 21], [140, 46, 31], [141, 56, 31]] as const) {
    const s = drawPoster(width, height, side);
    for (let y = 6; y < height - 6; y++) for (let x = side + 6; x < width - side - 6; x++) expect(dark).toContain(s.pixels[y * width + x]);
  }
});
