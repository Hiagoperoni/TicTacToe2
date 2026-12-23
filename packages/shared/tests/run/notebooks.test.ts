import { describe, expect, it } from 'vitest';
import type { NotebookId, RunState } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, simpleLoadout } from '@ttt/shared/battle';
import { ENEMIES, runEngine as engine } from '@ttt/shared/run';
import { ended, shopAfter } from './helpers';

const start = (notebook: NotebookId) => engine.start(1, { notebook });
const config = (notebook: NotebookId) => engine.battleConfig(start(notebook));
const VELHO = config('velho');

describe('SPEC-018 I1: cadernos', () => {
  it('o Velho com Grafite é a run da SPEC-017', () => {
    expect(engine.start(1)).toEqual(start('velho'));
    for (let fight = 1; fight <= 5; fight++) {
      const run = { ...engine.start(1), fight };
      const { life, phases, greed = null } = ENEMIES[engine.enemy(run)];
      expect(engine.battleConfig(run)).toEqual({ ...BATTLE_CONFIG, bossLife: life, phases, greed });
    }
  });

  it('Receitas: 1 uso de cada técnica, a loja não vende técnicas e inimigos com 50% a mais de vida', () => {
    expect(start('receitas').loadout).toEqual(simpleLoadout([], 1));
    expect(config('receitas')).toEqual({ ...VELHO, bossLife: 135 });
    const kinds = Array.from({ length: 60 }, (_, seed) => shopAfter(2, { notebook: 'receitas', loadout: simpleLoadout(['brasa'], 1) }, seed).offers.map((o) => o.card.kind)).flat();
    expect(new Set(kinds)).toEqual(new Set(['relic', 'upgrade']));
  });

  it('Contas: juros até 10 e prêmio 1 menor', () => {
    const run: RunState = { ...start('contas'), fight: 2, gold: 80 };
    expect(engine.settle(run, ended(run)).lastIncome).toEqual({ interest: 10, prize: 5, flawless: 2 });
    expect([engine.interest({ ...run, gold: 27 }), engine.interest(run).toNext]).toEqual([{ now: 5, toNext: 3 }, null]);
    expect(config('contas')).toEqual(VELHO);
  });

  it('Caligrafia: diagonal com o dobro de Força, reta com metade', () => {
    const { base } = VELHO;
    expect(config('caligrafia')).toEqual({ ...VELHO, base: { ...base, diagonal: { force: 60, mult: 2 }, straight: { force: 15, mult: 1 } } });
  });

  it('Rascunho: trocar custa sempre 1, não vende, e a loja não oferece relíquia sem espaço', () => {
    const full = { notebook: 'rascunho', loadout: simpleLoadout(['esquadro', 'brasa', 'cicatriz']) } as const;
    const run = engine.reroll(engine.reroll(shopAfter(2, full)));
    expect(engine.rerollPrice(run)).toBe(1);
    expect(() => engine.sell(run, 'brasa')).toThrow(RangeError);
    for (let seed = 1; seed <= 30; seed++) expect(shopAfter(2, full, seed).offers.some((o) => o.card.kind === 'relic')).toBe(false);
    expect(config('rascunho')).toEqual(VELHO);
  });

  it('Capa Dura: 5 vidas e corrente sem Mult', () => {
    expect(config('capadura')).toEqual({ ...VELHO, playerLife: 5, chainMult: false });
  });

  it('Rasgado: Execução com o dobro de Força e 2 tabuleiros', () => {
    expect(config('rasgado')).toEqual({ ...VELHO, base: { ...VELHO.base, execution: { force: 200, mult: 3 } }, phases: VELHO.phases.slice(0, 2) });
  });
});

describe('SPEC-018 I9: relíquia fechada nunca aparece na loja', () => {
  it('só sorteia do que a run levou', () => {
    const relics = (patch: Partial<RunState>) => new Set(Array.from({ length: 60 }, (_, seed) => shopAfter(1, patch, seed).offers.flatMap((o) => (o.card.kind === 'relic' ? [o.card.id] : []))).flat());
    expect(relics({})).toEqual(new Set(['esquadro', 'cantoneira', 'emboscada', 'brasa', 'cicatriz']));
    expect(relics({ relicPool: ['miolo', 'clipe'] })).toEqual(new Set(['miolo', 'clipe']));
  });
});
