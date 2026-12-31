/**
 * O ataque de quem fecha um quadrante (SPEC-028 §2.4): o chefe pousa no quadrante fechado e, dali,
 * acerta a Dona Ana com o que é dele. Só no impacto a vida dela cai.
 */

import type { EnemyId, FoeRank } from '@ttt/shared/contracts';
import { ELEMENT, type BitId } from './bits';
import type { Box, Crew } from './crew';
import type { Point } from './debris';
import { mix, off, pose } from './place';
import { zigzag } from './shows';
import { body, enter, leave } from './stage';

/** Momentos do ataque, de 0 a 1. */
const [LAND, THROW, IMPACT] = [0.3, 0.42, 0.68];

interface Claim {
  readonly bit: BitId;
  readonly count: number;
  /** O chefe vai junto, em vez de atirar de longe. */
  readonly charge?: true;
  /** Leva o objeto dele: voa girando e faz isto ao chegar. */
  readonly prop?: 'throw' | 'spin' | 'scrub';
  /** Risco deixado na tela. */
  readonly mark?: (crew: Crew, from: Point, ana: Box, ms: number) => void;
}

const cross = (letter: string, thick: number) => (crew: Crew, _: Point, ana: Box, ms: number): void => {
  const r = ana.w * 0.7;
  crew.debris.draw([off(ana, -r, -r), off(ana, r, r)], letter, ms * 0.08, thick, ms * IMPACT, 30);
  crew.debris.draw([off(ana, r, -r), off(ana, -r, r)], letter, ms * 0.08, thick, ms * (IMPACT + 0.08), 30);
};

export const CLAIMS: Readonly<Record<EnemyId, Claim>> = {
  aprendiz: { bit: 'scrap', count: 8, prop: 'throw' },
  moinho: { bit: 'gust', count: 34, prop: 'spin' },
  agiota: { bit: 'coin', count: 16, prop: 'throw' },
  apressado: { bit: 'dash', count: 14, charge: true },
  espelho: { bit: 'shard', count: 26, mark: (crew, from, ana, ms) => [-5, 0, 5].forEach((d) => crew.debris.draw([off(from, d, d), off(ana, d, d)], d === 0 ? 'w' : 'C', ms * (IMPACT - THROW), 2, ms * THROW, 12)) },
  traca: { bit: 'moth', count: 26 },
  carteiro: { bit: 'letter', count: 18, prop: 'throw' },
  professora: { bit: 'chalk', count: 8, prop: 'throw', mark: cross('r', 2.5) },
  // Três riscos na cara, sem tirar os olhos dela.
  gato: { bit: 'fur', count: 12, charge: true, mark: (crew, _, ana, ms) => [-0.35, 0, 0.35].forEach((d) => crew.debris.draw([off(ana, (d - 0.3) * ana.w, -ana.h * 0.6), off(ana, (d + 0.3) * ana.w, ana.h * 0.6)], 'w', ms * 0.07, 2.4, ms * IMPACT, 34)) },
  panela: { bit: 'bean', count: 34, mark: (crew, _, ana, ms) => crew.after(ms * IMPACT, () => crew.debris.burst('steam', ana, 26, 4)) },
  diario: { bit: 'heart', count: 16, prop: 'throw' },
  branco: { bit: 'blank', count: 36, mark: (crew, _, ana, ms) => crew.debris.draw(zigzag(ana, ana.w * 1.2, ana.h * 1.2, 6), 'w', ms * 0.2, 5, ms * 0.62, 26) },
  // Não encosta nela: o reflexo faz o serviço.
  trofeu: { bit: 'foil', count: 12, mark: (crew, from, ana, ms) => {
    [-9, -3, 3, 9].forEach((d) => crew.debris.draw([off(from, d * 0.4, 0), off(ana, d * 1.6, d)], Math.abs(d) === 3 ? 'w' : 'y', ms * 0.2, 3, ms * (IMPACT - 0.2), 20));
    crew.after(ms * IMPACT, () => crew.glow(ana, ana.w * 1.4, 'y', 380));
  } },
  // Rabisca a cara dela com giz de cera.
  bicho: { bit: 'crayon', count: 20, charge: true, mark: (crew, _, ana, ms) => {
    crew.debris.draw(zigzag(ana, ana.w, ana.h * 0.9, 5), 'e', ms * 0.12, 3, ms * IMPACT, 40);
    crew.debris.draw(zigzag(ana, ana.w * 0.8, ana.h * -0.9, 5), 'p', ms * 0.12, 3, ms * (IMPACT + 0.06), 40);
  } },
  // O barbante dá três voltas nela antes de a madeira chegar.
  ioio: { bit: 'thread', count: 12, prop: 'throw', mark: (crew, from, ana, ms) => {
    crew.debris.draw([from, ana], 'w', ms * (IMPACT - THROW), 1.4, ms * THROW, 14);
    crew.debris.draw(Array.from({ length: 28 }, (_, i) => off(ana, Math.cos(i * 0.7) * ana.w * 0.56, (i / 27 - 0.5) * ana.h * 0.9)), 'w', ms * 0.12, 1.6, ms * IMPACT, 30);
  } },
  // Morde a orelha dela e não larga.
  meia: { bit: 'wool', count: 16, charge: true, mark: (crew, _, ana, ms) => crew.debris.draw(zigzag(ana, ana.w * 0.9, ana.h * 0.3, 7), 'e', ms * 0.1, 2.6, ms * IMPACT, 34) },
  chiclete: { bit: 'gum', count: 22, prop: 'throw', mark: (crew, from, ana, ms) => [-8, 0, 8].forEach((d) => crew.debris.draw([off(from, 0, d), off(mix(from, ana, 0.5), 0, 34 + d), off(ana, d, d)], d === 0 ? 'p' : 'R', ms * 0.1, 2, ms * IMPACT, 26)) },
  // Não encosta: estica pelo chão até engolir a sombra dela.
  sombra: { bit: 'gloom', count: 44, mark: (crew, from, ana, ms) => {
    [-10, -4, 4, 10].forEach((d, i) => crew.debris.draw([off(from, d, 24), off(ana, d * 1.8, ana.h * 0.4)], i % 2 === 0 ? 'n' : 'L', ms * (IMPACT - THROW), 3.4, ms * THROW, 26));
    crew.after(ms * IMPACT, () => crew.glow(ana, ana.w * 1.3, 'l', 420));
  } },
  // Passa por cima. Sem mágoa: é o trabalho dele.
  ferro: { bit: 'steam', count: 26, charge: true, mark: (crew, _, ana, ms) => {
    crew.debris.draw([off(ana, -ana.w * 0.7, 0), off(ana, ana.w * 0.7, 0)], 'w', ms * 0.1, 7, ms * IMPACT, 18);
    crew.after(ms * (IMPACT + 0.06), () => crew.debris.burst('steam', ana, 24, 4.4));
  } },
  autor: { bit: 'rubber', count: 12, prop: 'scrub', mark: (crew, _, ana, ms) => crew.debris.draw(zigzag(ana, ana.w * 1.1, ana.h * 1.1, 7), 'w', ms * 0.24, 3.5, ms * 0.62, 24) },
};
/** O lacaio não tem objeto: cospe tinta. */
const BLOT: Claim = { bit: 'ink', count: 26 };
export const claimOf = (enemy: EnemyId, rank: FoeRank): Claim => (rank === 'minion' ? BLOT : CLAIMS[enemy]);

export interface Attack {
  readonly home: Box;
  /** Quadrante fechado, ou o tabuleiro. */
  readonly from: Box;
  readonly ana: Box;
  readonly star: number;
  readonly ms: number;
}

export function starFrames({ home, from, ana, star }: Attack, { charge }: Claim): Keyframe[] {
  const key = (offset: number, transform: string, easing = 'linear'): Keyframe => ({ offset, transform, easing, opacity: 1 });
  const dir = ana.x < from.x ? -1 : 1;
  const lunge = mix(from, ana, charge === true ? 1 : 0.16);
  return [
    ...enter({ home, star }, from, LAND),
    key(THROW, body(mix(from, ana, -0.08), -dir * 16, 1.12, 0.9), charge === true ? 'ease-in' : 'ease-out'),
    key(charge === true ? IMPACT : THROW + 0.08, body(lunge, dir * 14, 0.95, 1.1)),
    key(IMPACT + 0.06, body(charge === true ? off(ana, dir * 20, -30) : from, 0, 1)),
    ...leave({ home, star }, body(charge === true ? off(ana, dir * 30, -40) : from, 0, 1), 0.84),
  ];
}

function propFrames({ from, ana }: Attack, how: NonNullable<Claim['prop']>): Keyframe[] {
  const hidden: Keyframe[] = [{ offset: 0, opacity: 0, transform: pose(from, 0.5) }, { offset: THROW - 0.01, opacity: 0, transform: pose(from, 0.5) }];
  if (how === 'spin') {
    const hub = off(from, 0, -from.h * 0.12);
    return [{ offset: 0, opacity: 0, transform: pose(hub, 0.4) }, { offset: LAND, transform: pose(hub, 1.3, 0), easing: 'ease-in' }, { offset: 0.82, transform: pose(hub, 1.5, 1_440) }, { offset: 1, opacity: 0, transform: pose(hub, 0.4, 1_500) }];
  }
  const fly: Keyframe[] = [{ offset: THROW, transform: pose(from, 0.7) }, { offset: (THROW + IMPACT) / 2, transform: pose(mix(from, ana, 0.5, 50), 1, 300), easing: 'ease-in' }];
  if (how === 'scrub') return [...hidden, ...fly.slice(0, 1), ...[0.62, 0.68, 0.74, 0.8, 0.86].map((offset, i) => ({ offset, transform: pose(off(ana, (i % 2 === 0 ? 0.4 : -0.4) * ana.w, (i / 4 - 0.5) * ana.h), 0.9, i % 2 === 0 ? 10 : -10) })), { offset: 1, opacity: 0, transform: pose(ana, 0.4) }];
  return [...hidden, ...fly, { offset: IMPACT, transform: pose(ana, 1.1, 720, 1.2), easing: 'ease-out' }, { offset: 0.86, transform: pose(off(ana, 24, -40), 0.9, 900), easing: 'ease-in' }, { offset: 1, opacity: 0, transform: pose(off(ana, 40, 30), 0.6, 1_080) }];
}

/** `face`: o retrato dela, que leva a pancada. */
export function claimMoves(crew: Crew, attack: Attack, enemy: EnemyId, rank: FoeRank, prop: HTMLElement | null, face: Element): void {
  const claim = claimOf(enemy, rank);
  const { from, ana, ms } = attack;
  const flight = ms * (IMPACT - THROW);
  crew.after(ms * LAND * 0.86, () => {
    crew.debris.ring(from, from.w * 0.75, 'g');
    crew.debris.dust({ x: from.x, y: from.y + from.h * 0.4 }, from.w, 12);
    crew.shake(1.8);
  });
  crew.debris.stream(claim.bit, from, ana, claim.count, flight, (flight * 0.9) / claim.count, ms * THROW);
  claim.mark?.(crew, from, ana, ms);
  if (claim.prop !== undefined && prop !== null) {
    prop.style.width = `${claim.prop === 'spin' ? from.w * 0.72 : Math.max(44, ana.w * 0.9)}px`;
    crew.play(prop, propFrames(attack, claim.prop).map((f) => ({ opacity: 1, ...f })), ms, { fill: 'forwards' });
  }
  crew.after(ms * IMPACT, () => {
    crew.debris.burst(rank === 'minion' ? 'ink' : ELEMENT[enemy], ana, 20, 4.5);
    crew.debris.ring(ana, ana.w * 0.9, 'r');
    crew.shake(3.4);
    const dir = ana.x < from.x ? -1 : 1;
    const hit = (x: number, turn: number, filter: string): Keyframe => ({ transform: `translateX(${x * dir}px) rotate(${turn * dir}deg)`, filter });
    crew.play(face, [hit(0, 0, 'brightness(1.7)'), hit(12, 9, 'brightness(1)'), hit(-7, -5, 'none'), hit(4, 3, 'none'), hit(0, 0, 'none')], ms * 0.28, { easing: 'steps(3)' });
  });
}
