/** Põe em cena o número de um inimigo (SPEC-028 §2.2): corpo, objeto, luz no alvo e a tela em volta. */

import type { EnemyId, FoeRank } from '@ttt/shared/contracts';
import { castMs, type Scene } from '../scene';
import { CRUMBS, ELEMENT } from './bits';
import { claimMoves, claimOf, starFrames } from './claims';
import type { Box, Crew } from './crew';
import type { Point } from './debris';
import { castMoves } from './moves';
import { ACTS } from './props';
import { POWER_SCORE, claimScore, playScore } from './score';
import { SHOWS } from './shows';
import { FLOOR_KEY } from './troupe';
import { STAR, stageOf } from './stage';

export interface Cast {
  readonly enemy: EnemyId;
  readonly rank: FoeRank;
  readonly coins: number;
  /** Camada dos efeitos, do tamanho da tela da luta. */
  readonly layer: HTMLElement;
  readonly star: HTMLElement | null;
  readonly prop: HTMLElement | null;
  readonly dim: HTMLElement | null;
  /** Retrato do chefe, retrato da Dona Ana e bolsa dela. */
  readonly face: Element | null;
  readonly ana: Element | null;
  readonly purse: Element | null;
}

const at = ({ x, y }: Point): Point => ({ x, y });

/** Sem isto o navegador apagaria o objeto aos poucos desde o começo, e não só na saída. */
export const solid = (frames: readonly Keyframe[]): Keyframe[] => frames.map((f) => ({ opacity: 1, ...f }));

/** Luz redonda no alvo e sombra no resto da tela. */
export function spotlight(crew: Crew, dim: HTMLElement | null, { x, y }: Point, radius: number, ms: number, until = 0.88): void {
  if (dim === null) return;
  dim.style.setProperty('--x', `${x}px`);
  dim.style.setProperty('--y', `${y}px`);
  dim.style.setProperty('--r', `${radius}px`);
  crew.play(dim, [{ offset: 0, opacity: 0 }, { offset: 0.16, opacity: 1 }, { offset: until, opacity: 1 }, { offset: Math.min(0.99, until + 0.11), opacity: 0 }, { offset: 1, opacity: 0 }], ms, { easing: 'steps(12)' });
}

/** Alterna a pose parada e a de golpe: é o que faz o desenho parecer vivo. */
function chatter(crew: Crew, star: HTMLElement, ms: number, from: number, to: number, times: number): void {
  const [idle, cast] = [star.children[0]!, star.children[1]!];
  const at = Array.from({ length: times }, (_, i) => ({ offset: from + ((to - from) * i) / times, on: i % 2 === 0 }));
  const frames = (shown: boolean): Keyframe[] => [{ offset: 0, on: false }, ...at, { offset: to, on: false }, { offset: 1, on: false }].map(({ offset, on }) => ({ offset, opacity: on === shown ? 1 : 0, easing: 'steps(1, end)' }));
  crew.play(cast, frames(true), ms, { fill: 'forwards' });
  crew.play(idle, frames(false), ms, { fill: 'forwards' });
}

export function foeCast(crew: Crew, scene: Scene, { enemy, rank, coins, layer, star, prop, dim, face, ana, purse }: Cast): void {
  const [use, ms] = [scene.use, castMs(scene)];
  const from = scene.from ?? null;
  const target =
    use !== null && 'board' in use ? (use.id === 'nibble' || use.id === 'paw' ? crew.cell(use.board, use.cell) : crew.quadrant(use.board))
    : from !== null ? crew.quadrant(from)
    : crew.board();
  if (face === null || star === null || target === null) return castMoves(crew, scene);
  const [home, board, room] = [crew.box(face), crew.box(crew.board()), crew.box(layer)];
  // Chiclete e Sombra miram uma casa, mas o gesto é do tamanho do quadrante.
  const cell = use?.id === 'stick' || use?.id === 'haunt' ? crew.cell(use.board, use.cell) : null;
  const to = cell === null ? crew.box(target) : { ...crew.box(target), ...at(crew.box(cell)), w: crew.box(target).w * 0.72, h: crew.box(target).h * 0.72 };
  const wide = target === crew.board();

  const light = (box: Box, radius: number, until?: number): void => spotlight(crew, dim, box, radius, ms, until);

  if (scene.id === 'claim') {
    if (ana === null) return;
    const size = Math.min(200, Math.max(84, (wide ? 0.4 : 1.05) * to.w));
    star.style.width = `${size}px`;
    const attack = { home, from: wide ? { ...to, w: size, h: size } : to, ana: crew.box(ana), star: size, ms };
    star.dataset[FLOOR_KEY] = `${attack.from.y + size * 0.47}`;
    light(attack.from, size * 0.8, 0.44); // apaga quando o golpe parte: agora importa a Dona Ana
    crew.play(star, starFrames(attack, claimOf(enemy, rank)), ms, { fill: 'forwards' });
    chatter(crew, star, ms, 0.34, 0.72, rank === 'boss' && enemy === 'moinho' ? 1 : 4);
    playScore(crew, claimScore(claimOf(enemy, rank).bit), ms);
    return claimMoves(crew, attack, enemy, rank, prop, ana);
  }

  const s = stageOf(home, to, board, room, ms);
  star.style.width = `${s.star}px`;
  star.dataset[FLOOR_KEY] = `${s.anchor.y + s.star * 0.47}`;
  light(to, wide ? board.w * 0.75 : Math.max(to.w * 0.8, 40));
  crew.play(star, STAR[enemy](s), ms, { fill: 'forwards' });
  chatter(crew, star, ms, s.lead, 0.92, enemy === 'moinho' && rank === 'boss' ? 1 : enemy === 'traca' ? 14 : 8);
  crew.after(ms * s.lead * 0.86, () => {
    crew.debris.dust({ x: s.anchor.x, y: s.anchor.y + s.star * 0.45 }, s.star, 18);
    crew.shake(2.6);
  });
  playScore(crew, POWER_SCORE[enemy], ms, 0.2);
  SHOWS[enemy](crew, { ...s, purse: purse === null ? to : crew.box(purse), coins });

  const act = ACTS[enemy]({ home: s.anchor, to, size: to.w, star: s.star });
  // No tabuleiro inteiro o objeto não precisa cobrir tudo.
  if (prop !== null) prop.style.width = `${act.width ?? to.w * act.scale * (wide ? 0.5 : 1)}px`;
  const [wait, rest] = [ms * s.lead, ms * (1 - s.lead)];
  crew.play(prop, solid(act.frames), rest, { delay: wait, fill: 'forwards' });
  for (const k of act.drops) crew.after(wait + rest * k, () => crew.debris.burst(CRUMBS[enemy] ?? ELEMENT[enemy], to, 10, 3.4));
  if (act.thud !== undefined) crew.after(wait + rest * act.thud, () => crew.slam(prop, 2));
  // Por último: a peça que o poder levanta para de balançar com as outras.
  castMoves(crew, scene);
}
