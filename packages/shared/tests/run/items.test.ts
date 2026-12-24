import { describe, expect, it } from 'vitest';
import { ENEMY_IDS, FINISH_IDS, RELIC_IDS, RunStateSchema, SHEET_IDS, SUPPLY_IDS, type FinishId, type OwnedRelic, type RunState, type ShopCard, type SupplyId } from '@ttt/shared/contracts';
import { battleEngine, techniquesWith } from '@ttt/shared/battle';
import { FINISH_PRICE, RELIC_PRICE, SHEET_PRICE, SUPPLY_PRICE, runEngine as engine } from '@ttt/shared/run';
import { fightAt, mask } from '../battle/helpers';
import { atBoss, ended, placed, shopAt } from './helpers';

const offering = (run: RunState, ...cards: ShopCard[]): RunState => ({ ...run, offers: cards.map((card) => ({ card, price: 4, sold: false, stall: 'novelty' })) });
const withRelics = (run: RunState, ...relics: OwnedRelic[]): RunState => ({ ...run, loadout: { ...run.loadout, relics } });
const finish = (id: FinishId): ShopCard => ({ kind: 'finish', id, relic: 'esquadro' });
/** Compra o material antes do chefe de um golpe por turnos e entra na luta. */
const SEED = Array.from({ length: 50 }, (_, s) => s).find((s) => engine.start(s).map[1]!.islands[0].boss === 'moinho')!;
const next = (supply: SupplyId) => engine.choose(engine.leaveShop(engine.buy(offering(shopAt({}, { stage: 1, step: 3 }, SEED), { kind: 'supply', id: supply }), 0)), 0);

describe('SPEC-020 I3: acabamento na loja', () => {
  const shop = withRelics(shopAt(), { id: 'esquadro', level: 2 });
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
    const run = withRelics({ ...placed(engine.start(1), { stage: 1, step: 2 }), gold: 0 }, { id: 'bilhete', level: 2, finish: 'folhadeouro' });
    const paid = engine.settle(run, ended(run));
    expect([paid.lastIncome, paid.gold]).toEqual([{ interest: 0, prize: engine.view(placed(engine.start(1), { stage: 1, step: 2, branch: null })).choices.map((c) => (c.kind === 'fight' ? c.prize : 0))[0], flawless: 2, items: 7 }, paid.lastIncome!.prize + 9]);
  });
});

describe('SPEC-020 I4: materiais', () => {
  const base = engine.battleConfig(atBoss(engine.start(SEED), 1));
  it('cada um muda só o que promete', () => {
    const config = (id: SupplyId) => engine.battleConfig(next(id));
    expect(config('cafe')).toEqual({ ...base, playerLife: 5, startLife: 5 });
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
    const boss = { ...atBoss(engine.start(SEED), 1), supplies: ['cafe' as const] };
    expect(engine.settle(boss, ended(boss)).supplies).toEqual([]);
  });
});

describe('SPEC-020 I5 · SPEC-023 I5: nenhuma carta inútil', () => {
  it('em 600 lojas, duas bancas diferentes e nenhuma vazia; tudo o que aparece serve; todo item aparece', () => {
    const seen = new Set<string>();
    const spots = [{ stage: 0, step: 1 }, { stage: 0, step: 3 }, { stage: 1, step: 1 }, { stage: 1, step: 3 }, { stage: 1, step: 5 }, { stage: 2, step: 1 }, { stage: 2, step: 4 }, { stage: 3, step: 0 }];
    for (let seed = 1; seed <= 600; seed++) {
      const first = seed % spots.length === 0;
      const relics: readonly OwnedRelic[] = first ? [] : [{ id: RELIC_IDS[seed % RELIC_IDS.length]!, level: 1 }];
      const patch: Partial<RunState> = { supplies: ['cafe'], life: seed % 3 === 0 ? 4 : 2, loadout: { relics, techniques: { ...techniquesWith(0), invert: { uses: 1, sharp: false }, rotate: { uses: 0, sharp: false }, swap: { uses: 2, sharp: true } } } };
      const run = engine.reroll(shopAt(patch, spots[seed % spots.length], seed, { relicPool: RELIC_IDS, enemyPool: ENEMY_IDS }));
      expect(new Set(run.stalls).size).toBe(2);
      expect(new Set(run.offers.map((o) => o.stall))).toEqual(new Set(run.stalls));
      expect(new Set(run.offers.map(({ card }) => JSON.stringify(card))).size).toBe(run.offers.length);
      for (const [i, { card, price }] of run.offers.entries()) {
        seen.add('id' in card ? card.id : card.kind);
        expect(price).toBeGreaterThan(0);
        expect(engine.canBuy(run, i)).toBe('ok');
        if (card.kind === 'finish') expect(card.relic).toBe(relics[0]!.id);
        if (card.kind === 'supply') expect(card.id).not.toBe('cafe');
        if (card.kind === 'heal') expect([run.life, run.place.trail.length < 5]).toEqual([2, true]);
      }
    }
    for (const id of [...RELIC_IDS, ...FINISH_IDS, ...SHEET_IDS, 'heal', ...SUPPLY_IDS.filter((x) => x !== 'cafe')]) expect(seen).toContain(id);
  });
  it('o Mata-borrão só aparece antes de um golpe por turnos', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const run = shopAt({ life: 1 }, { stage: 1, step: 3 }, seed, { enemyPool: ENEMY_IDS });
      const strikes = !['agiota', 'professora'].includes(engine.enemy(run));
      if (run.offers.some((o) => o.card.kind === 'supply' && o.card.id === 'mataborrao')) expect(strikes).toBe(true);
    }
  });
  it('todo item tem preço', () => {
    for (const price of [...Object.values(RELIC_PRICE), ...Object.values(FINISH_PRICE), ...Object.values(SUPPLY_PRICE), ...Object.values(SHEET_PRICE).flat()]) expect(price).toBeGreaterThan(1);
  });
});
