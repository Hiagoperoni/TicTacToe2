/**
 * Cada passiva entra na conta com um gesto próprio (SPEC-030 §2.4): o item salta da prateleira,
 * faz o que ele faz na vida real e joga a força dele na mão da Dona Ana.
 */

import type { ScoreStep } from '@ttt/shared/contracts';
import type { BitId } from './bits';
import type { Box, Crew } from './crew';
import type { Point } from './debris';
import { mix, off, pose } from './place';

type Gesture = 'press' | 'draw' | 'spin' | 'snap' | 'burn' | 'shake' | 'peek' | 'flap';
interface Trick {
  readonly gesture: Gesture;
  readonly bit: BitId;
  /** Cor da luz que ele joga nela. */
  readonly ray: string;
}

export const TRICKS: Readonly<Record<Exclude<ScoreStep['source'], 'base' | 'repeat'>, Trick>> = {
  esquadro: { gesture: 'draw', bit: 'chalk', ray: 'c' },
  cantoneira: { gesture: 'snap', bit: 'spark', ray: 'g' },
  emboscada: { gesture: 'peek', bit: 'ink', ray: 'p' },
  brasa: { gesture: 'burn', bit: 'flame', ray: 'g' },
  cicatriz: { gesture: 'shake', bit: 'pulp', ray: 'r' },
  miolo: { gesture: 'spin', bit: 'pulp', ray: 'r' },
  clipe: { gesture: 'snap', bit: 'spark', ray: 's' },
  margem: { gesture: 'draw', bit: 'chalk', ray: 'r' },
  cofrinho: { gesture: 'shake', bit: 'coin', ray: 'g' },
  borracha: { gesture: 'shake', bit: 'rubber', ray: 'p' },
  ultimafolha: { gesture: 'flap', bit: 'scrap', ray: 'w' },
  regua: { gesture: 'draw', bit: 'crumb', ray: 'g' },
  lupa: { gesture: 'peek', bit: 'shard', ray: 'c' },
  fita: { gesture: 'spin', bit: 'scrap', ray: 'y' },
  bilhete: { gesture: 'flap', bit: 'letter', ray: 'w' },
  elastico: { gesture: 'snap', bit: 'dash', ray: 'r' },
  carimbo: { gesture: 'press', bit: 'ink', ray: 'r' },
  grampeador: { gesture: 'press', bit: 'spark', ray: 's' },
  verniz: { gesture: 'spin', bit: 'spark', ray: 'y' },
  purpurina: { gesture: 'shake', bit: 'spark', ray: 'p' },
  folhadeouro: { gesture: 'flap', bit: 'coin', ray: 'g' },
  vegetal: { gesture: 'flap', bit: 'leaf', ray: 'e' },
  apontador: { gesture: 'spin', bit: 'scrap', ray: 'g' },
  sharp: { gesture: 'spin', bit: 'spark', ray: 'w' },
  row: { gesture: 'draw', bit: 'chalk', ray: 'y' },
  carry: { gesture: 'snap', bit: 'spark', ray: 'r' },
  chain: { gesture: 'snap', bit: 'spark', ray: 'g' },
  velha: { gesture: 'press', bit: 'ink', ray: 'l' },
  straight: { gesture: 'draw', bit: 'scrap', ray: 'w' },
  diagonal: { gesture: 'draw', bit: 'scrap', ray: 'c' },
  double: { gesture: 'flap', bit: 'scrap', ray: 'g' },
  execution: { gesture: 'press', bit: 'scrap', ray: 'r' },
  velhaMult: { gesture: 'press', bit: 'scrap', ray: 'l' },
  velhaMax: { gesture: 'press', bit: 'scrap', ray: 'l' },
  chainMult: { gesture: 'snap', bit: 'scrap', ray: 'g' },
  carbono: { gesture: 'flap', bit: 'ink', ray: 'n' },
  compasso: { gesture: 'spin', bit: 'chalk', ray: 'g' },
  tesoura: { gesture: 'snap', bit: 'scrap', ray: 's' },
  matamoscas: { gesture: 'press', bit: 'moth', ray: 'e' },
  caneta: { gesture: 'draw', bit: 'ink', ray: 'r' },
  rabisco: { gesture: 'draw', bit: 'scrap', ray: 'l' },
  shell: { gesture: 'shake', bit: 'ink', ray: 'n' },
  defuse: { gesture: 'snap', bit: 'steam', ray: 'y' },
  shine: { gesture: 'press', bit: 'foil', ray: 'y' },
  slant: { gesture: 'peek', bit: 'dash', ray: 'c' },
  blast: { gesture: 'press', bit: 'flame', ray: 'r' },
  chainStart: { gesture: 'snap', bit: 'scrap', ray: 'g' },
};

/** `up`: onde ele se apresenta; `home`: a prateleira. */
type Way = (home: Point, up: Point, w: number) => Keyframe[];
const key = (offset: number, at: Point, scale: number, turn = 0, sx = 1, easing = 'ease-in-out'): Keyframe => ({ offset, opacity: 1, transform: pose(at, scale, turn, sx), easing });
const GESTURES: Readonly<Record<Gesture, Way>> = {
  press: (home, up, w) => [key(0, home, 0.5), key(0.3, off(up, 0, -w * 0.7), 1.5, -14, 1, 'ease-in'), key(0.44, up, 1.35, 0, 1.25), key(0.6, up, 1.3), key(0.72, off(up, 0, -w * 0.3), 1.2, 8), key(1, home, 0.5)],
  draw: (home, up, w) => [key(0, home, 0.5), key(0.26, off(up, -w * 0.7, w * 0.3), 1.3, -20), key(0.52, off(up, w * 0.7, -w * 0.4), 1.3, 12), key(0.68, up, 1.2, 0), key(1, home, 0.5)],
  spin: (home, up) => [key(0, home, 0.5), key(0.26, up, 1.4, 180, 1, 'linear'), key(0.68, up, 1.4, 900), key(1, home, 0.5, 1_080)],
  snap: (home, up, w) => [key(0, home, 0.5), key(0.24, off(up, 0, w * 0.2), 1.1, 0, 1.6), key(0.4, up, 1.2, 0, 1.9, 'ease-out'), key(0.46, off(up, 0, -w * 0.4), 1.5, 14, 0.6), key(0.58, up, 1.3, -10, 1.15), key(0.7, up, 1.3), key(1, home, 0.5)],
  burn: (home, up, w) => [key(0, home, 0.5), key(0.28, up, 1.3), key(0.36, off(up, 0, -w * 0.1), 1.5, -6), key(0.44, up, 1.35, 6), key(0.52, off(up, 0, -w * 0.14), 1.6, -5), key(0.66, up, 1.35, 4), key(1, home, 0.5)],
  shake: (home, up, w) => [key(0, home, 0.5), key(0.24, off(up, 0, -w * 0.3), 1.4), ...[0.32, 0.4, 0.48, 0.56, 0.64].map((k, i) => key(k, off(up, 0, i % 2 === 0 ? 0 : -w * 0.25), 1.35, i % 2 === 0 ? 24 : -24)), key(1, home, 0.5)],
  peek: (home, up, w) => [key(0, home, 0.5), key(0.24, off(up, -w * 0.5, 0), 1.2, -18), key(0.44, off(up, w * 0.4, -w * 0.1), 1.6, 10), key(0.62, up, 1.7), key(0.72, up, 1.5), key(1, home, 0.5)],
  flap: (home, up, w) => [key(0, home, 0.5), ...[0.16, 0.28, 0.4, 0.52, 0.64].map((k, i) => key(k, off(mix(home, up, Math.min(1, 0.4 + i * 0.2)), i % 2 === 0 ? -w * 0.3 : w * 0.3, i % 2 === 0 ? 0 : -w * 0.2), 1.35, i % 2 === 0 ? -20 : 20, i % 2 === 0 ? 1 : 0.5)), key(1, home, 0.5)],
};

/** `hand`: onde a Dona Ana segura o golpe. */
export function playTrick(crew: Crew, source: keyof typeof TRICKS, el: HTMLElement | null, home: Box, hand: Box, ms: number): void {
  const { gesture, bit, ray } = TRICKS[source];
  const w = Math.max(30, home.w * 1.1);
  const up = off(mix(home, hand, 0.36), 0, -w * 0.9);
  if (el !== null) {
    el.style.width = `${w}px`;
    crew.play(el, GESTURES[gesture](home, up, w), ms, { fill: 'both' });
  }
  crew.after(ms * 0.44, () => {
    crew.debris.burst(bit, up, 9, 2.6);
    crew.debris.stream('spark', up, hand, 7, ms * 0.4, 14);
    crew.debris.draw([up, hand], ray, ms * 0.22, 1.2, 0, 7);
  });
  crew.after(ms * 0.8, () => crew.debris.ring(hand, hand.w * 0.5, ray));
}
