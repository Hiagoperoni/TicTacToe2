/**
 * O lance que mostra cada item em jogo (SPEC-030 §2.2): uma posição, o que se joga nela e o que se
 * mede no fim. Quem calcula o resultado é o motor da luta, então a prévia nunca promete a mais.
 */

import type { BattleState, FinishId, OwnedRelic, RelicId, SheetId, ShopCard, SupplyId, TechniqueId, TechniqueUse } from '@ttt/shared/contracts';
import type { Move } from '@ttt/shared/domain';

export type Act = { readonly by: 'me' | 'foe'; readonly move: Move } | { readonly by: 'me'; readonly use: TechniqueUse };
/** O que se compara com e sem o item; `null` quando o efeito é só o que se vê no tabuleiro. */
export type Measure = 'damage' | 'life' | 'gold' | 'velha' | 'strike' | 'foeLife' | 'slots';

export interface Demo {
  /** Quadrantes com peças, casa a casa: `x`, `o` ou `.`. */
  readonly boards: Readonly<Record<number, string>>;
  readonly active: number | null;
  /** Vazio: o item age antes da primeira peça. */
  readonly acts: readonly Act[];
  readonly measure: Measure | null;
  /** Técnica que a demonstração usa. */
  readonly technique?: TechniqueId;
  readonly purse?: number;
  readonly bossLife?: number;
  readonly state?: Partial<BattleState>;
  /** Relíquias que já estavam lá, à direita do item. */
  readonly beside?: readonly OwnedRelic[];
  /** Bloqueios já contados pelo Mata-moscas. */
  readonly stack?: number;
}

const me = (board: number, cell: number): Act => ({ by: 'me', move: { board, cell } });
const foe = (board: number, cell: number): Act => ({ by: 'foe', move: { board, cell } });
const use = (technique: TechniqueUse): Act => ({ by: 'me', use: technique });

const ROW = 'xx.oo....';
const MINE = 'xxx.o.o..';
const THEIRS = 'ooo.x.x..';
/** Peças soltas em volta, para parecer uma partida. */
const AROUND = { 6: '..o.x....', 7: '....o....' } as const;

/** Fecha uma trinca reta neste quadrante. */
const close = (board: number, more: Partial<Demo> = {}): Demo => ({ active: board, acts: [me(board, 2)], measure: 'damage', ...more, boards: { ...AROUND, [board]: ROW, ...more.boards } });
/** Fecha dois quadrantes em turnos seguidos. */
const twice: Demo = { boards: { ...AROUND, 0: ROW, 4: 'x.ox...o.' }, active: 0, acts: [me(0, 2), foe(2, 4), me(4, 6)], measure: 'damage' };
const diagonal: Demo = { boards: { ...AROUND, 5: 'xo..x.o..' }, active: 5, acts: [me(5, 8)], measure: 'damage' };
/** Empata um quadrante. */
const tie: Demo = { boards: { ...AROUND, 3: 'xoxxooox.' }, active: 3, acts: [me(3, 8)], measure: 'damage' };
const win = close(0, { bossLife: 30, purse: 4, measure: 'gold' });
/** Nada se joga: o item muda como a luta começa. */
const before = (measure: Measure, state?: Partial<BattleState>): Demo => ({ boards: AROUND, active: null, acts: [], measure, ...(state === undefined ? {} : { state }) });

const RELICS: Readonly<Record<RelicId, Demo>> = {
  esquadro: diagonal,
  cantoneira: close(0),
  emboscada: close(0, { boards: { 2: 'xo..x..o.' } }),
  brasa: twice,
  cicatriz: close(0, { state: { playerLife: 2 } }),
  miolo: close(4),
  clipe: close(0, { boards: { 1: MINE, 3: MINE }, state: { closed: [1, 3] } }),
  margem: close(1),
  cofrinho: close(0, { purse: 20 }),
  borracha: tie,
  ultimafolha: close(0, { state: { playerLife: 1 } }),
  regua: close(0),
  lupa: { ...close(0), boards: { ...AROUND, 0: 'xx.....o.' } },
  // Quadrante e linha no mesmo lance: sem a Fita, é o fim.
  fita: { boards: { 1: THEIRS, 2: THEIRS, 0: 'oo.xx....', 5: '..o.x....' }, active: 0, acts: [foe(0, 2)], measure: 'life' },
  bilhete: win,
  elastico: close(0, { technique: 'rotate', boards: { 8: 'o..x...x.' }, acts: [use({ id: 'rotate', board: 8 }), me(0, 2)] }),
  carimbo: twice,
  grampeador: close(0, { boards: { 8: MINE }, state: { closed: [8] } }),
  carbono: close(0, { beside: [{ id: 'cantoneira', level: 1 }] }),
  compasso: { ...diagonal, beside: [{ id: 'regua', level: 1 }] },
  tesoura: { ...close(4, { acts: [use({ id: 'rotate', board: 4 })], boards: { 4: 'xxoxo....' } }), technique: 'rotate', measure: null },
  matamoscas: close(0, { stack: 9 }),
  // A Execução vira o tabuleiro, e o seguinte já abre com as peças a mais.
  caneta: close(2, { boards: { 0: MINE, 1: MINE }, state: { closed: [0, 1] }, bossLife: 9_000, measure: null }),
  rabisco: close(0, { state: { velha: 3 }, measure: 'velha' }),
};

const FINISHES: Readonly<Record<FinishId, Demo>> = { verniz: close(0), purpurina: close(0), folhadeouro: win, vegetal: before('slots') };

const TECHNIQUES: Readonly<Record<TechniqueId, Demo>> = {
  invert: close(4, { acts: [use({ id: 'invert', board: 4 }), me(4, 2)], boards: { 4: 'oo.xx....' } }),
  rotate: close(4, { acts: [use({ id: 'rotate', board: 4 })], boards: { 4: 'xxoxo....' } }),
  swap: close(2, { acts: [use({ id: 'swap', a: 2, b: 5 })], boards: { 0: MINE, 1: MINE, 2: '...o.x...', 5: MINE }, state: { closed: [0, 1, 5] } }),
  shuffle: close(4, { acts: [use({ id: 'shuffle', board: 4 })], boards: { 4: 'oo...x.x.' }, measure: null }),
  gravity: close(4, { acts: [use({ id: 'gravity', board: 4 })], boards: { 4: 'xxo.....x' } }),
  carousel: close(4, { acts: [use({ id: 'carousel' })], boards: { 0: MINE, 1: MINE, 3: MINE, 4: '....x...o' }, state: { closed: [0, 1, 3] } }),
  tear: close(2, { acts: [use({ id: 'tear', board: 0 })], boards: { 0: THEIRS, 1: THEIRS, 2: 'oo.x.x...' }, measure: null }),
  detour: close(0, { active: 8, acts: [use({ id: 'detour', board: 0 }), me(0, 2)] }),
  // Ele ia ser mandado para onde fecha: trancado, joga em outro lugar.
  lock: { boards: { ...AROUND, 1: 'x..o.....', 4: 'oo.x..x..' }, active: 1, acts: [use({ id: 'lock', board: 4 }), me(1, 4), foe(7, 0)], measure: null },
  bomb: { boards: { ...AROUND, 4: 'oo.xoxo..' }, active: 4, acts: [use({ id: 'bomb', board: 4 }), me(4, 4)], measure: 'damage' },
};

/** Afiar vale para quem fecha no mesmo turno: onde a técnica não fecha sozinha, a peça fecha. */
const SHARPENED: Readonly<Record<TechniqueId, Demo>> = {
  ...TECHNIQUES,
  swap: close(0, { acts: [use({ id: 'swap', a: 5, b: 8 }), me(0, 2)], boards: { 5: MINE, 8: '...o.x...' }, state: { closed: [5] } }),
  shuffle: close(0, { acts: [use({ id: 'shuffle', board: 8 }), me(0, 2)], boards: { 8: 'oo...x.x.' } }),
  carousel: close(4, { acts: [use({ id: 'carousel' }), me(4, 2)], boards: { 5: MINE }, state: { closed: [5] } }),
  tear: close(0, { acts: [use({ id: 'tear', board: 8 }), me(0, 2)], boards: { 8: THEIRS } }),
  lock: close(0, { acts: [use({ id: 'lock', board: 2 }), me(0, 2)], boards: { 2: 'oo.x.....' } }),
  bomb: close(0, { acts: [use({ id: 'bomb', board: 8 }), me(0, 2)], boards: { 8: 'oo.xo....' } }),
};

const SHEETS: Readonly<Record<SheetId, Demo>> = {
  straight: close(0),
  diagonal,
  double: { boards: { ...AROUND, 4: '.xxxo.xo.' }, active: 4, acts: [me(4, 0)], measure: 'damage' },
  execution: close(2, { boards: { 0: MINE, 1: MINE }, state: { closed: [0, 1] } }),
  velhaMult: close(0, { state: { velha: 2 } }),
  velhaMax: { ...tie, measure: 'velha' },
  chainMult: twice,
  chainStart: close(0),
};

const SUPPLIES: Readonly<Record<SupplyId, Demo>> = { cafe: before('life'), cola: close(0), apontador: close(0), mataborrao: before('strike'), rascunho: before('foeLife') };

export function demoOf(card: ShopCard): Demo {
  const withTechnique = (id: TechniqueId, demo: Demo): Demo => ({ ...demo, technique: id });
  switch (card.kind) {
    case 'relic':
    case 'upgrade': return RELICS[card.id];
    case 'finish': return FINISHES[card.id];
    case 'technique': return withTechnique(card.id, TECHNIQUES[card.id]);
    case 'sharpen': return withTechnique(card.id, SHARPENED[card.id]);
    case 'sheet': return SHEETS[card.id];
    case 'supply': return SUPPLIES[card.id];
    case 'heal': return before('life', { playerLife: 2 });
  }
}
