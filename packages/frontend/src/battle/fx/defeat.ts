/** A queda de cada chefe (SPEC-027 §2.6): como ele treme e de que jeito se desfaz. */

import type { EnemyId } from '@ttt/shared/contracts';
import type { Breakup, Point } from './debris';

interface Fall {
  readonly how: Breakup;
  /** Quanto gira ou entorta a cada tremor. */
  readonly wobble: readonly [turn: number, x: number, sx: number, sy: number];
  /** Pose final antes de se desfazer. */
  readonly last: string;
  readonly filter?: string;
}

export const FALLS: Readonly<Record<EnemyId, Fall>> = {
  // Amassado como o próprio rascunho.
  aprendiz: { how: 'burst', wobble: [8, 5, 0.94, 1.02], last: 'rotate(200deg) scale(0.42)' },
  // Gira até as pás se soltarem.
  moinho: { how: 'spin', wobble: [40, 0, 1, 1], last: 'rotate(1080deg) scale(1.12)' },
  // Incha de moedas e estoura.
  agiota: { how: 'burst', wobble: [4, 4, 1.08, 0.96], last: 'rotate(0deg) scale(1.5, 1.35)' },
  // Tenta fugir e se desmancha em riscos.
  apressado: { how: 'rush', wobble: [0, 16, 1.1, 0.95], last: 'translateX(36px) skewX(-24deg) scale(1.3, 0.9)' },
  // Racha e cai em cacos.
  espelho: { how: 'shatter', wobble: [2, 3, 1, 1], last: 'rotate(0deg) scale(1.06)', filter: 'brightness(1.9)' },
  // Rodopia e vira pó de asa.
  traca: { how: 'flutter', wobble: [16, 9, 0.9, 1.06], last: 'translateY(-26px) rotate(-30deg) scale(1.05)' },
  // Afunda debaixo das próprias cartas.
  carteiro: { how: 'melt', wobble: [6, 3, 1.03, 0.97], last: 'translateY(10px) scale(1.16, 0.76)' },
  // Quebra como giz.
  professora: { how: 'shatter', wobble: [3, 6, 1, 1], last: 'rotate(-10deg) scale(1.05)' },
  // Apagado de cima a baixo.
  autor: { how: 'rub', wobble: [3, 7, 1, 1], last: 'rotate(0deg) scale(1)', filter: 'contrast(0.5) brightness(1.5)' },
};
/** Borrão é tinta: escorre. */
export const BLOT_FALL: Fall = { how: 'melt', wobble: [5, 5, 1.08, 0.92], last: 'translateY(6px) scale(1.25, 0.7)' };

/** Momentos dos três tremores, de 0 a 1. */
export const SHAKES = [0.42, 0.6, 0.78] as const;

export function fallFrames({ wobble: [turn, x, sx, sy], last, filter = 'none' }: Fall, home: Point, center: Point): Keyframe[] {
  const at = ({ x: px, y }: Point, rest: string): string => `translate(${px}px, ${y}px) translate(-50%, -50%) ${rest}`;
  return [
    { offset: 0, transform: at(home, 'rotate(0deg) scale(0.3)'), easing: 'cubic-bezier(0.2, 0, 0, 1)' },
    { offset: 0.32, transform: at(center, 'rotate(0deg) scale(1)') },
    ...SHAKES.flatMap((offset, i): Keyframe[] => {
      const side = i % 2 === 0 ? 1 : -1;
      return [
        { offset, transform: at(center, `translateX(${x * side * (1 + i * 0.4)}px) rotate(${turn * side * (1 + i * 0.4)}deg) scale(${sx}, ${sy})`), filter: 'brightness(1.8)' },
        { offset: offset + 0.08, transform: at(center, `translateX(${-x * side}px) rotate(${-turn * side}deg) scale(1)`), filter: 'none' },
      ];
    }),
    { offset: 1, transform: at(center, last), filter },
  ];
}
