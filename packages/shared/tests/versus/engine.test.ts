import { describe, expect, it } from 'vitest';
import type { VersusState } from '@ttt/shared/contracts';
import { bitCount, hasLine, isSealed, legalMoves } from '@ttt/shared/domain';
import { legalUses, turnOf, versusEngine as engine } from '@ttt/shared/versus';
import { position, randomGame } from './helpers';

const first = (s: VersusState) => engine.apply(s, { kind: 'move', move: legalMoves(s.game)[0]! });
const X = 'xxx......';
const O = 'ooo......';

/** Joga até a primeira oferta de cada um. */
function toOffer(seed = 3): VersusState {
  let s = engine.start(seed);
  while (s.offer === null) s = first(s);
  return s;
}

describe('oferta e escolha', () => {
  it('R1: aparece no turno 4 de cada um e trava o resto', () => {
    const s = toOffer();
    expect([s.game.player, turnOf(s, 1), s.offer?.round]).toEqual([1, 4, 0]);
    expect(() => first(s)).toThrow(RangeError);
    const mine = engine.apply(s, { kind: 'choose', option: 2 });
    expect(mine.offer).toBeNull();
    expect(() => engine.apply(mine, { kind: 'choose', option: 0 })).toThrow(RangeError);
    const theirs = first(mine);
    expect(theirs.offer?.cards).toEqual(s.offer?.cards); // R2
    expect([theirs.game.player, turnOf(theirs, 2)]).toEqual([2, 4]);
  });

  it('R4 e R6: a carta fica à vista e só vale no turno seguinte', () => {
    const s = toOffer();
    const id = s.offer!.cards[1];
    const mine = engine.apply(s, { kind: 'choose', option: 1 });
    expect(mine.hands[1]).toEqual([{ id, readyAt: 5 }]);
    expect(legalUses(mine)).toEqual([]);
  });

  it('as três ofertas vêm nos turnos 4, 9 e 14', () => {
    const turns = new Set<number>();
    for (let seed = 1; seed <= 20; seed++) for (const s of engine.replay(seed, randomGame(seed, 0))) if (s.offer !== null) turns.add(turnOf(s, s.game.player));
    expect([...turns].sort((a, b) => a - b)).toEqual([4, 9, 14]);
  });
});

describe('uso', () => {
  it('R5: um uso por carta, um por turno, sem gastar o turno', () => {
    const s = position({ 0: 'xx.o.....', 1: 'x.o......' }, ['rotate', 'gravity']);
    const used = engine.apply(s, { kind: 'use', use: { id: 'rotate', board: 0 } });
    expect(used.game.player).toBe(1);
    expect(used.hands[1].map((p) => p.id)).toEqual(['gravity']);
    expect(engine.canUse(used, { id: 'gravity', board: 1 })).toBe(false);
    const later = first(first(used));
    expect(engine.canUse(later, { id: 'gravity', board: 1 })).toBe(true);
  });

  it('com duas cartas iguais, gasta só uma', () => {
    const s = position({ 0: 'xx.o.....' }, ['rotate', 'rotate']);
    expect(engine.apply(s, { kind: 'use', use: { id: 'rotate', board: 0 } }).hands[1]).toHaveLength(1);
  });

  it('não usa a carta que não tem, nem a do outro', () => {
    const s = position({ 0: 'xx.o.....' }, ['rotate'], 1, null, ['invert']);
    expect(engine.canUse(s, { id: 'invert', board: 0 })).toBe(false);
  });

  it('R8: é ilegal deixar os dois com três em linha', () => {
    // 0,1 e 5 do X; 6,7 e 3 do O: a permuta de 2 com 5 alinha o X; trocar 5 com 8 não alinha ninguém.
    const boards = { 0: X, 1: X, 5: X, 6: O, 7: O, 2: O };
    const both = position({ ...boards, 2: O, 8: X, 5: '' }, ['swap']);
    expect(engine.canUse(both, { id: 'swap', a: 2, b: 8 })).toBe(false);
    expect(engine.canUse(position(boards, ['swap']), { id: 'swap', a: 2, b: 5 })).toBe(true);
  });

  it('R9: poder que fecha o último quadrante livre solta a tranca, e sempre sobra lance', () => {
    const s = position({ 0: 'xx...x...', 1: X, 3: X, 8: X, 2: O, 5: O, 6: O, 7: O }, ['gravity'], 1);
    const locked: VersusState = { ...s, game: { ...s.game, sealed: 1 << 4 }, seals: [{ board: 4, turns: 2 }] };
    const after = engine.apply(locked, { kind: 'use', use: { id: 'gravity', board: 0 } });
    expect([after.game.status, isSealed(after.game, 4), after.seals]).toEqual(['in_progress', false, []]);
    expect(legalMoves(after.game).every((m) => m.board === 4)).toBe(true);
    expect(legalMoves(after.game)).toHaveLength(9);
  });

  it('R9: a tranca dura quatro lances, contando o de quem a pôs', () => {
    let s = engine.apply(position({}, ['lock']), { kind: 'use', use: { id: 'lock', board: 4 } });
    for (let n = 0; n < 4; n++) {
      expect(isSealed(s.game, 4)).toBe(true);
      s = first(s);
    }
    expect(isSealed(s.game, 4)).toBe(false);
  });
});

describe('fim', () => {
  it('R10: um poder pode vencer sem lance, para qualquer lado', () => {
    const win = engine.apply(position({ 0: X, 1: X, 5: X }, ['swap']), { kind: 'use', use: { id: 'swap', a: 2, b: 5 } });
    expect([win.game.status, win.offer]).toEqual(['wonX', null]);
    const gift = engine.apply(position({ 0: O, 1: O, 5: O }, ['swap']), { kind: 'use', use: { id: 'swap', a: 2, b: 5 } });
    expect(gift.game.winner).toBe(2);
    expect(() => first(win)).toThrow(RangeError);
  });

  it('R11: 2.000 partidas ao acaso terminam em até 97 lances, sempre em estado válido', () => {
    let longest = 0;
    for (let seed = 1; seed <= 2_000; seed++) {
      let s = engine.start(seed);
      const actions = randomGame(seed);
      for (const a of actions) {
        s = engine.apply(s, a);
        for (let b = 0; b < 9; b++) if ((s.game.x[b]! & s.game.o[b]!) !== 0) throw new Error(`peças sobrepostas na semente ${seed}`);
        if (hasLine(s.game.macroX) && hasLine(s.game.macroO)) throw new Error(`duas linhas na semente ${seed}`);
        if (s.game.status === 'in_progress' && legalMoves(s.game).length === 0) throw new Error(`sem lance na semente ${seed}`);
        if (bitCount(s.game.sealed ?? 0) !== s.seals.length) throw new Error(`tranca solta na semente ${seed}`);
      }
      expect(s.game.status).not.toBe('in_progress');
      longest = Math.max(longest, actions.filter((a) => a.kind === 'move').length);
    }
    expect(longest).toBeLessThanOrEqual(97);
  }, 60_000);

  it('a mesma semente e as mesmas ações dão o mesmo fim, sem mudar o estado recebido', () => {
    const actions = randomGame(77);
    const start = engine.start(77);
    const copy = structuredClone(start);
    expect(engine.replay(77, actions).at(-1)).toEqual(engine.replay(77, actions).at(-1));
    engine.apply(start, actions[0]!);
    expect(start).toEqual(copy);
  });
});
