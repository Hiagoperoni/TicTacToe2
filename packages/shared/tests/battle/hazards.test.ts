import { describe, expect, it } from 'vitest';
import type { BattleState, StrikeKind } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, BLAST_PER_PIECE, TURNS, battleEngine as engine, replay } from '@ttt/shared/battle';
import { applyMove, isLegalMove, legalMoves } from '@ttt/shared/domain';
import { search } from '@ttt/shared/ai/mcts';
import { TOP, bossWith, fightAt, mask, position, type Position } from './helpers';

/** Vez do chefe, com o golpe para sair agora. */
const about = (strike: StrikeKind, p: Position, patch: Partial<BattleState> = {}): BattleState =>
  fightAt({ player: 2, ...p }, { config: bossWith(strike), strikeIn: 1, ...patch });

describe('SPEC-030 §2.3: quadrante trancado', () => {
  const locked = engine.useTechnique(fightAt({ x: { 4: mask(0) }, active: 2 }), { id: 'lock', board: 4 });

  it('ninguém joga nele, e quem é mandado para lá joga onde quiser', () => {
    expect([locked.game.sealed, locked.seals]).toEqual([1 << 4, [{ board: 4, turns: TURNS.lock }]]);
    const sent = engine.playMove(locked, { board: 2, cell: 4 });
    expect([sent.game.activeBoard, isLegalMove(sent.game, { board: 4, cell: 1 })]).toEqual([null, false]);
    expect(legalMoves(sent.game).some((m) => m.board === 4)).toBe(false);
    expect(search(sent.game, { iterations: 200 }).stats.some((s) => s.move.board === 4)).toBe(false);
  });
  it('abre sozinho depois das rodadas marcadas', () => {
    let b = locked;
    for (let i = 0; i < TURNS.lock; i++) {
      expect(b.game.sealed).toBe(1 << 4);
      b = engine.playMove(b, legalMoves(b.game)[0]!);
      b = engine.bossMove(b, legalMoves(b.game)[0]!);
    }
    expect([b.game.sealed, b.seals]).toEqual([undefined, []]);
  });
  it('trancar onde se está libera a escolha; não dá para trancar o último nem mexer no trancado', () => {
    expect(engine.useTechnique(fightAt({ active: 2 }), { id: 'lock', board: 2 }).game.activeBoard).toBeNull();
    const last = fightAt({ x: Object.fromEntries([1, 2, 3].map((b) => [b, TOP])), o: Object.fromEntries([0, 4, 5, 6, 7].map((b) => [b, TOP])) });
    expect(engine.canUse({ ...last, game: { ...last.game, status: 'in_progress' } }, { id: 'lock', board: 8 })).toBe(false);
    const again = { ...locked, techniqueUsedThisTurn: false };
    expect([engine.canUse(again, { id: 'rotate', board: 4 }), engine.canUse(again, { id: 'swap', a: 4, b: 5 })]).toEqual([false, false]);
  });
  it('a tranca segue o lance e some quando não resta onde jogar', () => {
    const game = applyMove({ ...position({}), sealed: 1 << 3 }, { board: 0, cell: 3 });
    expect([game.sealed, game.activeBoard]).toEqual([1 << 3, null]);
  });
});

describe('SPEC-030 §2.3: Bombinha', () => {
  it('limpa o quadrante e fere por peça', () => {
    const b = engine.useTechnique(fightAt({ x: { 4: mask(0, 1) }, o: { 4: mask(4) }, active: 0 }), { id: 'bomb', board: 4 });
    expect([b.game.x[4], b.game.o[4], BATTLE_CONFIG.bossLife - b.bossLife]).toEqual([0, 0, 3 * BLAST_PER_PIECE]);
    expect(engine.canUse(fightAt({}), { id: 'bomb', board: 4 })).toBe(false);
  });
});

describe('SPEC-030 §2.4: poderes dos chefes novos', () => {
  const reply = { board: 8, cell: 0 };

  it('Gato: a peça que mais falta escorrega para o quadrante ao lado, sem fechar nada', () => {
    const b = engine.bossMove(about('paw', { x: { 0: mask(0, 1) }, active: 8 }), reply);
    const event = b.events.find((e) => e.type === 'strike');
    expect(event).toMatchObject({ use: { id: 'paw', board: 0 } });
    expect([0, 1, 3].map((q) => b.game.x[q]!).filter((m) => m !== 0)).toHaveLength(2);
    expect(engine.strikePlan(about('paw', {}))).toBeNull();
  });
  it('Panela: marca dois turnos antes, limpa o marcado; fechá-lo antes dobra o golpe e desarma', () => {
    const early = about('bomb', { x: { 0: mask(0, 1) }, active: 8 }, { strikeIn: 3 });
    const marked = engine.bossMove(early, reply);
    expect([marked.strikeIn, marked.envelope]).toEqual([2, 0]);
    const hit = engine.playMove({ ...marked, game: position({ x: { 0: mask(0, 1) }, active: 0 }) }, { board: 0, cell: 2 });
    const event = hit.events.find((e) => e.type === 'bossHit');
    expect(event?.type === 'bossHit' && event.hit.steps.map((s) => s.source)).toEqual(['base', 'defuse']);
    expect(engine.strikePlan(hit)).toBeNull();
    expect(engine.bossMove(about('bomb', { x: { 0: mask(0, 1) }, active: 8 }, { envelope: 0 }), reply).game.x[0]).toBe(0);
  });
  it('Diário: tranca por três rodadas o quadrante mais perto de fechar', () => {
    const b = engine.bossMove(about('lock', { x: { 0: mask(0, 1), 1: mask(0) }, active: 8 }), reply);
    expect([b.game.sealed, b.seals, b.game.activeBoard]).toEqual([1, [{ board: 0, turns: TURNS.bossLock }], null]);
  });
  it('Branco: esconde o quadrante mais cheio, e fechá-lo revela', () => {
    const b = engine.bossMove(about('blank', { x: { 0: mask(0, 1) }, o: { 0: mask(8) }, active: 8 }), reply);
    expect(b.blank).toEqual({ board: 0, turns: TURNS.blank });
    expect(engine.playMove(b, { board: 0, cell: 2 }).blank).toBeNull();
  });
  it('Troféu: lustrado, sente metade do próximo golpe, e só dele', () => {
    const shiny = engine.bossMove(about('shine', { active: 8 }), reply);
    expect(shiny.shine).toBe(true);
    const at = { ...shiny, game: position({ x: { 0: mask(0, 1) }, active: 0 }) };
    const b = engine.playMove(at, { board: 0, cell: 2 });
    expect([at.bossLife - b.bossLife, b.shine]).toEqual([15, false]);
  });
  it('Bicho Ruim: desfaz metade do último golpe, nunca acima da vida cheia', () => {
    const b = engine.bossMove(about('redo', { active: 8 }, { bossLife: 400, lastDamage: 120 }), reply);
    expect([b.bossLife, b.lastDamage]).toEqual([460, 0]);
    expect(engine.bossMove(about('redo', { active: 8 }, { bossLife: 590, lastDamage: 120 }), reply).bossLife).toBe(600);
    expect(engine.strikePlan(about('redo', { active: 8 }))).toBeNull();
  });
});

describe('SPEC-030 §2.5–2.7', () => {
  const close = (patch: Partial<BattleState>, relics: Parameters<typeof fightAt>[2] = [], line = mask(0, 1), last = 2) => engine.playMove(fightAt({ x: { 0: line }, active: 0 }, patch, relics), { board: 0, cell: last });
  const scoredWith = (relics: BattleState['relics']) => close({ relics }).events.flatMap((e) => (e.type === 'bossHit' ? e.hit.steps.map((s) => s.force) : []));
  const sources = (b: BattleState) => b.events.flatMap((e) => (e.type === 'bossHit' ? [e.hit.steps.map((s) => s.source), e.hit.damage] : []));

  it('manias do borrão', () => {
    const start = (quirk: BattleState['config']['quirk']) => engine.start({ relics: [], techniques: fightAt({}).techniques }, 1, { ...BATTLE_CONFIG, quirk });
    expect([start('shell').shine, start('puddle').blank?.turns, start('glue').seals.length]).toEqual([true, TURNS.quirk, 1]);
    const slant = { config: { ...BATTLE_CONFIG, quirk: 'slant' as const } };
    expect([sources(close(slant))[1], sources(close(slant, [], mask(0, 4), 8))[1]]).toEqual([15, 120]);
  });
  it('segunda página: um golpe só não leva o chefe de mais da metade a menos de um quarto', () => {
    const config = { ...BATTLE_CONFIG, bossLife: 36, secondPage: true };
    const b = close({ config, bossLife: 36, playerLife: 4 });
    expect([b.bossLife, b.turned, b.velha, b.events.map((e) => e.type)]).toEqual([9, true, 1, ['bossHit', 'secondPage']]);
    // Responde na hora; quanto mais sobra do golpe, mais Velhas; e um golpe enorme rasga as duas páginas.
    expect(b.strikeIn).toBe(1);
    const huge = (bossLife: number) => close({ config: { ...config, bossLife }, bossLife, playerLife: 4 }, ['regua']);
    expect([huge(48).velha, huge(48).status, huge(30).status]).toEqual([3, 'fighting', 'won']);
    expect(close({ config, bossLife: 9, turned: true }).status).toBe('won');
  });
  it('relíquias novas mudam a regra', () => {
    const at = (relics: Parameters<typeof fightAt>[2], line = mask(0, 1), last = 2) => sources(close({}, relics, line, last));
    expect(at(['carbono', 'regua'])).toEqual([['base', 'carbono', 'regua'], 70]);
    // A cópia vale o nível da copiada, como o texto promete: Régua III conta duas vezes.
    const levels = scoredWith([{ id: 'carbono', level: 1 }, { id: 'regua', level: 3 }]);
    expect(levels[1]! - levels[0]!).toBe(levels[2]! - levels[1]!);
    expect(at(['compasso', 'regua'], mask(0, 4), 8)).toEqual([['base', 'compasso', 'regua'], 120]);
    expect(close({ velha: 3 }, ['rabisco']).velha).toBe(1);
    const cut = close({ techniqueUsedThisTurn: true, lastTechnique: 'rotate' }, ['tesoura']);
    expect([cut.techniques.rotate.uses, cut.snips]).toEqual([2, 0]);
    const block = engine.playMove(fightAt({ o: { 0: mask(0, 1) }, active: 0 }, {}, ['matamoscas']), { board: 0, cell: 2 });
    expect(block.relics[0]!.stack).toBe(1);
    const line = engine.playMove(fightAt({ x: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 2 }, { bossLife: 9_999 }, ['caneta']), { board: 2, cell: 2 });
    expect([line.boardNumber, line.chain, line.game.moveCount]).toEqual([2, 1, 21]);
  });
  it('as ações guardadas refazem a mesma luta; ação alterada é recusada', () => {
    const start = engine.start({ relics: [], techniques: fightAt({}).techniques }, 7);
    const first = legalMoves(start.game)[0]!;
    const b = engine.playMove(start, first);
    expect(replay(start, [{ by: 'player', ...first }])).toEqual(b);
    expect(() => replay(start, [{ by: 'boss', ...first }])).toThrow(RangeError);
  });
});
