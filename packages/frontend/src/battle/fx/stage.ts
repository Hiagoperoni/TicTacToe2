/**
 * O chefe no palco (SPEC-028 §2.2): salta do retrato, pousa grande no canto do tabuleiro oposto ao
 * alvo e faz o número dele. Aqui fica o corpo do chefe; o que acontece em volta está em `shows.ts`.
 */

import type { EnemyId } from '@ttt/shared/contracts';
import { LEAD_MS } from '../scene';
import type { Box } from './crew';
import type { Point } from './debris';
import { mix, off } from './place';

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
  // Agachado, balançando o traseiro antes do bote.
  gato: (s) => stand(s, 13, 5, 0.07),
  // Pula na boca do fogão, cada vez mais alto.
  panela: (s) => stand(s, 15, 4, 0.1),
  diario: (s) => stand(s, 5, 6, 0.09),
  // Vai e vem no ar, sem encostar no chão.
  branco: (s) => {
    const span = 0.9 - s.lead;
    return [...enter(s, s.anchor, s.lead), ...Array.from({ length: 6 }, (_, i) => key(s.lead + (span * (i + 1)) / 7, body(off(s.anchor, (i % 2 === 0 ? 0.1 : -0.1) * s.star, (-0.08 - (i % 3) * 0.05) * s.star), i % 2 === 0 ? 7 : -7, 1 + (i % 2) * 0.05), 'ease-in-out')), ...leave(s, body(s.anchor, 0, 1))];
  },
  // Pose de campeão: devagar, para todo mundo ver.
  trofeu: (s) => stand(s, 5, 9, 0.04),
  // Sobe e desce no próprio barbante, girando; o tombo grande vem junto com o do ioiô no alvo.
  ioio: (s) => {
    const span = 0.9 - s.lead;
    return [...enter(s, s.anchor, s.lead), ...([[0.16, -0.5, 200], [0.3, 0.06, 360], [0.44, -0.36, 560], [0.6, -0.62, 720], [0.76, 0.08, 1_080], [0.84, -0.04, 1_080]] as const).map(([k, dy, turn], i) => key(s.lead + span * k, body(off(s.anchor, 0, dy * s.star), turn, dy > 0 ? 1.16 : 0.94, dy > 0 ? 0.84 : 1.08), i % 2 === 0 ? 'ease-in' : 'ease-out')), ...leave(s, body(s.anchor, 1_080, 1))];
  },
  // Serpenteia de um lado ao outro, procurando.
  meia: (s) => {
    const span = 0.9 - s.lead;
    return [...enter(s, s.anchor, s.lead), ...Array.from({ length: 8 }, (_, i) => key(s.lead + (span * (i + 1)) / 9, body(off(s.anchor, (i % 2 === 0 ? 0.12 : -0.12) * s.star, 0), i % 2 === 0 ? 12 : -12, (i % 4 < 2 ? 1 : -1) * (i % 2 === 0 ? 0.94 : 1.06), i % 2 === 0 ? 1.1 : 0.92), 'ease-in-out')), ...leave(s, body(s.anchor, 0, 1))];
  },
  // Masca, incha, incha mais, e murcha quando o puxão arrebenta.
  chiclete: (s) => {
    const at = (k: number): number => s.lead + (1 - s.lead) * k;
    return [...enter(s, s.anchor, s.lead), key(at(0.1), body(s.anchor, 0, 1.12, 0.86)), key(at(0.2), body(s.anchor, 0, 0.92, 1.1)), key(at(0.42), body(s.anchor, s.dir * 8, 1.1, 0.94), 'ease-in'), key(at(0.72), body(off(s.anchor, -s.dir * s.star * 0.16, 0), -s.dir * 18, 1.24, 0.86)), key(at(0.76), body(off(s.anchor, s.dir * s.star * 0.05, 0), s.dir * 12, 0.84, 1.18)), key(at(0.84), body(s.anchor, 0, 1.06, 0.95)), ...leave(s, body(s.anchor, 0, 1))];
  },
  // Cresce na parede, como sombra de quem chega perto da vela, e se debruça sobre a peça.
  sombra: (s) => {
    const at = (k: number): number => s.lead + (1 - s.lead) * k;
    return [...enter(s, s.anchor, s.lead), key(at(0.3), body(off(s.anchor, 0, -s.star * 0.14), 0, 1.06, 1.3), 'ease-in-out'), key(at(0.56), body(off(s.anchor, s.dir * s.star * 0.1, -s.star * 0.24), s.dir * 7, 1.2, 1.5), 'ease-in-out'), key(at(0.72), body(off(s.anchor, s.dir * s.star * 0.14, -s.star * 0.24), s.dir * 12, 1.24, 1.5), 'ease-in'), key(at(0.8), body(off(s.anchor, 0, s.star * 0.06), 0, 1.24, 0.84)), key(0.88, body(s.anchor, 0, 1)), ...leave(s, body(s.anchor, 0, 1))];
  },
  // Acompanha as passadas, inclinando o peso.
  ferro: (s) => stand(s, 6, 9, 0.05),
  // Pisa forte três vezes; depois cruza os braços.
  bicho: (s) => {
    const stomps = [0.1, 0.22, 0.34].flatMap((k, i) => {
      const at = s.lead + (1 - s.lead) * k;
      return [key(at - 0.05, body(off(s.anchor, 0, -s.star * 0.24), i % 2 === 0 ? -9 : 9, 0.94, 1.1), 'ease-in'), key(at, body(off(s.anchor, 0, s.star * 0.05), 0, 1.16, 0.82))];
    });
    return [...enter(s, s.anchor, s.lead), ...stomps, key(s.lead + (1 - s.lead) * 0.44, body(s.anchor, 0, 1)), key(s.lead + (1 - s.lead) * 0.7, body(s.anchor, -4, 1)), key(s.lead + (1 - s.lead) * 0.74, body(s.anchor, 5, 1.1, 0.9)), key(0.86, body(s.anchor, 0, 1)), ...leave(s, body(s.anchor, 0, 1))];
  },
};
