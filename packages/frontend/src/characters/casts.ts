/** A pose de quem está usando o poder (SPEC-028 §2.3): a de sempre com remendos por cima. */

import type { EnemyId } from '@ttt/shared/contracts';
import { NEWCOMERS } from './newcomers';
import { apressadoAt } from './remade';
import type { EnemyPose, Sprite } from './types';

/** O que é desenhado à mão; a pose de golpe sai da parada. */
export type Drawn = Sprite<Exclude<EnemyPose, 'cast'>>;
type Rows = readonly string[];
/** Linha, coluna e o que entra ali. */
type Patch = readonly [y: number, x: number, text: string];

const patched = (rows: Rows, patches: readonly Patch[]): Rows =>
  rows.map((row, y) => patches.filter(([at]) => at === y).reduce((r, [, x, text]) => r.slice(0, x) + text + r.slice(x + text.length), row));

/** Asas fechadas: metade das colunas de cada lado. Alternar com a pose aberta é bater asa. */
const folded = (rows: Rows): Rows =>
  rows.map((r) => `...${r[0]}${r[2]}${r[4]}${r[6]}${r[7]}${r.slice(8, 16)}${r[16]}${r[17]}${r[19]}${r[21]}${r[23]}...`);

const EMPTY = '.'.repeat(24);

/** Só os desenhados à mão precisam de remendo; os da prancheta já trazem a pose (newcomers.ts). */
type ByHand = Exclude<EnemyId, keyof typeof NEWCOMERS>;

const CASTS: Readonly<Record<ByHand, (idle: Rows) => Rows>> = {
  // Braços para cima, gritando.
  aprendiz: (idle) =>
    patched(idle, [
      [8, 0, '...k..kwwwwgwwwGGk..k...'],
      [9, 0, '..kgk.kwwkkgkkwGGk.kGk..'],
      [10, 0, '..kgk.kwwkkgkkwGGk.kGk..'],
      [11, 0, '...kgkkwwwwgwwwGGkkGk...'],
      [12, 0, '....kgkwbgggggbGGkGk....'],
      [13, 0, '.....kgwggkkkggGGGk.....'],
      [14, 0, '......kwggkrkggGGk......'],
      [15, 0, '......kwggkkkggGGk......'],
    ]),
  // Sem as pás, que giram soltas por cima do eixo, e de boca aberta soprando.
  moinho: (idle) =>
    patched(idle, [
      ...[0, 1, 2, 3].map((y): Patch => [y, 0, EMPTY]),
      [4, 0, '.........kkkkkk.........'],
      [5, 0, '........krrrrrrk........'],
      [6, 0, '.......krrrrrrrrk.......'],
      [7, 0, '......krrrrBBrrrrk......'],
      [8, 0, '......krrrBggBrrrk......'],
      [9, 0, '......krrrBggBrrrk......'],
      [10, 0, '......krrrrBBrrrrk......'],
      [11, 0, '......korrrrrrrrOk......'],
      [16, 10, 'kkkk'],
      [17, 9, 'kwwwwk'],
      [18, 9, 'kwwwwk'],
      [19, 10, 'kkkk'],
    ]),
  // Olho de moeda e gargalhada.
  agiota: (idle) => patched(idle, [[10, 7, 'gg'], [11, 7, 'gg'], [15, 8, 'kkkkkkk'], [16, 8, 'krrrrrrk'], [17, 9, 'kkkkkk']]),
  apressado: (idle) => patched(idle, [[15, 9, 'kkkkkk'], [16, 8, 'krrrrrrk'], [17, 8, 'krrrrrrk'], [18, 9, 'kkkkkk']]),
  espelho: (idle) => patched(idle, [[4, 9, 'ww'], [5, 8, 'ww'], [6, 7, 'ww'], [12, 9, 'kkkkkk'], [13, 9, 'krrrrk'], [14, 9, 'kkkkkk']]),
  traca: folded,
  carteiro: (idle) => patched(idle, [[15, 9, 'kkkkkk'], [16, 9, 'krrrrk'], [17, 9, 'kkkkkk']]),
  // Sobrancelha descida e dentes à mostra.
  professora: (idle) => patched(idle, [[10, 4, 'kkk'], [10, 13, 'kkk'], [17, 6, 'kkkkkkkk'], [18, 6, 'kwwwwwwk'], [19, 6, 'kppppppk'], [20, 7, 'kkkkkk']]),
  autor: (idle) => patched(idle, [[11, 9, 'k'], [11, 14, 'k'], [14, 10, 'wwww']]),
};

/** O Apressado marca a hora do aparelho: cada pose é lida na hora de desenhar. */
const casting = new WeakMap<Drawn, Rows>();
const now = (pose: EnemyPose): Rows => {
  const drawn = apressadoAt(new Date());
  if (pose !== 'cast') return drawn.poses[pose];
  const known = casting.get(drawn) ?? CASTS.apressado(drawn.poses.idle);
  casting.set(drawn, known);
  return known;
};
const ticking = (palette: Drawn['palette']): Sprite<EnemyPose> => ({
  palette,
  poses: { get idle() { return now('idle'); }, get hit() { return now('hit'); }, get cast() { return now('cast'); } },
});

export const withCasts = (drawn: Readonly<Record<ByHand, Drawn>>): Readonly<Record<EnemyId, Sprite<EnemyPose>>> => ({
  ...(Object.fromEntries(Object.entries(drawn).map(([id, { palette, poses }]) => [id, { palette, poses: { ...poses, cast: CASTS[id as ByHand](poses.idle) } }])) as Record<ByHand, Sprite<EnemyPose>>),
  ...NEWCOMERS,
  apressado: ticking(drawn.apressado.palette),
});
