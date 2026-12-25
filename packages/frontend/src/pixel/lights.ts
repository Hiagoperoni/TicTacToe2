/**
 * Onde ficam as luzes de cada cenário (SPEC-022 §2.3), em pixels do jogo. A parede e o caderno
 * leem daqui: por isso o mesmo feixe atravessa os dois sem quebrar.
 */

import type { Color } from './palette';
import { NOON, slantOf, type Sky } from './sky';
import { bayer, type Lamp } from './surface';

export type Light = 'day' | 'night';
export type SceneId = 'attic' | 'desk' | 'stall';

/** Feixe de uma janela redonda: o centro anda `slant` por linha e o raio dobra ao fim de `length`. */
export interface Beam extends Lamp {
  readonly slant: number;
  readonly length: number;
}

export const paneOf = (width: number): Lamp =>
  width >= 300 ? { x: Math.min(width - 32, Math.floor(width / 2) + 150), y: 42, radius: 24 } : { x: width - 38, y: 46, radius: 18 };

export function beamOf(scene: SceneId, width: number, height: number, sky: Sky = NOON): Beam {
  const slant = slantOf(sky);
  if (scene === 'attic') {
    const pane = paneOf(width);
    return { ...pane, slant, length: height - pane.y };
  }
  // Na mesa vista de perto a janela fica fora da tela, acima.
  const radius = Math.round(width * 0.07);
  return { x: Math.round(width * 0.87), y: -radius - FRAME, radius, slant, length: height + radius };
}

/** Centro da luz do abajur, no mesmo lugar em que cada cenário o desenha. */
export function lampOf(scene: SceneId, width: number, height: number): Lamp {
  const middle = Math.floor(width / 2);
  if (scene === 'attic') return width >= 300 ? { x: Math.max(24, middle - 190), y: Math.floor(height * 0.45) - 37, radius: 230 } : { x: 30, y: Math.min(100, Math.floor(height * 0.26)) - 50, radius: 190 };
  if (width < 300 || width <= height) return { x: Math.floor(width * 0.35), y: 0, radius: 190 };
  return { x: scene === 'desk' ? Math.max(30, middle - 150) : Math.max(24, middle - 188), y: 25, radius: 230 };
}

/** Moldura da janela: ela mesma não recebe o feixe. */
const FRAME = 3;
/** Onde a única travessa da janela cai, em parte do comprimento do feixe. */
const CROSSBAR = 0.48;

/**
 * Quanto do feixe chega ao ponto, de 0 a 1. A luz sai pela curva da janela, tangente a ela; a cruz
 * da grade projeta um corte ao comprido e um atravessado, e a borda amacia com a distância.
 */
export function beamAt({ x, y, radius, slant, length }: Beam, px: number, py: number): number {
  const [dx, dy] = [px - x, py - y];
  const unit = Math.hypot(slant, 1);
  const along = (dx * slant + dy) / unit;
  if (along <= 0 || Math.hypot(dx, dy) < radius + FRAME) return 0;
  const far = along / length;
  const side = Math.abs(dx - dy * slant) / unit;
  const inside = radius * (1 + far) - side;
  if (inside <= 0) return 0;
  const bar = 1 + far;
  if (side < bar || Math.abs(dy - length * CROSSBAR) < bar) return 0;
  return Math.min(1, inside / (3 + far * 9));
}

/** Largura da passagem pontilhada do abajur: o resto é cor lisa, para o texto não chiar. */
const SOFT = 32;

/** Tintas que multiplicam o que está embaixo. Nenhuma é mais escura que `paper1`: o texto segue AA. */
export const LIGHT_TINTS = {
  day: { ray: 'glow', shade: 'silver' },
  night: { ray: 'white', shade: 'silver', lamp: 'glow' },
} as const satisfies Record<Light, Readonly<Record<string, Color>>>;

export interface Area {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Luz sobre o papel que ocupa `area` do cenário, um tom por ponto. */
export function pageLight(area: Area, scene: SceneId, size: { readonly width: number; readonly height: number }, light: Light, sky: Sky = NOON): Color[] {
  const beam = beamOf(scene, size.width, size.height, sky);
  const lamp = lampOf(scene, size.width, size.height);
  const { ray, shade } = LIGHT_TINTS[light];
  const out: Color[] = [];
  for (let j = 0; j < area.height; j++) {
    for (let i = 0; i < area.width; i++) {
      const [x, y] = [area.x + i, area.y + j];
      const dot = bayer(x, y);
      if (beamAt(beam, x, y) * 16 > dot) out.push(ray);
      else if (light === 'night' && ((lamp.radius * 0.72 - Math.hypot(x - lamp.x, y - lamp.y)) / SOFT) * 16 > dot) out.push(LIGHT_TINTS.night.lamp);
      else out.push(shade);
    }
  }
  return out;
}
