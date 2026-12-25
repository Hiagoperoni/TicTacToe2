/**
 * O chefe no palco (SPEC-028 §2.2): salta do retrato, pousa grande no canto do tabuleiro oposto ao
 * alvo e faz o número dele. Aqui fica o corpo do chefe; o que acontece em volta está em `shows.ts`.
 */

import type { EnemyId } from '@ttt/shared/contracts';
import { LEAD_MS } from '../scene';
import type { Box } from './crew';
import type { Point } from './debris';
import { mix, off } from './props';

export interface Stage {
  /** Retrato do chefe, de onde ele sai. */
  readonly home: Box;
  /** Onde ele pousa. */
  readonly anchor: Point;
  readonly to: Box;
  readonly board: Box;
  /** Lado do chefe no palco. */
  readonly star: number;
  /** Largura da tela. */
  readonly width: number;
  readonly ms: number;
  /** Fração da cena gasta no salto de entrada. */
  readonly lead: number;
  /** Para que lado ele olha: 1 = direita. */
  readonly dir: 1 | -1;
}

export function stageOf(home: Box, to: Box, board: Box, room: Box, ms: number): Stage {
  const star = Math.min(260, Math.max(110, board.w * 0.46));
  const side = to.x > board.x + 1 ? -1 : 1;
  const x = Math.min(room.w - star / 2, Math.max(star / 2, board.x + side * (board.w / 2 - star * 0.12)));
  const y = Math.max(star * 0.52, board.y - board.h / 2 + star * 0.42);
  return { home, anchor: { x, y }, to, board, star, width: room.w, ms, lead: LEAD_MS / ms, dir: side === 1 ? -1 : 1 };
}

export const body = ({ x, y }: Point, turn = 0, sx = 1, sy = sx): string => `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${turn}deg) scale(${sx}, ${sy})`;
const key = (offset: number, transform: string, easing = 'linear'): Keyframe => ({ offset, transform, easing, opacity: 1 });

/** Sai do retrato, sobe e cai no lugar, amassando. */
export const enter = ({ home, star }: Pick<Stage, 'home' | 'star'>, at: Point, lead: number, scale = 1): Keyframe[] => [
  key(0, body(home, 0, home.w / star), 'ease-out'),
  key(lead * 0.5, body(mix(home, at, 0.6, star * 0.35), -8, scale * 0.9), 'ease-in'),
  key(lead * 0.86, body(off(at, 0, star * scale * 0.1), 0, scale * 1.28, scale * 0.72), 'ease-out'),
  key(lead, body(at, 0, scale)),
];
export const leave = ({ home, star }: Pick<Stage, 'home' | 'star'>, from: string, at = 0.92): Keyframe[] => [key(at, from, 'ease-in'), key(1, body(home, 0, home.w / star))];

/** Parado no lugar, pulsando no ritmo do golpe. `tilt` inclina para o alvo. */
function stand(s: Stage, beats: number, tilt: number, stretch: number): Keyframe[] {
  const span = 0.9 - s.lead;
  return [
    ...enter(s, s.anchor, s.lead),
    ...Array.from({ length: beats }, (_, i) => {
      const at = s.lead + (span * (i + 1)) / (beats + 1);
      return i % 2 === 0 ? key(at, body(s.anchor, s.dir * tilt, 1 + stretch, 1 - stretch)) : key(at, body(off(s.anchor, 0, -s.star * 0.04), -s.dir * tilt * 0.4, 1 - stretch * 0.6, 1 + stretch));
    }),
    ...leave(s, body(s.anchor, 0, 1)),
  ];
}

/** Lados da tela por onde o Apressado passa, de cima para baixo. */
export const LAPS = 4;
export const lapAt = (s: Stage, lap: number): number => s.lead + ((0.92 - s.lead) * lap) / LAPS;

export const STAR: Readonly<Record<EnemyId, (s: Stage) => Keyframe[]>> = {
  // Corre até o quadrante, tropeça e cai de cara nele.
  aprendiz: (s) => {
    const over = off(s.to, -s.dir * s.to.w * 0.75, -s.to.h * 0.35);
    const small = Math.min(1, (s.to.w * 1.05) / s.star);
    const steps = 5;
    return [
      ...enter(s, s.anchor, s.lead),
      ...Array.from({ length: steps }, (_, i) => key(s.lead + (0.36 * (i + 1)) / (steps + 1), body(mix(s.anchor, over, (i + 1) / (steps + 1), i % 2 === 0 ? 18 : 0), i % 2 === 0 ? 10 : -10, 1 + (small - 1) * ((i + 1) / steps)))),
      key(s.lead + 0.36, body(over, s.dir * 24, small), 'ease-in'),
      key(0.72, body(s.to, s.dir * 92, small * 1.1, small * 0.86)),
      key(0.86, body(s.to, s.dir * 86, small)),
      ...leave(s, body(off(s.to, 0, -20), 0, small), 0.93),
    ];
  },
  moinho: (s) => stand(s, 9, 3, 0.03),
  agiota: (s) => stand(s, 9, 7, 0.08),
  // Cruza a tela de um lado a outro, cada vez mais embaixo.
  apressado: (s) => {
    const y = (lap: number): number => s.board.y + s.board.h * (-0.36 + (0.72 * lap) / (LAPS - 1));
    return [
      ...enter(s, s.anchor, s.lead * 0.94),
      ...Array.from({ length: LAPS }, (_, lap) => {
        const right = lap % 2 === 0;
        const [a, b] = [{ x: right ? -s.star : s.width + s.star, y: y(lap) }, { x: right ? s.width + s.star : -s.star, y: y(lap) }];
        // O desenho corre para a direita; na volta, vira.
        const face = (p: Point): string => body(p, right ? -6 : 6, right ? 1.15 : -1.15, 0.9);
        return [key(lapAt(s, lap) + 0.001, face(a)), key(lapAt(s, lap + 1) - 0.004, face(b))];
      }).flat(),
      ...leave(s, body(off(s.home, 0, -s.star), 0, 0.5), 0.94),
    ];
  },
  espelho: (s) => stand(s, 3, 5, 0.04),
  traca: (s) => stand(s, 11, 8, 0.05),
  carteiro: (s) => stand(s, 9, 14, 0.07),
  professora: (s) => stand(s, 5, 8, 0.05),
  autor: (s) => stand(s, 7, 6, 0.05),
};
