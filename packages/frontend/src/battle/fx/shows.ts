/** O que toma a tela em volta do chefe durante o golpe (SPEC-028 §2.3): vento, enxame, cartas, tinta. */

import type { EnemyId } from '@ttt/shared/contracts';
import type { Crew } from './crew';
import { SHOWS_2 } from './shows-2';
import { SHOWS_3 } from './shows-3';
import type { Point } from './debris';
import { mix, off } from './place';
import { LAPS, lapAt, type Stage } from './stage';

export interface Cast extends Stage {
  /** Bolsa da Dona Ana. */
  readonly purse: Point;
  /** Ouro que está sendo levado. */
  readonly coins: number;
}

/** Vaivém que cobre uma área, de cima a baixo. */
export const zigzag = ({ x, y }: Point, w: number, h: number, turns: number): Point[] => Array.from({ length: turns + 1 }, (_, i) => ({ x: x + (i % 2 === 0 ? -w / 2 : w / 2), y: y - h / 2 + (h * i) / turns }));

export const SHOWS: Readonly<Record<EnemyId, (crew: Crew, s: Cast) => void>> = {
  // O lápis risca o caminho da corrida; o tombo espalha papel para todo lado.
  aprendiz: (crew, s) => {
    const [from, over] = [off(s.anchor, 0, s.star * 0.4), off(s.to, -s.dir * s.to.w * 0.6, 0)];
    const points = Array.from({ length: 9 }, (_, i) => off(mix(from, over, i / 8), 0, i % 2 === 0 ? 9 : -9));
    crew.debris.draw(points, 'k', s.ms * 0.36, 1.5, s.ms * s.lead, 50);
    crew.after(s.ms * 0.72, () => {
      crew.debris.ring(s.to, s.to.w * 0.9, 'g');
      crew.debris.burst('scrap', s.to, 34, 6);
      crew.debris.dust({ x: s.to.x, y: s.to.y + s.to.h * 0.4 }, s.to.w * 1.6, 26);
      crew.shake(4.5);
    });
  },
  // Vendaval: atravessa a tela inteira, carrega folhas e deita todas as peças.
  moinho: (crew, s) => {
    const [wait, blow] = [s.ms * (s.lead + 0.04), s.ms * (0.8 - s.lead)];
    crew.debris.gust('gust', s.dir, 90, blow, wait);
    crew.debris.gust('leaf', s.dir, 26, blow, wait + 120);
    crew.debris.gust('scrap', s.dir, 18, blow, wait + 200);
    crew.sway(s.dir, s.ms * (0.94 - s.lead), wait);
    for (const k of [0.4, 0.55, 0.7, 0.82]) crew.after(s.ms * k, () => crew.shake(1 + k * 1.6));
  },
  // As moedas saem da bolsa da Dona Ana e do tabuleiro, e chove ouro para dentro do cofre.
  agiota: (crew, s) => {
    const vault = off(s.anchor, s.dir * s.star * 0.62, s.star * 0.2);
    const [wait, pull] = [s.ms * s.lead, s.ms * (0.8 - s.lead)];
    const count = 12 + Math.min(14, s.coins * 4);
    crew.debris.stream('coin', s.purse, vault, count, 520, (pull - 300) / count, wait);
    crew.debris.stream('coin', s.to, vault, 14, 460, pull / 18, wait + 80);
    crew.debris.rain('coin', 34, pull, wait);
    crew.after(s.ms * 0.92, () => crew.debris.burst('coin', vault, 22, 5.5));
  },
  // Cada volta deixa riscos e arrasta as peças para o lado dela.
  apressado: (crew, s) => {
    for (let lap = 0; lap < LAPS; lap++) {
      const [dir, wait] = [lap % 2 === 0 ? 1 : -1, s.ms * lapAt(s, lap)];
      const span = (s.ms * (0.92 - s.lead)) / LAPS;
      crew.debris.gust('dash', dir, 16, span * 0.6, wait);
      crew.sway(dir, span * 1.5, wait, 0.8);
      crew.after(wait + span * 0.5, () => crew.shake(1.8));
    }
  },
  // Um brilho varre o reflexo, o vidro racha do meio para fora e estoura.
  espelho: (crew, s) => {
    const r = Math.min(s.to.w, s.board.w * 0.5) / 2;
    const [from, to] = [off(s.to, -r, -r * 0.2), off(s.to, r * 0.2, -r)];
    [0, 10, 26].forEach((gap) => crew.debris.draw([off(from, gap, gap), off(to, gap, gap)], 'w', 220, 2, s.ms * 0.5, 14));
    for (let i = 0; i < 7; i++) {
      const [cos, sin] = [Math.cos(i * 0.9 + 0.3), Math.sin(i * 0.9 + 0.3)];
      crew.debris.draw([s.to, off(s.to, cos * r * 0.45 - sin * 8, sin * r * 0.45 + cos * 8), off(s.to, cos * r * 1.05, sin * r * 1.05)], i % 2 === 0 ? 'k' : 'w', 200, 1.2, s.ms * 0.76, 10);
    }
    crew.after(s.ms * 0.95, () => {
      crew.debris.ring(s.to, r * 1.6, 'c');
      crew.debris.burst('shard', s.to, 54, 8);
      crew.shake(3.6);
    });
  },
  // Um enxame vem de todos os lados e cobre a peça.
  traca: (crew, s) => {
    crew.debris.flock('moth', s.to, 46, 820, (s.ms * 0.42) / 46, s.ms * s.lead * 0.6);
    crew.debris.flock('wing', s.to, 16, 900, 30, s.ms * s.lead);
    crew.after(s.ms * 0.86, () => crew.debris.burst('crumb', s.to, 24, 4.5));
  },
  // Ele atira a correspondência inteira, e tudo cai no quadrante para onde manda.
  carteiro: (crew, s) => {
    const hand = off(s.anchor, s.dir * s.star * 0.4, 0);
    crew.debris.stream('letter', hand, s.to, 34, 560, (s.ms * 0.5) / 34, s.ms * s.lead);
    crew.debris.rain('letter', 22, s.ms * 0.5, s.ms * s.lead);
    crew.after(s.ms * (s.lead + (1 - s.lead) * 0.82), () => {
      crew.debris.ring(s.to, s.to.w * 0.95, 'r');
      crew.debris.burst('letter', s.to, 20, 6);
      crew.shake(4);
    });
  },
  professora: (crew, s) => crew.debris.draw(zigzag(s.to, s.to.w, s.to.h, 6), 'r', s.ms * 0.5, 2.5, s.ms * s.lead, 30),
  // O papel vai ficando branco debaixo da borracha, e as raspas cobrem a mesa.
  autor: (crew, s) => {
    const [wait, rub] = [s.ms * (s.lead + 0.12), s.ms * 0.52];
    crew.debris.draw(zigzag(s.to, s.to.w * 0.8, s.to.h * 0.9, 9), 'w', rub, 5, wait, 26);
    for (let i = 0; i < 9; i++) crew.after(wait + (rub * i) / 9, () => {
      crew.debris.burst('rubber', off(s.to, (i % 2 === 0 ? 0.4 : -0.4) * s.to.w, (i / 9 - 0.5) * s.to.h), 9, 4.2);
      crew.shake(1.2);
    });
  },
  ...SHOWS_2,
  ...SHOWS_3,
};
