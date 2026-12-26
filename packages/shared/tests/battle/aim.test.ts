import { describe, expect, it } from 'vitest';
import type { StrikeKind } from '@ttt/shared/contracts';
import { battleEngine as engine } from '@ttt/shared/battle';
import { bossWith, fightAt, mask, position, TOP } from './helpers';

/** Três turnos para o golpe, vez do chefe. */
const early = (strike: StrikeKind) => fightAt({ x: { 0: mask(0, 1), 1: mask(4) }, active: 8, player: 2 }, { config: bossWith(strike), strikeIn: 3 });
const reply = { board: 8, cell: 0 };

describe('SPEC-030 §2.4: a mira trava dois turnos antes', () => {
  it.each(['rotate', 'shuffle', 'invert', 'nibble', 'lock', 'blank', 'paw'] as const)('%s: outro quadrante mais cheio não muda o alvo', (strike) => {
    // A Bagunça sorteia pela posição do quadrante: aqui só o 0 tem peças, para a escolha não depender da sorte.
    const start = strike === 'shuffle' ? { ...early(strike), game: position({ x: { 0: mask(0, 1) }, active: 8, player: 2 }) } : early(strike);
    const marked = engine.bossMove(start, reply);
    expect([marked.strikeIn, marked.envelope]).toEqual([2, 0]);
    const busier = { ...marked, game: position({ x: { 0: mask(0, 1), 1: mask(0, 1, 5, 6) }, o: { 1: mask(2, 3) }, active: 5 }) };
    expect(engine.strikePlan(busier)).toMatchObject({ board: 0 });
  });
  it('fechar o quadrante marcado a tempo faz o golpe errar', () => {
    const closed = { ...early('rotate'), strikeIn: 1, envelope: 0, game: position({ x: { 0: TOP, 1: mask(0, 1) }, active: 8, player: 2 }) };
    expect(engine.strikePlan(closed)).toBeNull();
    const after = engine.bossMove(closed, reply);
    expect([after.game.x[0], after.game.x[1], after.envelope]).toEqual([TOP, mask(0, 1), null]);
  });
});

describe('SPEC-030 §2.4: o Gato não fecha nem empata', () => {
  it('não empurra a peça que encheria o quadrante ao lado, onde se vai jogar', () => {
    // O quadrante 1 só tem a casa 0 livre; a peça da casa 0 do quadrante 0 não pode cair lá.
    const b = fightAt({ x: { 0: mask(0), 1: mask(1, 5, 6, 7) }, o: { 1: mask(2, 3, 4, 8) }, active: 1 }, { config: bossWith('paw'), strikeIn: 1 });
    const plan = engine.strikePlan(b);
    expect(plan === null || !('to' in plan) || plan.to !== 1).toBe(true);
  });
});
