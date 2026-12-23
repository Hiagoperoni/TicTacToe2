import { describe, expect, it } from 'vitest';
import type { NotebookId, RunState, ShopCard } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, simpleLoadout } from '@ttt/shared/battle';
import { ENEMIES, FIRST_RELICS, runEngine as engine } from '@ttt/shared/run';
import { ended, shopAfter } from './helpers';

const start = (notebook: NotebookId) => engine.start(1, { notebook });
const config = (notebook: NotebookId) => engine.battleConfig(start(notebook));
const VELHO = config('velho');
/** Preços vistos em muitas lojas para um tipo de carta. */
const prices = (notebook: NotebookId, kind: ShopCard['kind']) => {
  const all = Array.from({ length: 60 }, (_, seed) => shopAfter(2, { notebook, loadout: simpleLoadout(['brasa'], 0) }, seed).offers.flatMap((o) => (o.card.kind === kind ? [o.price] : []))).flat();
  return [...new Set(all)].sort();
};

describe('SPEC-018 I1 e SPEC-021 I2: cadernos', () => {
  it('o Velho com Grafite é a run da SPEC-017', () => {
    expect(engine.start(1)).toEqual(start('velho'));
    for (let fight = 1; fight <= 5; fight++) {
      const run = { ...engine.start(1), fight };
      const { life, phases, greed = null } = ENEMIES[engine.enemy(run)];
      expect(engine.battleConfig(run)).toEqual({ ...BATTLE_CONFIG, bossLife: life, phases, greed });
    }
  });

  it('Velho: 3 de ouro e a primeira troca de cada loja é grátis', () => {
    const shop = shopAfter(2, { gold: 5 });
    expect([start('velho').gold, engine.rerollPrice(shop)]).toEqual([3, 0]);
    const once = engine.reroll(shop);
    expect([once.gold, engine.rerollPrice(once), engine.rerollPrice({ ...engine.leaveShop(once), stage: 'shop' })]).toEqual([5, 1, 0]);
  });

  it('Receitas: 1 uso de cada técnica, materiais a 1, a loja não vende técnicas e inimigos com 60% a mais de vida', () => {
    expect(start('receitas').loadout).toEqual(simpleLoadout([], 1));
    expect(config('receitas')).toEqual({ ...VELHO, bossLife: 144 });
    const kinds = Array.from({ length: 60 }, (_, seed) => shopAfter(2, { notebook: 'receitas', loadout: simpleLoadout(['brasa'], 1) }, seed).offers.map((o) => o.card.kind)).flat();
    expect(new Set(kinds)).toEqual(new Set(['relic', 'upgrade', 'finish', 'supply']));
    expect(prices('receitas', 'supply')).toEqual([1]);
    expect(prices('contas', 'supply').length).toBeGreaterThan(1);
  });

  it('Contas: 5 de ouro, juros até 10 e prêmio 1 menor', () => {
    expect(start('contas').gold).toBe(5);
    const run: RunState = { ...start('contas'), fight: 2, gold: 80 };
    expect(engine.settle(run, ended(run)).lastIncome).toEqual({ interest: 10, prize: 5, flawless: 2, items: 0 });
    expect([engine.interest({ ...run, gold: 27 }), engine.interest(run).toNext]).toEqual([{ now: 5, toNext: 3 }, null]);
    expect(config('contas')).toEqual(VELHO);
  });

  it('Caligrafia: diagonal com o dobro de Força e um Esquadro; reta com metade e 15% a mais de vida', () => {
    expect(start('caligrafia').loadout.relics).toEqual([{ id: 'esquadro', level: 1 }]);
    const { base } = VELHO;
    expect(config('caligrafia')).toEqual({ ...VELHO, bossLife: 103, base: { ...base, diagonal: { force: 60, mult: 2 }, straight: { force: 15, mult: 1 } } });
  });

  it('Rascunho: 6 cartas, trocar custa sempre 1, melhoria 1 mais cara, não vende, e a loja não oferece relíquia sem espaço', () => {
    const full = { notebook: 'rascunho', loadout: simpleLoadout(['esquadro', 'brasa', 'cicatriz']) } as const;
    const run = engine.reroll(engine.reroll(shopAfter(2, full)));
    expect([engine.rerollPrice(run), run.offers.length]).toEqual([1, 6]);
    expect([prices('rascunho', 'upgrade'), prices('velho', 'upgrade')]).toEqual([[5], [4]]);
    expect(() => engine.sell(run, 'brasa')).toThrow(RangeError);
    for (let seed = 1; seed <= 30; seed++) expect(shopAfter(2, full, seed).offers.some((o) => o.card.kind === 'relic')).toBe(false);
    expect(config('rascunho')).toEqual(VELHO);
  });

  it('Capa Dura: 5 vidas e uma Fita Adesiva; corrente sem Mult e 15% a mais de vida', () => {
    expect(start('capadura').loadout.relics).toEqual([{ id: 'fita', level: 1 }]);
    expect(config('capadura')).toEqual({ ...VELHO, bossLife: 103, playerLife: 5, chainMult: false });
  });

  it('Rasgado: Execução com o dobro de Força, 4 espaços e 2 tabuleiros', () => {
    expect(config('rasgado')).toEqual({ ...VELHO, relicSlots: 4, base: { ...VELHO.base, execution: { force: 200, mult: 3 } }, phases: VELHO.phases.slice(0, 2) });
  });
});

describe('SPEC-018 I9: relíquia fechada nunca aparece na loja', () => {
  it('só sorteia do que a run levou', () => {
    const relics = (patch: Partial<RunState>) => new Set(Array.from({ length: 60 }, (_, seed) => shopAfter(1, patch, seed).offers.flatMap((o) => (o.card.kind === 'relic' ? [o.card.id] : []))).flat());
    expect(relics({})).toEqual(new Set(FIRST_RELICS));
    expect(relics({ relicPool: ['miolo', 'clipe'] })).toEqual(new Set(['miolo', 'clipe']));
  });
});
