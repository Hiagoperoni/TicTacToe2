import { describe, expect, it } from 'vitest';
import type { StrikeKind } from '@ttt/shared/contracts';
import { battleEngine as engine, simpleLoadout } from '@ttt/shared/battle';
import { applyStrike, markOf, planStrike } from '@ttt/shared/battle/strike';
import { applyTechnique } from '@ttt/shared/battle/techniques';
import { TOP, bossWith, mask, position, type Position } from './helpers';

const ctx = (p: Position, envelope: number | null = null) => ({ game: position(p), lastTechnique: null, closed: [], envelope });
const plan = (kind: StrikeKind, p: Position, envelope: number | null = null) => planStrike(ctx(p, envelope), kind);

describe('SPEC-039 §2: golpes dos cinco chefes novos', () => {
  it('Ioiô: derruba as peças do quadrante em que a queda mais estraga', () => {
    const p = { x: { 4: mask(0, 4), 7: mask(6, 7) } };
    expect(plan('gravity', p)).toEqual({ id: 'gravity', board: 4 });
    // Quem já está no fundo não tem para onde cair.
    expect(applyTechnique(position(p), { id: 'gravity', board: 7 })).toBeNull();
  });

  it('Meia: a troca nunca completa linha para ninguém', () => {
    const p = { x: { 0: TOP, 1: TOP }, o: { 8: TOP } };
    const use = plan('swap', p)!;
    expect(use.id).toBe('swap');
    expect(applyStrike(position(p), use).status).toBe('in_progress');
  });

  it('Chiclete: gruda uma peça dele na casa que falta à sua trinca', () => {
    const p = { x: { 4: mask(0, 1) }, o: { 4: mask(8) } };
    expect(plan('stick', p)).toEqual({ id: 'stick', board: 4, cell: 2 });
    const after = applyStrike(position(p), { id: 'stick', board: 4, cell: 2 });
    expect([after.x[4], after.o[4], after.macroO]).toEqual([mask(0, 1), mask(2, 8), 0]);
  });

  it('Chiclete: não fecha trinca própria nem enche o quadrante', () => {
    // A casa 2 fecharia a trinca dele; ele gruda em outra.
    expect(plan('stick', { x: { 4: mask(0, 1) }, o: { 4: mask(5, 8) } })).not.toMatchObject({ cell: 2 });
    // Uma casa vaga só: grudar daria velha de graça.
    expect(plan('stick', { x: { 4: mask(0, 2, 3, 7) }, o: { 4: mask(1, 4, 5, 6) } })).toBeNull();
  });

  it('Sombra: toma a peça que mais falta faz, sem fechar trinca com ela', () => {
    const p = { x: { 4: mask(0, 1, 5) }, o: { 4: mask(3) } };
    const use = plan('haunt', p)!;
    expect(use).toMatchObject({ id: 'haunt', board: 4 });
    const after = applyStrike(position(p), use);
    expect([after.x[4]! & after.o[4]!, after.x[4]! | after.o[4]!, after.macroO]).toEqual([0, mask(0, 1, 3, 5), 0]);
    expect(plan('haunt', { x: { 4: mask(0) }, o: { 4: mask(1, 2) } })).toBeNull();
  });

  it('o quadrante marcado não muda, e fechá-lo a tempo faz o golpe errar', () => {
    const p = { x: { 2: mask(0), 4: mask(0, 4) } };
    for (const kind of ['gravity', 'stick', 'haunt'] as const) {
      expect(markOf(ctx(p), kind), kind).toBe(4);
      expect(plan(kind, p, 2), kind).toMatchObject({ board: 2 });
      expect(plan(kind, { x: { 2: TOP, 4: mask(0, 1) } }, 2), kind).toBeNull();
    }
  });

  it('Ferro: zera velhas e corrente no golpe, e sem nada guardado não bate', () => {
    expect([plan('press', {}), planStrike({ ...ctx({}), velha: 0, chain: 2 }, 'press')]).toEqual([null, { id: 'press', amount: 0 }]);
    const start = { ...engine.start(simpleLoadout([]), 1, bossWith('press')), game: position({ player: 2, active: 4 }), strikeIn: 1, velha: 3, chain: 2 };
    const after = engine.bossMove(start, { board: 4, cell: 0 });
    expect([after.velha, after.chain]).toEqual([0, 0]);
  });
});
