import { describe, expect, it } from 'vitest';
import { FINISH_IDS, RELIC_IDS, RunStateSchema, SUPPLY_IDS, type FinishId, type OwnedRelic, type RunState, type ShopCard, type SupplyId } from '@ttt/shared/contracts';
import { battleEngine } from '@ttt/shared/battle';
import { FINISH_PRICE, RELIC_PRICE, SUPPLY_PRICE, runEngine as engine } from '@ttt/shared/run';
import { fightAt, mask } from '../battle/helpers';
import { ended, shopAfter } from './helpers';

const offering = (run: RunState, ...cards: ShopCard[]): RunState => ({ ...run, offers: cards.map((card) => ({ card, price: 4, sold: false })) });
const withRelics = (run: RunState, ...relics: OwnedRelic[]): RunState => ({ ...run, loadout: { ...run.loadout, relics } });
const finish = (id: FinishId): ShopCard => ({ kind: 'finish', id, relic: 'esquadro' });
const next = (supply: SupplyId, fight = 1) => engine.leaveShop(engine.buy(offering(shopAfter(fight), { kind: 'supply', id: supply }), 0));

describe('SPEC-020 I3: acabamento na loja', () => {
  const shop = withRelics(shopAfter(2), { id: 'esquadro', level: 2 });
  it('vai na relíquia da carta, conta na revenda e só cabe um', () => {
    const b = engine.buy(offering(shop, finish('verniz'), finish('purpurina')), 0);
    expect(b.loadout.relics).toEqual([{ id: 'esquadro', level: 2, finish: 'verniz' }]);
    expect([engine.sellPrice(b, 'esquadro'), engine.canBuy(b, 1)]).toEqual([2, 'gone']);
    expect(RunStateSchema.safeParse(b).success).toBe(true);
  });
  it('Papel Vegetal abre espaço para mais uma', () => {
    const full = withRelics(shop, { id: 'esquadro', level: 1 }, { id: 'brasa', level: 1 }, { id: 'lupa', level: 1 });
    const offers = offering(full, { kind: 'relic', id: 'fita' }, finish('vegetal'));
    expect(engine.canBuy(offers, 0)).toBe('slots');
    const after = engine.buy(engine.buy(offers, 1), 0);
    expect(after.loadout.relics).toHaveLength(4);
    expect(() => battleEngine.start(after.loadout, 1)).not.toThrow();
  });
  it('Folha de Ouro e Bilhete rendem ouro por vitória', () => {
    const run = withRelics({ ...engine.start(1), fight: 2, gold: 0 }, { id: 'bilhete', level: 2, finish: 'folhadeouro' });
    const paid = engine.settle(run, ended(run));
    expect([paid.lastIncome, paid.gold]).toEqual([{ interest: 0, prize: 6, flawless: 2, items: 7 }, 15]);
  });
});

describe('SPEC-020 I4: materiais', () => {
  const base = engine.battleConfig({ ...engine.start(1), fight: 2 });
  it('cada um muda só o que promete', () => {
    const config = (id: SupplyId) => engine.battleConfig(next(id));
    expect(config('cafe')).toEqual({ ...base, playerLife: 5 });
    expect(config('cola')).toEqual({ ...base, boons: { ...base.boons, velha: 2 } });
    expect(config('apontador')).toEqual({ ...base, boons: { ...base.boons, firstHit: 2 } });
    expect(config('mataborrao')).toEqual({ ...base, boons: { ...base.boons, strikeDelay: 5 } });
    expect(config('rascunho')).toEqual({ ...base, bossLife: Math.round(base.bossLife * 0.85) });
  });
  it('a luta começa com o que foi comprado', () => {
    const start = (id: SupplyId) => battleEngine.start(engine.start(1).loadout, 1, engine.battleConfig(next(id)));
    expect([start('cafe').playerLife, start('cola').velha, start('mataborrao').strikeIn]).toEqual([5, 2, 9]);
  });
  it('Apontador dobra só o primeiro quadrante', () => {
    const config = engine.battleConfig(next('apontador'));
    const close = (lastKind: 'diagonal' | null) => battleEngine.playMove(fightAt({ x: { 4: mask(0, 1) }, active: 4 }, { config, bossLife: 220, lastKind }), { board: 4, cell: 2 }).bossLife;
    expect([close(null), close('diagonal')]).toEqual([160, 190]);
  });
  it('vale uma luta: fica se ela recomeçar, some ao vencer', () => {
    const run = next('cafe');
    expect(RunStateSchema.parse(JSON.parse(JSON.stringify(run))).supplies).toEqual(['cafe']);
    expect(engine.settle(run, ended(run)).supplies).toEqual([]);
  });
});

describe('SPEC-020 I5: nenhuma carta inútil', () => {
  it('em 600 lojas, tudo o que aparece serve; todo item aparece', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 600; seed++) {
      const fight = 1 + (seed % 4);
      const run = shopAfter(fight, { relicPool: RELIC_IDS }, seed);
      const stocked: RunState = { ...withRelics(run, { id: RELIC_IDS[seed % RELIC_IDS.length]!, level: 1 }), rerolls: 0 };
      const { offers, loadout } = engine.reroll({ ...stocked, supplies: ['cafe'] });
      expect(offers).toHaveLength(5);
      for (const [i, { card, price }] of offers.entries()) {
        seen.add(card.id);
        expect(price).toBeGreaterThan(0);
        expect(engine.canBuy({ ...stocked, offers }, i)).toBe('ok');
        if (card.kind === 'finish') expect(card.relic).toBe(loadout.relics[0]!.id);
        if (card.kind === 'supply') expect(card.id).not.toBe('cafe');
        // Agiota não tem golpe por turnos: o Mata-borrão não ajuda contra ele.
        if (card.id === 'mataborrao') expect(fight + 1).not.toBe(3);
      }
    }
    for (const id of [...RELIC_IDS, ...FINISH_IDS, ...SUPPLY_IDS.filter((s) => s !== 'cafe')]) expect(seen).toContain(id);
  });
  it('todo item tem preço', () => {
    for (const price of [...Object.values(RELIC_PRICE), ...Object.values(FINISH_PRICE), ...Object.values(SUPPLY_PRICE)]) expect(price).toBeGreaterThan(1);
  });
});
