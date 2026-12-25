/** Derrotas do Gato, da Panela e do Diário (SPEC-030 §2.5): ela resolve com o que tem em casa. */

import { type Death } from './death-kit';
import { FLOOR, GONE, ana, arrive, beat, foe, party, play, thing } from './finale-kit';

import { PIECES_2 } from './set-pieces-2';
import { band, part, slice, type Mid } from './skit';
import { TOOLS } from './tools';

export const HOUSE_DEATHS: Readonly<Record<'gato' | 'panela' | 'diario', Death>> = {
  // Nenhum gato resiste a uma caixa vazia. Ela só fecha a tampa.
  gato: {
    fall: play([
      thing(PIECES_2.box, [[0, 0.34, 1.8, 0, 0.9], [0.14, 0.34, 1.4, 0, 0.9], [0.26, 0.34, 0.12, 0, 1, 0.78], [0.31, 0.34, 0.08, 0, 0.9], [0.62, 0.34, 0.08, 0, 0.9], [0.66, 0.34, 0.12, 0, 1.06, 0.76], [0.72, 0.34, 0.08, 0, 0.9], [0.85, 0.34, 0.08, 0, 0.9], [0.86, 0.34, 0.08, 0, 0.9, 0.9, GONE], [1, 0.34, 0.08, 0, 0.9, 0.9, GONE]]),
      foe([['idle', 0.12, 1, 0, 0, 0.8], ['idle', 0.3, 1, 0.02, 0, 0.8], ['cast', 0.36, 1, -0.04, -6, 0.84], ['idle', 0.42, 0.9, 0.08, 6, 0.92, 0.66], ['idle', 0.46, 0.9, 0.08, -5, 0.92, 0.66], ['idle', 0.5, 0.9, 0.08, 6, 0.92, 0.66], ['idle', 0.54, 0.9, 0.08, -5, 0.92, 0.66], ['cast', 0.6, 0.62, -0.7, -26, 0.8, 0.9], ['idle', 0.66, 0.34, -0.12, 0, 0.8, 0.56], ['idle', 0.72, 0.34, -0.22, 0, 0.72], ['idle', 0.78, 0.34, -0.2, 5, 0.72], ['idle', 0.84, 0.34, -0.12, 0, 0.72, 0.6], ['idle', 0.86, 0.34, 0, 0, 0.6, 0.4, GONE], ['idle', 1, 0.34, 0, 0, 0.6, 0.4, GONE]], true),
      thing(PIECES_2.shutBox, [[0, 0.34, 0.08, 0, 0.9, 0.9, GONE], [0.85, 0.34, 0.08, 0, 0.9, 0.9, GONE], [0.86, 0.34, 0.1, 0, 1.04, 0.76], [0.92, 0.34, 0.04, 0, 0.88, 0.96], [1, 0.34, 0.08, 0, 0.9]]),
      ana([...arrive('up', -0.5), ['ready', 0.32, -0.56, FLOOR, 0, 0.85], ['smug', 0.42, -0.56, FLOOR, 0, 0.85], ['smug', 0.72, -0.56, FLOOR, 0, 0.85], ['up', 0.8, -0.2, FLOOR - 0.3, 10, 0.85], ['strike', 0.86, -0.12, FLOOR - 0.1, 14, 0.9], ['smug', 0.96, -0.5, FLOOR, 0, 0.85], ['smug', 1, -0.5, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, [0.26, 0.66, 0.86], (i, p) => {
        crew.debris.dust(p(0.34, 0.46), s.w * 1.2, 10 + i * 6);
        crew.debris.burst(i === 0 ? 'crumb' : 'fur', p(0.34, 0), 8 + i * 6, 3.6);
        crew.shake(1.4 + i * 0.8);
      });
    }),
    // De dentro da caixa vem um ronronado. Ninguém vai falar sobre isso.
    end: play([
      thing(PIECES_2.shutBox, [[0, 0.34, 0.08, 0, 0.9], ...Array.from({ length: 14 }, (_, i): Mid => [0.06 + i * 0.05, 0.34 + (i % 2 === 0 ? 0.008 : -0.008), 0.08, i % 2 === 0 ? 1 : -1, 0.9, i % 4 < 2 ? 0.93 : 0.88]), [1, 0.34, 0.08, 0, 0.9]]),
      ana(party(0.12, -0.56), false),
    ], (crew, s) => beat(crew, s, [0.05, 0.25, 0.45, 0.65], (_, p) => {
      crew.debris.burst('heart', p(0.34, -0.3), 7, 2.2);
      crew.debris.ring(p(0.34, 0.08), s.w * 0.6, 'p');
    })),
  },
  // Tirou o pino, acabou a braveza. O feijão, por sinal, ficou ótimo.
  panela: {
    fall: play([
      thing((s) => part(s, band(s.poses.cast, 6)), () => [[0.12, 0.24, 0, 0], ...Array.from({ length: 8 }, (_, i): Mid => [0.2 + i * 0.03, 0.24 + (i % 2 === 0 ? 0.015 : -0.015), 0, i % 2 === 0 ? 3 : -3, 1.02 + i * 0.01]), [0.46, 0.24, 0.05, 0, 1.14, 0.84], ...Array.from({ length: 9 }, (_, i): Mid => [0.5 + i * 0.045, 0.24 + (i % 2 === 0 ? 0.01 : -0.01), 0.02 + i * 0.012, i % 2 === 0 ? 2 : -2, 1.06 - i * 0.02, 0.98 - i * 0.03]), [1, 0.24, 0.14, 0, 0.92, 0.72]], true),
      thing((s) => part(s, band(s.poses.cast, 0, 6)), () => [[0.12, 0.24, 0, 0], [0.4, 0.24, -0.02, 0], [0.46, 0.24, 0.04, 0, 1.1, 0.9], [0.52, 0.2, -1.1, -260], [0.6, 0.1, -2.6, -620, 0.8], [0.61, 0.1, -2.6, -620, 0.8, 0.8, GONE], [1, 0.1, -2.6, 0, 0.8, 0.8, GONE]], true),
      thing(TOOLS.pan, [[0, -0.6, 0.2, 0, 0.3, 0.3, GONE], [0.24, -0.44, -0.1, -30, 0.5], [0.38, -0.3, -0.5, -70, 0.56], [0.45, 0.1, -0.42, 20, 0.6], [0.56, -0.4, -0.1, -20, 0.5], [0.7, -0.5, 0, -20, 0.5, 0.5, GONE], [1, -0.5, 0, 0, 0.5, 0.5, GONE]]),
      ana([...arrive('ready', -0.62), ['up', 0.36, -0.5, FLOOR - 0.1, -8, 0.85], ['strike', 0.46, -0.24, FLOOR - 0.16, 14, 0.9], ['ready', 0.56, -0.62, FLOOR, 0, 0.85], ['smug', 0.7, -0.64, FLOOR, 0, 0.85], ['smug', 1, -0.64, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, [0.46], (_, p) => {
        crew.debris.burst('spark', p(0.24, -0.4), 18, 5);
        crew.shake(3.6);
      });
      // Todo o vapor sai de uma vez, num jato só.
      beat(crew, s, Array.from({ length: 14 }, (_, i) => 0.48 + i * 0.034), (i, p) => crew.debris.burst('steam', p(0.24, -0.34 - (i % 3) * 0.14), 12 - Math.floor(i / 2), 5.6 - i * 0.26));
    }),
    end: play([
      thing((s) => part(s, band(s.poses.hit, 9)), [[0, 0.24, 0.14, 0, 0.92, 0.72], [0.2, 0.24, 0.1, 0, 0.94, 0.9], [1, 0.24, 0.1, 0, 0.94, 0.9]]),
      thing(PIECES_2.lid, [[0, 0.1, -2.4, -400, 0.8, 0.8, GONE], [0.1, 0.1, -2.2, -380, 0.8], [0.34, 0.24, -0.34, 0, 0.84, 0.7], [0.42, 0.24, -0.48, 14, 0.8], [0.5, 0.24, -0.38, 0, 0.8], [1, 0.24, -0.38, 0, 0.8]]),
      thing(PIECES_2.bowl, [[0, -0.62, -0.3, 0, 0.3, 0.3, GONE], [0.44, -0.62, -0.3, 0, 0.3, 0.3, GONE], [0.52, -0.62, -0.5, 0, 0.5], [0.6, -0.62, -0.42, 0, 0.46], [1, -0.62, -0.42, 0, 0.46]]),
      ana(party(0.1, -0.62), false),
    ], (crew, s) => {
      beat(crew, s, [0.34], (_, p) => {
        crew.debris.burst('bean', p(0.24, -0.2), 16, 4);
        crew.shake(2.2);
      });
      beat(crew, s, [0.5, 0.66, 0.82], (_, p) => crew.debris.burst('steam', p(-0.62, -0.6), 5, 1.6));
    }),
  },
  // A chave estava com ela desde sempre. Aberto, ele não tem mais nada a dizer.
  diario: {
    fall: play([
      thing((s) => part(s, slice(s.poses.idle, 0, 12)), [[0.12, 0.26, 0, 0], [0.5, 0.26, 0, 0], [0.55, 0.26, 0.02, 0, 1.08, 0.94], [0.6, 0.2, 0, -8], [0.66, 0.06, 0, -20, 0.8, 1], [0.67, 0.06, 0, -20, 0.8, 1, GONE], [1, 0.06, 0, -20, 0.8, 1, GONE]], true),
      thing((s) => part(s, slice(s.poses.idle, 12, 24)), [[0.12, 0.26, 0, 0], [0.5, 0.26, 0, 0], [0.55, 0.26, 0.02, 0, 1.08, 0.94], [0.6, 0.32, 0, 8], [0.66, 0.46, 0, 20, 0.8, 1], [0.67, 0.46, 0, 20, 0.8, 1, GONE], [1, 0.46, 0, 20, 0.8, 1, GONE]], true),
      thing(PIECES_2.key, [[0, -0.6, -0.4, 0, 0.3, 0.3, GONE], [0.24, -0.56, -0.56, 0, 0.4], [0.34, -0.5, -0.62, -20, 0.44], [0.46, 0.14, 0.2, -46, 0.4], [0.5, 0.18, 0.2, -46, 0.38], [0.54, 0.18, 0.2, 44, 0.38], [0.6, 0, -0.1, 90, 0.4], [0.66, -0.3, 0.4, 200, 0.3, 0.3, GONE], [1, 0, 0, 0, 0.3, 0.3, GONE]]),
      thing(PIECES_2.openBook, [[0, 0.26, 0, 0, 0.2, 1, GONE], [0.65, 0.26, 0, 0, 0.5, 1, GONE], [0.66, 0.26, 0, 0, 0.7, 1.06], [0.72, 0.26, 0, 0, 1.26, 1], [0.78, 0.26, 0, 0, 1.14], ...Array.from({ length: 5 }, (_, i): Mid => [0.82 + i * 0.045, 0.26, 0, i % 2 === 0 ? 3 : -3, 1.14, 1.1 + (i % 2) * 0.08])]),
      ana([...arrive('up', -0.6), ['ready', 0.34, -0.6, FLOOR, -4, 0.85], ['strike', 0.46, -0.24, FLOOR, 8, 0.85], ['strike', 0.55, -0.24, FLOOR, 4, 0.85], ['ready', 0.64, -0.6, FLOOR, 0, 0.85], ['smug', 0.76, -0.6, FLOOR, 0, 0.85], ['cheer', 0.86, -0.6, FLOOR - 0.06, 0, 0.85], ['smug', 0.94, -0.6, FLOOR, 0, 0.85], ['smug', 1, -0.6, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, [0.55], (_, p) => {
        crew.debris.burst('spark', p(0.26, 0.2), 14, 4);
        crew.shake(1.6);
      });
      // Anos de segredo, tudo de uma vez.
      beat(crew, s, Array.from({ length: 8 }, (_, i) => 0.67 + i * 0.04), (i, p) => {
        crew.debris.burst(i % 2 === 0 ? 'scrap' : 'heart', p(0.26, -0.1), 14, 6);
        if (i === 0) crew.shake(4);
      });
    }),
    end: play([
      thing(PIECES_2.openBook, [[0, 0.26, 0, 0, 1.14], [0.2, 0.26, 0, 0, 1.2, 1.04], [0.3, 0.26, 0, 0, 0.3, 1.1], [0.31, 0.26, 0, 0, 0.3, 1.1, GONE], [1, 0.26, 0, 0, 0.3, 1.1, GONE]]),
      thing((s) => part(s, s.poses.hit), [[0, 0.26, 0, 0, 0.3, 1, GONE], [0.3, 0.26, 0, 0, 0.3, 1, GONE], [0.31, 0.26, 0, 0, 0.4, 1.06], [0.4, 0.26, 0.02, 0, 0.98, 0.86], [0.54, 0.3, 0.1, 40, 0.9], [0.64, 0.34, 0.22, 90, 0.86], [0.7, 0.34, 0.18, 86, 0.86], [0.76, 0.34, 0.22, 90, 0.86], [1, 0.34, 0.22, 90, 0.86]]),
      ana(party(0.16, -0.6), false),
    ], (crew, s) => {
      crew.debris.rain('scrap', 40, s.ms * 0.7);
      beat(crew, s, [0.31, 0.64], (i, p) => {
        crew.debris.dust(p(0.3, 0.46), s.w * 1.2, 16);
        crew.debris.burst(i === 0 ? 'heart' : 'scrap', p(0.3, 0.1), 16, 4);
        crew.shake(2.4);
      });
    }),
  },
};
