import { describe, expect, it } from 'vitest';
import { RELIC_IDS, SHEET_IDS, STALL_IDS, type BattleLoadout, type RelicId, type RunState, type SheetLevel, type ShopCard } from '@ttt/shared/contracts';
import { NO_SHEETS, simpleLoadout } from '@ttt/shared/battle';
import { runEngine as engine } from '@ttt/shared/run';
import { comboPower, mildCards } from '@ttt/shared/run/combo';
import { SHEET_PRICE } from '@ttt/shared/run/config';
import { stallCards } from '@ttt/shared/run/stalls';
import { takeCard } from '@ttt/shared/run/take-card';
import { shopAt } from './helpers';

const having = (...relics: BattleLoadout['relics']): Partial<RunState> => ({ loadout: { ...simpleLoadout([]), relics } });
const STRONG = having({ id: 'cantoneira', level: 3 }, { id: 'regua', level: 3 }, { id: 'lupa', level: 2 });
const place = { stage: 1, step: 1 };
const names = (cards: readonly ShopCard[]) => cards.map((c) => JSON.stringify(c));

describe('SPEC-024 I1: força do combo', () => {
  it('começa em 1, e nenhum nível de relíquia ou de folha a diminui', () => {
    const bare = shopAt(having(), place);
    expect(engine.combo(bare)).toEqual({ power: 1, sharp: false });
    for (const id of RELIC_IDS) {
      const levels = ([1, 2, 3] as const).map((level) => comboPower(shopAt(having({ id, level }), place)));
      expect([1, ...levels], id).toEqual([1, ...levels].sort((a, b) => a - b));
    }
    for (const id of SHEET_IDS) {
      const levels = SHEET_PRICE[id].map((_, i) => comboPower({ ...bare, sheets: { ...NO_SHEETS, [id]: (i + 1) as SheetLevel } }));
      expect([1, ...levels], id).toEqual([1, ...levels].sort((a, b) => a - b));
    }
  });

  it('técnicas, materiais e vida não contam', () => {
    const run = shopAt(STRONG, place);
    const more: RunState = { ...run, life: 1, supplies: ['cafe'], loadout: { ...run.loadout, techniques: { ...run.loadout.techniques, swap: { uses: 2, sharp: true } } } };
    expect(comboPower(more)).toBe(comboPower(run));
  });
});

describe('SPEC-024 I2 a I4 e I6: a loja varia', () => {
  it('sem combo afiado, a banca é a de sempre', () => {
    for (const stall of ['novelty', 'level', 'plays'] as const) {
      const run = shopAt(having({ id: 'brasa', level: 1 }), place);
      expect(engine.combo(run).sharp).toBe(false);
      expect(mildCards(run, stallCards(run, stall))).toEqual(stallCards(run, stall));
    }
  });

  it('afiado, carta que passa de +10% só entra para a banca ter 3, da menos forte para cima', () => {
    const run = shopAt(STRONG, place);
    const now = comboPower(run);
    const after = (card: ShopCard) => comboPower(takeCard(run, card));
    let hidden = 0;
    for (const stall of STALL_IDS) {
      const all = stallCards(run, stall);
      const kept = mildCards(run, all);
      if (stall === 'level') {
        // SPEC-030 §2.8: o que melhora o que já é seu nunca some.
        for (const c of all) if (c.kind !== 'sharpen') expect(kept).toContain(c);
        continue;
      }
      const left = all.filter((c) => !kept.includes(c));
      hidden += left.length;
      expect(kept.length).toBeGreaterThanOrEqual(Math.min(3, all.length));
      if (kept.some((c) => after(c) > now * 1.1)) expect(kept.length, stall).toBe(Math.min(3, all.length));
      for (const c of left) expect(after(c)).toBeGreaterThan(Math.max(now * 1.1, ...kept.map(after)));
    }
    expect(hidden).toBeGreaterThan(3);
  });

  it('afiado, a loja só mostra essas cartas, repete por semente e continua cheia', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const first = shopAt(STRONG, place, seed);
      expect(engine.combo(first).sharp).toBe(true);
      expect(shopAt(STRONG, place, seed).offers).toEqual(first.offers);
      for (const run of [first, engine.reroll(first)]) {
        const plain = run.stalls.reduce((n, stall) => n + stallCards(run, stall).length, 0);
        expect(run.offers.length).toBeGreaterThanOrEqual(Math.min(4, plain));
        for (const { card, stall } of run.offers) expect(names(mildCards(run, stallCards(run, stall)))).toContain(JSON.stringify(card));
      }
    }
  });

  it('nas páginas em branco a regra desliga', () => {
    const run = { ...shopAt(STRONG, place), place: { stage: 3, island: 0, trail: [0], branch: 0 } } as RunState;
    expect(engine.combo(run).sharp).toBe(false);
    expect(names(mildCards(run, stallCards(run, 'novelty')))).toEqual(names(stallCards(run, 'novelty')));
  });
});

it('SPEC-024: as relíquias que o dono citou como fortes valem mais que as fracas', () => {
  const at = (id: RelicId) => comboPower(shopAt(having({ id, level: 3 }), place));
  expect(at('cantoneira')).toBeGreaterThan(at('fita'));
});
