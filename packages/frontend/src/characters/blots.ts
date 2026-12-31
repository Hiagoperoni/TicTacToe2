/**
 * Borrões (SPEC-023 §2.3): lacaio e miniboss são a mesma gota de tinta com um objeto do chefe.
 * Por serem variações, saem de uma função só, em vez de dezoito desenhos soltos.
 */

import { ENEMY_IDS, type EnemyId, type FoeRank } from '@ttt/shared/contracts';
import { ENEMY_SPRITES } from './enemies';
import { Grid } from './grid';
import { palette } from './palette';
import type { EnemyPose, Sprite } from './types';

type Rank = Exclude<FoeRank, 'boss'>;

const SIZE = 24;
const CX = 12;
/** Raio da poça e centro dela: o miniboss enche o quadro. */
const BODY = { minion: { r: 8, h: 6, cy: 15 }, elite: { r: 10, h: 8, cy: 14 } } as const;

/** Objeto do chefe, no alto da gota; `t` é a linha do topo dela. */
const PROPS: Readonly<Record<EnemyId, (g: Grid, t: number, r: number) => void>> = {
  aprendiz: (g, t) => g.line(CX + 3, t + 2, CX + 8, t - 3, 'g', 2).rect(CX + 8, t - 5, 3, 3, 'p'),
  moinho: (g, t) => g.rect(CX, t - 2, 1, 4, 'B').rect(CX - 4, t - 5, 4, 3, 'r').rect(CX + 1, t - 5, 4, 3, 'y').rect(CX + 1, t - 1, 4, 2, 'r').rect(CX - 4, t - 1, 4, 2, 'y'),
  traca: (g, t) => g.line(CX - 3, t + 1, CX - 6, t - 4, 'o').line(CX + 3, t + 1, CX + 6, t - 4, 'o').rect(CX - 7, t - 5, 2, 2, 'o').rect(CX + 6, t - 5, 2, 2, 'o'),
  agiota: (g, t) => g.rect(CX - 6, t, 13, 2, 'E').rect(CX - 4, t - 5, 9, 5, 'e').rect(CX - 4, t - 1, 9, 1, 'g'),
  carteiro: (g, t) => g.rect(CX - 5, t - 3, 11, 4, 'n').rect(CX - 5, t, 14, 2, 'N').rect(CX - 1, t - 2, 3, 2, 'g'),
  apressado: (g, t, r) => g.rect(CX - r - 3, t + 5, 3, 1, 'C').rect(CX - r - 4, t + 8, 3, 1, 'C').rect(CX - r - 3, t + 11, 3, 1, 'C').rect(CX - 5, t - 3, 4, 3, 'g').rect(CX + 2, t - 3, 4, 3, 'g').rect(CX, t - 5, 1, 5, 'S').rect(CX - 1, t - 5, 3, 1, 'S'),
  professora: (g, t) => {
    g.rect(CX - 6, t - 4, 13, 2, 'o').rect(CX - 2, t - 2, 5, 3, 'r');
    for (let i = 0; i < 13; i += 3) g.dot(CX - 6 + i, t - 4, 'B');
  },
  espelho: (g, t, r) => g.frame(CX - r - 1, t - 2, r * 2 + 3, 18, 'S').rect(CX - r - 1, t - 2, 5, 1, 'w'),
  autor: (g, t) => g.line(CX + 1, t + 2, CX + 7, t - 5, 'S', 2).rect(CX + 5, t - 5, 4, 3, 'w'),
  gato: (g, t, r) => g.line(CX - r + 2, t + 3, CX - r + 2, t - 2, 'N', 3).line(CX + r - 4, t + 3, CX + r - 4, t - 2, 'N', 3).rect(CX - r + 3, t, 1, 2, 'p').rect(CX + r - 3, t, 1, 2, 'p').rect(CX - r - 3, t + 9, 3, 1, 'w').rect(CX + r + 1, t + 9, 3, 1, 'w'),
  panela: (g, t) => g.rect(CX - 7, t, 15, 2, 'S').rect(CX - 5, t - 2, 11, 2, 's').rect(CX - 2, t - 4, 5, 2, 'B').rect(CX, t - 6, 1, 2, 'r').dot(CX - 7, t - 2, 'w').dot(CX + 7, t - 2, 'w'),
  diario: (g, t, r) => g.rect(CX - 3, t + 2 * r - 4, 7, 5, 'g').frame(CX - 2, t + 2 * r - 7, 5, 4, 'S').rect(CX, t + 2 * r - 3, 1, 2, 'k').rect(CX - 5, t - 2, 11, 3, 'p').rect(CX - 5, t, 11, 1, 'R'),
  branco: (g, t) => g.rect(CX - 5, t - 5, 11, 7, 'w').rect(CX - 5, t - 3, 11, 1, 's').rect(CX - 5, t - 1, 11, 1, 's').rect(CX + 4, t - 5, 2, 2, 'S'),
  trofeu: (g, t) => g.rect(CX - 4, t - 5, 9, 4, 'g').rect(CX - 2, t - 1, 5, 2, 'g').rect(CX + 3, t - 5, 2, 4, 'G').rect(CX - 6, t - 4, 2, 1, 'g').rect(CX + 5, t - 4, 2, 1, 'g').rect(CX - 3, t - 4, 1, 2, 'w'),
  bicho: (g, t) => g.disc(CX - 4, t - 1, 2.4, 2.4, 'w').disc(CX + 4, t - 1, 2.4, 2.4, 'w').dot(CX - 4, t - 1, 'k').dot(CX + 4, t - 1, 'k').rect(CX - 8, t - 4, 2, 4, 'o').rect(CX + 7, t - 4, 2, 4, 'o').rect(CX - 1, t - 2, 3, 3, 'e'),
  ioio: (g, t) => g.rect(CX, t - 1, 1, 3, 'w').disc(CX, t - 3, 3.4, 3.4, 'r').disc(CX, t - 3, 2, 2, 'a').dot(CX, t - 3, 'r'),
  meia: (g, t) => g.rect(CX - 2, t - 5, 6, 7, 'w').rect(CX - 2, t - 4, 6, 1, 'S').rect(CX - 2, t - 2, 6, 1, 'p').rect(CX - 6, t - 2, 5, 3, 'e').rect(CX - 3, t - 6, 8, 2, 'e'),
  chiclete: (g, t) => g.disc(CX, t - 1, 6, 3, 'p').rect(CX - 3, t - 3, 3, 1, 'w').line(CX - 6, t, CX - 8, t + 5, 'p', 2).line(CX + 6, t, CX + 8, t + 6, 'p', 2),
  sombra: (g, t) => g.disc(CX, t - 3, 2.6, 2.6, 'N').disc(CX, t, 5.6, 2.4, 'N').rect(CX - 4, t - 1, 9, 1, 'l').frame(CX - 5, t + 3, 5, 5, 'l').frame(CX + 1, t + 3, 5, 5, 'l'),
  ferro: (g, t) => g.rect(CX - 4, t - 6, 9, 2, 'o').rect(CX - 3, t - 4, 1, 2, 'S').rect(CX + 3, t - 4, 1, 2, 'S').rect(CX - 6, t - 2, 12, 3, 'r').rect(CX - 8, t + 1, 15, 1, 'w').rect(CX - 8, t, 2, 1, 'r'),
};

function body(g: Grid, rank: Rank, letter: string, [dx, dy]: readonly [number, number]): void {
  const { r, h, cy } = BODY[rank];
  for (let j = -h - 1; j <= h + 1; j++) for (let i = -r - 1; i <= r + 1; i++) if (Math.hypot(i / (r + 0.4), j / (h + 0.4)) <= 1) g.dot(CX + i + dx, cy + j + dy, letter);
  // Poça e pingos.
  g.rect(CX - r - 1 + dx, cy + h - 2 + dy, r * 2 + 3, 3, letter).rect(CX + r - 4 + dx, cy + h + dy, 3, 2, letter).rect(CX - r - 2 + dx, cy + h + dy, 2, 1, letter);
}

function blot(boss: EnemyId, rank: Rank, pose: EnemyPose): readonly string[] {
  const g = new Grid(SIZE);
  const { r, h, cy } = BODY[rank];
  const big = rank === 'elite';
  for (const side of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) body(g, rank, big ? 'p' : 'a', side);
  body(g, rank, 'k', [0, 0]);
  g.rect(CX - r + 3, cy - h + 3, 3, 1, 'l').rect(CX - r + 2, cy - h + 4, 1, 3, 'L');
  const eye = big ? 4 : 3;
  for (const x of [CX - eye, CX + eye - 1]) {
    // Apanhando, os olhos viram um risco.
    if (pose === 'hit') g.rect(x - 1, cy, 3, 1, 'y').dot(x, cy - 1, 'y');
    else g.rect(x - 1, cy - 2, 3, 4, 'y').rect(x, cy - 1, 1, 2, 'R');
  }
  if (big) g.line(CX - 6, cy - 5, CX - 3, cy - 3, 'p').line(CX + 6, cy - 5, CX + 3, cy - 3, 'p');
  if (pose === 'hit') g.rect(CX - 1, cy + 3, 3, 2, 'y');
  else if (pose === 'cast') g.rect(CX - 3, cy + 2, 7, 4, 'y').rect(CX - 2, cy + 3, 5, 2, 'R');
  else if (big) g.rect(CX - 3, cy + 4, 7, 1, 'y').dot(CX - 2, cy + 5, 'y').dot(CX + 2, cy + 5, 'y');
  else g.rect(CX - 1, cy + 3, 3, 1, 'y');
  PROPS[boss](g, cy - h, r);
  return g.rows;
}

const INKS = palette('agklopsrBCEGLNRSewyn');

const drawn = (rank: Rank): Readonly<Record<EnemyId, Sprite<EnemyPose>>> =>
  Object.fromEntries(ENEMY_IDS.map((id) => [id, { palette: INKS, poses: { idle: blot(id, rank, 'idle'), hit: blot(id, rank, 'hit'), cast: blot(id, rank, 'cast') } }])) as Record<EnemyId, Sprite<EnemyPose>>;

/** Quem aparece em cada ponto do mapa e na luta. */
export const FOE_SPRITES: Readonly<Record<FoeRank, Readonly<Record<EnemyId, Sprite<EnemyPose>>>>> = { minion: drawn('minion'), elite: drawn('elite'), boss: ENEMY_SPRITES };
