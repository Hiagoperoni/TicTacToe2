/** Derrotas do Branco, do Troféu e do Bicho Ruim (SPEC-030 §2.5). */

import { clip, type Death } from './death-kit';
import { FLOOR, GONE, ana, arrive, beat, foe, party, play, thing, work, type FoeCue } from './finale-kit';
import { PROP_2 } from './acts-2';
import { PIECES_2 } from './set-pieces-2';
import { band, part, spotAt, type Mid } from './skit';
import { TOOLS } from './tools';

const GRAY = (k: number): Keyframe => ({ filter: `grayscale(${k}) brightness(${1 - k * 0.12})` });

export const LAST_DEATHS: Readonly<Record<'branco' | 'trofeu' | 'bicho', Death>> = {
  // Folha em branco se resolve começando a escrever: ela risca uma velha na testa dele.
  branco: {
    fall: play([
      foe([['idle', 0.12, 0.28, -0.1, 0], ['cast', 0.2, 0.28, -0.16, 5], ['idle', 0.28, 0.28, -0.08, -4], ['hit', 0.36, 0.28, 0, 4, 1.04, 0.95], ...Array.from({ length: 10 }, (_, i): FoeCue => ['hit', 0.4 + i * 0.048, 0.28 + (i % 2 === 0 ? 0.014 : -0.014), 0, i % 2 === 0 ? 2 : -2]), ['idle', 0.92, 0.28, -0.03, 0, 1.04], ['idle', 1, 0.28, 0, 0]], true),
      thing(PIECES_2.doodle, [[0, 0.28, -0.12, 0, 0.44, 0.44, GONE], [0.38, 0.28, -0.12, 0, 0.44, 0.44, { opacity: 1, clipPath: 'inset(0% 100% 0% 0%)' }], ...Array.from({ length: 9 }, (_, i): Mid => [0.42 + i * 0.05, 0.28 + (i % 2 === 0 ? 0.014 : -0.014), -0.12, i % 2 === 0 ? 2 : -2, 0.44, 0.44, { clipPath: `inset(0% ${Math.round(88 - i * 11)}% 0% 0%)` }]), [0.92, 0.28, -0.15, 0, 0.46, 0.46, { clipPath: 'inset(0% 0% 0% 0%)' }], [1, 0.28, -0.12, 0, 0.44, 0.44, { clipPath: 'inset(0% 0% 0% 0%)' }]]),
      thing(TOOLS.needle, [[0, -0.6, 0, 0, 0.3, 0.3, GONE], [0.26, -0.44, -0.2, 200, 0.4], ...Array.from({ length: 11 }, (_, i): Mid => [0.38 + i * 0.046, 0.06 + i * 0.045, i % 2 === 0 ? -0.36 : 0.1, 196 + (i % 2) * 12, 0.42]), [0.94, -0.4, -0.2, 200, 0.4], [1, -0.5, 0, 200, 0.3, 0.3, GONE]]),
      ana([...arrive('ready', -0.6), ...work('strike', 'ready', 0.38, 0.88, 11, -0.3), ['smug', 1, -0.6, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, Array.from({ length: 11 }, (_, i) => 0.38 + i * 0.046), (i, p) => {
        crew.debris.burst('ink', p(0.06 + i * 0.045, i % 2 === 0 ? -0.3 : 0.06), 5, 2.8);
        if (i % 3 === 0) crew.shake(1);
      });
    }),
    // Tendo assunto, vira avião e vai contar para alguém.
    end: play([
      foe([['idle', 0, 0.28, 0, 0], ['cast', 0.08, 0.28, -0.08, 0, 1.06], ['idle', 0.18, 0.28, 0, 0, 0.9, 0.6], ['idle', 0.24, 0.28, 0, 0, 0.7, 0.16], ['idle', 0.25, 0.28, 0, 0, 0.7, 0.16, GONE], ['idle', 1, 0.28, 0, 0, 0.7, 0.16, GONE]]),
      thing(PIECES_2.plane, [[0, 0.28, 0, 0, 0.6, 0.1, GONE], [0.24, 0.28, 0, 0, 0.7, 0.16, GONE], [0.25, 0.28, 0, 0, 0.8, 0.3], [0.32, 0.28, -0.06, -8, 0.8], [0.4, 0.1, 0.02, -4, 0.8], [0.52, 0.7, -0.4, -24, 0.7], [0.62, 0.1, -0.9, -200, 0.6], [0.72, -0.5, -0.5, -330, 0.6], [0.84, 0.6, -0.8, -380, 0.55], [1, 2.6, -1.8, -390, 0.4]]),
      ana(party(0.24), false),
    ], (crew, s) => {
      beat(crew, s, [0.24], (_, p) => {
        crew.debris.burst('blank', p(0.28, 0), 26, 5);
        crew.shake(1.8);
      });
      beat(crew, s, [0.42, 0.52, 0.62, 0.72, 0.84], (i, p) => crew.debris.burst('blank', p([0.3, 0.7, 0.1, -0.5, 0.6][i]!, [0, -0.4, -0.9, -0.5, -0.8][i]!), 5, 1.6));
    }),
  },
  // Lustrou tanto que o ouro saiu. Embaixo era lata, e lata serve para flor.
  trofeu: {
    fall: play([
      foe([['idle', 0.12, 0.26, 0, 0], ['cast', 0.3, 0.26, -0.04, 0, 1.04], ...Array.from({ length: 11 }, (_, i): FoeCue => [i < 5 ? 'cast' : 'hit', 0.36 + i * 0.045, 0.26 + (i % 2 === 0 ? 0.02 : -0.02), 0, i % 2 === 0 ? 4 : -4, 1, 1, GRAY(i / 10)]), ['hit', 0.92, 0.26, 0.08, 0, 1.1, 0.8, GRAY(1)], ['hit', 1, 0.26, 0.04, 0, 1, 0.94, GRAY(1)]], true),
      thing(PROP_2.trofeu, [[0, -0.5, 0, 0, 0.3, 0.3, GONE], [0.26, -0.3, -0.3, -20, 0.5], ...Array.from({ length: 11 }, (_, i): Mid => [0.36 + i * 0.045, 0.26 + (i % 2 === 0 ? -0.34 : 0.34), -0.36 + i * 0.07, i % 2 === 0 ? -16 : 16, 0.5]), [0.9, -0.3, 0.1, 0, 0.46], [1, -0.4, 0.2, 0, 0.4]]),
      ana([...arrive('ready', -0.6), ...work('strike', 'ready', 0.36, 0.86, 13, -0.34), ['smug', 0.94, -0.6, FLOOR, 0, 0.85], ['smug', 1, -0.6, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, Array.from({ length: 11 }, (_, i) => 0.36 + i * 0.045), (i, p) => {
        crew.debris.burst('foil', p(0.26 + (i % 2 === 0 ? -0.3 : 0.3), -0.36 + i * 0.07), 12, 4.4);
        if (i % 2 === 0) crew.shake(1);
      });
      beat(crew, s, [0.92], () => crew.shake(2.4));
    }),
    end: play([
      thing(PIECES_2.flowers, [[0, 0.26, -2.4, 0, 0.8], [0.2, 0.26, -1.6, 14, 0.8], [0.4, 0.26, -0.42, 0, 0.84, 0.66], [0.48, 0.26, -0.6, -7, 0.8, 0.86], [0.56, 0.26, -0.54, 5, 0.8], [0.66, 0.26, -0.54, -3, 0.8], [0.8, 0.26, -0.54, 2, 0.8], [1, 0.26, -0.54, 0, 0.8]]),
      foe([['hit', 0, 0.26, 0.04, 0, 1, 0.94, GRAY(1)], ['hit', 0.38, 0.26, 0.04, 0, 1, 0.94, GRAY(1)], ['hit', 0.41, 0.26, 0.1, 0, 1.14, 0.78, GRAY(1)], ['idle', 0.5, 0.26, 0.02, 0, 0.96, 1.04, GRAY(1)], ['idle', 0.6, 0.26, 0.04, 0, 1, 1, GRAY(1)], ['idle', 1, 0.26, 0.04, 0, 1, 1, GRAY(1)]]),
      ana(party(0.3, -0.62), false),
    ], (crew, s) => beat(crew, s, [0.4], (_, p) => {
      crew.debris.burst('leaf', p(0.26, -0.3), 20, 4.4);
      crew.debris.burst('heart', p(0.26, -0.5), 8, 3);
      crew.shake(2);
    })),
  },
  // Ela não bate na menina. Abaixa o capuz, e quem estava lá dentro era a Aninha.
  bicho: {
    fall: play([
      thing((s) => part(s, band(s.poses.idle, 12)), [[0.12, 0.28, 0, 0], [0.3, 0.28, 0, 0], ...Array.from({ length: 4 }, (_, i): Mid => [0.36 + i * 0.06, 0.28 + (i % 2 === 0 ? 0.02 : -0.02), 0, i % 2 === 0 ? 3 : -3]), [0.64, 0.28, 0.02, 0, 1.06, 0.94], [0.72, 0.28, 0, 0], [0.8, 0.28, 0.14, 0, 1.14, 0.6], [0.84, 0.28, 0.2, 0, 1.2, 0.4, GONE], [1, 0.28, 0.2, 0, 1.2, 0.4, GONE]], true),
      thing(PIECES_2.girl, [[0, 0.28, 0, 0, 0.7, 0.7, GONE], [0.63, 0.28, -0.04, 0, 0.74, 0.74, GONE], [0.64, 0.28, -0.04, 0, 0.76, 0.76, { ...clip(0, 46), opacity: 1 }], [0.72, 0.28, -0.06, 0, 0.78, 0.8, clip(0, 46)], [0.8, 0.28, -0.02, 0, 0.8, 0.8, clip(0, 20)], [0.86, 0.28, 0, 0, 0.82, 0.8, clip(0, 0)], [1, 0.28, 0, 0, 0.82, 0.82, clip(0, 0)]]),
      thing((s) => part(s, band(s.poses.idle, 0, 14)), [[0.12, 0.28, 0, 0], [0.3, 0.28, 0, 0], ...Array.from({ length: 4 }, (_, i): Mid => [0.36 + i * 0.06, 0.28 + (i % 2 === 0 ? 0.03 : -0.03), 0, i % 2 === 0 ? 6 : -6]), [0.64, 0.28, -0.16, 0, 0.96, 1.12], [0.72, 0.46, -0.6, 60, 0.96], [0.82, 0.8, -0.1, 150, 0.96], [0.9, 0.9, 0.3, 180, 0.96, 0.8], [1, 0.9, 0.26, 180, 0.96]], true),
      thing(PIECES_2.costume, [[0, 0.28, 0.2, 0, 0.6, 0.2, GONE], [0.82, 0.28, 0.24, 0, 0.7, 0.3, GONE], [0.84, 0.28, 0.24, 0, 0.8, 0.4], [0.92, 0.3, 0.26, 0, 0.8, 0.5], [1, 0.3, 0.26, 0, 0.8, 0.5]]),
      // Chega devagar, de mão estendida: a única luta que ela não quer ganhar.
      ana([...arrive('stand', -0.6), ['stand', 0.34, -0.5, FLOOR, 0, 0.85], ['stand', 0.44, -0.36, FLOOR, -3, 0.85], ['up', 0.56, -0.16, FLOOR, 3, 0.85], ['up', 0.64, -0.14, FLOOR - 0.06, 5, 0.87], ['stand', 0.76, -0.3, FLOOR, 0, 0.85], ['smug', 0.88, -0.32, FLOOR, 0, 0.85], ['smug', 1, -0.32, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, [0.64], (_, p) => {
        crew.debris.burst('crayon', p(0.28, -0.3), 26, 5);
        crew.debris.ring(p(0.28, -0.1), s.w * 0.7, 'y');
        crew.shake(2);
      });
      beat(crew, s, [0.84, 0.92], (i, p) => crew.debris.burst('heart', p(0.28, -0.2), 10 + i * 6, 3));
    }),
    // Duas Anas, uma em cada ponta de setenta anos, pulando juntas.
    end: play([
      thing(PIECES_2.costume, [[0, 0.3, 0.26, 0, 0.8, 0.5], [1, 0.3, 0.26, 0, 0.8, 0.5]]),
      thing(PIECES_2.girl, [[0, 0.28, 0, 0, 0.82], ...Array.from({ length: 11 }, (_, i): Mid => [0.08 + i * 0.09, 0.26, i % 2 === 0 ? -0.24 : 0.02, i % 2 === 0 ? -5 : 5, 0.82, i % 2 === 0 ? 0.86 : 0.76]), [1, 0.26, 0, 0, 0.82]]),
      ana(party(0.12, -0.36), false),
    ], (crew, s) => {
      crew.debris.rain('heart', 30, s.ms * 0.8);
      crew.debris.rain('crayon', 26, s.ms * 0.8);
      const mid = spotAt(s, -0.04, -0.5);
      // Um O e um X, finalmente no mesmo lado da folha.
      crew.debris.draw([{ x: mid.x - s.w * 0.24, y: mid.y - s.w * 0.12 }, { x: mid.x, y: mid.y + s.w * 0.12 }], 'p', s.ms * 0.08, 4, s.ms * 0.3, 90);
      crew.debris.draw([{ x: mid.x, y: mid.y - s.w * 0.12 }, { x: mid.x - s.w * 0.24, y: mid.y + s.w * 0.12 }], 'p', s.ms * 0.08, 4, s.ms * 0.38, 90);
      crew.debris.draw(Array.from({ length: 17 }, (_, i) => ({ x: mid.x + s.w * (0.24 + Math.cos(i * 0.4) * 0.13), y: mid.y + Math.sin(i * 0.4) * s.w * 0.13 })), 'e', s.ms * 0.12, 4, s.ms * 0.5, 80);
    }),
  },
};
