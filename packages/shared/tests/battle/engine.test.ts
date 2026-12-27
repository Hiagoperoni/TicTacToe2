import { describe, expect, it } from 'vitest';
import type { BattleEvent, BattleState } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, battleEngine as engine, simpleLoadout, techniquesWith } from '@ttt/shared/battle';
import { TIED, TOP, fightAt, mask } from './helpers';

const types = (b: BattleState): string[] => b.events.map((e) => e.type);
const hits = (b: BattleState) => b.events.flatMap((e: BattleEvent) => (e.type === 'bossHit' ? [e.hit] : []));

describe('SPEC-014: início', () => {
  it('aceita de 0 a 3 relíquias, sempre distintas', () => {
    const b = engine.start(simpleLoadout(['brasa', 'esquadro', 'cicatriz']), 1);
    expect(b).toMatchObject({ boardNumber: 1, status: 'fighting', chain: 0, strikeIn: BATTLE_CONFIG.phases[0]!.strikeEvery });
    expect(b.game.player).toBe(1);
    expect(engine.start(simpleLoadout([], 0), 1)).toMatchObject({ relics: [], techniques: techniquesWith(0) });
    expect(() => engine.start(simpleLoadout(['brasa', 'esquadro', 'cicatriz', 'emboscada']), 1)).toThrow(RangeError);
    expect(() => engine.start(simpleLoadout(['brasa', 'brasa', 'esquadro']), 1)).toThrow(RangeError);
  });
});

describe('SPEC-014 I1: tipo do fechamento', () => {
  it.each([
    ['straight', mask(0, 1), 2],
    ['diagonal', mask(0, 4), 8],
    ['double', mask(1, 2, 3, 6), 0],
    ['double', mask(0, 1, 5, 8), 2],
  ])('%s', (kind, x, cell) => {
    const b = engine.playMove(fightAt({ x: { 4: x }, active: 4 }), { board: 4, cell });
    expect(hits(b).map((h) => h.kind)).toEqual([kind]);
    expect(b.bossLife).toBe(BATTLE_CONFIG.bossLife - hits(b)[0]!.damage);
  });

  it('dupla com diagonal ativa o Esquadro', () => {
    const b = engine.playMove(fightAt({ x: { 4: mask(0, 4, 2, 5) }, active: 4 }, {}, ['esquadro']), { board: 4, cell: 8 });
    expect(hits(b)[0]).toMatchObject({ kind: 'double', damage: 420 });
  });

  it('quadrante empatado não machuca ninguém', () => {
    const start = fightAt({ x: { 4: TIED.x & ~1 }, o: { 4: TIED.o }, active: 4 });
    const b = engine.playMove(start, { board: 4, cell: 0 });
    expect([b.game.macroTied, types(b), b.bossLife]).toEqual([1 << 4, ['velha'], start.bossLife]);
  });

  it('quadrante do chefe tira vida do jogador e não do chefe', () => {
    const start = fightAt({ o: { 4: mask(0, 1) }, active: 4, player: 2 });
    const b = engine.bossMove(start, { board: 4, cell: 2 });
    expect(b.events[0]).toEqual({ type: 'playerHit', amount: BATTLE_CONFIG.quadrantDamage, cause: 'quadrant' });
    expect([b.playerLife, b.bossLife]).toEqual([start.playerLife - BATTLE_CONFIG.quadrantDamage, start.bossLife]);
  });

  it('Emboscada vale só quando o destino está ameaçado pelo jogador', () => {
    const at = (threat: number) => fightAt({ x: { 4: mask(0, 1), 2: threat }, active: 4 }, {}, ['emboscada']);
    expect(hits(engine.playMove(at(mask(3, 4)), { board: 4, cell: 2 }))[0]!.damage).toBe(90);
    expect(hits(engine.playMove(at(mask(3)), { board: 4, cell: 2 }))[0]!.damage).toBe(30);
  });
});

describe('SPEC-014 I3: corrente e Execução', () => {
  it('cresce em turnos seguidos e zera sem fechamento', () => {
    let b = fightAt({ x: { 4: mask(0, 1), 2: mask(0, 1) }, active: 4 });
    b = engine.playMove(b, { board: 4, cell: 2 });
    expect(b.chain).toBe(1);
    b = engine.bossMove(b, { board: 2, cell: 8 });
    b = engine.playMove({ ...b, game: { ...b.game, activeBoard: null } }, { board: 2, cell: 2 });
    expect([b.chain, hits(b)[0]!.damage]).toEqual([2, 120]); // +1 da corrente e +2 de duas em linha
    b = engine.bossMove(b, { board: 0, cell: 5 });
    expect(b.chain).toBe(2);
    expect(engine.playMove(b, { board: 5, cell: 0 }).chain).toBe(0);
  });

  it('alinhar o macro dá dois golpes e abre o próximo tabuleiro', () => {
    const b = engine.playMove(fightAt({ x: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 2 }), { board: 2, cell: 2 });
    expect(hits(b).map((h) => [h.kind, h.damage])).toEqual([['straight', 30], ['execution', 300]]);
    expect(types(b)).toEqual(['bossHit', 'bossHit', 'nextBoard']);
    expect(b).toMatchObject({ boardNumber: 2, chain: 0, strikeIn: BATTLE_CONFIG.phases[1]!.strikeEvery });
    expect(b.game).toMatchObject({ moveCount: 18, player: 1, activeBoard: null });
  });
});

describe('SPEC-014 I5: técnicas na luta', () => {
  const start = fightAt({ x: { 0: TOP, 1: TOP, 5: mask(0, 1), 6: TOP }, active: 5 });

  it('uma por turno, um uso por luta, só na vez do jogador', () => {
    const b = engine.useTechnique(start, { id: 'invert', board: 5 });
    expect([b.game.player, b.techniques.invert.uses, types(b)]).toEqual([1, 0, ['techniqueUsed']]);
    expect(engine.canUse(b, { id: 'rotate', board: 5 })).toBe(false);
    expect(() => engine.useTechnique(b, { id: 'rotate', board: 5 })).toThrow(RangeError);
    const boss = engine.playMove(b, { board: 5, cell: 8 });
    expect(engine.canUse(boss, { id: 'rotate', board: 5 })).toBe(false);
    const back = engine.bossMove(boss, { board: 8, cell: 5 });
    expect(engine.canUse(back, { id: 'rotate', board: 5 })).toBe(true);
    expect(engine.canUse(back, { id: 'invert', board: 5 })).toBe(false);
  });

  it('prévia mostra o resultado sem gastar uso', () => {
    expect(engine.previewTechnique(start, { id: 'invert', board: 5 })!.o[5]).toBe(mask(0, 1));
    expect(engine.previewTechnique(start, { id: 'invert', board: 0 })).toBeNull();
    expect(start.techniques.invert.uses).toBe(1);
  });

  it('Permuta que alinha o macro executa', () => {
    const b = engine.useTechnique(start, { id: 'swap', a: 6, b: 2 });
    expect(types(b)).toEqual(['techniqueUsed', 'bossHit', 'nextBoard']);
    expect(hits(b)[0]).toMatchObject({ kind: 'execution', board: null, damage: 300 });
  });

  it('Permuta que alinha os dois: jogador primeiro, e matar o chefe encerra', () => {
    const both = { x: { 0: TOP, 1: TOP, 5: TOP }, o: { 2: TOP, 3: TOP, 4: TOP }, active: 8 } as const;
    // O já teria linha com 5; a Permuta 2↔5 completa as duas ao mesmo tempo.
    const b = engine.useTechnique(fightAt(both), { id: 'swap', a: 2, b: 5 });
    expect(types(b)).toEqual(['techniqueUsed', 'bossHit', 'playerHit', 'nextBoard']);
    expect(b.playerLife).toBe(BATTLE_CONFIG.playerLife - BATTLE_CONFIG.lineDamage);
    const kill = engine.useTechnique(fightAt(both, { bossLife: 300 }), { id: 'swap', a: 2, b: 5 });
    expect(types(kill)).toEqual(['techniqueUsed', 'bossHit', 'ended']);
    expect([kill.status, kill.playerLife]).toEqual(['won', BATTLE_CONFIG.playerLife]);
  });
});

describe('SPEC-014 I6–I7: fim da luta e tabuleiros', () => {
  it('chefe a zero encerra na hora e trava as ações', () => {
    const b = engine.playMove(fightAt({ x: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 2 }, { bossLife: 10 }), { board: 2, cell: 2 });
    expect([b.bossLife, b.status, types(b)]).toEqual([0, 'won', ['bossHit', 'ended']]);
    expect(() => engine.playMove(b, { board: 0, cell: 5 })).toThrow(RangeError);
    expect(() => engine.bossMove(b, { board: 3, cell: 5 })).toThrow(RangeError);
    expect(engine.canUse(b, { id: 'swap', a: 0, b: 5 })).toBe(false);
    expect(engine.strikePlan(b)).toBeNull();
  });

  it('jogador a zero perde, com vida nunca negativa', () => {
    const b = engine.bossMove(fightAt({ o: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 2, player: 2 }, { playerLife: 2 }), { board: 2, cell: 2 });
    expect(b).toMatchObject({ playerLife: 0, status: 'lost', lossReason: 'life' });
    expect(types(b)).toEqual(['playerHit', 'playerHit', 'ended']);
  });

  const lines = [TOP, TOP, 0, 0, 0, TOP, TOP, 0, 0];
  const locked = (patch: Partial<BattleState> = {}) => {
    // X fecha 0, 1, 5, 6; o resto empatado, faltando uma casa no 8: trava sem linha.
    const x: Record<number, number> = {};
    const o: Record<number, number> = {};
    lines.forEach((l, i) => {
      x[i] = l || TIED.x;
      o[i] = l ? 0 : TIED.o;
    });
    x[8] = TIED.x & ~1;
    return engine.playMove(fightAt({ x, o, active: 8 }, patch), { board: 8, cell: 0 });
  };

  it('travamento sem linha não executa e abre o próximo', () => {
    expect(types(locked())).toEqual(['velha', 'nextBoard']);
  });
  it('fim do último tabuleiro com o chefe vivo é derrota', () => {
    const b = locked({ boardNumber: BATTLE_CONFIG.phases.length });
    expect(b).toMatchObject({ status: 'lost', lossReason: 'boards' });
    expect(types(b)).toEqual(['velha', 'ended']);
  });
  it('vida e usos de técnica passam para o próximo tabuleiro', () => {
    const techniques = { ...techniquesWith(0), rotate: { uses: 1, sharp: true } };
    expect(locked({ playerLife: 3, techniques })).toMatchObject({ playerLife: 3, techniques });
  });
});

describe('SPEC-014 I8: golpe na luta', () => {
  const at = (strikeIn: number, x: Record<number, number> = { 3: mask(0, 4) }) => fightAt({ x, active: 7, player: 2 }, { strikeIn });

  it('conta regressiva, golpe no alvo anunciado e recomeço', () => {
    const waiting = engine.bossMove(at(2), { board: 7, cell: 5 });
    expect([waiting.strikeIn, types(waiting), engine.strikePlan(waiting)]).toEqual([1, [], { id: 'invert', board: 3 }]);
    const b = engine.bossMove(at(1), { board: 7, cell: 5 });
    expect(b.events).toEqual([{ type: 'strike', kind: 'invert', use: { id: 'invert', board: 3 } }]);
    expect([b.game.x[3], b.game.o[3], b.strikeIn]).toEqual([0, mask(0, 4), BATTLE_CONFIG.phases[0]!.strikeEvery]);
  });
  it('falha sem alvo', () => {
    expect(engine.bossMove(at(1, {}), { board: 7, cell: 5 }).events).toEqual([{ type: 'strike', kind: 'invert', use: null }]);
  });
  it('não ocorre quando a peça do chefe encerra o tabuleiro', () => {
    const b = engine.bossMove(
      fightAt({ x: { 3: 1 }, o: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 2, player: 2 }, { strikeIn: 1, playerLife: 5 }),
      { board: 2, cell: 2 },
    );
    expect(types(b)).toEqual(['playerHit', 'playerHit', 'nextBoard']);
  });
  it('ações fora da vez são recusadas', () => {
    expect(() => engine.playMove(at(2), { board: 7, cell: 5 })).toThrow(RangeError);
    expect(() => engine.bossMove(fightAt({}), { board: 7, cell: 5 })).toThrow(RangeError);
  });
});

describe('SPEC-015 I2 e I8: golpe por inimigo e técnica afiada', () => {
  const withStrike = (strike: 'none' | 'rotate') => ({ ...BATTLE_CONFIG, phases: [{ strike, strikeEvery: 4, difficulty: 'casual' as const }] });
  const at = (strike: 'none' | 'rotate', x: number) => fightAt({ x: { 3: x }, active: 7, player: 2 }, { strikeIn: 1, config: withStrike(strike) });

  it('sem golpe, nada é anunciado nem acontece', () => {
    const b = at('none', mask(0, 4));
    expect(engine.strikePlan(b)).toBeNull();
    expect(engine.bossMove(b, { board: 7, cell: 5 }).events).toEqual([]);
  });
  it('girar move as peças do alvo anunciado; sem efeito, falha', () => {
    const b = at('rotate', mask(0, 1));
    expect(engine.strikePlan(b)).toEqual({ id: 'rotate', board: 3 });
    const after = engine.bossMove(b, { board: 7, cell: 5 });
    expect([after.events, after.game.x[3]]).toEqual([[{ type: 'strike', kind: 'rotate', use: { id: 'rotate', board: 3 } }], mask(1, 2)]);
    expect(engine.bossMove(at('rotate', mask(4)), { board: 7, cell: 5 }).events).toEqual([{ type: 'strike', kind: 'rotate', use: null }]);
  });
  it('afiada vale só no turno do uso', () => {
    const techniques = { ...techniquesWith(1), rotate: { uses: 1, sharp: true } };
    const start = fightAt({ x: { 4: mask(0, 1), 8: mask(0) }, active: 4 }, { techniques });
    const used = engine.playMove(engine.useTechnique(start, { id: 'rotate', board: 8 }), { board: 4, cell: 2 });
    expect([hits(used)[0]!.damage, used.sharpened]).toEqual([120, false]);
    expect(hits(engine.playMove(engine.useTechnique(start, { id: 'invert', board: 8 }), { board: 4, cell: 2 }))[0]!.damage).toBe(30);
  });
});
