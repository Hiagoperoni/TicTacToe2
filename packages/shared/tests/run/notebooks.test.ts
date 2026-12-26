import { describe, expect, it } from 'vitest';
import type { NotebookId, RunState, ShopCard, StartOptions } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, simpleLoadout } from '@ttt/shared/battle';
import { ENEMIES, FIRST_RELICS, RUN_CONFIG, runEngine as engine } from '@ttt/shared/run';
import { atBoss, ended, shopAt, type Spot } from './helpers';

const start = (notebook: NotebookId) => engine.start(1, { notebook });
const config = (notebook: NotebookId) => engine.battleConfig(atBoss(start(notebook), 0));
/** Lojas de muitas sementes, em pontos diferentes do mapa. */
const SPOTS: readonly Spot[] = [{ stage: 0, step: 3 }, { stage: 1, step: 1 }, { stage: 1, step: 3 }];
const shops = (notebook: NotebookId, patch: Partial<RunState> = {}, setup: StartOptions = {}) =>
  Array.from({ length: 180 }, (_, seed) => shopAt({ life: 2, ...patch }, SPOTS[seed % 3], seed, { notebook, ...setup }));
const VELHO = config('velho');
/** Preços vistos em muitas lojas para um tipo de carta. */
const prices = (notebook: NotebookId, kind: ShopCard['kind']) => {
  const all = shops(notebook, { loadout: simpleLoadout(['brasa'], 0) }).flatMap((s) => s.offers.flatMap((o) => (o.card.kind === kind ? [o.price] : [])));
  return [...new Set(all)].sort();
};

describe('SPEC-018 I1 e SPEC-021 I2: cadernos', () => {
  it('o Velho com Grafite é a run da SPEC-017', () => {
    expect(engine.start(1)).toEqual(start('velho'));
    for (const stage of [0, 2]) {
      const run = atBoss(engine.start(1), stage);
      const { life, phases, greed = null } = ENEMIES[engine.enemy(run)];
      expect(engine.battleConfig(run)).toEqual({ ...BATTLE_CONFIG, bossLife: life, phases, greed, secondPage: true, grip: RUN_CONFIG.grip[stage] });
    }
  });

  it('Velho: 3 de ouro e a primeira troca de cada loja é grátis', () => {
    const shop = shopAt({ gold: 5 });
    expect([start('velho').gold, engine.rerollPrice(shop)]).toEqual([3, 0]);
    const once = engine.reroll(shop);
    expect([once.gold, engine.rerollPrice(once), engine.leaveShop(once).rerolls]).toEqual([5, 1, 0]);
  });

  it('Receitas: 1 uso de três técnicas, materiais a 1, a loja não vende técnicas e inimigos com 60% a mais de vida', () => {
    expect(Object.entries(start('receitas').loadout.techniques).filter(([, t]) => t.uses === 1).map(([id]) => id)).toEqual(['invert', 'rotate', 'swap']);
    expect(config('receitas')).toEqual({ ...VELHO, bossLife: 240 });
    const kinds = shops('receitas', { loadout: simpleLoadout(['brasa'], 1) }).flatMap((s) => s.offers.map((o) => o.card.kind));
    expect(new Set(kinds)).toEqual(new Set(['relic', 'upgrade', 'finish', 'supply', 'sheet', 'heal']));
    expect(prices('receitas', 'supply')).toEqual([1]);
    expect(prices('contas', 'supply').length).toBeGreaterThan(1);
  });

  it('Contas: 5 de ouro, juros até 10 e prêmio 1 menor', () => {
    expect(start('contas').gold).toBe(5);
    const run: RunState = { ...atBoss(start('contas'), 2), gold: 80 };
    expect(engine.settle(run, ended(run)).lastIncome).toEqual({ interest: 10, prize: 7, flawless: 2, items: 0 });
    expect([engine.interest({ ...run, gold: 27 }), engine.interest(run).toNext]).toEqual([{ now: 5, toNext: 3 }, null]);
    expect(config('contas')).toEqual(VELHO);
  });

  it('Caligrafia: diagonal com o dobro de Força e um Esquadro; reta com metade e 15% a mais de vida', () => {
    expect(start('caligrafia').loadout.relics).toEqual([{ id: 'esquadro', level: 1 }]);
    const { base } = VELHO;
    expect(config('caligrafia')).toEqual({ ...VELHO, bossLife: 173, base: { ...base, diagonal: { force: 60, mult: 2 }, straight: { force: 15, mult: 1 } } });
  });

  it('Rascunho: 6 cartas, trocar custa sempre 1, melhoria 1 mais cara, não vende, e a loja não oferece relíquia sem espaço', () => {
    const full = { loadout: simpleLoadout(['esquadro', 'brasa', 'cicatriz']) } as const;
    const run = engine.reroll(engine.reroll(shopAt(full, undefined, 1, { notebook: 'rascunho' })));
    expect([engine.rerollPrice(run), run.offers.length]).toEqual([1, 6]);
    expect([prices('rascunho', 'upgrade'), prices('velho', 'upgrade')]).toEqual([[5], [4]]);
    expect(() => engine.sell(run, 'brasa')).toThrow(RangeError);
    for (const shop of shops('rascunho', full)) expect(shop.offers.some((o) => o.card.kind === 'relic')).toBe(false);
    expect(config('rascunho')).toEqual(VELHO);
  });

  it('Capa Dura: 5 vidas e uma Fita Adesiva; corrente sem Mult e 5% a mais de vida', () => {
    expect(start('capadura').loadout.relics).toEqual([{ id: 'fita', level: 1 }]);
    expect(config('capadura')).toEqual({ ...VELHO, bossLife: 158, playerLife: 5, startLife: 5, chainMult: false });
    // Sem Mult de corrente, as folhas dela não servem.
    for (const shop of shops('capadura')) expect(shop.stalls).not.toContain('chain');
  });

  it('Rasgado: Execução com o dobro de Força, 4 espaços e 1 de vida a menos', () => {
    expect(config('rasgado')).toEqual({ ...VELHO, relicSlots: 4, playerLife: 3, startLife: 3, base: { ...VELHO.base, execution: { force: 200, mult: 3 } } });
  });
});

describe('SPEC-018 I9: relíquia fechada nunca aparece na loja', () => {
  it('só sorteia do que a run levou', () => {
    const relics = (setup: StartOptions) => new Set(shops('velho', {}, setup).flatMap((s) => s.offers.flatMap((o) => (o.card.kind === 'relic' ? [o.card.id] : []))));
    expect(relics({})).toEqual(new Set(FIRST_RELICS));
    expect(relics({ relicPool: ['miolo', 'clipe'] })).toEqual(new Set(['miolo', 'clipe']));
  });
});
