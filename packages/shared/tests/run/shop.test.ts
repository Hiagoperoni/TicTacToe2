import { describe, expect, it } from 'vitest';
import type { BattleLoadout, RunState, ShopCard } from '@ttt/shared/contracts';
import { simpleLoadout } from '@ttt/shared/battle';
import { runEngine as engine } from '@ttt/shared/run';
import { shopAfter } from './helpers';

const offer = (run: RunState, card: ShopCard, price: number): RunState => ({ ...run, offers: [{ card, price, sold: false }] });
const kinds = (run: RunState) => run.offers.map((o) => o.card.kind);

describe('SPEC-015 I6: sorteio', () => {
  it('primeira loja: 2 relíquias, 2 técnicas e mais uma carta, também depois de trocar', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const run = shopAfter(1, {}, seed);
      expect(kinds(run).slice(0, 4)).toEqual(['relic', 'relic', 'technique', 'technique']);
      expect(kinds(engine.reroll(run)).slice(0, 4)).toEqual(['relic', 'relic', 'technique', 'technique']);
    }
  });

  it('mesma semente, mesmas ofertas; sementes e trocas variam', () => {
    expect(shopAfter(2)).toEqual(shopAfter(2));
    expect(new Set(Array.from({ length: 20 }, (_, s) => JSON.stringify(shopAfter(2, {}, s).offers))).size).toBeGreaterThan(5);
  });

  it('nunca oferece carta sem efeito nem repetida, e garante melhoria', () => {
    const loadout: BattleLoadout = {
      relics: [{ id: 'esquadro', level: 3 }, { id: 'brasa', level: 2 }],
      techniques: { invert: { uses: 2, sharp: true }, rotate: { uses: 1, sharp: false }, swap: { uses: 0, sharp: false } },
    };
    const useless = new Set(['relic:esquadro', 'relic:brasa', 'technique:invert', 'sharpen:invert', 'sharpen:swap', 'upgrade:esquadro']);
    for (let seed = 1; seed <= 100; seed++) {
      const { offers } = shopAfter(3, { loadout }, seed);
      const names = offers.map(({ card }) => `${card.kind}:${card.id}`);
      expect(names.filter((n) => useless.has(n))).toEqual([]);
      expect([names.length, new Set(names).size]).toEqual([5, 5]);
      expect(offers[0]!.card).toEqual({ kind: 'upgrade', id: 'brasa', to: 3 });
    }
  });
});

describe('SPEC-015 I5: compra e venda', () => {
  it('relíquia: paga, entra no fim e a carta some da vitrine', () => {
    const run = engine.buy(offer(shopAfter(2, { gold: 5 }), { kind: 'relic', id: 'brasa' }, 5), 0);
    expect([run.gold, run.loadout.relics, run.spent, engine.canBuy(run, 0)]).toEqual([0, [{ id: 'brasa', level: 1 }], { brasa: 5 }, 'sold']);
    expect(() => engine.buy(run, 0)).toThrow(RangeError);
  });

  it('sem ouro, sem espaço e fora da loja é ilegal', () => {
    const full = simpleLoadout(['esquadro', 'cantoneira', 'brasa'], 0);
    const card = { kind: 'relic', id: 'cicatriz' } as const;
    expect(engine.canBuy(offer(shopAfter(2, { gold: 4 }), card, 5), 0)).toBe('gold');
    expect(engine.canBuy(offer(shopAfter(2, { loadout: full }), card, 5), 0)).toBe('slots');
    expect(() => engine.buy(engine.start(1), 0)).toThrow(RangeError);
  });

  it('melhoria sobe o nível; vender devolve metade do gasto e mata a melhoria', () => {
    const owned = { loadout: simpleLoadout(['brasa'], 0), spent: { brasa: 5 }, gold: 10 };
    const run = engine.buy(offer(shopAfter(2, owned), { kind: 'upgrade', id: 'brasa', to: 2 }, 4), 0);
    expect([run.gold, run.loadout.relics[0], engine.sellPrice(run, 'brasa')]).toEqual([6, { id: 'brasa', level: 2 }, 4]);
    const sold = engine.sell(offer(run, { kind: 'upgrade', id: 'brasa', to: 3 }, 6), 'brasa');
    expect([sold.gold, sold.loadout.relics, sold.spent, engine.canBuy(sold, 0)]).toEqual([10, [], {}, 'gone']);
    expect(() => engine.sell(sold, 'brasa')).toThrow(RangeError);
  });

  it('técnica soma uso; afiar marca', () => {
    let run = engine.buy(offer(shopAfter(2), { kind: 'technique', id: 'swap' }, 4), 0);
    run = engine.buy(offer(run, { kind: 'sharpen', id: 'swap' }, 5), 0);
    expect(run.loadout.techniques.swap).toEqual({ uses: 1, sharp: true });
  });

  it('trocar cartas encarece na mesma loja e recomeça na próxima', () => {
    const run = engine.reroll(engine.reroll(shopAfter(2, { gold: 5 })));
    expect([run.gold, engine.rerollPrice(run)]).toEqual([4, 2]);
    expect(() => engine.reroll({ ...run, gold: 1 })).toThrow(RangeError);
    expect(engine.rerollPrice(engine.leaveShop(run))).toBe(0);
  });

  it('a ordem das relíquias muda de graça', () => {
    const run = shopAfter(2, { loadout: simpleLoadout(['esquadro', 'cantoneira', 'brasa'], 0), gold: 0 });
    expect(engine.reorder(run, 2, 0).loadout.relics.map((r) => r.id)).toEqual(['brasa', 'esquadro', 'cantoneira']);
  });
});
