import { describe, expect, it } from 'vitest';
import type { RelicId, Sheets } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, NO_SHEETS, simpleLoadout } from '@ttt/shared/battle';
import { scoreHit, type HitContext } from '@ttt/shared/battle/score';

const ctx = (patch: Partial<HitContext> = {}): HitContext => ({
  kind: 'straight', board: 1, hasDiagonal: false, ambush: false, links: 0, velha: 0, lifeLost: 0, lifeLeft: 4, neighbors: 0, purse: 0, sharp: false, repeated: false, first: false, empties: 0, closed: 1, spent: 0, ...patch,
});
const diagonal = { kind: 'diagonal', hasDiagonal: true } as const;
const damage = (c: HitContext, relics: readonly RelicId[] = []): number => scoreHit(c, simpleLoadout(relics).relics, BATTLE_CONFIG).damage;

describe('SPEC-014 I2: conta Força × Mult', () => {
  it.each<[string, HitContext, readonly RelicId[], number]>([
    ['reta', ctx(), [], 30],
    ['diagonal', ctx(diagonal), [], 60],
    ['dupla', ctx({ kind: 'double' }), [], 180],
    ['diagonal com Esquadro', ctx(diagonal), ['esquadro'], 180],
    ['canto, Esquadro antes', ctx({ ...diagonal, board: 0 }), ['esquadro', 'cantoneira'], 360],
    ['canto, Cantoneira antes', ctx({ ...diagonal, board: 0 }), ['cantoneira', 'esquadro'], 240],
    ['corrente com Brasa', ctx({ links: 1 }), ['brasa'], 120],
    ['Cicatriz com 2 perdidos', ctx({ lifeLost: 2 }), ['cicatriz'], 50],
    ['Execução com um elo', ctx({ kind: 'execution', board: null, links: 1 }), [], 400],
    ['Emboscada', ctx({ ambush: true }), ['emboscada'], 90],
    ['duas Velhas na reta (SPEC-017)', ctx({ velha: 2 }), [], 90],
    ['corrente e Velha somam antes da Cantoneira', ctx({ links: 1, velha: 1, board: 0 }), ['cantoneira'], 180],
    ['dupla com diagonal e Esquadro', ctx({ kind: 'double', hasDiagonal: true }), ['esquadro'], 420],
  ])('%s', (_name, c, relics, expected) => expect(damage(c, relics)).toBe(expected));

  it('relíquia sem condição não entra nos passos; o dano é o do último passo', () => {
    const hit = scoreHit(ctx({ links: 1, board: 0 }), simpleLoadout(['esquadro', 'emboscada', 'cantoneira']).relics, BATTLE_CONFIG);
    expect(hit.steps.map((s) => s.source)).toEqual(['base', 'chain', 'cantoneira']);
    const last = hit.steps[hit.steps.length - 1]!;
    expect(hit.damage).toBe(last.force * last.mult);
  });
});

describe('SPEC-015 I7–I8: níveis e técnica afiada', () => {
  it.each<[RelicId, HitContext, readonly [number, number, number]]>([
    ['esquadro', ctx(diagonal), [180, 240, 330]],
    ['cantoneira', ctx({ board: 0 }), [60, 90, 120]],
    ['emboscada', ctx({ ambush: true }), [90, 150, 240]],
    ['brasa', ctx({ links: 1 }), [120, 150, 210]],
    ['cicatriz', ctx({ lifeLost: 2 }), [50, 70, 100]],
    ['miolo', ctx({ board: 4 }), [120, 150, 180]],
    ['clipe', ctx({ neighbors: 2 }), [210, 270, 390]],
    ['margem', ctx({ board: 3 }), [90, 150, 240]],
    ['cofrinho', ctx({ purse: 11 }), [90, 150, 210]],
    ['ultimafolha', ctx({ lifeLeft: 1 }), [90, 120, 150]],
  ])('%s cresce com o nível', (id, c, expected) => {
    expect(([1, 2, 3] as const).map((level) => scoreHit(c, [{ id, level }], BATTLE_CONFIG).damage)).toEqual(expected);
  });

  it('afiada soma antes das relíquias e não vale na Execução', () => {
    const hit = scoreHit(ctx({ board: 0, sharp: true }), [{ id: 'cantoneira', level: 1 }], BATTLE_CONFIG);
    expect([hit.steps.map((s) => s.source), hit.damage]).toEqual([['base', 'sharp', 'cantoneira'], 240]);
    expect(damage(ctx({ kind: 'execution', board: null, sharp: true }))).toBe(300);
  });
});

describe('SPEC-018 I9: relíquias novas fora da condição e corrente desligada', () => {
  it.each<[RelicId, HitContext]>([
    ['miolo', ctx({ board: 0 })], ['clipe', ctx()], ['margem', ctx({ board: 4 })], ['cofrinho', ctx({ purse: 3 })], ['ultimafolha', ctx({ lifeLeft: 2 })], ['borracha', ctx()],
  ])('%s não mexe na conta', (id, c) => expect(damage(c, [id])).toBe(30));

  it('sem Mult de corrente, a Brasa ainda conta os elos', () => {
    const config = { ...BATTLE_CONFIG, chainMult: false };
    expect(scoreHit(ctx({ links: 2 }), [], config).damage).toBe(30);
    expect(scoreHit(ctx({ links: 2 }), [{ id: 'brasa', level: 1 }], config).damage).toBe(150);
  });
});

describe('SPEC-023 I7: folhas de exercício', () => {
  const sheeted = (sheets: Partial<Sheets>, patch: Partial<HitContext> = {}) => scoreHit(ctx(patch), [], { ...BATTLE_CONFIG, sheets: { ...NO_SHEETS, ...sheets } });
  it('cada uma muda só o golpe dela, como passo próprio, e a conta bate', () => {
    const cases: readonly (readonly [Partial<Sheets>, Partial<HitContext>, number])[] = [
      [{ straight: 2 }, { kind: 'straight' }, 30 * 3],
      [{ diagonal: 1 }, { kind: 'diagonal' }, 30 * 3],
      [{ double: 3 }, { kind: 'straight', closed: 2 }, 30 * 4],
      [{ execution: 1 }, { kind: 'straight', low: true }, 30 * 3],
      [{ velhaMult: 2 }, { kind: 'straight', velha: 2 }, 30 * 7],
      [{ chainMult: 1 }, { kind: 'straight', links: 2 }, 30 * 5],
    ];
    for (const [sheets, patch, damage] of cases) {
      const hit = sheeted(sheets, patch);
      expect([hit.damage, hit.steps.some((s) => s.source === Object.keys(sheets)[0])]).toEqual([damage, true]);
      expect(sheeted(sheets, { kind: patch.kind === 'straight' ? 'diagonal' : 'straight' }).steps).toHaveLength(1);
    }
  });
  it('sem corrente no caderno, a folha dela não age', () => {
    expect(scoreHit(ctx({ kind: 'straight', links: 3 }), [], { ...BATTLE_CONFIG, chainMult: false, sheets: { ...NO_SHEETS, chainMult: 2 } }).damage).toBe(30);
  });
});
