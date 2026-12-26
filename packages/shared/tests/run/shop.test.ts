import { describe, expect, it } from 'vitest';
import type { BattleLoadout, RunState, ShopCard } from '@ttt/shared/contracts';
import { NO_SHEETS, simpleLoadout, techniquesWith } from '@ttt/shared/battle';
import { runEngine as engine } from '@ttt/shared/run';
import { atBoss, placed, shopAt } from './helpers';

const offer = (run: RunState, card: ShopCard, price: number): RunState => ({ ...run, offers: [{ card, price, sold: false, stall: 'novelty' }] });

describe('SPEC-023 I5: sorteio', () => {
  it('primeira loja: Novidades e Jogadas, com relíquia, técnica e folhas', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const run = shopAt({ life: 2 }, { stage: 0, step: 1 }, seed);
      expect(run.stalls).toEqual(['novelty', 'plays']);
      expect(run.offers.map((o) => o.card.kind)).toEqual(['relic', 'technique', expect.any(String), 'sheet', 'sheet']);
    }
  });

  it('mesma semente, mesmas ofertas; trocar muda as cartas e as bancas', () => {
    expect(shopAt()).toEqual(shopAt());
    const boards = Array.from({ length: 40 }, (_, seed) => {
      const run = shopAt({ life: 2 }, { stage: 1, step: 1 }, seed);
      let now = run;
      for (let i = 0; i < 4; i++) {
        const next = engine.reroll(now);
        expect(next.stalls.some((s) => !now.stalls.includes(s))).toBe(true);
        expect(new Set(next.stalls).size).toBe(2);
        // SPEC-030: o que acabou de sair só volta em banca pequena, que não tem outra coisa.
        const [was, is] = [now, next].map((r) => r.offers.map(({ card }) => `${card.kind}:${'id' in card ? card.id : ''}`));
        if (is!.filter((c) => was!.includes(c)).length > 2) throw new Error(`${now.stalls} ${was} -> ${next.stalls} ${is}`);
        now = next;
      }
      return run;
    });
    expect(new Set(boards.map((r) => JSON.stringify(r.offers))).size).toBeGreaterThan(20);
    // Espaço de relíquia vazio: a primeira loja que se vê sempre traz Novidades (SPEC-030 §2.8).
    expect(boards.every((r) => r.stalls.includes('novelty'))).toBe(true);
    expect(new Set(boards.flatMap((r) => [...r.stalls, ...engine.reroll(r).stalls]))).toEqual(new Set(['novelty', 'care', 'velha', 'chain', 'plays']));
  });

  it('nunca oferece carta sem efeito nem repetida, e a banca Reforço garante melhoria', () => {
    const loadout: BattleLoadout = {
      relics: [{ id: 'esquadro', level: 3 }, { id: 'brasa', level: 2 }],
      techniques: { ...techniquesWith(0), invert: { uses: 2, sharp: true }, rotate: { uses: 1, sharp: false }, swap: { uses: 0, sharp: false } },
    };
    const sheets = { ...NO_SHEETS, straight: 3, velhaMax: 3, chainStart: 1 } as const;
    const useless = new Set(['relic:esquadro', 'relic:brasa', 'technique:invert', 'sharpen:invert', 'sharpen:swap', 'upgrade:esquadro', 'sheet:straight', 'sheet:velhaMax', 'sheet:chainStart', 'heal:']);
    let leveled = 0;
    // Página em branco: lá a loja não reage ao combo (SPEC-024).
    for (let seed = 1; seed <= 150; seed++) {
      const { offers } = shopAt({ loadout, sheets }, { stage: 3, step: 1 }, seed);
      const names = offers.map(({ card }) => `${card.kind}:${'id' in card ? card.id : ''}`);
      expect(names.filter((n) => useless.has(n))).toEqual([]);
      expect(new Set(names).size).toBe(names.length);
      const level = offers.find((o) => o.stall === 'level');
      if (level === undefined) continue;
      leveled++;
      expect(level.card).toEqual({ kind: 'upgrade', id: 'brasa', to: 3 });
    }
    expect(leveled).toBeGreaterThan(20);
  });
});

describe('SPEC-023 I6 e I7: cura e folhas', () => {
  it('cura: +1 de vida, uma por ilha, nunca acima do máximo', () => {
    const hurt = offer(shopAt({ life: 2, gold: 9 }, { stage: 1, step: 1 }), { kind: 'heal' }, 4);
    const run = engine.buy(hurt, 0);
    expect([run.life, run.gold, run.healed]).toEqual([3, 5, true]);
    expect(engine.canBuy(offer(run, { kind: 'heal' }, 4), 0)).toBe('gone');
    expect(engine.canBuy({ ...hurt, life: 4 }, 0)).toBe('gone');
    expect(engine.view(placed(run, { stage: 1, step: 3, branch: null })).choices[0]).not.toMatchObject({ stalls: expect.arrayContaining(['care']) });
  });
  it('folha: sobe um nível por vez, até 3, e não ocupa espaço', () => {
    const run = engine.buy(offer(shopAt(), { kind: 'sheet', id: 'straight', to: 1 }, 4), 0);
    expect([run.sheets.straight, run.loadout.relics, run.gold]).toEqual([1, [], 96]);
    expect([1, 2, 3].map((to) => engine.canBuy(offer(run, { kind: 'sheet', id: 'straight', to: to as 1 }, 4), 0))).toEqual(['gone', 'ok', 'gone']);
    const sheets = { ...NO_SHEETS, velhaMax: 2, chainStart: 1 } as const;
    expect(engine.battleConfig({ ...atBoss(engine.start(1), 0), sheets })).toMatchObject({ sheets, startChain: 1, velha: { max: 5, mult: 1 } });
  });
});

describe('SPEC-015 I5: compra e venda', () => {
  it('relíquia: paga, entra no fim e a carta some da vitrine', () => {
    const run = engine.buy(offer(shopAt({ gold: 5 }), { kind: 'relic', id: 'brasa' }, 5), 0);
    expect([run.gold, run.loadout.relics, run.spent, engine.canBuy(run, 0)]).toEqual([0, [{ id: 'brasa', level: 1 }], { brasa: 5 }, 'sold']);
    expect(() => engine.buy(run, 0)).toThrow(RangeError);
  });

  it('sem ouro, sem espaço e fora da loja é ilegal', () => {
    const full = simpleLoadout(['esquadro', 'cantoneira', 'brasa'], 0);
    const card = { kind: 'relic', id: 'cicatriz' } as const;
    expect(engine.canBuy(offer(shopAt({ gold: 4 }), card, 5), 0)).toBe('gold');
    expect(engine.canBuy(offer(shopAt({ loadout: full }), card, 5), 0)).toBe('slots');
    expect(() => engine.buy(engine.start(1), 0)).toThrow(RangeError);
  });

  it('melhoria sobe o nível; vender devolve metade do gasto e mata a melhoria', () => {
    const owned = { loadout: simpleLoadout(['brasa'], 0), spent: { brasa: 5 }, gold: 10 };
    const run = engine.buy(offer(shopAt(owned), { kind: 'upgrade', id: 'brasa', to: 2 }, 4), 0);
    expect([run.gold, run.loadout.relics[0], engine.sellPrice(run, 'brasa')]).toEqual([6, { id: 'brasa', level: 2 }, 4]);
    const sold = engine.sell(offer(run, { kind: 'upgrade', id: 'brasa', to: 3 }, 6), 'brasa');
    expect([sold.gold, sold.loadout.relics, sold.spent, engine.canBuy(sold, 0)]).toEqual([10, [], {}, 'gone']);
    expect(() => engine.sell(sold, 'brasa')).toThrow(RangeError);
  });

  it('técnica soma uso; afiar marca', () => {
    let run = engine.buy(offer(shopAt(), { kind: 'technique', id: 'swap' }, 4), 0);
    run = engine.buy(offer(run, { kind: 'sharpen', id: 'swap' }, 5), 0);
    expect(run.loadout.techniques.swap).toEqual({ uses: 1, sharp: true });
  });

  it('cabem três técnicas diferentes; mais usos de uma que já se tem, sempre (SPEC-027)', () => {
    const one = { uses: 1, sharp: false };
    const full = { loadout: { relics: [], techniques: { ...techniquesWith(0), invert: one, swap: one, tear: one } } };
    const check = (id: 'tear' | 'gravity') => engine.canBuy(offer(shopAt(full), { kind: 'technique', id }, 5), 0);
    expect([check('tear'), check('gravity')]).toEqual(['ok', 'slots']);
    for (let seed = 1; seed <= 60; seed++) {
      const ids = shopAt(full, undefined, seed).offers.flatMap(({ card }) => (card.kind === 'technique' ? [card.id] : []));
      expect(['invert', 'swap', 'tear']).toEqual(expect.arrayContaining(ids));
    }
  });

  it('trocar cartas encarece na mesma loja e recomeça na próxima', () => {
    const run = engine.reroll(engine.reroll(shopAt({ gold: 5 })));
    expect([run.gold, engine.rerollPrice(run)]).toEqual([4, 2]);
    expect(() => engine.reroll({ ...run, gold: 1 })).toThrow(RangeError);
    expect(engine.leaveShop(run).rerolls).toBe(0);
  });

  it('a ordem das relíquias muda de graça', () => {
    const run = shopAt({ loadout: simpleLoadout(['esquadro', 'cantoneira', 'brasa'], 0), gold: 0 });
    expect(engine.reorder(run, 2, 0).loadout.relics.map((r) => r.id)).toEqual(['brasa', 'esquadro', 'cantoneira']);
  });
});
