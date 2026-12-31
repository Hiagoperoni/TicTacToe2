/**
 * O lance que mostra cada item em jogo (SPEC-030 §2.2): uma posição, o que se joga nela e o que se
 * mede no fim. Quem calcula o resultado é o motor da luta, então a prévia nunca promete a mais.
 */

import type { BattleState, FinishId, OwnedRelic, RelicId, SheetId, ShopCard, SupplyId, TechniqueId, TechniqueUse } from '@ttt/shared/contracts';
import type { Move } from '@ttt/shared/domain';

export type Act = { readonly by: 'me' | 'foe'; readonly move: Move } | { readonly by: 'me'; readonly use: TechniqueUse };
/** Medidor da luta que o item lê ou muda: fica à mostra na prévia, aceso. */
export type Gauge = 'life' | 'gold' | 'velha' | 'chain' | 'strike' | 'slots' | 'uses' | 'blocks';
/** Onde o item olha para agir: quadrantes inteiros e casas. */
export interface Clue {
  readonly boards?: readonly number[];
  readonly cells?: readonly Move[];
}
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
  /** O lugar que faz o item valer, aceso no tabuleiro (SPEC-040 §2.5). */
  readonly clue?: Clue;
  readonly gauge?: Gauge;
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
/** Nada se joga: o item muda como a luta começa. */
const before = (measure: Measure, state?: Partial<BattleState>): Demo => ({ boards: AROUND, active: null, acts: [], measure, ...(state === undefined ? {} : { state }) });

const cells = (board: number, ...at: readonly number[]): Move[] => at.map((cell) => ({ board, cell }));
/** Um fechamento com desenho próprio: cada item tem o seu tabuleiro, para uma prévia não parecer com a outra. */
const shut = (board: number, rows: string, cell: number, more: Partial<Demo> = {}): Demo => ({ active: board, acts: [me(board, cell)], measure: 'damage', ...more, boards: { [board]: rows, ...more.boards } });

const RELICS: Readonly<Record<RelicId, Demo>> = {
  esquadro: { ...diagonal, clue: { cells: cells(5, 0, 4, 8) } },
  cantoneira: shut(8, 'o.x..xo..', 8, { boards: { 4: '.o..x....', 3: 'x...o....' }, clue: { boards: [0, 2, 6, 8] } }),
  // Manda o inimigo para onde você também fecha: a casa que falta lá fica acesa.
  emboscada: shut(0, 'xx.o.o...', 2, { boards: { 2: 'xo..x..o.', 7: '....o....' }, clue: { boards: [2], cells: cells(2, 8) } }),
  brasa: { ...twice, clue: { boards: [0, 4] }, gauge: 'chain' },
  cicatriz: shut(1, 'x..xo...o', 6, { boards: { 5: '.x..o....' }, state: { playerLife: 2 }, gauge: 'life' }),
  miolo: shut(4, 'ox.....xo', 4, { boards: { 0: '..x.o....', 8: 'o...x....' }, clue: { boards: [4] } }),
  clipe: shut(0, 'x..ox.o..', 8, { boards: { 1: MINE, 3: 'x.ox.ox..' }, state: { closed: [1, 3] }, clue: { boards: [1, 3] } }),
  margem: shut(7, '.o.o..x.x', 7, { boards: { 4: 'o...x....', 2: '..x.o....' }, clue: { boards: [1, 3, 5, 7] } }),
  cofrinho: shut(6, 'xo..xo...', 8, { boards: { 2: '.o..x....' }, purse: 20, gauge: 'gold' }),
  borracha: { ...tie, clue: { boards: [3] } },
  ultimafolha: shut(2, 'o...o.xx.', 8, { boards: { 5: 'x...o....', 1: '....o..x.' }, state: { playerLife: 1 }, gauge: 'life' }),
  regua: close(0, { clue: { cells: cells(0, 0, 1, 2) } }),
  lupa: shut(5, '.x.ox....', 7, { boards: { 1: 'o...x....' }, clue: { cells: cells(5, 0, 2, 5, 6, 8) } }),
  // Quadrante e linha no mesmo lance: sem a Fita, é o fim.
  fita: { boards: { 1: THEIRS, 2: THEIRS, 0: 'oo.xx....', 5: '..o.x....' }, active: 0, acts: [foe(0, 2)], measure: 'life', clue: { boards: [0, 1, 2] } },
  bilhete: shut(3, 'o.x.xo...', 6, { boards: { 0: 'o...x....', 6: '..o.x....' }, bossLife: 30, purse: 4, measure: 'gold' }),
  elastico: shut(1, 'x.o.x.o..', 8, { technique: 'rotate', boards: { 7: 'o..x...x.' }, acts: [use({ id: 'rotate', board: 7 }), me(1, 8)], gauge: 'uses', clue: { boards: [7] } }),
  // Duas trincas de coluna, uma depois da outra: o mesmo jeito, carimbado duas vezes.
  carimbo: { boards: { 6: 'xo.x.o...', 2: '.xo.x.o..' }, active: 6, acts: [me(6, 6), foe(0, 2), me(2, 7)], measure: 'damage', clue: { cells: [...cells(6, 0, 3, 6), ...cells(2, 1, 4, 7)] } },
  grampeador: shut(4, 'o..xx.o..', 5, { boards: { 8: MINE, 1: '....o.x..' }, state: { closed: [8] }, clue: { boards: [8, 4] } }),
  carbono: shut(6, 'xo..o.x..', 3, { boards: { 1: '..o.x....' }, beside: [{ id: 'cantoneira', level: 1 }] }),
  compasso: shut(3, 'o.x.x...o', 6, { boards: { 7: '.o..x....' }, beside: [{ id: 'regua', level: 1 }], clue: { cells: cells(3, 2, 4, 6) } }),
  tesoura: { ...close(4, { acts: [use({ id: 'rotate', board: 4 })], boards: { 4: 'xxoxo....' } }), technique: 'rotate', measure: null, gauge: 'uses' },
  // O bloqueio que completa a conta, e o golpe que já sai mais forte.
  matamoscas: { boards: { 3: 'x..o.o.x.', 0: ROW, 8: '....x....' }, active: 3, acts: [me(3, 4), foe(4, 0), me(0, 2)], measure: 'damage', stack: 8, gauge: 'blocks', clue: { cells: cells(3, 4) } },
  // A Execução vira o tabuleiro, e o seguinte já abre com as peças a mais.
  caneta: close(2, { boards: { 0: MINE, 1: MINE }, state: { closed: [0, 1] }, bossLife: 9_000, measure: null, clue: { boards: [0, 1, 2] } }),
  rabisco: shut(7, 'x.o.x.o..', 8, { boards: { 4: '..x.o....' }, state: { velha: 3 }, measure: 'velha' }),
};

const FINISHES: Readonly<Record<FinishId, Demo>> = {
  verniz: shut(2, 'x.o.x..o.', 8, { boards: { 6: '.x..o....' } }),
  purpurina: shut(6, 'o.o...xx.', 8, { boards: { 1: 'x...o....' } }),
  folhadeouro: shut(1, '.x.ox.o..', 7, { boards: { 8: 'o...x....' }, bossLife: 30, purse: 4, measure: 'gold' }),
  vegetal: before('slots'),
};

const TECHNIQUES: Readonly<Record<TechniqueId, Demo>> = {
  invert: close(4, { acts: [use({ id: 'invert', board: 4 }), me(4, 2)], boards: { 4: 'oo.xx....' }, clue: { boards: [4] } }),
  rotate: close(4, { acts: [use({ id: 'rotate', board: 4 })], boards: { 4: 'xxoxo....' }, clue: { boards: [4] } }),
  swap: close(2, { acts: [use({ id: 'swap', a: 2, b: 5 })], boards: { 0: MINE, 1: MINE, 2: '...o.x...', 5: MINE }, state: { closed: [0, 1, 5] }, clue: { boards: [2, 5] } }),
  shuffle: close(4, { acts: [use({ id: 'shuffle', board: 4 })], boards: { 4: 'oo...x.x.' }, measure: null, clue: { boards: [4] } }),
  gravity: close(4, { acts: [use({ id: 'gravity', board: 4 })], boards: { 4: 'xxo.....x' }, clue: { boards: [4] } }),
  carousel: close(4, { acts: [use({ id: 'carousel' })], boards: { 0: MINE, 1: MINE, 3: MINE, 4: '....x...o' }, state: { closed: [0, 1, 3] }, clue: { boards: [0, 1, 3] } }),
  tear: close(2, { acts: [use({ id: 'tear', board: 0 })], boards: { 0: THEIRS, 1: THEIRS, 2: 'oo.x.x...' }, measure: null, clue: { boards: [0] } }),
  detour: close(0, { active: 8, acts: [use({ id: 'detour', board: 0 }), me(0, 2)], clue: { boards: [0] } }),
  // Ele ia ser mandado para onde fecha: trancado, joga em outro lugar.
  lock: { boards: { ...AROUND, 1: 'x..o.....', 4: 'oo.x..x..' }, active: 1, acts: [use({ id: 'lock', board: 4 }), me(1, 4), foe(7, 0)], measure: null, clue: { boards: [4] } },
  bomb: { boards: { ...AROUND, 4: 'oo.xoxo..' }, active: 4, acts: [use({ id: 'bomb', board: 4 }), me(4, 4)], measure: 'damage', clue: { boards: [4] } },
};

/** Afiar vale para quem fecha no mesmo turno: onde a técnica não fecha sozinha, a peça fecha. */
const SHARPENED: Readonly<Record<TechniqueId, Demo>> = {
  ...TECHNIQUES,
  swap: close(0, { acts: [use({ id: 'swap', a: 5, b: 8 }), me(0, 2)], boards: { 5: MINE, 8: '...o.x...' }, state: { closed: [5] }, clue: { boards: [5, 8] } }),
  shuffle: close(0, { acts: [use({ id: 'shuffle', board: 8 }), me(0, 2)], boards: { 8: 'oo...x.x.' }, clue: { boards: [8] } }),
  carousel: close(4, { acts: [use({ id: 'carousel' }), me(4, 2)], boards: { 5: MINE }, state: { closed: [5] } }),
  tear: close(0, { acts: [use({ id: 'tear', board: 8 }), me(0, 2)], boards: { 8: THEIRS }, clue: { boards: [8] } }),
  lock: close(0, { acts: [use({ id: 'lock', board: 2 }), me(0, 2)], boards: { 2: 'oo.x.....' }, clue: { boards: [2] } }),
  bomb: close(0, { acts: [use({ id: 'bomb', board: 8 }), me(0, 2)], boards: { 8: 'oo.xo....' }, clue: { boards: [8] } }),
};

const SHEETS: Readonly<Record<SheetId, Demo>> = {
  straight: shut(3, 'x.oxo....', 6, { boards: { 8: '.o..x....' }, clue: { cells: cells(3, 0, 3, 6) } }),
  diagonal: shut(1, 'o.x.x..o.', 6, { boards: { 6: 'x...o....' }, clue: { cells: cells(1, 2, 4, 6) } }),
  double: shut(6, 'xx.o..o..', 2, { boards: { 5: MINE }, state: { closed: [5] }, clue: { boards: [5, 6] } }),
  execution: shut(7, 'o.xo.x...', 8, { boards: { 0: '..x.o....' }, state: { bossLife: 300, turned: true } }),
  velhaMult: shut(5, 'x.o.x.o..', 8, { boards: { 0: '.x..o....' }, state: { velha: 2 }, gauge: 'velha' }),
  velhaMax: { ...tie, measure: 'velha', clue: { boards: [3] } },
  chainMult: { ...twice, clue: { boards: [0, 4] }, gauge: 'chain' },
  chainStart: shut(8, 'ox..x.o..', 7, { boards: { 2: 'x...o....' }, gauge: 'chain' }),
};

const SUPPLIES: Readonly<Record<SupplyId, Demo>> = {
  cafe: before('life'),
  cola: shut(3, 'o...o.xx.', 8, { boards: { 1: '.x..o....' }, gauge: 'velha' }),
  apontador: shut(2, '.xo.x.o..', 7, { boards: { 6: 'o...x....' } }),
  mataborrao: { ...before('strike'), boards: { 1: 'x...o....', 5: '..o.x....' } },
  rascunho: { ...before('foeLife'), boards: { 3: '.o..x....', 8: 'x...o....' } },
};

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
