/** O que toma a tela durante o poder dos chefes novos (SPEC-030 §2.4). */

import type { Newcomer } from './acts-2';
import type { Crew } from './crew';
import type { Point } from './debris';
import { off } from './place';
import type { Cast } from './shows';

const circle = ({ x, y }: Point, r: number, n = 25): Point[] => Array.from({ length: n }, (_, i) => ({ x: x + Math.cos((i / (n - 1)) * Math.PI * 2) * r, y: y + Math.sin((i / (n - 1)) * Math.PI * 2) * r }));

export const SHOWS_2: Readonly<Record<Newcomer, (crew: Crew, s: Cast) => void>> = {
  // Três arranhões quando a peça vai embora, e pelo por toda parte.
  gato: (crew, s) => {
    const at = (k: number): number => s.ms * (s.lead + (1 - s.lead) * k);
    for (const k of [0.34, 0.5]) crew.after(at(k), () => {
      crew.debris.ring(s.to, s.to.w * 0.9, 'p');
      crew.shake(1);
    });
    crew.after(at(0.78), () => {
      const r = s.to.w * 1.1;
      for (const dx of [-0.5, 0, 0.5]) crew.debris.draw([off(s.to, dx * r - r * 0.5, -r), off(s.to, dx * r + r * 0.6, r)], 'w', 130, 2, 0, 24);
      crew.debris.burst('fur', s.to, 22, 5);
      crew.shake(3);
    });
    crew.debris.gust('fur', s.dir, 14, s.ms * 0.5, s.ms * s.lead);
  },
  // O apito sobe, o vapor escapa, e o feijão vai parar no teto.
  panela: (crew, s) => {
    const at = (k: number): number => s.ms * (s.lead + (1 - s.lead) * k);
    for (let i = 0; i < 9; i++) crew.after(at(0.34 + i * 0.06), () => {
      crew.debris.burst('steam', off(s.to, (i % 2 === 0 ? -0.4 : 0.4) * s.to.w, -s.to.h * 0.3), 5 + i, 2 + i * 0.35);
      crew.shake(0.7 + i * 0.2);
    });
    crew.after(at(0.89), () => {
      crew.glow(s.to, s.to.w * 1.6, 'g', 420);
      crew.debris.burst('bean', s.to, 60, 9);
      crew.debris.burst('flame', s.to, 34, 6);
      crew.debris.burst('steam', s.to, 40, 5, 60);
      for (const [i, letter] of ['w', 'y', 'r'].entries()) crew.debris.ring(s.to, s.to.w * (0.7 + i * 0.4), letter, i * 60);
      crew.debris.dust(off(s.to, 0, s.to.h * 0.4), s.to.w * 2, 34);
      crew.shake(6);
    });
  },
  // Duas correntes atravessam o quadrante, esticam, e o cadeado fecha.
  diario: (crew, s) => {
    const at = (k: number): number => s.ms * (s.lead + (1 - s.lead) * k);
    const r = s.to.w * 0.6;
    const links = (a: Point, b: Point): Point[] => Array.from({ length: 13 }, (_, i) => off({ x: a.x + ((b.x - a.x) * i) / 12, y: a.y + ((b.y - a.y) * i) / 12 }, i % 2 === 0 ? 3 : -3, i % 2 === 0 ? -3 : 3));
    crew.debris.draw(links(off(s.to, -r, -r), off(s.to, r, r)), 'S', s.ms * 0.14, 3, at(0.24), 46);
    crew.debris.draw(links(off(s.to, r, -r), off(s.to, -r, r)), 'S', s.ms * 0.14, 3, at(0.4), 40);
    for (const k of [0.36, 0.52]) crew.after(at(k), () => crew.shake(1.4));
    crew.after(at(0.62), () => {
      crew.debris.ring(s.to, s.to.w * 0.9, 'g');
      crew.debris.burst('spark', s.to, 20, 5);
      crew.debris.burst('heart', s.to, 12, 4);
      crew.shake(4);
    });
  },
  // Neblina de papel: tudo clareia, e ninguém lembra o que havia ali.
  branco: (crew, s) => {
    const [wait, blow] = [s.ms * s.lead, s.ms * (0.8 - s.lead)];
    crew.debris.gust('blank', s.dir, 60, blow, wait);
    crew.debris.rain('blank', 40, blow, wait);
    crew.sway(s.dir, blow, wait, 0.4);
    for (let i = 0; i < 5; i++) crew.debris.ring(s.to, s.to.w * (1.3 - i * 0.2), 'w', wait + (blow * i) / 5);
    crew.after(s.ms * 0.86, () => crew.debris.burst('blank', s.to, 34, 4.4));
  },
  // Holofote, raio de luz girando e um brilho que ofusca a tela.
  trofeu: (crew, s) => {
    const [wait, rub] = [s.ms * s.lead, s.ms * (0.84 - s.lead)];
    for (let i = 0; i < 10; i++) crew.after(wait + (rub * i) / 10, () => crew.debris.burst('spark', off(s.anchor, (i % 2 === 0 ? -0.3 : 0.3) * s.star, (-0.34 + i * 0.06) * s.star), 6, 3));
    crew.after(s.ms * 0.84, () => {
      crew.glow(s.anchor, s.star * 1.5, 'y', 620);
      for (let i = 0; i < 12; i++) {
        const [cos, sin] = [Math.cos(i * 0.5236), Math.sin(i * 0.5236)];
        const [near, far] = [s.star * 0.55, s.star * (i % 2 === 0 ? 1.5 : 1.05)];
        crew.debris.draw([off(s.anchor, cos * near, sin * near), off(s.anchor, cos * far, sin * far)], i % 2 === 0 ? 'y' : 'w', 120, 2.4, i * 14, 22);
      }
      crew.debris.ring(s.anchor, s.star, 'y');
      crew.debris.rain('foil', 34, s.ms * 0.16);
      crew.shake(1.6);
    });
  },
  // Birra: três pisões que balançam o tabuleiro, e giz de cera para todo lado.
  bicho: (crew, s) => {
    const at = (k: number): number => s.ms * (s.lead + (1 - s.lead) * k);
    [0.1, 0.22, 0.34].forEach((k, i) => crew.after(at(k), () => {
      const feet = off(s.anchor, (i % 2 === 0 ? -0.2 : 0.2) * s.star, s.star * 0.46);
      crew.debris.dust(feet, s.star * 1.2, 16);
      crew.debris.burst('crayon', feet, 12, 5);
      crew.shake(2.6 + i * 0.7);
      crew.sway(i % 2 === 0 ? 1 : -1, s.ms * 0.12, 0, 0.7);
    }));
    crew.after(at(0.72), () => {
      crew.debris.burst('heart', s.anchor, 26, 5);
      crew.debris.ring(s.anchor, s.star * 0.7, 'p');
      crew.debris.draw(circle(s.anchor, s.star * 0.6), 'e', 260, 2.6, 0, 30);
    });
  },
};
