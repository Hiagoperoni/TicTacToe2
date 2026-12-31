/**
 * Dona Ana em cena (SPEC-030 §2.4). Quem fecha um quadrante é ela: salta do retrato, arma o golpe
 * enquanto a conta corre e acerta no instante do dano. Cada técnica é um utensílio de casa.
 */

import type { HitKind, TechniqueId } from '@ttt/shared/contracts';
import type { BodyPose } from '../../characters/hero-body';
import { acted, heroParts, hers, loop, type Cue } from './acting';
import type { BitId } from './bits';
import type { Crew } from './crew';
import { HIT } from './hurt-kit';
import { off } from './place';
import { HIDE, spotAt, track, type Mid, type Part, type Skit, type Spot } from './skit';
import { TOOLS, type ToolId } from './tools';

/** Ponto do palco em larguras do desenho, contando do meio dele. */
const rel = (s: Spot, x: number, y: number): readonly [number, number] => [(x - s.at.x) / s.w, (y - s.at.y) / s.w];
const scene = (poses: readonly BodyPose[], tools: readonly ToolId[], cues: (s: Spot) => readonly Cue<BodyPose>[], paths: (s: Spot) => readonly (readonly Mid[])[], show: Skit['show'], back = true): Skit => ({
  parts: (): readonly Part[] => [...heroParts(poses), ...tools.map((id) => TOOLS[id])],
  frames: (s) => [...acted(hers(s), poses, cues(s), { home: true, back }), ...paths(s).map((mids) => track(s, mids))],
  ...(show === undefined ? {} : { show }),
});

/* ——— Golpes ——— */

/** Arma o golpe: fica no lugar, tremendo de vontade, até a conta terminar. */
const WINDUP: Skit = {
  parts: () => heroParts(['ready', 'step']),
  frames: (s) => acted(hers(s), ['ready', 'step'], [['step', 0.24, 0.02, -0.5, -8, 1.05], ['step', 0.42, 0, 0.05, 0, 1.15, 0.85], ['ready', 0.52, 0, 0, 0, 1], ...loop('ready', 'ready', 0.62, 1, 6, (i): readonly [number, number, number] => [i % 2 === 0 ? -0.02 : 0.01, 0, i % 2 === 0 ? -5 : -2])], { home: true }),
  show: (crew, s) => {
    crew.after(s.ms * 0.42, () => {
      crew.debris.dust(spotAt(s, 0, 0.46), s.w, 8);
      crew.shake(0.8);
    });
    crew.debris.flock('spark', spotAt(s, 0.1, -0.1), 10, 420, 26, s.ms * 0.4);
  },
};

/** O que voa, quantas vezes, e do que são os estilhaços. */
interface Blow {
  readonly tool: ToolId;
  readonly shots: number;
  readonly bit: BitId;
  /** A ferramenta aponta para onde vai em vez de rodar. */
  readonly aimed?: true;
}
const BLOWS: Readonly<Record<Exclude<HitKind, 'execution'>, Blow>> = {
  straight: { tool: 'slipper', shots: 1, bit: 'spark' },
  diagonal: { tool: 'needle', shots: 1, bit: 'spark', aimed: true },
  double: { tool: 'pin', shots: 2, bit: 'crumb' },
};

/** Do braço dela ao inimigo, no tempo do dano. */
const strike = ({ tool, shots, bit, aimed }: Blow): Skit =>
  scene(
    ['ready', 'strike', 'cheer', 'cheer2'],
    Array.from({ length: shots }, () => tool),
    () => [['ready', 0, 0, 0, -6], ['strike', 0.08, 0.1, -0.03, 8, 1.1], ['strike', 0.3 + shots * 0.08, 0.06, 0, 4], ['cheer', 0.5, 0, -0.16, 0, 1.02], ['cheer2', 0.6, 0, 0], ['cheer', 0.7, 0, -0.1], ['cheer2', 0.8, 0, 0], ['cheer2', 0.9, 0, 0]],
    (s) => {
      const goal = s.to ?? s.home;
      const [gx, gy] = rel(s, goal.x, goal.y);
      const angle = (Math.atan2(gy, gx) * 180) / Math.PI + 45;
      return Array.from({ length: shots }, (_, i): Mid[] => {
        const [go, land] = [0.08 + i * 0.12, HIT + i * 0.14];
        const spin = (k: number): number => (aimed === true ? angle : k * 720);
        return [[0, 0.3, -0.1, spin(0), 0.4, 0.4, HIDE], [go, 0.3, -0.1, spin(0), 0.5], [(go + land) / 2, 0.3 + (gx - 0.3) * 0.5, (gy - 0.1) * 0.5 - 0.25, spin(0.5), 0.75], [land, gx, gy, spin(1), 0.7, 0.55], [land + 0.12, gx + (i === 0 ? 0.35 : -0.35), gy - 0.4, spin(1) + 260, 0.55], [land + 0.3, gx + (i === 0 ? 0.6 : -0.6), gy + 0.7, spin(1) + 520, 0.45, 0.45, HIDE], [1, 0, 0, 0, 0.4, 0.4, HIDE]];
      });
    },
    (crew, s) => {
      const goal = s.to ?? s.home;
      for (let i = 0; i < shots; i++) crew.after(s.ms * (HIT + i * 0.14), () => {
        crew.debris.burst(bit, goal, 12, 5);
        crew.debris.ring(goal, s.w * 0.4, 'y');
        crew.shake(1.6 + s.power * 2);
      });
      if (aimed === true) crew.debris.draw([spotAt(s, 0.3, -0.1), goal], 'w', s.ms * 0.14, 1.5, s.ms * 0.1, 8);
    },
  );

/** Execução: um chinelo do tamanho do tabuleiro cai do céu. */
const EXECUTION: Skit = scene(
  ['up', 'strike', 'cheer', 'cheer2'],
  ['slipper'],
  () => [['up', 0.02, 0, 0, 0, 1], ['up', 0.1, 0, -0.55, 0, 1.25], ['up', 0.2, 0, -0.5, -4, 1.25], ['strike', 0.24, 0.1, 0.05, 10, 1.25, 1.05], ['strike', 0.42, 0.06, 0, 4, 1.1], ...loop('cheer', 'cheer2', 0.5, 0.9, 6, (i): readonly [number, number] => [0, i % 2 === 0 ? -0.14 : 0])],
  (s) => {
    const goal = s.to ?? s.home;
    const [gx, gy] = rel(s, goal.x, goal.y);
    return [[[0, gx, gy - 4, 20, 1.2, 1.2, HIDE], [0.12, gx, gy - 3.4, 20, 2.2], [0.2, gx, gy - 1.5, 8, 2.4], [HIT, gx, gy, -4, 2.7, 2.1], [0.32, gx, gy - 0.06, 3, 2.3, 2.4], [0.46, gx, gy, 0, 2.3], [0.52, gx, gy - 0.3, -10, 2.2], [0.7, gx + 0.4, gy - 4, -60, 1.6], [1, gx, gy - 5, 0, 1, 1, HIDE]]];
  },
  (crew, s) => {
    const goal = s.to ?? s.home;
    crew.debris.gust('dash', 1, 12, s.ms * 0.12, s.ms * 0.06);
    crew.after(s.ms * HIT, () => {
      crew.debris.dust(off(goal, 0, s.w * 0.5), s.w * 3, 46);
      crew.debris.burst('spark', goal, 40, 9);
      for (const [i, letter] of ['y', 'w', 'r'].entries()) crew.debris.ring(goal, s.w * (0.8 + i * 0.5), letter, i * 70);
      crew.shake(7);
    });
    crew.debris.rain('spark', 40, s.ms * 0.4, s.ms * 0.45);
  },
);

/** A bomba estourou no quadrante: ela se encolhe, espia e comemora de longe. */
const DUCK: Skit = {
  parts: () => heroParts(['hurt', 'stand', 'strike']),
  frames: (s) => acted(hers(s), ['hurt', 'stand', 'strike'], [['hurt', 0, 0, 0.1, -6, 1, 0.8], ['hurt', 0.16, -0.1, 0.12, -10, 1.04, 0.72], ['hurt', 0.34, -0.06, 0.08, -4, 1, 0.8], ['stand', 0.4, 0, -0.1, 0, 0.95], ['stand', 0.5, 0, 0, 0, 0.98, 0.92], ['strike', 0.56, 0, -0.34, 6, 1.04], ['strike', 0.68, 0, 0, 0, 1, 0.9], ['strike', 0.8, 0, -0.18, -4, 1], ['strike', 0.92, 0, 0, 0, 0.98]], { home: true, back: true }),
};

export const heroHit = (kind: HitKind | 'tie' | 'blast'): Skit | null => (kind === 'tie' ? null : kind === 'blast' ? DUCK : kind === 'execution' ? EXECUTION : strike(BLOWS[kind]));
export const heroWindup: Skit = WINDUP;

/** Leva a pancada: vai ao chão no impacto, tremendo, e volta para o lugar com a mão nas costas. */
export const OUCH: Skit = {
  parts: () => heroParts(['stand', 'ready', 'hurt']),
  frames: (s) => acted(hers(s), ['stand', 'ready', 'hurt'], [['stand', 0.2, 0, -0.1, 0, 0.9], ['stand', 0.3, 0, 0, 0, 0.95, 0.88], ['ready', 0.44, 0, 0, -4, 0.94], ['ready', 0.67, -0.02, 0, -7, 0.94], ['hurt', 0.68, -0.05, 0, -16, 1, 0.9], ['hurt', 0.74, -0.26, -0.2, -32, 0.94], ['hurt', 0.8, -0.34, 0.06, -10, 1.08, 0.76], ['hurt', 0.86, -0.32, 0, 6, 0.94], ['hurt', 0.92, -0.3, 0, -3, 0.94]], { home: true, back: true }),
  show: (crew, s) => crew.after(s.ms * 0.68, () => {
    crew.debris.ring(s.at, s.w * 0.7, 'r');
    crew.debris.burst('spark', s.at, 10, 4);
    crew.after(s.ms * 0.12, () => crew.debris.dust(spotAt(s, -0.34, 0.5), s.w * 1.2, 14));
  }),
};

/* ——— Técnicas ——— */

/** Trabalha em cima do alvo, que fica em `s.to`. `work`: o caminho do utensílio, em lados do alvo. */
const craft = (tool: ToolId, size: number, poses: readonly [BodyPose, BodyPose], beats: number, work: readonly Mid[], show: (crew: Crew, s: Spot, to: NonNullable<Spot['to']>) => void): Skit =>
  scene(
    ['step', ...poses, 'smug'],
    [tool],
    () => [['step', 0.08, 0.02, -0.4, -6, 1.05], ['step', 0.18, 0, 0.04, 0, 1.12, 0.88], ...loop(poses[0], poses[1], 0.22, 0.8, beats, (i): readonly [number, number, number] => [i % 2 === 0 ? -0.02 : 0.03, 0, i % 2 === 0 ? -4 : 5]), ['smug', 0.84, 0, 0, 0, 1], ['smug', 0.94, 0, 0, 0, 1]],
    (s) => {
      const to = s.to ?? s.home;
      const [x, y] = rel(s, to.x, to.y);
      const [side, k] = [to.w / s.w, (to.w * size) / s.w];
      return [work.map(([o, dx, dy, turn = 0, sx = 1, sy = sx, extra]): Mid => [o, x + dx * side, y + dy * side, turn, sx * k, sy * k, extra])];
    },
    (crew, s) => show(crew, s, s.to ?? s.home),
  );
const pats = (crew: Crew, s: Spot, ks: readonly number[], run: (i: number) => void): void => ks.forEach((k, i) => crew.after(s.ms * k, () => run(i)));
const GONE: Mid = [1, 0, -1.4, 0, 0.4, 0.4, HIDE];

export const CRAFTS: Readonly<Record<TechniqueId, Skit>> = {
  // Vira o quadrante como panqueca: o que era O cai do lado X.
  invert: craft('pan', 1.5, ['ready', 'strike'], 5, [[0, -1, 0.8, -30, 0.5, 0.5, HIDE], [0.14, -0.9, 0.6, -30, 0.9], [0.3, 0.1, 0.5, -12], [0.4, 0.1, 0.62, 4], [0.48, 0.05, -0.1, -26], [0.62, 0.1, 0.55, 6], [0.7, 0.05, 0.3, -6], [0.9, 0.9, 1, 30, 0.8], GONE], (crew, s, to) =>
    pats(crew, s, [0.48, 0.64], (i) => {
      crew.debris.burst(i === 0 ? 'spark' : 'crumb', to, 14, 4);
      crew.debris.ring(to, to.w * 0.7, 'y');
      crew.shake(1.4 + i);
    })),
  // Mexe com a colher de pau, como quem não deixa o doce grudar.
  rotate: craft('spoon', 1, ['ready', 'strike'], 8, [[0, 0.6, -1, 0, 0.4, 0.4, HIDE], [0.12, 0.6, -0.6, 0], ...Array.from({ length: 11 }, (_, i): Mid => [0.2 + i * 0.066, 0.5 + Math.cos(i * 1.05) * 0.34, 0.42 + Math.sin(i * 1.05) * 0.34, i % 2 === 0 ? 8 : -6]), GONE], (crew, s, to) => {
    const points = Array.from({ length: 34 }, (_, i) => off(to, Math.cos(i * 0.5) * to.w * 0.36, Math.sin(i * 0.5) * to.w * 0.36));
    crew.debris.draw(points, 'y', s.ms * 0.62, 1.4, s.ms * 0.2, 12);
    pats(crew, s, [0.3, 0.5, 0.7], () => crew.debris.burst('spark', to, 6, 2.4));
  }),
  // Laça os dois quadrantes com lã e puxa.
  swap: craft('yarn', 0.8, ['ready', 'up'], 6, [[0, -1, 1, 0, 0.4, 0.4, HIDE], [0.14, -0.8, 0.6, 0], [0.3, 0, 0, 360], [0.5, 1, 0.9, 760], [0.66, 0, 0, 1_080], [0.8, -0.6, 0.6, 1_300], GONE], (crew, s, to) => {
    crew.debris.draw(Array.from({ length: 26 }, (_, i) => off(to, Math.cos(i * 0.52) * to.w * 0.56, Math.sin(i * 0.52) * to.w * 0.56)), 'p', s.ms * 0.4, 1.6, s.ms * 0.26, 20);
    pats(crew, s, [0.3, 0.66], () => crew.shake(1.2));
  }),
  // Gira o globo do bingo da paróquia.
  shuffle: craft('bingo', 1.35, ['ready', 'strike'], 9, [[0, 0, -2, 0, 0.4, 0.4, HIDE], [0.14, 0, -0.2, 0, 1.2, 0.8], ...Array.from({ length: 10 }, (_, i): Mid => [0.22 + i * 0.064, i % 2 === 0 ? 0.05 : -0.05, i % 2 === 0 ? -0.08 : 0, i % 2 === 0 ? 14 : -14]), [0.86, 0, 0, 0, 1.25, 0.8], GONE], (crew, s, to) =>
    pats(crew, s, [0.3, 0.42, 0.54, 0.66, 0.78], (i) => {
      crew.debris.burst(i % 2 === 0 ? 'chalk' : 'coin', to, 8, 4);
      crew.shake(0.9);
    })),
  // Três pancadas de rolo de macarrão no topo: tudo desce.
  gravity: craft('pin', 1.4, ['ready', 'strike'], 6, [[0, 0, -2, -20, 0.4, 0.4, HIDE], [0.14, 0, -1.2, -20], [0.26, 0, -0.5, 4, 1.08, 0.86], [0.36, 0, -1.2, -18], [0.48, 0, -0.5, 4, 1.08, 0.86], [0.6, 0, -1.4, -24], [0.76, 0, -0.42, 0, 1.2, 0.76], [0.86, 0, -0.5, 0], GONE], (crew, s, to) =>
    pats(crew, s, [0.26, 0.48, 0.76], (i) => {
      crew.debris.dust(off(to, 0, -to.w * 0.4), to.w * 1.2, 12 + i * 8);
      crew.debris.burst('crumb', off(to, 0, -to.w * 0.45), 8 + i * 6, 3.4);
      crew.shake(1.6 + i * 1.4);
    })),
  // Põe o disco na vitrola e o caderno inteiro dança.
  carousel: craft('record', 0.62, ['cheer', 'cheer2'], 8, [[0, 0, -1.4, 0, 0.4, 0.4, HIDE], [0.16, 0, 0, 40, 1.12], [0.24, 0, 0, 120], [0.84, 0, 0, 1_640], [0.94, 0, -0.1, 1_800, 0.9], GONE], (crew, s, to) => {
    for (let i = 0; i < 3; i++) crew.debris.ring(to, to.w * (0.24 + i * 0.12), i % 2 === 0 ? 'y' : 'p', s.ms * (0.26 + i * 0.16));
    crew.sway(1, s.ms * 0.6, s.ms * 0.24, 0.7);
  }),
  // Tesoura de costura: corta em volta e arranca.
  tear: craft('scissors', 1, ['ready', 'strike'], 7, [[0, -1.2, -0.6, 0, 0.4, 0.4, HIDE], [0.14, -0.8, -0.5, 80], ...[[-0.5, -0.5, 90], [0, -0.55, 84], [0.5, -0.5, 100], [0.55, 0, 180], [0.5, 0.5, 190], [0, 0.55, 270], [-0.5, 0.5, 280]].map(([x, y, turn], i): Mid => [0.24 + i * 0.09, x!, y!, turn!, i % 2 === 0 ? 1 : 0.8, 1]), GONE], (crew, s, to) => {
    const r = to.w * 0.52;
    crew.debris.draw([off(to, -r, -r), off(to, r, -r), off(to, r, r), off(to, -r, r), off(to, -r, -r)], 'k', s.ms * 0.56, 1.6, s.ms * 0.24, 10);
    pats(crew, s, [0.3, 0.42, 0.54, 0.66], () => crew.debris.burst('scrap', to, 7, 3.4));
  }),
  // Passa a corrente em volta e bate o cadeado: ninguém entra.
  lock: craft('padlock', 0.62, ['ready', 'strike'], 6, [[0, 0, -2, 0, 0.4, 0.4, HIDE], [0.16, 0, -1.1, -10, 1.6], [0.4, 0, -0.9, 10, 1.6], [0.6, 0, 0, 0, 1.3, 1], [0.66, 0, -0.06, -6, 1.1], [0.72, 0, 0, 5, 1.1], [0.88, 0, 0, 0, 1], [1, 0, 0, 0, 1, 1, HIDE]], (crew, s, to) => {
    const r = to.w * 0.55;
    crew.debris.draw([off(to, -r, -r), off(to, r, r)], 'S', s.ms * 0.12, 3, s.ms * 0.2, 60);
    crew.debris.draw([off(to, r, -r), off(to, -r, r)], 'S', s.ms * 0.12, 3, s.ms * 0.34, 50);
    crew.after(s.ms * 0.6, () => {
      crew.debris.ring(to, to.w * 0.8, 'g');
      crew.debris.burst('spark', to, 18, 4.6);
      crew.shake(3);
    });
  }),
  // Acende, joga e tapa o ouvido.
  bomb: craft('cracker', 0.7, ['up', 'ready'], 4, [[0, -1, 0.8, 0, 0.4, 0.4, HIDE], [0.12, -0.9, 0.5, -20, 0.8], [0.24, -0.5, -0.9, 200, 0.9], [0.34, 0, 0, 360, 1.1, 0.9], ...Array.from({ length: 6 }, (_, i): Mid => [0.38 + i * 0.034, i % 2 === 0 ? 0.03 : -0.03, 0, 360 + (i % 2 === 0 ? 7 : -7), 1 + i * 0.06]), [0.585, 0, 0, 360, 1.5], [0.59, 0, 0, 360, 1.5, 1.5, HIDE], [1, 0, 0, 360, 1, 1, HIDE]], (crew, s, to) => {
    pats(crew, s, [0.2, 0.3, 0.4, 0.5], () => crew.debris.burst('flame', off(to, to.w * 0.1, -to.w * 0.3), 5, 1.8));
    crew.after(s.ms * 0.59, () => {
      crew.glow(to, to.w * 1.5, 'g', 420);
      crew.debris.burst('flame', to, 40, 7);
      crew.debris.burst('scrap', to, 26, 6);
      crew.debris.burst('steam', to, 22, 3.6, 80);
      for (const [i, letter] of ['w', 'y', 'r'].entries()) crew.debris.ring(to, to.w * (0.6 + i * 0.35), letter, i * 60);
      crew.debris.dust(off(to, 0, to.w * 0.4), to.w * 1.8, 28);
      crew.shake(5.6);
    });
  }),
  // Varre o caminho até o quadrante novo.
  detour: craft('broom', 1.1, ['ready', 'strike'], 7, [[0, -1.6, 1, 0, 0.4, 0.4, HIDE], [0.14, -1.2, 0.7, 0], ...Array.from({ length: 9 }, (_, i): Mid => [0.22 + i * 0.072, -1.2 + i * 0.15, 0.7 - i * 0.09, i % 2 === 0 ? 24 : -16]), GONE], (crew, s, to) =>
    pats(crew, s, [0.28, 0.4, 0.52, 0.64, 0.76], (i) => crew.debris.dust(off(to, (-1.1 + i * 0.27) * to.w, (0.9 - i * 0.18) * to.w), to.w, 9))),
};
