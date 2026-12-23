// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { DEFAULT_PREFERENCES, ENEMY_IDS, INKS, PIECE_COLOR_IDS, SKIN_IDS, type SkinId } from '@ttt/shared/contracts';
import { App } from '../../src/App';
import { PieceBadge } from '../../src/battle/PieceBadge';
import { FakeAi } from '../../src/mocks/fake-ai';
import { inkBlot } from '../../src/pixel/ink-art';
import { PALETTE } from '../../src/pixel/palette';
import { createWebPreferences } from '../../src/platform/web-preferences';
import { battleColors } from '../../src/skins/campaign-colors';
import { SEGMENTS, pencilStroke, woodRows } from '../../src/skins/mark-pixels';
import { SHADES, isLit } from '../../src/skins/mark-shapes';
import { pieceTint } from '../../src/skins/piece-colors';
import { SkinScope } from '../../src/skins/skin-context';
import { arcadeTexture, paperTexture, woodTexture } from '../../src/skins/textures';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const CHOSEN: readonly SkinId[] = ['wood', 'pixel', 'paper'];
const IDS = ['X', 'O', 'D'] as const;

describe('SPEC-025 §2.1: Clássica como padrão', () => {
  it('escolha feita antes de as skins serem refeitas volta à Clássica; as novas ficam', () => {
    const port = createWebPreferences();
    localStorage.setItem('ttt2:prefs:v1', JSON.stringify({ ...DEFAULT_PREFERENCES, skin: 'wood', soundEnabled: false }));
    expect(port.loadPreferences()).toMatchObject({ skin: 'classic', soundEnabled: false });
    port.savePreferences({ ...DEFAULT_PREFERENCES, skin: 'paper' });
    expect(port.loadPreferences().skin).toBe('paper');
  });
});

describe('SPEC-025 §2.2: o escolhido leva tinta', () => {
  it('a mancha é cheia e a borda deixa papel branco no meio', () => {
    const [full, ring] = [inkBlot().rows, inkBlot(2).rows];
    expect(full[12]![12]).toBe('k');
    expect(ring[12]![12]).toBe('w');
    for (const row of [...full, ...ring]) expect(row).toHaveLength(24);
  });
});

describe('SPEC-025 §2.3: Ajustes dentro da História', () => {
  it('abre por cima da História, troca a skin e volta para onde estava', () => {
    render(<App ai={new FakeAi()} />);
    fireEvent.click(screen.getByTestId('campaign-card'));
    fireEvent.click(within(screen.getByTestId('run-path')).getByTestId('story-settings'));
    expect(screen.getByTestId('settings-modal').closest('[inert]')).toBeNull();
    fireEvent.click(screen.getByTestId('settings-open-skins'));
    fireEvent.click(screen.getByTestId('skin-paper'));
    fireEvent.click(screen.getByTestId('close-skins'));
    expect(screen.getByTestId('run-path')).toBeTruthy();
    expect(createWebPreferences().loadPreferences().skin).toBe('paper');
  });
});

describe('SPEC-025 §2.4: skins refeitas', () => {
  it.each(SKIN_IDS)('%s: a etiqueta mostra a peça preenchida, sem depender do contorno', (skin) => {
    render(<SkinScope skin={skin}><PieceBadge mark="O" name="Borrão" colors={{}} turn={false} /></SkinScope>);
    expect(screen.getByTestId('piece-o').querySelectorAll('path[fill="currentColor"]').length).toBeGreaterThan(0);
  });

  it('a sombra do sprite fica sobre a peça: nada suja o buraco do O', () => {
    for (const id of IDS) for (const dot of SHADES[id]) expect(isLit(id, dot), `${id} ${dot}`).toBe(true);
  });

  it('madeira: brilho e sombra dentro da peça; o O tem buraco', () => {
    for (const id of IDS) {
      const { all, light, dark } = woodRows(id);
      const on = new Set(all.map(String));
      for (const dot of [...light, ...dark]) expect(on.has(String(dot))).toBe(true);
      expect(light.length * dark.length).toBeGreaterThan(0);
    }
    expect(woodRows('O').all.some(([x, y]) => x === 5 && y === 5)).toBe(false);
  });

  it('papel: cada risco sai em pedaços, sem repetir ponto, nas três variações', () => {
    for (const id of IDS) for (const variant of [0, 1, 2]) {
      for (const line of pencilStroke(id, variant)) {
        expect(line).toHaveLength(SEGMENTS);
        const dots = line.flatMap((s) => [...s.core, ...s.grain]).map(String);
        expect(new Set(dots).size).toBe(dots.length);
      }
    }
  });

  it('as superfícies são as mesmas a cada desenho', () => {
    for (const draw of [woodTexture, paperTexture, arcadeTexture]) expect(draw().pixels).toEqual(draw().pixels);
  });
});

/* ——— Contraste: a peça precisa de 3:1 na superfície de cada skin, clara e sombreada ——— */

type Rgb = readonly number[];
const linear = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
function toLab(hex: string): Rgb {
  const [r, g, b] = linear(hex) as [number, number, number];
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt) as [number, number, number];
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function fromLab([L, a, b]: Rgb): Rgb {
  const [l, m, s] = [L! + 0.3963377774 * a! + 0.2158037573 * b!, L! - 0.1055613458 * a! - 0.0638541728 * b!, L! - 0.0894841775 * a! - 1.291485548 * b!].map((v) => v ** 3) as [number, number, number];
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => Math.min(1, Math.max(0, v)));
}
/** `#hex` ou `color-mix(in oklab, #a N%, #b)`. */
function paint(css: string): Rgb {
  const mix = /^color-mix\(in oklab, (#\w{6}) (\d+)%, (#\w{6})\)$/.exec(css);
  if (mix === null) return linear(css);
  const [a, b, n] = [toLab(mix[1]!), toLab(mix[3]!), Number(mix[2]) / 100];
  return fromLab(a.map((v, i) => v * n + b[i]! * (1 - n)));
}
const light = (c: Rgb) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
const ratio = (a: Rgb, b: Rgb) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
const GROUND: Readonly<Record<string, readonly string[]>> = { wood: [PALETTE.wood, '#cda57c'], pixel: [PALETTE.night1, PALETTE.navy2], paper: [PALETTE.white, '#e9e9ea'] };

describe('SPEC-025 §2.4: contraste das peças', () => {
  it.each(CHOSEN)('%s: toda tinta, todo chefe e toda cor de peça', (skin) => {
    const story = INKS.flatMap((ink) => ENEMY_IDS.flatMap((foe) => (['minion', 'boss'] as const).map((rank) => battleColors(skin, ink, foe, rank) as Record<string, string>)));
    const colors = new Set([...story.flatMap((c) => [c['--piece-x']!, c['--piece-o']!]), ...PIECE_COLOR_IDS.map((id) => pieceTint(skin, id)).filter((c) => c !== null)]);
    for (const color of colors) for (const ground of GROUND[skin]!) expect(ratio(paint(color), linear(ground)), `${color} em ${ground}`).toBeGreaterThanOrEqual(3);
  });
});
