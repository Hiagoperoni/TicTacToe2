/** Chefes redesenhados (SPEC-030 §2.5): o Apressado é um despertador, e a Professora, uma maçã mordida. */

import type { Drawn } from './casts';
import { Grid } from './grid';
import { palette } from './palette';

type Pose = 'idle' | 'hit';

/** Ponta do ponteiro a `turn` voltas do meio-dia, a partir do pino do mostrador. */
const tip = (turn: number, reach: number): readonly [number, number] => [11.5 + Math.sin(turn * 2 * Math.PI) * reach, 13 - Math.cos(turn * 2 * Math.PI) * reach];

/** Despertador de corda: dois sinos, martelinho e o mostrador, que marca a hora do aparelho. */
function clock(pose: Pose, hour: number, minute: number): readonly string[] {
  const g = new Grid(24);
  const hurt = pose === 'hit';
  // Pernas correndo, atrás do corpo.
  if (hurt) g.line(8, 20, 5, 22, 'g', 2).line(15, 20, 18, 22, 'g', 2);
  else g.line(8, 20, 4, 21, 'g', 2).rect(2, 20, 2, 3, 'n').line(15, 20, 18, 22, 'g', 2).rect(19, 21, 3, 2, 'n');
  // Sinos e martelo.
  const [a, b] = hurt ? [1, -1] : [0, 0];
  g.disc(6 - a, 4, 3.4, 2.6, 'g').rect(3 - a, 5, 7, 1, 'G').disc(17 + a, 4, 3.4, 2.6, 'g').rect(14 + a, 5, 7, 1, 'G').dot(5 - a, 3, 'y').dot(16 + a, 3, 'y');
  g.rect(11 + b, 1, 2, 5, 's').rect(10 + b, 1, 4, 2, 'S');
  g.disc(11.5, 13, 8.6, 8.2, 'n').disc(11.5, 13, 6.8, 6.4, 'w');
  // Sombra do vidro e marcas das horas.
  g.rect(16, 15, 2, 2, 's').rect(14, 18, 3, 1, 's').dot(11, 7, 'n').dot(12, 7, 'n').dot(5, 13, 'n').dot(18, 13, 'n').dot(6, 9, 'c').dot(7, 8, 'c');
  g.outline();
  if (hurt) {
    for (const x of [8, 14]) g.dot(x - 1, 11, 'k').dot(x + 1, 11, 'k').dot(x, 12, 'k').dot(x - 1, 13, 'k').dot(x + 1, 13, 'k');
    // Ponteiros caídos: 20 para as 4.
    return g.line(11, 14, 8, 16, 'r', 1).line(12, 14, 15, 16, 'r', 1).rect(10, 17, 4, 2, 'k').rect(11, 18, 2, 1, 'r').rows;
  }
  // Ponteiros por cima do rosto, com o pino no nariz: o das horas é curto e grosso; o dos minutos chega à borda.
  const [short, long] = [tip((hour + minute / 60) / 12, 3.8), tip(minute / 60, 6)];
  g.rect(7, 11, 2, 3, 'k').rect(15, 11, 2, 3, 'k').dot(7, 11, 'w').dot(15, 11, 'w');
  // Sobrancelhas de quem já está atrasado.
  g.line(6, 9, 9, 10, 'k', 1).line(17, 9, 14, 10, 'k', 1).rect(9, 16, 6, 2, 'k').rect(10, 16, 4, 1, 'w');
  g.line(11.5, 13, long[0], long[1], 'r', 1).line(12.5, 13, long[0] + 1, long[1], 'r', 1);
  return g.line(11, 13, short[0] - 0.5, short[1], 'R', 2).line(11, 14, short[0] - 0.5, short[1] + 1, 'R', 2).rect(11, 13, 2, 2, 'g').rows;
}

/** Maçã de presente para a professora — que alguém já provou. */
function apple(pose: Pose): readonly string[] {
  const g = new Grid(24);
  const hurt = pose === 'hit';
  g.disc(7.5, 12.5, 6.4, 6.6, 'r').disc(14.5, 12.5, 6.4, 6.6, 'r').disc(8.5, 17, 5, 4.4, 'r').disc(13.5, 17, 5, 4.4, 'r').rect(7, 10, 8, 9, 'r');
  // Covinha em cima e embaixo.
  g.rect(10, 5, 2, 2, '.').rect(10, 21, 2, 1, '.');
  // Lado da sombra e brilho.
  g.line(4, 18, 8, 21, 'R', 1).line(12, 21, 17, 19, 'R', 1).line(17, 18, 19, 15, 'R', 1).rect(3, 9, 2, 3, 'p').rect(5, 8, 2, 1, 'p').dot(4, 8, 'w');
  // A mordida: três dentadas, com a polpa à mostra.
  const bites = [[20, 5.5, 2.6], [20.4, 9.6, 3.3], [20.6, 14, 2.6]] as const;
  for (const [x, y, r] of bites) g.disc(x, y, r + 1.7, r + 1.7, 'a');
  for (const [x, y, r] of bites) g.disc(x, y, r, r, '.');
  for (let y = 0; y < 24; y++) for (let x = 14; x < 24; x++) if (Math.hypot((x - 14.5) / 6.9, (y - 12.5) / 7.1) > 1) g.dot(x, y, '.');
  // Cabinho e folha.
  g.line(11, 6, 12, 2, 'B', 1).line(12, 6, 13, 2, 'B', 1);
  if (hurt) g.line(14, 3, 19, 1, 'e', 2);
  else g.disc(17, 2.4, 3.2, 1.6, 'e').line(14, 3, 19, 2, 'E', 1);
  g.outline();
  // Óculos de leitura.
  g.rect(3, 11, 6, 5, 'g').rect(11, 11, 6, 5, 'g').rect(9, 12, 2, 1, 'g').rect(4, 12, 4, 3, 'w').rect(12, 12, 4, 3, 'w');
  if (hurt) {
    for (const x of [5, 13]) g.dot(x - 1, 12, 'k').dot(x + 1, 12, 'k').dot(x, 13, 'k').dot(x - 1, 14, 'k').dot(x + 1, 14, 'k');
    return g.rect(8, 18, 4, 2, 'k').rect(9, 19, 2, 1, 'p').rows;
  }
  // Pálpebra a meio pau: ela já viu essa resposta antes.
  g.rect(4, 12, 4, 1, 'R').rect(12, 12, 4, 1, 'R').rect(6, 13, 2, 2, 'k').rect(12, 13, 2, 2, 'k');
  return g.rect(8, 18, 4, 1, 'k').dot(7, 19, 'k').dot(12, 19, 'k').rows;
}

const drawnAt = (hour: number, minute: number): Drawn => ({ palette: palette('GRSgcknrswy'), poses: { idle: clock('idle', hour, minute), hit: clock('hit', hour, minute) } });

/** O desenho de agora: o mesmo objeto durante o minuto inteiro, para o canvas não redesenhar à toa. */
let shown: { readonly key: number; readonly drawn: Drawn } | null = null;
export function apressadoAt(now: Date): Drawn {
  const key = now.getHours() * 60 + now.getMinutes();
  if (shown?.key !== key) shown = { key, drawn: drawnAt(now.getHours() % 12, now.getMinutes()) };
  return shown.drawn;
}
export const apressado: Drawn = drawnAt(10, 10);
export const professora: Drawn = { palette: palette('BERaegkprw'), poses: { idle: apple('idle'), hit: apple('hit') } };
