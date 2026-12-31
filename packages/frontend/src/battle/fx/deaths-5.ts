/** Derrotas dos chefes da SPEC-039. Nenhuma é cruel: quase todos ganham o que estavam procurando. */

import type { Rookie } from './acts-3';
import type { Death } from './death-kit';
import { FLOOR, GONE, ana, arrive, beat, foe, party, play, thing, work, type FoeCue } from './finale-kit';
import { PIECES_3 } from './set-pieces-3';
import { PIECES_2 } from './set-pieces-2';
import { part, type Mid } from './skit';
import { TOOLS } from './tools';

const COLD = (k: number): Keyframe => ({ filter: `saturate(${1 - k * 0.8}) brightness(${1 - k * 0.12})` });

export const ROOKIE_DEATHS: Readonly<Record<Rookie, Death>> = {
  // Sem barbante, ioiô é só uma roda. Ela corta na descida, e ele sai rolando até cansar.
  ioio: {
    fall: play([
      foe([['cast', 0.12, 0.24, -0.5, 0, 0.9], ['cast', 0.22, 0.24, 0.1, 180, 0.9], ['cast', 0.32, 0.24, -0.5, 360, 0.9], ['cast', 0.42, 0.24, 0.02, 540, 0.9], ['hit', 0.46, 0.24, 0.16, 560, 1.04, 0.78], ['hit', 0.54, 0.5, 0.06, 700, 0.9], ['hit', 0.64, 0.86, 0.1, 900, 0.9], ['hit', 0.72, 0.6, 0.1, 760, 0.9], ['hit', 0.82, 0.24, 0.1, 560, 0.9], ['hit', 0.88, 0.2, 0.1, 540, 0.9], ['hit', 0.94, 0.24, 0.12, 550, 0.9], ['hit', 1, 0.24, 0.1, 540, 0.9]], true),
      thing(TOOLS.scissors, [[0, -0.5, -0.2, 0, 0.3, 0.3, GONE], [0.26, -0.36, -0.36, 40, 0.5], [0.36, 0, -0.5, 80, 0.6], [0.41, 0.16, -0.5, 96, 0.6], [0.45, 0.14, -0.5, 72, 0.66], [0.54, -0.3, -0.3, 30, 0.5], [0.62, -0.44, -0.2, 0, 0.4, 0.4, GONE], [1, -0.44, -0.2, 0, 0.4, 0.4, GONE]]),
      ana([...arrive('ready'), ['up', 0.34, -0.42, FLOOR - 0.12, 6, 0.85], ['strike', 0.45, -0.26, FLOOR - 0.12, 12, 0.88], ['ready', 0.56, -0.6, FLOOR, 0, 0.85], ['smug', 0.68, -0.62, FLOOR, 0, 0.85], ['smug', 1, -0.62, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      crew.debris.draw([{ x: s.at.x + s.w * 0.24, y: s.at.y - s.w * 1.3 }, { x: s.at.x + s.w * 0.24, y: s.at.y - s.w * 0.5 }], 'w', s.ms * 0.06, 1.4, s.ms * 0.14, 46);
      beat(crew, s, [0.45], (_, p) => {
        crew.debris.burst('thread', p(0.24, -0.5), 22, 4.6);
        crew.shake(2.6);
      });
      beat(crew, s, [0.5, 0.58, 0.66, 0.76, 0.86], (i, p) => crew.debris.dust(p([0.4, 0.7, 0.8, 0.44, 0.22][i]!, 0.5), s.w * 0.6, 7));
    }),
    // Nó novo no barbante, e ela mostra como se fazia em 1958: "passear com o cachorro".
    end: play([
      foe([['hit', 0, 0.24, 0.1, 540, 0.9], ['idle', 0.08, 0.1, -0.3, 540, 0.7], ['idle', 0.14, -0.1, -0.2, 720, 0.5], ...Array.from({ length: 9 }, (_, i): FoeCue => ['idle', 0.2 + i * 0.09, -0.06 + (i % 2 === 0 ? 0.04 : 0), i % 2 === 0 ? 0.28 : -0.12, 720 + i * 180, 0.5]), ['idle', 1, -0.06, -0.12, 720 + 8 * 180, 0.5]]),
      ana([['ready', 0, -0.5, FLOOR, 0, 0.85], ['up', 0.12, -0.5, FLOOR, 0, 0.85], ...work('strike', 'cheer', 0.2, 0.92, 9, -0.5), ['smug', 1, -0.5, FLOOR, 0, 0.85]], false),
    ], (crew, s) => beat(crew, s, [0.2, 0.38, 0.56, 0.74, 0.92], (_, p) => {
      crew.debris.draw([p(-0.1, -0.1), p(-0.04, 0.24)], 'w', 60, 1.2, 0, 12);
      crew.debris.burst('heart', p(-0.04, 0.2), 5, 2.4);
    })),
  },
  // A outra meia estava no bolso do avental desde 1974. Elas se reconhecem pelo furo.
  meia: {
    fall: play([
      foe([['idle', 0.12, 0.5, 0, 0, 0.9], ['idle', 0.2, 0.5, 0, 10, 0.9], ['idle', 0.28, 0.46, 0, -10, 0.9], ['idle', 0.36, 0.5, 0, 8, 0.9], ['hit', 0.5, 0.5, -0.1, 0, 0.9, 1.04], ['hit', 0.56, 0.5, 0, 0, 0.96, 0.84], ['idle', 0.66, 0.46, 0, -6, 0.9], ['cast', 0.76, 0.34, -0.06, -10, 0.92], ['idle', 0.84, 0.28, 0, -14, 0.9], ['idle', 0.92, 0.28, 0, -10, 0.9], ['idle', 1, 0.28, 0, -14, 0.9]], true),
      // A gêmea é o mesmo desenho, virado: par é isso.
      thing((s) => part(s, s.poses.idle), [[0, -0.5, 0.1, 0, -0.2, 0.2, GONE], [0.4, -0.46, 0.1, 0, -0.2, 0.2, GONE], [0.44, -0.4, -0.2, 0, -0.5, 0.5], [0.52, -0.2, -0.36, 20, -0.8, 0.86], [0.6, -0.12, 0.04, 0, -0.98, 0.8], [0.68, -0.1, 0, -6, -0.9, 0.9], [0.76, -0.02, -0.08, 8, -0.9, 0.94], [0.84, 0.02, 0, 14, -0.9, 0.9], [0.92, 0.02, 0, 10, -0.9, 0.9], [1, 0.02, 0, 14, -0.9, 0.9]]),
      ana([...arrive('stand', -0.7), ['smug', 0.32, -0.7, FLOOR, 0, 0.85], ['up', 0.42, -0.68, FLOOR - 0.06, 0, 0.85], ['strike', 0.52, -0.66, FLOOR, 8, 0.85], ['smug', 0.66, -0.76, FLOOR, 0, 0.85], ['smug', 1, -0.76, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, [0.44, 0.6], (i, p) => {
        crew.debris.burst('wool', p(-0.3 + i * 0.2, -0.1), 16, 4);
        crew.shake(1 + i * 0.6);
      });
      beat(crew, s, [0.78, 0.86, 0.94], (i, p) => crew.debris.burst('heart', p(0.16, -0.5), 6 + i * 3, 2.8));
    }),
    // Dobradas uma na outra, vão para a gaveta. Ninguém se perde mais.
    end: play([
      foe([['idle', 0, 0.28, 0, -14, 0.9], ['idle', 0.1, 0.22, 0, -20, 0.8, 0.7], ['idle', 0.18, 0.15, 0.1, -30, 0.5, 0.3], ['idle', 0.19, 0.15, 0.1, -30, 0.5, 0.3, GONE], ['idle', 1, 0.15, 0.1, 0, 0.5, 0.3, GONE]]),
      thing((s) => part(s, s.poses.idle), [[0, 0.02, 0, 14, -0.9, 0.9], [0.1, 0.08, 0, 20, -0.8, 0.7], [0.18, 0.15, 0.1, 30, -0.5, 0.3], [0.19, 0.15, 0.1, 30, -0.5, 0.3, GONE], [1, 0.15, 0.1, 0, -0.5, 0.3, GONE]]),
      thing(PIECES_3.pair, [[0, 0.15, 0.2, 0, 0.5, 0.3, GONE], [0.18, 0.15, 0.2, 0, 0.6, 0.3, GONE], [0.19, 0.15, 0.2, 0, 0.9, 0.5], [0.26, 0.15, 0, 0, 0.7, 0.86], [0.34, 0.15, 0.2, 0, 0.84, 0.66], ...Array.from({ length: 7 }, (_, i): Mid => [0.42 + i * 0.09, 0.15, i % 2 === 0 ? 0.12 : 0.2, i % 2 === 0 ? 7 : -7, 0.74, i % 2 === 0 ? 0.8 : 0.7]), [1, 0.15, 0.2, 0, 0.74]]),
      ana(party(0.26, -0.7), false),
    ], (crew, s) => {
      beat(crew, s, [0.19], (_, p) => {
        crew.debris.burst('wool', p(0.15, 0.1), 26, 5);
        crew.debris.ring(p(0.15, 0.1), s.w * 0.6, 'p');
        crew.shake(1.6);
      });
      beat(crew, s, [0.4, 0.6, 0.8], (_, p) => crew.debris.burst('heart', p(0.15, -0.2), 6, 2.6));
    }),
  },
  // Dica de avó: chiclete gelado solta inteiro. Uma pedra de gelo e um peteleco de colher.
  chiclete: {
    fall: play([
      foe([['idle', 0.12, 0.26, 0, 0], ['cast', 0.22, 0.26, 0, 0, 1.08], ['cast', 0.32, 0.26, 0, 0, 1.16, 1.1], ['hit', 0.42, 0.26, 0.1, 0, 1.2, 0.7], ...Array.from({ length: 7 }, (_, i): FoeCue => ['hit', 0.48 + i * 0.04, 0.26 + (i % 2 === 0 ? 0.016 : -0.016), 0.03, 0, 0.98]), ['hit', 0.76, 0.26, 0.02, 0, 0.9], ['hit', 0.77, 0.26, 0.02, 0, 0.9, 0.9, GONE], ['hit', 1, 0.26, 0.02, 0, 0.9, 0.9, GONE]], true),
      thing(PIECES_3.ice, [[0, -0.4, -0.3, 0, 0.3, 0.3, GONE], [0.24, -0.4, -0.4, -10, 0.5], [0.34, -0.06, -0.9, 60, 0.6], [0.42, 0.26, -0.44, 90, 0.7, 0.58], [0.5, 0.26, -0.5, 84, 0.62], [0.66, 0.26, -0.46, 92, 0.5], [0.76, 0.26, -0.4, 90, 0.3], [0.77, 0.26, -0.4, 90, 0.3, 0.3, GONE], [1, 0.26, -0.4, 90, 0.3, 0.3, GONE]]),
      thing(PIECES_3.frozen, [[0, 0.26, 0.06, 0, 0.8, 0.8, GONE], [0.76, 0.26, 0.06, 0, 0.8, 0.8, GONE], [0.77, 0.26, 0.04, 0, 1.06, 1.06], [0.83, 0.26, 0.08, 0, 0.98, 0.9], [0.9, 0.26, 0.06, 3, 0.96], [0.95, 0.26, 0.06, -3, 0.96], [1, 0.26, 0.06, 0, 0.96]]),
      ana([...arrive('ready'), ['up', 0.28, -0.56, FLOOR, 0, 0.85], ['strike', 0.36, -0.5, FLOOR, 12, 0.88], ['stand', 0.5, -0.62, FLOOR, 0, 0.85], ['smug', 0.7, -0.62, FLOOR, 0, 0.85], ['smug', 1, -0.62, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, [0.42, 0.52, 0.62, 0.7], (i, p) => {
        crew.debris.burst('shard', p(0.26, -0.2), 8 + i * 3, 3.4);
        if (i === 0) crew.shake(2);
      });
      beat(crew, s, [0.77], (_, p) => {
        crew.debris.ring(p(0.26, 0), s.w * 0.9, 'c');
        crew.debris.burst('shard', p(0.26, 0), 30, 5);
        crew.shake(2.8);
      });
    }),
    end: play([
      thing(PIECES_3.frozen, [[0, 0.26, 0.06, 0, 0.96], [0.2, 0.26, 0.06, 0, 0.96], [0.24, 0.3, 0.02, 12, 0.94], [0.4, 0.62, -0.5, 200, 0.8], [0.54, 0.96, 0.16, 360, 0.7, 0.56], [0.6, 1.02, 0.08, 366, 0.64], [0.68, 1.06, 0.14, 360, 0.64], [1, 1.06, 0.14, 360, 0.64]]),
      thing(TOOLS.spoon, [[0, -0.42, -0.1, -40, 0.5], [0.12, -0.3, -0.3, -80, 0.56], [0.2, 0.02, 0, 20, 0.6], [0.28, -0.1, -0.1, 0, 0.56], [0.4, -0.42, -0.1, -30, 0.5, 0.5, GONE], [1, -0.42, 0, 0, 0.5, 0.5, GONE]]),
      ana([['ready', 0, -0.6, FLOOR, -4, 0.85], ['ready', 0.12, -0.6, FLOOR, -8, 0.85], ['strike', 0.2, -0.42, FLOOR, 12, 0.88], ...party(0.36, -0.56).slice(1)], false),
    ], (crew, s) => {
      beat(crew, s, [0.2, 0.54], (i, p) => {
        crew.debris.burst('shard', i === 0 ? p(0.1, 0) : p(0.96, 0.3), 16, 4.6);
        crew.shake(i === 0 ? 2.6 : 1.6);
      });
    }),
  },
  // Sombra só cresce com a luz atrás. Ela acende o abajur bem em cima.
  sombra: {
    fall: play([
      foe([['idle', 0.12, 0.34, -0.1, 0, 1.1, 1.2], ['cast', 0.26, 0.28, -0.24, -6, 1.3, 1.5], ['cast', 0.4, 0.2, -0.28, -10, 1.4, 1.6], ['cast', 0.47, 0.2, -0.28, -10, 1.4, 1.6], ['hit', 0.52, 0.28, -0.1, 8, 1.2, 1.2], ...Array.from({ length: 6 }, (_, i): FoeCue => ['hit', 0.58 + i * 0.05, 0.24 - i * 0.12 + (i % 2 === 0 ? 0.03 : -0.03), 0.04 + i * 0.05, i % 2 === 0 ? 6 : -6, 1.1 - i * 0.07, 1 - i * 0.13]), ['hit', 0.88, -0.44, 0.4, 0, 0.8, 0.2], ['hit', 0.89, -0.44, 0.4, 0, 0.8, 0.2, GONE], ['hit', 1, -0.44, 0.4, 0, 0.8, 0.2, GONE]], true),
      thing(PIECES_3.lamp, [[0, -0.5, -2.2, 0, 0.8], [0.24, -0.5, -1.7, 0, 0.8], [0.38, -0.44, -0.6, 8, 0.8], [0.44, -0.44, -0.56, 0, 0.84, 0.78], [0.48, -0.44, -0.58, 0, 0.8, 0.8, { filter: 'brightness(1.5)' }], [1, -0.44, -0.58, 0, 0.8, 0.8, { filter: 'brightness(1.15)' }]]),
      thing(PIECES_3.puddle, [[0, -0.44, 0.24, 0, 0.3, 0.3, GONE], [0.87, -0.44, 0.24, 0, 0.3, 0.3, GONE], [0.88, -0.44, 0.24, 0, 1.1, 0.7], [0.94, -0.44, 0.24, 0, 0.84, 0.8], [1, -0.44, 0.24, 0, 0.9, 0.8]]),
      ana([...arrive('ready', -0.44), ['hurt', 0.32, -0.46, FLOOR, -5, 0.85], ['ready', 0.4, -0.44, FLOOR, 0, 0.85], ['up', 0.46, -0.44, FLOOR, 0, 0.85], ['smug', 0.6, -0.44, FLOOR, 0, 0.85], ['smug', 1, -0.44, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, [0.48], (_, p) => {
        crew.glow(p(-0.44, -0.2), s.w * 1.9, 'y', 900);
        crew.debris.burst('spark', p(-0.44, -0.5), 20, 4);
        crew.shake(2.6);
      });
      beat(crew, s, [0.52, 0.6, 0.68, 0.76, 0.84], (i, p) => crew.debris.burst('gloom', p(0.26 - i * 0.16, 0), 16, 4));
    }),
    // Agora ela pula, a sombra pula junto: cada uma no seu lugar.
    end: play([
      thing(PIECES_3.lamp, [[0, -0.44, -0.58, 0, 0.8, 0.8, { filter: 'brightness(1.15)' }], [1, -0.44, -0.58, 0, 0.8, 0.8, { filter: 'brightness(1.15)' }]]),
      thing(PIECES_3.puddle, [[0, -0.44, 0.24, 0, 0.9, 0.8], ...Array.from({ length: 8 }, (_, i): Mid => [0.12 + (0.88 * i) / 7, -0.44, 0.24, 0, i % 2 === 0 ? 0.6 : 0.96, i % 2 === 0 ? 0.6 : 0.8])]),
      ana([['cheer', 0, -0.44, FLOOR, 0, 0.85], ...party(0.12, -0.44).slice(1)], false),
    ], (crew, s) => {
      crew.glow({ x: s.at.x - s.w * 0.44, y: s.at.y - s.w * 0.2 }, s.w * 1.5, 'y', s.ms * 0.9);
      beat(crew, s, [0.25, 0.5, 0.75], (_, p) => crew.debris.burst('spark', p(-0.44, -0.4), 6, 2.6));
    }),
  },
  // Ferro bravo se resolve na tomada.
  ferro: {
    fall: play([
      foe([['idle', 0.12, 0.3, 0, 0], ['cast', 0.22, 0.3, -0.06, 10, 1.06], ['cast', 0.32, 0.24, 0.02, -8, 1.06], ['cast', 0.42, 0.3, -0.04, 8, 1.06], ['hit', 0.48, 0.34, 0, 14, 1, 1, COLD(0)], ['hit', 0.58, 0.3, 0.02, -4, 1, 1, COLD(0.4)], ['hit', 0.72, 0.3, 0.04, 0, 1.04, 0.94, COLD(0.8)], ['idle', 0.86, 0.3, 0.04, 0, 1, 0.96, COLD(1)], ['idle', 1, 0.3, 0.02, 0, 1, 1, COLD(1)]], true),
      thing(PIECES_3.plug, [[0, 0.7, 0.2, 0, 0.3, 0.3, GONE], [0.24, 0.62, 0.2, -10, 0.4], [0.44, 0.62, 0.2, -10, 0.4], [0.48, 0.3, -0.5, -120, 0.46], [0.58, -0.36, -0.4, -340, 0.46], [0.66, -0.42, -0.16, -370, 0.44], [1, -0.42, -0.14, -366, 0.44]]),
      ana([...arrive('ready'), ['up', 0.32, -0.62, FLOOR, -6, 0.85], ['strike', 0.4, -0.46, FLOOR, 8, 0.85], ['ready', 0.47, -0.66, FLOOR, -16, 0.88], ['up', 0.56, -0.64, FLOOR - 0.04, 0, 0.85], ['smug', 0.7, -0.64, FLOOR, 0, 0.85], ['smug', 1, -0.64, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, [0.24, 0.33, 0.42], (_, p) => crew.debris.burst('steam', p(0.3, 0.3), 14, 4));
      beat(crew, s, [0.47], (_, p) => {
        crew.debris.burst('ember', p(0.62, 0.2), 34, 6);
        crew.debris.ring(p(0.62, 0.2), s.w * 0.6, 'y');
        crew.shake(3.6);
      });
      // Chia baixinho enquanto esfria.
      beat(crew, s, [0.56, 0.66, 0.76, 0.86], (i, p) => crew.debris.burst('steam', p(0.3, 0.3), 10 - i * 2, 2.6 - i * 0.4));
    }),
    // Morno, ele volta ao serviço: a folha amassada do Bento sai lisa.
    end: play([
      thing(PIECES_2.sheet, [[0, 0.2, 0.36, 0, 0.3, 0.1, GONE], [0.12, 0.2, 0.34, 0, 1.2, 0.36], [1, 0.2, 0.34, 0, 1.2, 0.36]]),
      foe([['idle', 0, 0.3, 0.02, 0, 1, 1, COLD(1)], ['idle', 0.12, 0.3, -0.2, 0, 0.8, 0.8, COLD(0.5)], ...Array.from({ length: 8 }, (_, i): FoeCue => ['idle', 0.2 + i * 0.09, i % 2 === 0 ? -0.06 : 0.44, 0.02, i % 2 === 0 ? -4 : 4, 0.72, 0.72, COLD(Math.max(0, 0.4 - i * 0.1))]), ['idle', 0.94, 0.3, 0.02, 0, 0.76, 0.76, COLD(0)], ['idle', 1, 0.3, 0, 0, 0.76, 0.78, COLD(0)]]),
      ana([['smug', 0, -0.64, FLOOR, 0, 0.85], ['stand', 0.14, -0.4, FLOOR, 0, 0.85], ...work('strike', 'ready', 0.2, 0.84, 8, -0.42), ['cheer', 0.94, -0.5, FLOOR - 0.1, 4, 0.85], ['cheer2', 1, -0.5, FLOOR, 0, 0.85]], false),
    ], (crew, s) => {
      beat(crew, s, Array.from({ length: 8 }, (_, i) => 0.2 + i * 0.09), (i, p) => crew.debris.burst('steam', p(i % 2 === 0 ? -0.06 : 0.44, 0.24), 6, 2.2));
      beat(crew, s, [0.94], (_, p) => crew.debris.burst('spark', p(0.2, 0.1), 16, 4));
    }),
  },
};
