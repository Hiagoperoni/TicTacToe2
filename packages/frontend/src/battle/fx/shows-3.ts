/** O que toma a tela durante o poder dos chefes da SPEC-039. */

import type { Rookie } from './acts-3';
import type { Crew } from './crew';
import type { Point } from './debris';
import { mix, off } from './place';
import type { Cast } from './shows';

/** Corda que cede no meio, como varal. */
const rope = (a: Point, b: Point, sag: number): Point[] => Array.from({ length: 13 }, (_, i) => off(mix(a, b, i / 12), 0, Math.sin((i / 12) * Math.PI) * sag));

export const SHOWS_3: Readonly<Record<Rookie, (crew: Crew, s: Cast) => void>> = {
  // O barbante risca a tela; no fundo da descida, o tabuleiro inteiro afunda junto.
  ioio: (crew, s) => {
    const at = (k: number): number => s.ms * (s.lead + (1 - s.lead) * k);
    const hand = off(s.to, 0, -s.to.h * 2.6);
    crew.debris.draw([hand, off(s.to, 0, -s.to.h * 0.3)], 'w', s.ms * 0.12, 1.4, at(0.16), 34);
    for (const k of [0.34, 0.42, 0.5]) crew.after(at(k), () => {
      crew.debris.ring(s.to, s.to.w * 0.7, 'g');
      crew.debris.burst('thread', s.to, 6, 3);
    });
    crew.debris.draw([hand, off(s.to, 0, s.to.h * 0.2)], 'w', s.ms * 0.06, 2, at(0.66), 30);
    crew.after(at(0.78), () => {
      crew.debris.ring(s.to, s.to.w * 1.1, 'r');
      crew.debris.burst('thread', s.to, 18, 5);
      crew.debris.dust(off(s.to, 0, s.to.h * 0.46), s.to.w * 1.5, 24);
      crew.shake(4.2);
    });
  },
  // Um varal cruza o tabuleiro, meias passam correndo, e o vento da troca balança tudo.
  meia: (crew, s) => {
    const at = (k: number): number => s.ms * (s.lead + (1 - s.lead) * k);
    const [w, h] = [s.board.w * 0.62, s.board.h];
    for (const [i, dy] of [-0.34, 0.02].entries()) crew.debris.draw(rope(off(s.board, -w, dy * h), off(s.board, w, dy * h), h * 0.09), i === 0 ? 'w' : 'o', s.ms * 0.16, 1.6, at(0.04 + i * 0.1), 60);
    crew.debris.gust('wool', s.dir, 30, s.ms * 0.46, at(0.16));
    crew.debris.gust('wool', -s.dir, 30, s.ms * 0.46, at(0.3));
    crew.sway(s.dir, s.ms * 0.3, at(0.2), 0.7);
    crew.sway(-s.dir, s.ms * 0.3, at(0.5), 0.7);
    crew.after(at(0.8), () => {
      crew.debris.ring(s.to, s.to.w * 0.8, 'e');
      crew.debris.burst('wool', s.to, 30, 6);
      crew.shake(3);
    });
  },
  // Fios esticam do chefe até a casa; quando o puxão arrebenta, chove goma.
  chiclete: (crew, s) => {
    const at = (k: number): number => s.ms * (s.lead + (1 - s.lead) * k);
    const mouth = off(s.anchor, s.dir * s.star * 0.2, s.star * 0.1);
    crew.after(at(0.42), () => {
      crew.debris.burst('gum', s.to, 22, 5);
      crew.debris.ring(s.to, s.to.w * 0.8, 'p');
      crew.shake(2.6);
    });
    [-1, 0, 1].forEach((d) => crew.debris.draw(rope(off(mouth, 0, d * 9), off(s.to, d * s.to.w * 0.18, 0), s.star * (0.12 + Math.abs(d) * 0.06)), d === 0 ? 'p' : 'R', s.ms * 0.12, 2.4 - Math.abs(d) * 0.7, at(0.5), 14));
    crew.after(at(0.74), () => {
      crew.debris.burst('gum', mix(s.to, mouth, 0.5), 30, 6);
      crew.debris.burst('gum', s.to, 16, 3.4);
      crew.shake(3.4);
    });
  },
  // A luz do quarto cai; fiapos de penumbra correm pelo chão até a peça, e ela troca de dono.
  sombra: (crew, s) => {
    const at = (k: number): number => s.ms * (s.lead + (1 - s.lead) * k);
    crew.debris.flock('gloom', s.to, 60, 900, (s.ms * 0.4) / 60, s.ms * s.lead * 0.5);
    crew.debris.stream('gloom', off(s.anchor, 0, s.star * 0.44), s.to, 40, 620, (s.ms * 0.4) / 40, at(0.08));
    for (const [i, k] of [0.3, 0.44, 0.58].entries()) crew.after(at(k), () => {
      crew.debris.ring(s.to, s.to.w * (1.5 - i * 0.3), 'L');
      crew.shake(0.8 + i * 0.4);
    });
    crew.after(at(0.8), () => {
      crew.glow(s.to, s.to.w * 1.2, 'l', 480);
      crew.debris.burst('gloom', s.to, 44, 5.4);
      crew.debris.ring(s.to, s.to.w, 'y', 60);
      crew.shake(4);
    });
  },
  // Cada passada solta uma nuvem de vapor e deixa o papel liso atrás.
  ferro: (crew, s) => {
    const at = (k: number): number => s.ms * (s.lead + (1 - s.lead) * k);
    const [w, h] = [s.to.w * 0.4, s.to.h * 0.32];
    for (const [i, [from, to]] of ([[0.12, 0.34], [0.4, 0.6], [0.66, 0.88]] as const).entries()) {
      const way = i % 2 === 0 ? 1 : -1;
      const y = (i - 1) * h;
      crew.debris.draw([off(s.to, -w * way, y), off(s.to, w * way, y)], 'w', s.ms * (to - from) * (1 - s.lead), 7, at(from), 12);
      for (let n = 0; n < 6; n++) crew.after(at(from + ((to - from) * n) / 5), () => {
        const spot = off(s.to, (-w + (2 * w * n) / 5) * way, y);
        crew.debris.burst('steam', spot, 7, 3);
        crew.debris.burst('ember', spot, 3, 3);
      });
      crew.after(at(from), () => crew.shake(1.6));
    }
    crew.after(at(0.9), () => {
      crew.debris.ring(s.to, s.to.w * 0.6, 'w');
      crew.debris.burst('steam', s.to, 46, 6);
      crew.shake(3.4);
    });
  },
};
