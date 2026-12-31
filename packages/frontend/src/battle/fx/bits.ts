/**
 * Pedacinhos que voam (SPEC-027 §2.4): cada um tem um ou dois quadros, e alternar os quadros
 * dá a volta no ar. As letras são as da paleta dos personagens.
 */

import type { EnemyId } from '@ttt/shared/contracts';

export type BitId = 'ink' | 'scrap' | 'blade' | 'coin' | 'dash' | 'shard' | 'crumb' | 'wing' | 'letter' | 'chalk' | 'rubber' | 'spark' | 'gust' | 'leaf' | 'moth' | 'pulp' | 'flame' | 'fur' | 'steam' | 'bean' | 'heart' | 'blank' | 'foil' | 'crayon' | 'thread' | 'wool' | 'gum' | 'gloom' | 'ember' | 'drop';

export interface Bit {
  readonly frames: readonly (readonly string[])[];
  /** Quanto cai; poeira e asa quase flutuam. */
  readonly gravity: number;
}

export const BITS: Readonly<Record<BitId, Bit>> = {
  ink: { gravity: 0.16, frames: [['kk', 'kk'], ['k.', 'kk']] },
  scrap: { gravity: 0.08, frames: [['aaas', 'awaa', '.aas'], ['.aa.', 'aaas', 'aas.'], ['aaaa', 'ssss']] },
  blade: { gravity: 0.07, frames: [['rrrr', 'RRR.'], ['.r', 'rr', 'rR', 'rR'], ['yyy.', 'gggg'], ['y.', 'yg', 'yg', '.g']] },
  coin: { gravity: 0.2, frames: [['.gg.', 'gyyG', 'gygG', '.GG.'], ['gG', 'yG', 'yG', 'gG'], ['G', 'g', 'g', 'G']] },
  dash: { gravity: 0, frames: [['cccccccc'], ['wwwwww']] },
  shard: { gravity: 0.17, frames: [['w..', 'cw.', 'ccS'], ['.w', 'cw', 'cS', 'c.'], ['ccw', '.cS']] },
  crumb: { gravity: 0.2, frames: [['oo', 'OO'], ['.oO', 'oOB', 'OB.']] },
  wing: { gravity: 0.03, frames: [['oo..', 'oaOo', '.OO.'], ['oO', 'aO', 'oO']] },
  letter: { gravity: 0.07, frames: [['wwwww', 'wsrsw', 'wwwww'], ['wwwww', 'sssss'], ['www', 'srs', 'www']] },
  chalk: { gravity: 0.13, frames: [['www', 'sss'], ['rr', 'RR'], ['ww', 'ws', 'ws']] },
  rubber: { gravity: 0.2, frames: [['pp', 'pR'], ['ppn', '.nn'], ['ppp', 'RR.']] },
  gust: { gravity: 0, frames: [['..CCCCCCCCCC', 'SSSSSSSS....'], ['CCCCCCCCCC..', '....SSSSSSSS']] },
  leaf: { gravity: 0.01, frames: [['..ee', '.eeE', 'eeE.'], ['eee.', '.eEE'], ['.e', 'ee', 'eE', 'E.']] },
  moth: { gravity: 0, frames: [['oO.Oo', 'OokoO', '.OkO.'], ['.O.O.', '.oko.', '.OkO.']] },
  pulp: { gravity: 0.2, frames: [['rrr', 'rww', '.w.'], ['.rr', 'wwr'], ['ww', 'Rw']] },
  flame: { gravity: -0.05, frames: [['.y.', 'ygy', 'grg'], ['.g', 'gy', 'rg'], ['r.', 'rR']] },
  fur: { gravity: 0.015, frames: [['.N.', 'NnN', '.N.'], ['NN', '.n'], ['n..', '.N.', '..N']] },
  steam: { gravity: -0.07, frames: [['.ww.', 'wwws', '.ss.'], ['.w', 'ws'], ['www', 'sws', '.s.']] },
  bean: { gravity: 0.2, frames: [['BB.', 'BOB', '.BB'], ['BO', 'BB'], ['rB', 'Br']] },
  heart: { gravity: 0.05, frames: [['p.p', 'ppp', '.p.'], ['r.r', 'rrr', '.r.'], ['pp', '.p']] },
  blank: { gravity: 0.03, frames: [['wwww', 'wwws', 'wwss'], ['www', 'wss'], ['.ww', 'ww.']] },
  foil: { gravity: 0.06, frames: [['yg', 'gG'], ['ygg', '.G.'], ['g', 'y', 'G']] },
  crayon: { gravity: 0.17, frames: [['eee', 'EEE'], ['pp', 'pp', 'RR'], ['cc', 'CC'], ['g.', 'gg', '.G']] },
  thread: { gravity: 0.05, frames: [['www.', '..ww'], ['w.', 'ww', '.w'], ['rr', 'rR']] },
  wool: { gravity: 0.04, frames: [['pp.', '.pR'], ['cc', '.c'], ['ee', 'eE'], ['.w', 'ws']] },
  gum: { gravity: 0.19, frames: [['ppp', 'pwp', '.pR'], ['pp', 'pR', 'p.', 'p.'], ['pppp', '.RR.']] },
  gloom: { gravity: -0.035, frames: [['.ln', 'lnn', 'nN.'], ['ln', 'nL'], ['.l.', 'LnN', '.N.']] },
  ember: { gravity: 0.09, frames: [['yg'], ['g', 'r'], ['y']] },
  drop: { gravity: 0.2, frames: [['.c', 'cw', 'cC'], ['cc', 'wC'], ['c']] },
  spark: { gravity: 0.02, frames: [['.y.', 'yyy', '.y.'], ['y']] },
};

/** Do que cada chefe é feito. */
export const ELEMENT: Readonly<Record<EnemyId, BitId>> = {
  aprendiz: 'scrap',
  moinho: 'blade',
  agiota: 'coin',
  apressado: 'dash',
  espelho: 'shard',
  traca: 'wing',
  carteiro: 'letter',
  professora: 'chalk',
  autor: 'rubber',
  gato: 'fur',
  panela: 'steam',
  diario: 'heart',
  branco: 'blank',
  trofeu: 'foil',
  bicho: 'crayon',
  ioio: 'thread',
  meia: 'wool',
  chiclete: 'gum',
  sombra: 'gloom',
  ferro: 'ember',
};

/** O que cai dele enquanto usa o golpe. */
export const CRUMBS: Readonly<Partial<Record<EnemyId, BitId>>> = { traca: 'crumb', panela: 'bean', ferro: 'steam' };
